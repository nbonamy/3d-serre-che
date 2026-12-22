import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { browserRide } from './serre/browser.js'
import { network } from './serre/data.js'
import { panorama } from '../src/serre/projection.js'

const engine = process.argv.includes('--webkit') ? webkit : chromium
const { page, url, errors, close, read, shot } = await browserRide('.check/map-' + engine.name(), engine)
try {
  page.setDefaultTimeout(16000)
  await page.goto(url + (process.argv.includes('--basic') ? '?basic' : ''))
  await page.click('#start')
  await page.waitForSelector('body[data-state=riding] #guide')
  const map = page.locator('#resort-map')
  // Hold a real press through several distance updates. WebKit cancels
  // clicks when the text under the pointer is replaced mid-press.
  for (const part of ['b', 'small', 'svg']) {
    const box = await page.locator('#guide ' + part).boundingBox()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.waitForFunction(time => window.readLine().time > time + 0.18, await page.evaluate(() => window.readLine().time))
    await page.mouse.up()
    assert.ok(await map.isVisible(), 'Open the map from ' + part)
    await page.click('#map-close')
  }
  await page.keyboard.press('l')
  const before = await read()
  const canvas = map.locator('canvas')
  const chart = await canvas.boundingBox()
  const view = () => canvas.evaluate(el => ({
    scale: parseFloat(el.style.backgroundSize) / 100,
    x: parseFloat(el.style.backgroundPositionX),
    y: parseFloat(el.style.backgroundPositionY),
  }))
  const fit = await view()
  assert.deepEqual(fit, { scale: 1, x: 0, y: 0 })
  await map.getByRole('button', { name: 'Zoom in' }).click()
  assert.ok((await view()).scale > 1)
  await map.getByRole('button', { name: 'Zoom out' }).click()
  assert.deepEqual(await view(), fit)
  await page.keyboard.press('+')
  assert.ok((await view()).scale > 1)
  await page.keyboard.press('0')
  assert.deepEqual(await view(), fit)

  const g = network()
  const lift = g.lifts.get('monetier/bachas')
  const [u, v] = panorama(...lift.from.point, lift.from.height)
  const x = chart.x + u * chart.width, y = chart.y + v * chart.height
  await page.mouse.move(x, y)
  await page.mouse.wheel(0, -420)
  await page.waitForFunction(() => parseFloat(document.querySelector('#resort-map canvas').style.backgroundSize) > 160)
  const zoom = await view()
  assert.ok(Math.abs((x - chart.x) * (zoom.scale - 1) + zoom.x) < 3, 'Wheel stays on the station')
  assert.ok(Math.abs((y - chart.y) * (zoom.scale - 1) + zoom.y) < 3)
  await page.mouse.down()
  await page.mouse.move(x - 100, y - 70, { steps: 6 })
  await page.mouse.up()
  assert.ok(await map.isVisible(), 'A drag must not choose the pin under the pointer')
  const pan = await view()
  assert.ok(pan.x < zoom.x && pan.y < zoom.y)
  assert.deepEqual(await read(), before)
  await shot('zoom')
  await page.mouse.click(chart.x + u * chart.width * pan.scale + pan.x, chart.y + v * chart.height * pan.scale + pan.y)
  await page.waitForFunction(() => document.querySelector('#guide').textContent.includes('Bachas'))
  assert.equal((await read()).leg, before.leg, 'Routing does not move the rider')
  await page.keyboard.press('l')
  assert.deepEqual(await view(), fit)
  await page.keyboard.press('+')
  await map.getByRole('button', { name: 'Show entire resort' }).click()
  assert.deepEqual(await view(), fit)
  assert.deepEqual([...errors], [])
  console.log(engine.name(), 'live map button, zoom, drag and pinning passed')
} finally {
  await close()
}

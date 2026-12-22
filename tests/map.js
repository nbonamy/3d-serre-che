import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { browserRide } from './serre/browser.js'
import { network, terrain } from './serre/data.js'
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
  const settings = () => page.evaluate(() => {
    const { weather, ride, mode, night } = document.body.dataset
    return { weather, ride, mode, night }
  })
  const initial = await settings()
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
  // Let the browser move focus off the newly disabled zoom button.
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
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
  assert.match(await page.textContent('#map-feedback'), /Route.*Bachas/)
  assert.match(await page.textContent('#guide small'), /Bachas/)
  await shot('routing')
  await page.keyboard.press('l')
  assert.deepEqual(await view(), fit)
  await page.keyboard.press('+')
  await map.getByRole('button', { name: 'Show entire resort' }).click()
  assert.deepEqual(await view(), fit)

  const route = map.getByRole('button', { name: 'Route', exact: true })
  const teleport = map.getByRole('button', { name: 'Teleport', exact: true })
  async function arrive(edge, leg) {
    await page.waitForFunction(n => window.readLine().leg === n, leg)
    const pose = await read()
    assert.equal(pose.exit, edge.id)
    assert.equal(pose.label, edge.sign?.[1] ?? null)
    if (edge.sign) assert.equal(pose.grade, edge.sign[2])
    assert.equal(pose.air, 0)
    assert.ok(pose.travelled < before.travelled + 100, 'Travel across sectors earns no distance')
    assert.deepEqual(await settings(), initial)
    assert.ok(await map.isHidden())
    return pose
  }
  await page.fill('#lift-search', 'Yret')
  await teleport.click()
  assert.equal(await page.inputValue('#lift-search'), 'Yret')
  assert.equal(await page.locator('#connections li').count(), 0)
  await route.click()
  assert.ok(await page.locator('#connections li').count() > 0)
  await teleport.click()
  const yret = g.lifts.get('monetier/yret')
  const [a, b] = panorama(...yret.to.point, yret.to.height)
  await page.click('#resort-in')
  await page.click('#resort-in')
  const inView = async (east, north) => {
    const z = await view()
    const x = east * chart.width * z.scale + z.x, y = north * chart.height * z.scale + z.y
    return x > 0 && x < chart.width && y > 0 && y < chart.height
  }
  assert.ok(await inView(a, b), 'Keep the searched lift visible while zooming')
  await page.fill('#lift-search', 'Prorel 2')
  const prorel = g.lifts.get('briancon/prorel-2').to
  assert.ok(await inView(...panorama(...prorel.point, prorel.height)), 'Find a station across the valley while zoomed')
  await page.click('#resort-fit')
  await page.fill('#lift-search', 'Yret')
  const top = [chart.x + a * chart.width, chart.y + b * chart.height]
  await page.mouse.click(chart.x + 14, chart.y + 38)
  assert.ok(await map.isVisible(), 'Empty snow is not a departure')
  await page.mouse.move(...top)
  await page.mouse.wheel(0, -350)
  await page.waitForFunction(() => parseFloat(document.querySelector('#resort-map canvas').style.backgroundSize) > 160)
  await page.mouse.down()
  await page.mouse.move(top[0] - 25, top[1] + 30, { steps: 4 })
  await page.mouse.up()
  assert.ok(await map.isVisible())
  await shot('teleport')
  await page.mouse.click(top[0] - 25, top[1] + 30)
  await arrive(yret.exit, 1)
  assert.doesNotMatch((await read()).guide, /Bachas/)
  await page.keyboard.press('l')
  assert.equal(await route.getAttribute('aria-pressed'), 'true', 'Always reopen in Route')
  await teleport.click()
  await page.click('#show-pistes')
  await page.fill('#lift-search', 'Cucumelle')
  const piste = g.edges.get('villeneuve/cucumelle-high')
  const { e, n } = piste.at(800)
  const [east, north] = panorama(e, n, terrain.sample(e, n))
  const snow = [chart.x + east * chart.width, chart.y + north * chart.height]
  await page.mouse.move(...snow)
  await page.mouse.wheel(0, -750)
  await page.waitForFunction(() => parseFloat(document.querySelector('#resort-map canvas').style.backgroundSize) > 300)
  await page.mouse.click(...snow)
  const dropped = await arrive(piste, 2)
  assert.ok(Math.hypot(dropped.x - e, dropped.s - n) < 30, 'Arrived at the selected point on the red piste')
  await page.keyboard.press('r')
  const recovered = await arrive(piste, 3)
  assert.ok(Math.hypot(recovered.x - e, recovered.s - n) < 30)
  await page.keyboard.press('l')
  await teleport.click()
  await page.click('#show-pistes')
  await page.fill('#lift-search', 'Foret')
  await page.keyboard.press('Enter')
  await arrive(g.edges.get('hub/foret-high'), 4)
  await page.keyboard.press('l')
  await teleport.click()
  const col = g.nodes.get('hub/cucumelle')
  const [colX, colY] = panorama(...col.point, col.height)
  const shared = [chart.x + colX * chart.width, chart.y + colY * chart.height]
  await page.mouse.click(...shared)
  const group = map.locator('#map-choices')
  assert.ok(await group.isVisible(), 'Choose a side at shared lift tops')
  assert.match(await group.textContent(), /Vallons/)
  assert.match(await group.textContent(), /Eychauda/)
  assert.equal((await read()).leg, 4)
  await shot('shared')
  await page.keyboard.press('Escape')
  await group.waitFor({ state: 'hidden' })
  assert.ok(await map.isVisible())
  await page.click('#show-pistes')
  await page.mouse.click(...shared)
  assert.ok(await group.isVisible())
  await group.getByRole('button', { name: /Eychauda/ }).click()
  await arrive(g.edges.get('monetier/eychauda-col'), 5)
  await page.keyboard.press('l')
  await teleport.click()
  await page.click('#restaurant-route')
  await arrive(g.edges.get('villeneuve/restaurant-approach'), 6)
  await page.keyboard.press('e')
  await page.waitForSelector('#lunch[open]')
  await page.click('#leave-table')
  await page.waitForSelector('#lunch:not([open])', { state: 'attached' })
  await page.click('#pause')
  assert.equal(await page.textContent('#day-lifts'), '0')
  assert.deepEqual([...errors], [])
  console.log(engine.name(), initial.mode, 'live map button, zoom, drag, pinning, teleport, recovery and lunch passed')
} catch (error) {
  await shot('failure')
  throw error
} finally {
  await close()
}

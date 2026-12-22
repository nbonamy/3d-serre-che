import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { browserRide } from './serre/browser.js'

const engine = process.argv.includes('--webkit') ? webkit : chromium
const { page, url, errors, close } = await browserRide('.check/map-' + engine.name(), engine)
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
  assert.deepEqual([...errors], [])
  console.log(engine.name(), 'live map button passed')
} finally {
  await close()
}

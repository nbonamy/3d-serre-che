import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { build, preview } from 'vite'
import { driverBuild } from './driving.js'
import { network } from './serre/data.js'
import { driver } from './serre/driver.js'
import { gameRequests } from './serre/requests.js'

const outDir = '.check/lunch'
await mkdir(outDir, { recursive: true })
const graph = network()
await build({ ...driverBuild, base: './', build: { outDir: outDir + '/build' } })
const server = await preview({ build: { outDir: outDir + '/build' }, preview: { host: '127.0.0.1', port: 0 } })
const url = server.resolvedUrls.local[0]
const browser = await chromium.launch({
  args: process.platform === 'darwin' ? ['--use-angle=metal'] : ['--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 1180, height: 760 } })
const errors = []
page.on('pageerror', e => { console.error(e); errors.push(String(e)) })
const events = await gameRequests(page, url, target => errors.push(target))
page.on('response', r => { if (r.status() >= 400) errors.push(r.url()) })
const shot = name => page.screenshot({path: outDir + '/' + name + '.jpg',quality:94})
const read = () => page.evaluate(() => window.readLine())
const ride = driver(graph, ['villeneuve/restaurant-approach'])
const held = new Set()
const tick = () => page.clock.fastForward(100)
try {
  await page.clock.install()
  await page.goto(url + (process.argv.includes('--basic') ? '?basic' : ''))
  await page.click('#welcome-map')
  await page.fill('#start-search', 'echaillon')
  await page.click('[data-start=echaillon]')
  await page.click('#start')
  await page.waitForSelector('body[data-state=riding]')
  await page.keyboard.press('c')
  await page.keyboard.press('c')
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 250))
  await tick()
  await page.keyboard.press('e')
  await tick()
  assert.ok(!await page.locator('#lunch').isVisible())
  let visible = false
  for (let i=0; i<500; i++) {
    const pose = await read()
    const { turn, brake, left, deviation } = ride(pose)
    if (await page.locator('#board').isVisible()) {
      visible = true
      break
    }
    if (left < 87 && left > 85) await shot('approach')
    assert.ok(deviation < 25, JSON.stringify(pose))
    for (const [key, active] of [['ArrowLeft',turn < 0],['ArrowRight',turn > 0],['ArrowDown',brake]]) {
      if (active && !held.has(key)) {
        await page.keyboard.down(key)
        held.add(key)
      } else if (!active && held.has(key)) {
        await page.keyboard.up(key)
        held.delete(key)
      }
    }
    await tick()
  }
  assert.ok(visible)
  for(const key of held) await page.keyboard.up(key)
  for (let i=0; i<8; i++) await tick()
  await shot('door')
  assert.match(await page.textContent('#board'),/Échaillon/)
  const before = await read()
  await page.keyboard.press('e')
  await tick()
  assert.ok(await page.locator('#lunch').isVisible())
  await page.keyboard.press('c')
  await page.waitForLoadState('networkidle')
  await shot('menu')
  // Keyboard riders should be able to order immediately, without a click.
  await page.keyboard.press('2')
  assert.equal(await page.textContent('#dish-name'), 'Tartare de bœuf')
  await page.keyboard.press('m')
  assert.ok(await page.locator('#ardoise').isVisible())
  for (const [i, name] of [[1,'tartare'],[2,'steak'],[0,'tartiflette'],[3,'linguines'],[4,'salade'],[5,'tarte']]) {
    const button = page.locator('#ardoise button').nth(i)
    const dish = await button.getAttribute('aria-label')
    await button.click()
    await tick()
    await page.waitForLoadState('networkidle')
    assert.equal(await page.textContent('#dish-name'), dish)
    assert.ok(await page.locator('#dish').isVisible())
    await shot(name)
    await page.click('#order')
  }
  assert.deepEqual(await read(), { ...before, speed:0 })
  await page.setViewportSize({width:390,height:844})
  await tick()
  await shot('mobile-menu')
  await page.locator('#ardoise button').nth(1).click()
  await tick()
  await shot('mobile-tartare')
  if (process.argv.includes('--basic')) await page.keyboard.press('e')
  else await page.click('#leave-table')
  await tick()
  assert.ok(!await page.locator('#lunch').isVisible())
  assert.equal(await page.evaluate(() => localStorage.getItem('serre-che.camera')), 'first-person')
  const after = await read()
  assert.equal(after.leg, before.leg)
  assert.equal(after.exit, before.exit)
  assert.equal(after.line, graph.restaurant.exit.id)
  assert.ok(after.travelled >= before.travelled)
  assert.ok(after.time > before.time)
  assert.deepEqual(await events(), [
    'serre-che', { mode: 'explore', multiplayer: false }, 'pause', 'resume',
  ])
  await shot('leave')
  await page.keyboard.press('b')
  assert.ok(await page.isVisible('[data-badge="lunch"].earned'))
  assert.deepEqual(errors, [])
  console.log('Ski in, E to sit, six dishes, uninterrupted departure', before.time, after.time, after.line)
} finally {
  await browser.close()
  await server.close()
}

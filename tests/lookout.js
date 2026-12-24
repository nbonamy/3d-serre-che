import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { build, preview } from 'vite'
import { driverBuild } from './driving.js'
import { network, terrain } from './serre/data.js'
import { gameRequests } from './serre/requests.js'
import { panorama } from '../src/serre/projection.js'

const outDir = '.check/lookout'
const descent = network().edges.get('villeneuve/casse-du-boeuf-low').at(204)
await build({ ...driverBuild, base: './', build: { outDir: outDir + '/build' } })
const server = await preview({ build: { outDir: outDir + '/build' }, preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({
  args: process.platform === 'darwin' ? ['--use-angle=metal'] : ['--enable-unsafe-swiftshader'],
})
try {
  for (const basic of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 1180, height: 760 } })
    const errors = []
    await gameRequests(page, server.resolvedUrls.local[0], target => errors.push(target))
    page.on('pageerror', e => errors.push(String(e)))
    page.on('console', msg => {
      if (msg.text().includes('shader failure')) errors.push(msg.text())
    })
    const read = () => page.evaluate(() => window.readLine())
    const tick = () => page.clock.fastForward(100)
    const shot = name => page.screenshot({path:outDir + '/' + name + (basic ? '-basic' : '') + '.jpg',quality:94})
    await page.clock.install()
    await page.goto(server.resolvedUrls.local[0] + (basic ? '?basic' : ''))
    await page.click('#welcome-map')
    await page.fill('#start-search', 'Cucumelle')
    await page.click('#start-results [data-start="monetier-cucumelle"]')
    await page.click('#start')
    await page.waitForSelector('body[data-state=riding]')
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 200))
    const pose = await read()
    await page.keyboard.press('v')
    await tick()
    const compass = () => page.textContent('#compass')
    const peak = page.getByRole('button', { name: /La Cucumelle/ })
    assert.match(await compass(), /N +35[12]°/)
    assert.match(await peak.innerText(), /2,698 m/)
    assert.ok(await peak.isVisible())
    const { x, width } = await peak.boundingBox()
    assert.ok(Math.abs(x + width / 2 - 590) < 1)
    await shot('crest')
    await page.click('#peak-plus')
    await tick()
    await page.click('#peak-right')
    await tick()
    const heading = await compass()
    assert.match(heading, /E +0[6789]/)
    assert.ok(!await page.getByRole('button', { name: /Grand Aréa/ }).isVisible())
    await shot('vallons')
    await page.mouse.move(350,550)
    await page.mouse.down()
    await page.mouse.move(1050,590,{steps:10})
    await page.mouse.up()
    await tick()
    assert.notEqual(await compass(), heading)
    await page.keyboard.press('v')
    await page.click('#peaks')
    await page.setViewportSize({width:390,height:844})
    await tick()
    await tick()
    await tick()
    await shot('phone')
    assert.ok(await peak.isVisible())
    assert.deepEqual(await read(), pose)
    await page.click('#back-to-snow')
    await page.keyboard.down('ArrowLeft')
    await tick()
    await page.keyboard.up('ArrowLeft')
    assert.ok(!await page.locator('#lookout').isVisible())
    const after = await read()
    assert.ok(after.turn < -0.5)
    assert.equal(after.leg,pose.leg)
    assert.equal(after.exit,pose.exit)
    assert.ok(after.travelled > pose.travelled && after.travelled < pose.travelled + 3)

    // Switch valleys using the map. A stale panorama, a reversed bearing or
    // a nearer shoulder taking priority would each hide a different summit.
    await page.setViewportSize({ width: 1360, height: 800 })
    for (const [lift, bearing, summit] of [
      ['briancon/prorel-2', 115, 'Pic de Rochebrune'],
      ['briancon/rocher-blanc', 73, 'Sommet du Prorel'],
      ['chantemerle/serre-chevalier', 75, 'Mont Chaberton'],
      ['villeneuve/casse-du-boeuf', 0, 'Tête Noire'],
      ['villeneuve/aravet', 0, 'La Gardiole'],
      ['monetier/bachas', 10, 'La Benoîte'],
    ]) {
      await page.keyboard.press('l')
      await page.click('#map-teleport')
      await page.locator('#lift-list [data-lift="' + lift + '"]').click()
      await tick()
      const start = await read()
      await page.keyboard.press('v')
      await tick()
      const direction = async () => parseInt((await compass()).match(/\d+/)[0])
      let delta = (bearing - await direction() + 540) % 360 - 180
      while (Math.abs(delta) > 0) {
        const step = Math.max(-35, Math.min(35, delta))
        const x = step > 0 ? 1050 : 310
        await page.mouse.move(x, 615)
        await page.mouse.down()
        await page.mouse.move(x - step * 800 / 48, 615)
        await page.mouse.up()
        delta -= step
      }
      await tick()
      await tick()
      assert.equal(await direction(), bearing, lift)
      const label = page.locator('#skyline button').filter({ hasText: summit })
      assert.ok(await label.isVisible(), lift + ' → ' + summit)
      const location = lift.replace('/', '-')
      if (lift === 'villeneuve/aravet') {
        assert.equal(await page.locator('#skyline button').filter({ hasText: 'Tête Noire' }).count(), 0, 'Behind a spruce at Aravet')
      }
      await shot(location)
      await label.click()
      for (let i = 0; i < 5; i++) await page.click('#peak-plus')
      await tick()
      await tick()
      const box = await label.boundingBox()
      assert.ok(box && Math.abs(box.x + box.width / 2 - 680) < 1, summit)
      await shot(location + '-zoom')
      await page.keyboard.press('v')
      assert.deepEqual(await read(), start)
    }
    // At village height the opposite ridge stands high above the horizon.
    // V should frame the summits without the rider needing to tilt up first.
    await page.keyboard.press('l')
    await page.click('#map-teleport')
    await page.click('#show-pistes')
    await page.fill('#lift-search', 'Casse du Bœuf')
    const map = page.locator('#resort-map canvas')
    const box = await map.boundingBox()
    const { e, n } = descent
    const [u, v] = panorama(e, n, terrain.sample(e, n))
    await map.click({ position: { x: u * box.width, y: v * box.height } })
    await tick()
    assert.equal((await read()).line, 'villeneuve/casse-du-boeuf-low')
    await page.keyboard.press('v')
    await tick()
    await tick()
    await shot('village')
    assert.ok(await page.locator('#skyline button').filter({ hasText: 'Grand Aréa' }).isVisible())
    assert.deepEqual(errors, [])
    console.log(await page.locator('body').getAttribute('data-mode'), 'all four sectors, Cucumelle, occlusion, pan, zoom and resume OK')
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}

import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { build, preview } from 'vite'
import { driverBuild } from './driving.js'
import { network, terrain } from './serre/data.js'
import { gameRequests } from './serre/requests.js'
import { panorama } from '../src/serre/projection.js'

const engine = process.argv.includes('--webkit') ? webkit : chromium
const outDir = engine === webkit ? '.check/lookout-webkit' : '.check/lookout'
const descent = network().edges.get('villeneuve/casse-du-boeuf-low').at(204)
await build({ ...driverBuild, base: './', build: { outDir: outDir + '/build' } })
const server = await preview({ build: { outDir: outDir + '/build' }, preview: { host: '127.0.0.1', port: 0 } })
const browser = await engine.launch({
  args: engine === webkit ? [] : process.platform === 'darwin' ? ['--use-angle=metal'] : ['--enable-unsafe-swiftshader'],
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
    const tick = (ms = 100) => page.clock.fastForward(ms)
    const settle = async () => { for (let i = 0; i < 7; i++) await tick() }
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
    const direction = async () => parseInt((await compass()).match(/\d+/)[0])
    const peak = page.getByRole('button', { name: /La Cucumelle/ })
    assert.match(await compass(), /N +35[12]°/)
    assert.match(await peak.innerText(), /2,698 m/)
    assert.ok(await peak.isVisible())
    const { x, width } = await peak.boundingBox()
    assert.ok(Math.abs(x + width / 2 - 590) < 1)
    await shot('crest')
    // One keydown should move the mountain every frame, including through
    // north. No keyboard repeat events are sent during the hold.
    const north = await direction()
    await page.keyboard.down('ArrowRight')
    let previous = x
    for (let i = 0; i < 15; i++) {
      await tick(17)
      const current = (await peak.boundingBox()).x
      assert.ok(current < previous && previous - current < 32, 'smooth pan frame ' + i)
      previous = current
    }
    await page.keyboard.up('ArrowRight')
    await settle()
    const turned = await direction()
    assert.ok(turned > 0 && turned < 20, 'held arrow crossed north')
    await page.keyboard.press('ArrowLeft')
    await settle()
    const trim = turned - await direction()
    assert.ok(trim >= 1 && trim < 4, 'fine adjustment')
    const lowered = (await peak.boundingBox()).y
    await page.keyboard.down('ArrowUp')
    await tick(50)
    await tick(50)
    await page.keyboard.up('ArrowUp')
    await settle()
    assert.ok((await peak.boundingBox()).y > lowered + 30)
    await peak.click()
    await tick(50)
    assert.ok((await peak.boundingBox()).x < x - 5, 'centering takes several frames')
    await settle()
    assert.equal(await direction(), north)
    assert.ok(Math.abs((await peak.boundingBox()).x - x) < 1)
    await page.click('#peak-plus')
    await tick()
    await page.click('#peak-right')
    await tick()
    const sweep = (await direction() - north + 360) % 360
    assert.ok(sweep > 0 && sweep < 60, 'glide east through north')
    await settle()
    const heading = await compass()
    assert.match(heading, /E +0[6789]/)
    assert.ok(!await page.getByRole('button', { name: /Grand Aréa/ }).isVisible())
    await shot('vallons')
    await page.mouse.move(350,550)
    await page.mouse.down()
    await page.mouse.move(1050,590,{steps:10})
    await page.mouse.up()
    await tick(17)
    const during = await direction()
    await settle()
    assert.ok(parseInt(heading.match(/\d+/)[0]) > during && during > await direction(), 'a drag eases to its destination')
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
      await settle()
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
      await settle()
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

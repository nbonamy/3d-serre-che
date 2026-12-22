import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { build, preview } from 'vite'
import { driverBuild } from './driving.js'

const outDir = '.check/lookout'
await build({ ...driverBuild, base: './', build: { outDir: outDir + '/build' } })
const server = await preview({ build: { outDir: outDir + '/build' }, preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({
  args: process.platform === 'darwin' ? ['--use-angle=metal'] : ['--enable-unsafe-swiftshader'],
})
try {
  for (const basic of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 1180, height: 760 } })
    const errors = []
    page.on('pageerror', e => errors.push(String(e)))
    const read = () => page.evaluate(() => window.readLine())
    const tick = () => page.clock.fastForward(100)
    const shot = name => page.screenshot({path:outDir + '/' + name + (basic ? '-basic' : '') + '.jpg',quality:94})
    await page.clock.install()
    await page.goto(server.resolvedUrls.local[0] + (basic ? '?basic' : ''))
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
    await shot('phone')
    assert.ok(await peak.isVisible())
    assert.deepEqual(await read(), pose)
    await page.click('#back-to-snow')
    await tick()
    assert.ok(!await page.locator('#lookout').isVisible())
    const after = await read()
    assert.equal(after.leg,pose.leg)
    assert.equal(after.exit,pose.exit)
    assert.ok(after.travelled > pose.travelled && after.travelled < pose.travelled + 3)
    assert.deepEqual(errors, [])
    console.log(await page.locator('body').getAttribute('data-mode'), 'Cucumelle, occlusion, pan, zoom and resume OK')
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}

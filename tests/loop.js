import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { build, preview } from 'vite'
import { driverBuild } from './driving.js'
import { network } from './serre/data.js'
import { driver, outbound, inbound } from './serre/driver.js'

const basic = process.argv.includes('--basic')
const snow = process.argv.includes('--snow')
const pelat = process.argv.includes('--pelat')
const summit = pelat ? 'Dame des Neiges' : 'Eftanis'
const repeat = Number(process.argv.find(arg => arg.startsWith('--repeat='))?.split('=')[1] ?? 1)
assert.ok(Number.isInteger(repeat) && repeat > 0)
const outDir = '.check/loop' + (pelat ? '-pelat' : '') + (basic ? '-basic' : '') + (snow ? '-snow' : '')
await mkdir(outDir, { recursive: true })
const graph = network()
await build({ ...driverBuild, base: './', build: { outDir: outDir + '/build' } })
const server = await preview({ build: { outDir: outDir + '/build' }, preview: { host: '127.0.0.1', port: 0 } })
const url = server.resolvedUrls.local[0]
const browser = await chromium.launch({
  args: process.platform === 'darwin' ? ['--use-angle=metal'] : ['--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 900, height: 600 } })
const errors = new Set()
page.on('pageerror', e => errors.add(String(e)))
page.on('console', m => {
  if (['error', 'warning'].includes(m.type())) errors.add(m.text())
})
page.on('request', req => {
  if (req.url().includes('/api/') || /^https?:/.test(req.url()) && !req.url().startsWith(url)) errors.add(req.url())
})
page.on('response', r => { if (!r.ok() && r.status() >= 400) errors.add(String(r.status()) + ' ' + r.url()) })
const shot = name => page.screenshot({ path: outDir + '/' + name + '.jpg', quality: 91 })
const read = () => page.evaluate(() => ({
  ...window.readLine(), state: document.body.dataset.state,
  label: document.querySelector('#piste').hidden ? null : document.querySelector('#piste span:last-child').textContent,
  grade: document.querySelector('#piste [role=img]').dataset.colour,
  lift: document.querySelector('#board').hidden ? null : document.querySelector('#board span').textContent,
}))
const held = new Set()
async function controls({ turn, brake }) {
  for (const [key, down] of [['ArrowLeft', turn < 0], ['ArrowRight', turn > 0], ['ArrowDown', brake]]) {
    if (down && !held.has(key)) {
      await page.keyboard.down(key)
      held.add(key)
    } else if (!down && held.has(key)) {
      await page.keyboard.up(key)
      held.delete(key)
    }
  }
}
try {
  await page.clock.install()
  await page.goto(url + (basic ? '?basic' : ''))
  if (snow) await page.locator('[data-weather=snow]').click()
  if (pelat) {
    await page.fill('#start-search', 'Serre Pelat')
    await page.click('#start-results [data-start="briancon-serre-pelat"]')
  }
  await page.locator('#start').click()
  await page.waitForSelector('body[data-state=riding]')
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 250))
  await page.clock.fastForward(100)
  const mode = await page.getAttribute('body', 'data-mode')
  if (basic) assert.equal(mode, 'basic')
  if (snow) assert.equal(await page.getAttribute('body','data-weather'),'snow')
  console.log('Playing', mode)
  await shot('summit')
  let pose = await read()
  assert.equal(pose.label, summit)
  await page.keyboard.press('e')
  await page.clock.fastForward(100)
  assert.equal((await read()).leg, 0)
  await page.keyboard.press('l')
  assert.ok(await page.locator('#resort-map').isVisible())
  await page.keyboard.press('Escape')
  await page.clock.fastForward(100)
  pose = await read()
  const session = repeat > 1 ? await page.context().newCDPSession(page) : null
  let baseline
  const routes = pelat ? [
    [['dame-des-neiges', 'chemin-club', 'chemin-pelat', 'pelat-queue'], 'briancon/serre-pelat', 'Chemin'],
    [['club', 'chemin-pelat', 'pelat-queue'], 'briancon/serre-pelat', 'Chemin'],
  ] : [
    [outbound, 'villeneuve/foret', 'Marteau'], [inbound, 'chantemerle/serre-chevalier', 'Lièvre Blanc'],
  ]
  for (let leg = 0; leg < repeat * 2; leg++) {
    const back = leg % 2
    const [names, destination, arrival] = routes[back]
    const path = names.map(name => (pelat ? 'briancon/' : 'hub/') + name)
    const lift = graph.lifts.get(destination)
    const input = driver(graph, path)
    const crossed = new Set()
    for (let frame = 0; frame < 1800; frame++) {
      const current = graph.edges.get(pose.line)
      assert.equal(pose.state, 'riding')
      assert.equal(pose.leg, leg)
      if (current?.sign) {
        assert.equal(pose.label, current.sign[1])
        assert.equal(pose.grade, current.sign[2])
      }
      if (!crossed.has(pose.line)) {
        console.log(pose.line, pose.label, pose.grade, Math.round(pose.time) + 's', Math.round(pose.speed * 3.6) + 'km/h')
        crossed.add(pose.line)
      }
      if (pose.lift === 'Take ' + lift.name) break
      const next = input(pose)
      if (next.deviation > 35) throw Error('Missed line ' + JSON.stringify(pose))
      await controls(next)
      const before = pose
      await page.clock.fastForward(100)
      pose = await read()
      assert.ok(pose.time >= before.time && pose.time - before.time <= 0.101)
      assert.ok(Math.hypot(pose.x - before.x, pose.s - before.s) < 5)
      if (pose.line !== before.line && before.line === 'hub/approach') {
        assert.equal(pose.line, back ? 'hub/draye-middle' : 'hub/foret-high')
        assert.ok(pose.speed > 12 && Math.abs(pose.speed - before.speed) < 2)
        assert.ok(Math.abs(pose.heading - before.heading) < 0.26)
        await shot('fork-' + leg)
      }
    }
    await controls({})
    for (const id of path) assert.ok(crossed.has(id), 'Skipped ' + id)
    assert.equal(pose.lift, 'Take ' + lift.name)
    assert.equal(pose.label, arrival)
    await shot('station-' + leg)
    await page.clock.fastForward(100)
    assert.equal((await read()).leg, leg, 'lift must wait for input')
    if (!back) await page.keyboard.press('e')
    else await page.locator('#board').click({ force: true })
    await page.clock.fastForward(100)
    const exit = await read()
    assert.equal(exit.leg, leg + 1)
    assert.equal(exit.state, 'riding')
    assert.equal(exit.exit, lift.exit.id)
    assert.equal(exit.label, summit)
    assert.equal(exit.grade, 'blue')
    assert.equal(exit.air, 0)
    assert.equal(exit.y, exit.snow)
    assert.ok(exit.time > pose.time && exit.travelled >= pose.travelled)
    assert.ok(Math.hypot(exit.x - lift.to.point[0], exit.s - lift.to.point[1]) < 1.2)
    await shot('exit-' + leg)
    pose = exit
    if (back && session) {
      // Sample at the same station, after the same streamed tiles reload.
      await session.send('HeapProfiler.collectGarbage')
      const heap = await session.send('Runtime.getHeapUsage')
      const total = heap.usedSize + (heap.backingStorageSize ?? 0)
      baseline ??= total
      console.log('Lap', (leg + 1)/2, 'JS heap and backing stores', (total / 1048576).toFixed(2), 'MiB')
      assert.ok(total <= baseline + 16 * 1048576, 'unbounded growth across the same route')
    }
  }
  assert.ok(pose.travelled > (pelat ? 2300 : 4000) * repeat)
  assert.deepEqual([...errors], [])
  console.log('Loop complete', Math.round(pose.travelled) + 'm', Math.round(pose.time) + 's')
} catch (error) {
  console.error([...errors])
  await shot('failure')
  throw error
} finally {
  await browser.close()
  await server.close()
}

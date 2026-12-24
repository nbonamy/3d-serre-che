import assert from 'node:assert/strict'
import { browserRide } from './serre/browser.js'
import { network } from './serre/data.js'
import { driver, outbound, inbound } from './serre/driver.js'

const basic = process.argv.includes('--basic')
const snow = process.argv.includes('--snow')
const pelat = process.argv.includes('--pelat')
const summit = pelat ? 'Dame des Neiges' : 'Eftanis'
const repeat = Number(process.argv.find(arg => arg.startsWith('--repeat='))?.split('=')[1] ?? 1)
assert.ok(Number.isInteger(repeat) && repeat > 0)
const outDir = '.check/loop' + (pelat ? '-pelat' : '') + (basic ? '-basic' : '') + (snow ? '-snow' : '')
const graph = network()
const {page, url, errors, events, shot, read, controls, close} = await browserRide(outDir)
try {
  await page.clock.install()
  await page.goto(url + (basic ? '?basic' : ''))
  await page.click('#welcome-map')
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
    if ((pelat && back) || (!pelat && !leg)) {
      // The first carve starts immediately after the map closes.
      await page.keyboard.press('l')
      await page.fill('#lift-search', lift.name)
      await page.locator('#lift-list [data-lift="' + lift.id + '"]').click({ force: true })
    }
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
        // Entering the Forêt piste must not dismiss a pin for the chair
        // with the same name and replace it with the closer Alpage lift.
        if (!leg) assert.match(await page.textContent('#guide'), /Forêt/)
        assert.ok(Math.abs(pose.heading - before.heading) < 0.26)
        await shot('fork-' + leg)
      }
    }
    await controls({})
    for (const id of path) assert.ok(crossed.has(id), 'Skipped ' + id)
    assert.equal(pose.lift, 'Take ' + lift.name)
    assert.equal(await page.getAttribute('#board svg', 'data-type'), lift.type)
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
  assert.deepEqual((await events()).filter(event => event.mode), [{ mode: 'explore', multiplayer: false }])
  await page.keyboard.press('Escape')
  assert.equal(await page.textContent('#day-lifts'), String(repeat * 2))
  assert.equal(await page.textContent('#day-distance'), (pose.travelled / 1000).toFixed(1) + ' km')
  assert.ok(Number((await page.textContent('#day-descent')).replace(/\D/g, '')) > 350 * repeat)
  const pistes = Number(await page.textContent('#day-pistes'))
  assert.equal(pistes, pelat ? 3 : 4)
  await shot('ski-day')
  await page.keyboard.press('Escape')
  await page.keyboard.press('l')
  const used = pelat ? 1 : 2
  assert.equal(await page.textContent('#show-lifts small'), used + '/' + graph.lifts.size)
  assert.equal(await page.locator('#lift-list [aria-label="Visited"]').count(), used)
  await page.locator('#unvisited').check({ force: true })
  assert.equal(await page.locator('#lift-list button').count(), graph.lifts.size - used)
  await page.locator('#show-pistes').click({ force: true })
  assert.equal(await page.locator('#lift-list button').count(), Object.keys(graph.pistes).length - pistes)
  await shot('unvisited')
  await page.keyboard.press('Escape')
  await page.keyboard.press('l')
  assert.ok(await page.locator('#unvisited').isChecked())
  await page.keyboard.press('Escape')
  if (!pelat) {
    await page.keyboard.press('b')
    assert.ok(await page.isVisible('[data-badge="sprint"].earned'))
    assert.ok(await page.isVisible('[data-badge="first"].earned'))
    const skis = page.getByRole('progressbar', { name: 'Skis', exact: true })
    assert.equal(await skis.evaluate(bar => bar.value), Math.min(5000, Math.floor(pose.travelled)))
    await page.locator('[data-badge="lifts"] button').click()
    assert.equal(await page.locator('#remaining-list li').count(), 56)
    assert.equal(await page.locator('#remaining-list [data-id="villeneuve/foret"]').count(), 0)
    await page.keyboard.press('Escape')
    await page.locator('[data-badge="pistes"] button').click()
    assert.equal(await page.locator('#remaining-list [data-id="chantemerle/draye"]').count(), 0)
    assert.equal(await page.locator('#remaining-list [data-id="chantemerle/lievre-blanc"]').count(), 1)
    assert.equal(await page.locator('#remaining-list li').count(), 78)
  }
  assert.deepEqual([...errors], [])
  console.log('Loop complete', Math.round(pose.travelled) + 'm', Math.round(pose.time) + 's')
} catch (error) {
  console.error([...errors])
  await shot('failure')
  throw error
} finally {
  await close()
}

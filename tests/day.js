import assert from 'node:assert/strict'
import { browserRide } from './serre/browser.js'
import { network } from './serre/data.js'
import { skiDay, traverse } from './serre/day.js'
import { driver } from './serre/driver.js'

// The long counterpart to the loop. Playwright advances wall time in
// tenths of a second. The browser still runs the normal 120 Hz simulation,
// terrain streaming, WebGL drawing, HUD and input handlers on each frame.
const graph = network()
const crossing = process.argv.includes('--traverse')
const start = graph.lifts.get(crossing ? 'briancon/prorel-1' : 'chantemerle/serre-chevalier')
const head = start.to
const trip = crossing ? traverse(start, graph.lifts.get('monetier/bachas')) : skiDay(graph, head)
const basic = process.argv.includes('--basic')
const { page, url, errors, shot, read, controls, close } = await browserRide(
  (crossing ? '.check/traverse' : '.check/day') + (basic ? '-basic' : ''),
)
const pistes = new Set(),
  lifts = new Set(),
  photos = new Set()
const expectedMode = basic ? 'basic' : 'hdr'
let pose, baseline
async function step() {
  await page.clock.fastForward(100)
  const next = await read()
  assert.equal(next.state, 'riding')
  const label = graph.edges.get(next.labelled)
  assert.equal(next.label, label?.sign?.[1] ?? null)
  if (label) {
    assert.equal(next.grade, label.sign[2])
    pistes.add(label.piste)
  }
  assert.deepEqual([...errors], [])
  return next
}
try {
  await page.clock.install()
  await page.goto(url + (basic ? '?basic' : ''))
  await page.click('#welcome-map')
  if (crossing) {
    await page.fill('#start-search', start.name)
    await page.click('#start-results [data-start="briancon-prorel-1"]')
  }
  await page.click('#start')
  await page.waitForSelector('body[data-state=riding]')
  await page.clock.pauseAt(new Date((await page.evaluate(() => Date.now())) + 250))
  pose = await step()
  assert.equal(await page.getAttribute('body', 'data-mode'), expectedMode)
  assert.equal(pose.exit, start.exit.id)
  const session = await page.context().newCDPSession(page)
  console.log('Skiing', trip.length, 'legs in', expectedMode)
  let pinned
  for (const [leg, { path, lift, goal }] of trip.entries()) {
    if (pinned !== goal) {
      await page.keyboard.press('l')
      await page.fill('#lift-search', goal.name)
      if (crossing) {
        const via = trip
          .filter((stop) => stop.goal === goal && stop.lift !== goal)
          .map((stop) => stop.lift.name)
        assert.deepEqual(await page.locator('#connections li').allTextContents(), via)
        await shot('map-' + goal.id.replace('/', '-'))
      }
      await page.locator('#lift-list [data-lift="' + goal.id + '"]').click({ force: true })
      assert.ok(await page.isHidden('#resort-map'))
      pinned = goal
    }
    const steer = driver(graph, path)
    const limit = path.reduce((sum, id) => sum + graph.edges.get(id).length, 0) * 1.3 + 90
    const startDistance = pose.travelled
    const [e, n] = lift.from.point
    let held = 0
    for (let frame = 0; ; frame++) {
      const input = steer(pose)
      const close = Math.hypot(e - pose.x, n - pose.s) < 6.7 && input.left < 12
      if (close && !pose.air && pose.lift === 'Take ' + lift.name) break
      if (frame > 10 * limit || input.deviation > 45 || pose.travelled - startDistance > limit)
        assert.fail('Missed ' + lift.id + ' on leg ' + leg + ' (prompt ' + pose.lift + ')')
      // Hold long enough to tuck past an intermediate loading pen without jumping.
      const tuck = (held > 0 && held < 3) || (input.left > 4 && pose.speed < 6 && !input.turn)
      await controls({ ...input, tuck })
      held = tuck ? held + 1 : 0
      const next = await step()
      if (crossing) {
        assert.ok(next.guide.includes(goal.name), next.guide)
        // Turning from Chauvet through Bergers toward Myrtilles takes
        // roughly a second. The directions must survive the entire turn.
        if (
          path[0] === 'chantemerle/myrtilles-pass' &&
          next.line === 'briancon/bergers' &&
          next.travelled - startDistance < 14
        )
          assert.match(next.guide, /Myrtilles/)
      }
      assert.equal(next.leg, leg)
      assert.ok(next.time > pose.time && next.time - pose.time <= 0.101)
      assert.ok(Math.hypot(next.x - pose.x, next.s - pose.s) < 5)
      pose = next
    }
    await controls({})
    assert.equal(await page.getAttribute('#board svg', 'data-type'), lift.type)
    const first = !lifts.has(lift.id)
    const code = lift.id.replace('/', '-')
    if (first) await shot('boarding-' + code)
    await page.keyboard.press('e')
    const exit = await step()
    assert.equal(exit.exit, lift.exit.id)
    assert.equal(exit.leg, leg + 1)
    assert.equal(exit.air, 0)
    assert.equal(exit.y, exit.snow)
    assert.ok(exit.time > pose.time && exit.travelled >= pose.travelled)
    assert.ok(Math.hypot(exit.x - lift.to.point[0], exit.s - lift.to.point[1]) < 1.2)
    if (first) await shot('exit-' + code)
    lifts.add(lift.id)
    if (goal === lift) pinned = null
    pose = exit
    const sector = lift.exit.sector
    if (!crossing && graph.catalog.sectors[sector] && !photos.has(sector)) {
      await page.keyboard.press('c')
      if (photos.size) await page.keyboard.press('f')
      await page.keyboard.press('Space')
      await page.clock.fastForward(100)
      await page.waitForSelector('#download-shot[href]')
      assert.equal(await page.textContent('#photo-result span'), 'Saved to passport')
      await page.keyboard.press('c')
      assert.equal((await read()).time, pose.time)
      photos.add(sector)
      console.log('Photo at', lift.name, graph.catalog.sectors[sector])
    }
    console.log(
      leg + 1,
      lift.id,
      Math.round(pose.time) + 's',
      (pose.travelled / 1000).toFixed(1) + 'km',
      pistes.size + ' labels',
      lifts.size + ' lifts',
    )
    if (leg % 12 === 0 || leg === trip.length - 1) {
      await session.send('HeapProfiler.collectGarbage')
      const heap = await session.send('Runtime.getHeapUsage')
      const size = (heap.usedSize + (heap.backingStorageSize ?? 0)) / 1048576
      baseline ??= size
      console.log('Retained JS heap and backing storage', size.toFixed(2), 'MiB')
      assert.ok(size < baseline + 64, 'Unexpected retained memory across the valley')
      assert.equal(await page.getAttribute('body', 'data-mode'), expectedMode)
    }
  }
  assert.equal(graph.edges.get(pose.exit).from, head)
  if (crossing) {
    assert.ok(pose.travelled > 23000)
    assert.deepEqual(
      new Set([...pistes].map((id) => id.split('/')[0])),
      new Set(Object.keys(graph.catalog.sectors)),
    )
  } else {
    assert.ok(pose.time >= 4 * 3600)
    assert.deepEqual(lifts, new Set(Object.keys(graph.catalog.lifts)))
    assert.deepEqual(pistes, new Set(Object.keys(graph.pistes)))
  }
  await page.keyboard.press('Escape')
  assert.equal(await page.textContent('#day-lifts'), String(trip.length))
  assert.equal(await page.textContent('#day-distance'), (pose.travelled / 1000).toFixed(1) + ' km')
  await shot('ski-day')
  if (!crossing) {
    assert.deepEqual(photos, new Set(Object.keys(graph.catalog.sectors)))
    await page.reload()
    await page.click('#open-passport')
    for (const id of ['first', 'tour', 'vertical', 'blacks', 'pistes', 'lifts', 'portrait', 'postcards'])
      assert.ok(await page.isVisible('[data-badge="' + id + '"].earned'), id)
    console.log('Reopened passport', await page.textContent('#star-tally'), 'stars',
      await page.textContent('[data-page=badges] span'), 'badges')
    await shot('passport')
    await page.click('[data-page=photos]')
    await page.waitForSelector('#photo-grid button')
    assert.equal(await page.locator('#photo-grid button').count(), 4)
    await shot('postcards')
  }
  assert.deepEqual([...errors], [])
  console.log('Ski day complete at', head.id)
} catch (error) {
  console.error(pose, [...errors])
  await shot('failure')
  throw error
} finally {
  await close()
}

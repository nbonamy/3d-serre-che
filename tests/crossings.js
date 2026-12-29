import '../src/setup.js'
import assert from 'node:assert/strict'
import { pisteCrossings } from '@nbonamy/3d-snow-sim/explore/crossings.js'
import { browserRide } from './serre/browser.js'
import { network, terrain } from './serre/data.js'
import { driver } from './serre/driver.js'
import { teleportOnPiste } from './serre/map.js'

const basic = process.argv.includes('--basic')
const ride = process.argv.includes('--board') ? 'board' : 'skis'
const graph = network()
const folder = '.check/crossings-' + ride + (basic ? '-basic' : '')
const { page, url, read, errors, controls, shot, close } = await browserRide(folder)

// Use the map for each approach and R to repeat the black
// run from exactly the same spot with different keyboard input.
async function cross(id, approach, action = 'coast') {
  const edge = graph.edges.get(id)
  const name = id.split('/')[1]
  const crossing = edge.to
  const exit = crossing.out.find(e => e.piste === edge.piste)
  const from = Math.max(4, edge.length - approach)
  const steer = action === 'follow' && driver(graph, [id, exit.id], from)
  if (action === 'coast' || steer) await teleportOnPiste(page, edge, from)
  else {
    await page.keyboard.press('r')
    await page.clock.fastForward(100)
  }
  let p = await read()
  const leg = p.leg
  assert.equal(p.line, edge.id)
  const [e, n] = crossing.point
  const heading = exit.at(0).bearing
  const runout = steer ? 35 : edge.sign[2] === 'black' ? 50 : 20
  let held = { carve: 'ArrowLeft', brake: 'ArrowDown', tuck: 'ArrowUp' }[action]
  let nearest = Infinity, air = 0, height = 0, takeoff, landing, speed, popped = false
  for (let frame = 0; frame < 360; frame++) {
    if (steer) await controls({ turn: steer(p).turn })
    await page.clock.fastForward(steer ? 85 : 50)
    p = await read()
    assert.equal(p.state, 'riding')
    assert.equal(p.leg, leg)
    assert.equal(p.label, edge.sign[1])
    assert.equal(p.grade, edge.sign[2])
    assert.equal(p.stumble, 0)
    assert.equal(p.flip, 0)
    assert.equal(p.spin, 0)
    const d = (p.x - e) * Math.sin(heading) + (p.s - n) * Math.cos(heading)
    nearest = Math.min(nearest, Math.hypot(p.x - e, p.s - n))
    if (speed == null && d > -22) {
      speed = p.speed * 3.6
      if (action === 'coast') await shot(name + '-approach')
      if (action === 'tuck' || action === 'release') await page.keyboard.down('ArrowUp')
    }
    if (!popped && d >= -1) {
      if (action === 'jump') await page.keyboard.press('Space')
      if (action === 'release') await page.keyboard.up('ArrowUp')
      if (action === 'carve' || action === 'brake') await page.keyboard.down(held)
      popped = true
    }
    if (p.air) {
      assert.equal(landing, undefined, 'unexpected second jump')
      // Start tucking on the way down, after the window for a flip.
      if (action === 'landing' && !held && height >= 1 && p.y - p.snow < 1) {
        held = ride === 'board' ? 'w' : 'ArrowUp'
        await page.keyboard.down(held)
      }
      if (takeoff == null) speed = p.speed * 3.6
      takeoff ??= d
      air = Math.max(air, p.air)
      height = Math.max(height, p.y - p.snow)
      if (p.air >= 0.35 && p.air < 0.4) await shot(name + '-' + action)
    } else if (takeoff != null && landing == null) {
      landing = d
      if (action === 'landing') {
        assert.ok(p.tuck > 0, 'the rider should already be tucked at contact')
        assert.equal(await page.textContent('#jump'), 'Tuck')
      }
      if (held) await page.keyboard.up(held)
    }
    if (d > runout) {
      if (steer) await controls({})
      if (action === 'landing') assert.equal(await page.textContent('#jump'), 'Jump')
      assert.equal(p.line, exit.id)
      assert.equal(p.y, p.snow)
      assert.ok(nearest < 6, 'missed crossing')
      console.log(ride, p.label, action, Math.round(speed) + ' km/h', air.toFixed(2) + ' s in air', height.toFixed(2) + ' m clearance')
      return { air, height, takeoff, landing }
    }
  }
  assert.fail('Failed to ride through ' + name)
}

try {
  await page.setViewportSize({ width: 1250, height: 802 })
  await page.clock.install()
  await page.goto(url + (basic ? '?basic' : ''))
  await page.click('#welcome-map')
  await page.click('[data-ride=' + ride + ']')
  await page.click('#start')
  await page.waitForSelector('body[data-state=riding]')
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 250))
  assert.equal((await cross('hub/lievre-middle', 40)).air, 0)
  assert.ok((await cross('hub/pylones-low', 52)).air > 0.3)
  const traverse = await cross('villeneuve/marteau-chazelay', 80)
  assert.equal(traverse.air, 0)
  const black = 'villeneuve/casse-du-boeuf-middle'
  const downhill = await cross(black, 120)
  assert.ok(downhill.air >= 0.15 && downhill.height > 0.1, 'no airtime on the black piste')
  assert.ok(Math.abs(downhill.takeoff) < 25 && downhill.landing > downhill.takeoff, 'jump outside crossing')
  for (const action of ['tuck', 'brake', 'carve', 'landing']) {
    const flight = await cross(black, 120, action)
    assert.ok(flight.air >= 0.4, action + ' through the lip should still give air')
  }
  const released = await cross(black, 120, 'release')
  assert.ok(released.height > downhill.height, 'releasing a tuck near the crossing should add height')
  const jumped = await cross(black, 120, 'jump')
  assert.ok(jumped.height > downhill.height, 'timed jump should add height')
  if (process.argv.includes('--all')) {
    for (const { steep, traverse, node } of pisteCrossings(graph, terrain.sample)) {
      const flight = await cross(steep.id, 67, 'follow')
      assert.ok(flight.air > 0.15 && flight.landing > flight.takeoff, node.id)
      assert.equal((await cross(traverse.id, 67, 'follow')).air, 0, node.id)
    }
  }
  assert.deepEqual([...errors], [])
} catch (error) {
  await shot('failure')
  throw error
} finally {
  await close()
}

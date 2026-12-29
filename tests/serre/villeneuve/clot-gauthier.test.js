import '../../../src/setup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { start, advance } from '@nbonamy/3d-snow-sim/run.js'
import { openCourse } from '@nbonamy/3d-snow-sim/explore/course.js'
import { cast } from '@nbonamy/3d-snow-sim/explore/crowd.js'
import { photoTargets } from '../../../src/serre/adventure/badges.js'
import { panorama } from '../../../src/serre/projection.js'
import { clotGauthier } from '../../../src/serre/sectors/villeneuve/clot-gauthier.js'
import { network, terrain } from '../data.js'
import { driver } from '../driver.js'

const graph = network()
const course = openCourse(graph, terrain, 'villeneuve/sellettes-high')

// From the real chair exit, take the red and ski either side of the fork.
function descend(branch, ride, { basic = false, tuck = false, limit = Infinity } = {}) {
  const player = start('explore', course, ride)
  const path = ['high', 'platter', 'shoulder', 'bowl', ...branch, 'low', 'foot']
  const steer = driver(graph, path.map(part => 'villeneuve/clot-gauthier-' + part))
  const view = cast(course, 38)
  const shots = []
  for (let frame = 0; frame < 1100; frame++) {
    if (player.line === 'villeneuve/clot-gauthier-low') return shots
    const { turn, brake } = steer(player)
    const east = player.line === clotGauthier.edge
    const command = { turn, brake: brake || (east && player.speed > limit), tuck: tuck && !brake && east }
    const people = view(player, null, basic, false, player.time)
    const skier = people.find(p => p.encounter)
    if (skier) {
      const ahead = (skier.x - player.x) * Math.sin(player.heading) + (skier.s - player.s) * Math.cos(player.heading)
      const spot = graph.locate(skier.x, skier.s)
      assert.equal(spot.edge.id, 'villeneuve/clot-gauthier-east')
      assert.ok(spot.distance < spot.edge.width / 2)
      shots.push({
        ...skier.encounter, ahead, altitude: skier.y, toMerge: spot.edge.length - spot.s,
        time: player.time, speed: player.speed, offset: spot.offset, distance: skier.distance, x: skier.x, s: skier.s,
      })
    }
    for (let tick = 0; tick < 12; tick++) advance(player, command)
  }
  assert.fail('Did not reach the Clot Gauthier merge')
}

test('the approach never outruns the player or exceeds 72 km/h, even through the bend', () => {
  for (const options of [{ tuck: true }, { limit: 15 }, {}]) {
    const shots = descend(['east'], 'skis', options)
    const approach = shots.filter(p => !p.started)
    assert.ok(approach.at(-1).time - approach[0].time > 5)
    // Measure her displacement across the snow, including lateral movement.
    const speeds = []
    for (let i = 1; i < approach.length; i++) {
      const a = approach[i - 1], b = approach[i]
      const speed = Math.hypot(b.x - a.x, b.s - a.s) / (b.time - a.time)
      const cap = Math.min(20, b.speed)
      assert.ok(speed <= cap + 0.1, `her ${(speed * 3.6).toFixed(1)} km/h vs limit ${(cap * 3.6).toFixed(1)}`)
      speeds.push(speed)
    }
    if (options.tuck) {
      assert.ok(approach.some(p => p.speed * 3.6 > 100))
      assert.ok(approach[0].distance - approach.at(-1).distance > 35)
      assert.equal(Math.round(3.6 * Math.max(...speeds)), 72)
    } else if (options.limit) {
      assert.ok(speeds.some(speed => speed > 14 && speed < 16))
    }
    assert.ok(shots.some(p => p.started && p.ahead > 0 && p.powder), 'the impact stays in sight')
  }
})

test('from the map, braking to a stop holds her in view and tucking lets you pass her', () => {
  const player = start('explore', course, 'board')
  const edge = graph.edges.get(clotGauthier.edge)
  const { e, n } = edge.at(100)
  const [u, v] = panorama(e, n, terrain.sample(e, n))
  advance(player, { teleport: course.travel.nearest(u, v, 4000, 3600).teleport })
  assert.equal(player.line, edge.id)
  const steer = driver(graph, [edge.id, edge.to.out[0].id], 100)
  const view = cast(course, 38)
  const stopped = []
  for (let frame = 0; frame < 300; frame++) {
    const skier = view(player, null, true, false, player.time).find(p => p.encounter)
    if (skier && player.speed === 0) stopped.push([skier.x, skier.s])
    if (skier && graph.locate(player.x, player.s).s > graph.locate(skier.x, skier.s).s + 1) {
      assert.ok(stopped.length >= 20, 'at least two full seconds stopped')
      for (const point of stopped) assert.deepEqual(point, stopped[0])
      assert.ok(!skier.encounter.started && player.speed > 25)
      return
    }
    const { turn, brake } = steer(player)
    const holding = frame >= 60 && frame < 120
    for (let tick = 0; tick < 12; tick++) advance(player, { turn, brake: holding || brake, tuck: frame >= 120 && !brake })
  }
  assert.fail('Could not overtake her before the split')
})

test('the skier links turns within sight before her fall on the right branch of Clot Gauthier', () => {
  const { left, right } = clotGauthier.skis
  const settled = Math.max(left.at(-1).t, right.at(-1).t)
  for (const ride of ['skis', 'board']) {
    const shots = descend(['east'], ride, { basic: ride === 'board', limit: 20 })
    const approach = shots.filter(p => !p.started && p.distance < 35 && p.ahead > 0)
    assert.ok(approach.length && approach.at(-1).time - approach[0].time >= 5, 'at least five seconds to follow her up close')
    assert.ok(approach[0].altitude > 2260)
    assert.ok(approach.some(p => p.offset < -3) && approach.some(p => p.offset > 3))
    for (const [i, pose] of approach.entries()) {
      if (i) assert.ok(pose.toMerge < approach[i - 1].toMerge, 'she keeps skiing downhill')
    }
    const split = shots.find(p => p.rightReach > 0.9 && p.leftReach > 0.9)
    assert.ok(split && split.toMerge > 85 && split.toMerge < 115)
    assert.ok(Math.abs(split.altitude - 2175) < 5)
    assert.ok(approach.filter(p => p.tuck >= 0.6).length >= 12, 'a sustained tuck into the roll')
    assert.ok(shots.some(p => p.t > split.t && p.skis && p.powder && p.feetUp > 0.5 && p.ahead > 0 && p.distance <= 35))
    const seated = shots.find(p => p.t >= settled && p.sit === 1 && p.feetUp === 0 && p.ahead > 0)
    assert.ok(seated)
    assert.ok(seated.powder?.trail?.length && seated.powder.scale >= 3, 'a plume follows the slide')
    const [a, b] = seated.skis.paths.map(ski => graph.locate(ski.x, ski.s))
    assert.ok(a.offset < 0 && b.offset > 0)
    assert.ok(a.distance < a.edge.width / 2 && b.distance < b.edge.width / 2)
  }
})

test('the Clot Gauthier photo counts from the split', () => {
  const target = photoTargets['clot-gauthier']
  assert.equal(target.encounter, clotGauthier.edge)
  const split = clotGauthier.frames.find(p => p.rightReach === 1 && p.leftReach === 1)
  assert.equal(target.from, split.t)
})

test('the left gully bypasses the fall', () => {
  assert.equal(descend(['west', 'gully'], 'skis').length, 0)
})

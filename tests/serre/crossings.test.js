import '../../src/setup.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { advance, canPop, start } from '@nbonamy/3d-snow-sim/run.js'
import { openCourse } from '@nbonamy/3d-snow-sim/explore/course.js'
import { pisteCrossings } from '@nbonamy/3d-snow-sim/explore/crossings.js'
import { spans } from '@nbonamy/3d-snow-sim/tour/lifts.js'
import { network, terrain } from './data.js'
import { driver } from './driver.js'

const graph = network()
const course = openCourse(graph, terrain, 'hub/depart')
const shelves = pisteCrossings(graph, terrain.sample)
const crossing = graph.nodes.get('villeneuve/marteau-crossing')
const steep = graph.edges.get('villeneuve/casse-du-boeuf-middle')
const traverse = graph.edges.get('villeneuve/marteau-chazelay')

test('only through crossings with a clear landing are shaped in all four sectors', () => {
  const sectors = shelves.map(p => p.steep.sector)
  assert.deepEqual(new Set(sectors), new Set(Object.keys(graph.catalog.sectors)))
  const nodes = new Set(shelves.map(p => p.node.id))
  assert.equal(nodes.size, shelves.length)
  assert.ok(nodes.has(crossing.id))
  assert.ok(nodes.has('hub/pylones-low'), 'the Orée du Bois tower is uphill of the Lièvre Blanc shelf')
  for (const id of [
    'monetier/clot-crossing', 'chantemerle/myrtilles-saludes', // parallel or similar pitch
    'villeneuve/bez-fork', 'hub/draye-trois-bas', // extra branches
    'hub/ratier', 'chantemerle/luc-briance-5', // station or support
    'hub/pylones-trois-haut', // next junction in the landing
    'villeneuve/casse-merge', 'villeneuve/casse-split',
  ]) {
    assert.ok(graph.nodes.has(id) && !nodes.has(id), id)
  }
  const shared = graph.edges.get('villeneuve/marteau-common')
  for (let d = 0; d < shared.length; d++) {
    const { e, n } = shared.at(d)
    assert.equal(course.height(e, n), terrain.sample(e, n))
  }
})

test('crossings leave the bases of all lift towers and terminals on the original ground', () => {
  for (const lift of course.lifts) {
    for (const { e, n } of spans(lift, course.ground).points) {
      for (const [de, dn] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]]) {
        assert.equal(course.height(e + de, n + dn), terrain.sample(e + de, n + dn), lift.id)
      }
    }
  }
})

test('the cut and fill use one height for skis and terrain, preserving the traverse and the snow mask', () => {
  assert.equal(course.ground, course.height)
  for (const { node, steep, traverse } of shelves) {
    function change(edge, d) {
      const { e, n } = d < 0 ? edge.at(edge.length + d) : node.out.find(next => next.piste === edge.piste).at(d)
      const h = course.height(e, n)
      assert.equal(course.terrain.sample(e, n), h, node.id)
      assert.ok(course.terrain.sample(e, n, true) < 0, node.id)
      return h - terrain.sample(e, n)
    }
    assert.equal(change(steep, -35), 0)
    assert.ok(change(steep, -3) < -0.2, node.id)
    assert.equal(change(steep, 0), 0)
    assert.ok(change(steep, 5) > 0.6, node.id)
    assert.equal(change(steep, 40), 0)
    let prev = change(traverse, -35)
    for (let d = -34; d <= 35; d++) {
      const delta = change(traverse, d)
      assert.ok(Math.abs(delta - prev) < 0.1, node.id + ' at ' + d)
      prev = delta
    }
  }
})

// Drive from the actual start, or coast straight through the last 20 m
// at a chosen entry speed to isolate the shelf. No jump input.
function ski(edge, { speed, limit = Infinity, runout = 65, tuck = false } = {}) {
  const exit = edge.to.out.find(next => next.piste === edge.piste)
  const steer = speed ? null : driver(graph, [edge.id, exit.id])
  const approach = speed ? 20 : edge.length
  const r = start('explore', course, 'skis')
  if (speed) r.speed = speed
  course.place(r, edge, 0, edge.length - approach)
  const flight = { count: 0, air: 0, clearance: 0 }
  while (r.travelled < approach + runout && r.time < 80) {
    const before = r.air
    advance(r, { turn: steer?.(r).turn, brake: r.speed > limit, tuck })
    if (r.air && !before) {
      flight.count++
      flight.takeoff = r.travelled - approach
      flight.speed = r.speed
    }
    if (before && !r.air) {
      flight.landing = r.travelled - approach
      assert.equal(r.line, exit.id)
    }
    flight.air = Math.max(flight.air, r.air)
    flight.clearance = Math.max(flight.clearance, r.y - course.ground(r.x, r.s))
    const at = graph.locate(r.x, r.s)
    assert.ok(at && at.distance < at.edge.width / 2, edge.id)
    assert.equal(r.stumble, 0)
  }
  assert.ok(r.travelled >= approach + runout, edge.id)
  assert.equal(r.line, exit.id)
  assert.equal(r.air, 0)
  assert.equal(r.y, course.terrain.sample(r.x, r.s))
  return flight
}

test('Casse du Bœuf takes off at the downhill edge of Marteau and lands back on the black run', () => {
  assert.equal(steep.to, crossing)
  const flight = ski(steep)
  assert.equal(flight.count, 1)
  assert.ok(flight.speed > 24)
  assert.ok(flight.takeoff > 2 && flight.takeoff < 16)
  assert.ok(flight.air > 0.5 && flight.clearance > 0.65)
  assert.ok(flight.landing > 16 && flight.landing < 60)
})

test('braking down Casse du Bœuf and following Marteau across the hill both keep the skis on snow', () => {
  assert.equal(ski(steep, { limit: 10 }).count, 0)
  assert.equal(ski(traverse).count, 0)
})

test('every shelf gives a fast skier one clean jump, with grounded slow and traversing lines', () => {
  for (const { node, steep, traverse } of shelves) {
    const fast = ski(steep, { speed: 26, runout: 38 })
    assert.equal(fast.count, 1, node.id)
    assert.ok(fast.air > 0.45 && fast.clearance > 0.5, node.id)
    // Straddle the automatic launch speed of 45 km/h (12.5 m/s).
    const cruising = ski(steep, { speed: 13, limit: 13, runout: 38 })
    assert.equal(cruising.count, 1, node.id)
    assert.ok(cruising.air > 0.15, node.id)
    assert.equal(ski(steep, { speed: 18, tuck: true, runout: 38 }).count, 1, node.id)
    assert.equal(ski(steep, { speed: 12, limit: 12, runout: 38 }).count, 0, node.id)
    assert.equal(ski(traverse, { speed: 23, runout: 18 }).count, 0, node.id)
  }
})

test('a held jump can be released on approach, only when aiming across the lip', () => {
  const r = start('explore', course, 'skis')
  r.speed = 16
  course.place(r, steep, 0, steep.length - 24)
  assert.equal(canPop(r), false)
  course.place(r, steep, 0, steep.length - 2)
  assert.equal(canPop(r), true)
  assert.equal(canPop({ ...r, air: 0.1 }), false)
  assert.equal(canPop({ ...r, heading: r.heading + Math.PI }), false)
  course.place(r, traverse, 0, traverse.length - 2)
  assert.equal(canPop(r), false)
})

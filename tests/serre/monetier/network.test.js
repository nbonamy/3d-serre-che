import '../../../src/setup.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { advance, dt, start } from '@nbonamy/3d-snow-sim/run.js'
import { openCourse } from '@nbonamy/3d-snow-sim/explore/course.js'
import { catalog, network, survey, terrain } from '../data.js'
import { driver } from '../driver.js'

const graph = network(['monetier'])
const local = id => id.startsWith('monetier/')
const edges = [...graph.edges.values()].filter(edge => local(edge.id))
const lifts = [...graph.lifts.values()].filter(lift => local(lift.id))
const lift = id => graph.lifts.get('monetier/' + id)
const col = graph.nodes.get('hub/cucumelle')
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])

function reachable(start, allow = () => true) {
  const seen = new Set([start])
  for (const node of seen) {
    for (const path of [...node.out, ...node.lifts]) if (allow(path)) seen.add(path.to)
  }
  return seen
}

test('the Monêtier catalog follows the surveyed runs, including their branches', () => {
  const pistes = Object.keys(catalog.pistes).filter(local)
  assert.equal(pistes.length, 17)
  assert.deepEqual(new Set(edges.map(edge => edge.piste).filter(Boolean)), new Set(Object.keys(graph.pistes).filter(local)))
  assert.equal(lifts.length, 12)
  assert.deepEqual(new Set(lifts.map(l => l.id)), new Set(Object.keys(catalog.lifts).filter(local)))
  for (const id of pistes) {
    const sections = edges.filter(edge => edge.piste === id)
    for (const key of catalog.pistes[id].sources) {
      for (const point of survey.lines[key].points) {
        assert.ok(sections.some(edge => edge.points.some(p => distance(p, point) < 30)), id + ' near ' + point)
      }
    }
  }
  // The catalog line ends at the ridge. The black continues down to Rouge Yret.
  const vent = graph.edges.get('monetier/col-du-vent')
  assert.ok(vent.drop > 175 && vent.length > 630)
  assert.ok(vent.to.out.some(edge => edge.piste === 'monetier/rouge-yret'))
})

test('all junctions are accessible in both directions via the Col de la Cucumelle', () => {
  assert.deepEqual(col.point, [-3154, 2368])
  assert.equal(lift('cucumelle').to, col)
  assert.equal(lift('cucumelle').exit.piste, 'monetier/eychauda')
  const outbound = reachable(col)
  for (const node of graph.nodes.values()) {
    if (!local(node.id)) continue
    assert.ok(outbound.has(node), node.id)
    assert.ok(reachable(node).has(col), node.id)
  }
})

test('blue runs connect the col, Bachas and Pré Chabert without forced red or black descents', () => {
  const easy = edge => edge.segments && (!edge.sign || edge.sign[2] === 'blue')
  const valley = reachable(col, easy)
  for (const id of ['bachas', 'aya', 'ecole', 'chanteloube', 'pre-chabert', 'charmettes']) {
    assert.ok(valley.has(lift(id).from), id)
  }
  const bachas = reachable(lift('bachas').exit.to, easy)
  for (const id of ['cibouit', 'yret', 'eychauda']) assert.ok(bachas.has(lift(id).from), id)
  assert.ok(reachable(lift('eychauda').exit.to, easy).has(lift('cucumelle').from))
  for (const id of ['pre-chabert', 'charmettes', 'ecole', 'chanteloube']) {
    const school = reachable(lift(id).exit.to, easy)
    assert.ok(school.has(lift(id).from), id + ' cannot repeat')
    assert.ok(school.has(lift('bachas').from), id + ' cannot reach Bachas')
  }
})

test('traverses stay within two metres of their low point and bypass unrelated queues', () => {
  for (const edge of edges) {
    assert.ok(edge.drop > 0 || (!edge.piste && edge.length < 85 && edge.drop > -2), edge.id)
    let low = edge.top
    for (let d = 0; d < edge.length; d += 2) {
      const { e, n } = edge.at(d)
      const height = terrain.sample(e, n)
      low = Math.min(low, height)
      assert.ok(height - low < 2, edge.id + ' climbs at ' + d + ' m')
      const queue = graph.boarding(e, n)
      assert.ok(!queue || queue.from === edge.from || queue.from === edge.to, edge.id + ' at ' + queue?.id)
    }
  }
})

test('each lift has a clear pen and a downhill departure for both rides', () => {
  for (const ride of lifts) {
    assert.ok(ride.from.in.length && ride.rise > 0, ride.id)
    assert.equal(graph.boarding(...ride.points[0])?.id, ride.id)
    const course = openCourse(graph, terrain, ride.exit.id)
    for (const approach of ride.from.in) {
      const { e, n } = approach.at(approach.length - 10)
      assert.equal(graph.boarding(e, n)?.id, ride.id, approach.id)
      assert.equal(course.boarding({ x: e, s: n }, ride.number), ride.exit, approach.id)
    }
    for (const type of ['skis', 'board']) {
      const rider = start('race', course, type)
      const label = ride.id + ' on ' + type
      for (let i = 0; i < 2.5 / dt; i++) {
        advance(rider, {})
        const snow = graph.locate(rider.x, rider.s)
        assert.ok(snow && snow.distance < snow.edge.width / 2 && !rider.air, label)
        assert.ok(!graph.boarding(rider.x, rider.s), label)
      }
      assert.ok(rider.y < ride.to.height && rider.travelled > 15, label)
    }
  }
})

test('a skier can take the high forks, the Cucumelle hairpin and the Bachas exits', () => {
  for (const route of [
    ['yret-crest', 'yret-high'],
    ['yret-crest', 'col-du-vent'],
    ['pas-depart', 'noire-cibouit'],
    ['pas-depart', 'pas-crest', 'cibouit-high'],
    ['pas-depart', 'pas-crest', 'pas-high'],
    ['eychauda-exit', 'eychauda-saddle', 'chambran'],
    ['eychauda-exit', 'eychauda-saddle', 'eychauda-high'],
    ['eychauda-col'],
    ['bachas-exit', 'bachas-west', 'bachas-crossing'],
    ['bachas-exit', 'bachas-west', 'clot-high'],
    ['bachas-exit', 'corvaria-high'],
    ['bachas-exit', 'rochamout-high'],
  ]) {
    const ids = route.map(id => 'monetier/' + id)
    const skier = start('race', openCourse(graph, terrain, ids[0]), 'skis')
    const steer = driver(graph, ids)
    for (let frame = 0; frame < 16 / dt && skier.travelled < 120; frame++) {
      const { turn, brake } = steer(skier)
      advance(skier, { turn, brake })
      const hit = graph.locate(skier.x, skier.s)
      assert.ok(hit && hit.distance < hit.edge.width / 2, ids.at(-1))
    }
    assert.ok(skier.travelled >= 120, ids.at(-1))
    assert.equal(skier.line, ids.at(-1))
  }
})

test('structures and place markers stay clear of skiers', () => {
  for (const ride of lifts) {
    for (const [i, point] of ride.points.entries()) {
      const stop = i === 0 || i === ride.points.length - 1
      const clearance = stop && ride.type === 'chair_lift' ? 10 : 4
      const hit = graph.locate(...point)
      assert.ok(!hit || hit.distance >= clearance, ride.id + ' near ' + hit?.edge.id)
    }
  }
  assert.ok(graph.landmarks.length && graph.villages.length)
  for (const site of graph.landmarks) {
    assert.ok(!graph.locate(...site.at) && !graph.boarding(...site.at), site.name)
  }
})

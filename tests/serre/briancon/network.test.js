import '../../../src/setup.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { advance, dt, start } from '@nbonamy/3d-snow-sim/run.js'
import { openCourse } from '@nbonamy/3d-snow-sim/explore/course.js'
import { catalog, network, sector, survey, terrain } from '../data.js'

const graph = network(['briancon'])
const local = id => id.startsWith('briancon/')
const edges = [...graph.edges.values()].filter(edge => local(edge.id))
const lifts = [...graph.lifts.values()].filter(lift => local(lift.id))
const lift = id => graph.lifts.get('briancon/' + id)
const col = graph.nodes.get('hub/prorel')
const ski = edge => start('explore', openCourse(graph, terrain, edge.id), 'skis')

function reachable(from, skiOnly = false) {
  const seen = new Set([from])
  for (const node of seen) {
    for (const edge of node.out) seen.add(edge.to)
    if (!skiOnly) for (const ride of node.lifts) seen.add(ride.to)
  }
  return seen
}

test('every catalogued piste follows a continuous chain of surveyed sections', () => {
  const pistes = Object.keys(graph.pistes).filter(local)
  assert.deepEqual(new Set(edges.map(e => e.piste).filter(Boolean)), new Set(pistes))
  for (const id of pistes) {
    const sections = edges.filter(e => e.piste === id)
    const points = graph.pistes[id].sources.flatMap(key => survey.lines[key].points)
    const used = new Set(sections.flatMap(e => e.points.map(String)))
    assert.ok(points.filter(p => used.has(String(p))).length > points.length / 2, id)
    const heads = sections.filter(e => !e.from.in.some(prev => prev.piste === id))
    assert.equal(heads.length, 1, id)
    let current = heads[0]
    for (let i = 0; i < sections.length; i++) {
      assert.ok(current, id)
      current = current.to.out.find(next => next.piste === id)
    }
    assert.equal(current?.id, undefined, id)
  }
})

test('Serre Pelat has both printed runs back to Chemin and a way across to Chemin de Ronde', () => {
  const pelat = lift('serre-pelat')
  assert.equal(pelat.type, 'platter')
  assert.ok(pelat.rise > 285 && pelat.rise < 300)
  assert.deepEqual(pelat.exit.sign, [0, 'Dame des Neiges', 'blue'])
  const choices = pelat.to.out.map(e => (e.sign ?? e.to.out[0].sign)[1])
  assert.deepEqual(choices.sort(), ['Chemin de Ronde', 'Club', 'Dame des Neiges'])
  for (const e of pelat.to.out.filter(e => e.piste)) {
    assert.ok(e.to.out.some(next => next.piste === 'briancon/chemin'))
    assert.ok(reachable(e.to, true).has(pelat.from))
    assert.ok(reachable(e.to, true).has(lift('prorel-1').from))
  }
})

test('the col reaches Briançon on skis and every route can get back', () => {
  assert.deepEqual(col.point, [1927, -791])
  assert.equal(lift('rocher-blanc').to.id, col.id)
  assert.ok(reachable(col, true).has(lift('prorel-1').from))
  const fromCol = reachable(col)
  for (const node of graph.nodes.values()) {
    if (!local(node.id)) continue
    assert.ok(fromCol.has(node), node.id)
    assert.ok(reachable(node).has(col), node.id)
  }
})

test('Pra Long links both gondola stages and both learner tows on snow', () => {
  const mid = lift('prorel-1').to
  const next = lift('prorel-2')
  const pitchounets = lift('pitchounets')
  const tow = lift('pra-long')
  assert.notEqual(mid.id, next.from.id)
  const apron = reachable(mid, true)
  for (const ride of [next, pitchounets, tow]) assert.ok(apron.has(ride.from), ride.id)
  assert.ok(reachable(tow.exit.to, true).has(pitchounets.from))
  assert.ok(reachable(pitchounets.exit.to, true).has(next.from))
  assert.ok(reachable(next.exit.to, true).has(lift('rocher-blanc').from))
})

test('coasting out of Prorel 1 brings the skier to a separate Prorel 2 boarding action', () => {
  const first = lift('prorel-1')
  const next = lift('prorel-2')
  const skier = ski(first.exit)
  assert.ok(!graph.boarding(skier.x, skier.s))
  for (let i = 0; i < 5 / dt; i++) advance(skier, {})
  assert.equal(skier.exit, first.exit.id)
  assert.equal(graph.boarding(skier.x, skier.s)?.id, next.id)
  advance(skier, { lift: next.number })
  assert.equal(skier.exit, next.exit.id)
  assert.deepEqual([skier.x, skier.s], next.to.point)
})

test('ski lines descend on the shared terrain and bypass unrelated loading pens', () => {
  for (const edge of edges) {
    assert.ok(edge.drop > 0, edge.id)
    let low = edge.top
    for (let d = 0; d < edge.length; d += 4) {
      const { e, n } = edge.at(d)
      const height = terrain.sample(e, n)
      low = Math.min(low, height)
      assert.ok(height - low < 1, edge.id + ' climbs near ' + d + ' m')
      const nearby = graph.boarding(e, n)
      if (nearby) assert.equal(nearby.from.id, edge.to.id, edge.id + ' crosses ' + nearby.id)
    }
  }
})

test('every final approach coasts to a stop at the right lift', () => {
  assert.deepEqual(new Set(lifts.map(l => l.id)), new Set(Object.keys(catalog.lifts).filter(local)))
  for (const ride of lifts) {
    assert.equal(graph.boarding(...ride.points[0])?.id, ride.id, ride.id)
    assert.ok(ride.from.in.length, ride.id)
    for (const entry of ride.from.in) {
      const skier = ski(entry)
      for (let i = 0; i < 12 / dt; i++) advance(skier, {})
      assert.equal(graph.boarding(skier.x, skier.s)?.id, ride.id, entry.id)
      assert.ok(skier.speed < 0.5, entry.id)
      advance(skier, { lift: ride.number })
      assert.equal(skier.exit, ride.exit.id, ride.id)
    }
  }
})

test('every lift launches downhill with room to steer clear of the terminal', () => {
  for (const ride of lifts) {
    const skier = ski(ride.exit)
    const [east, north] = ride.points.at(-1)
    for (let i = 0; i < 2 / dt; i++) {
      advance(skier, {})
      const snow = graph.locate(skier.x, skier.s)
      assert.ok(snow && snow.distance <= snow.edge.width / 2, ride.id)
      assert.ok(Math.hypot(skier.x - east, skier.s - north) > 10, ride.id)
      assert.ok(!graph.boarding(skier.x, skier.s), ride.id)
    }
    assert.ok(skier.y < ride.to.height && skier.speed > 0, ride.id)
  }
})

test('landmarks and town buildings stand clear of groomed snow and loading areas', () => {
  const { landmarks, villages } = sector('briancon')
  assert.ok(landmarks.length && villages.length)
  for (const site of landmarks) {
    assert.ok(!graph.locate(...site.at), site.name)
    assert.ok(!graph.boarding(...site.at), site.name)
  }
  for (const [east, north, radius] of villages) {
    for (const edge of edges) {
      for (let d = 0; d < edge.length; d += 4) {
        const { e, n } = edge.at(d)
        assert.ok(Math.hypot(e - east, n - north) > radius + edge.width / 2 + 15, edge.id)
      }
    }
  }
})

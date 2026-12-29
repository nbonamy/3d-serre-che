import '../../../src/setup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, dt, start } from '@nbonamy/3d-snow-sim/run.js'
import { openCourse } from '@nbonamy/3d-snow-sim/explore/course.js'
import { catalog, network, survey, terrain } from '../data.js'

const graph = network(['villeneuve'])
const course = openCourse(graph, terrain, 'hub/depart')
const local = id => id.startsWith('villeneuve/')
const pistes = [...graph.edges.values()].filter(edge => edge.piste && local(edge.piste))
const lifts = [...graph.lifts.values()].filter(lift => local(lift.id))
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])

function reachable(start, { reverse = false, accept = () => true } = {}) {
  const seen = new Set([graph.nodes.get(start)])
  for (const node of seen) {
    const paths = reverse ? [...node.in, ...node.arrivals] : [...node.out, ...node.lifts]
    for (const path of paths) if (accept(path)) seen.add(reverse ? path.from : path.to)
  }
  return seen
}

test('the sector and foundation together cover the Villeneuve catalog exactly once per lift', () => {
  const runs = new Set(pistes.map(edge => edge.piste).filter(id => catalog.pistes[id]))
  assert.equal(runs.size, 30)
  assert.deepEqual(runs, new Set(Object.keys(catalog.pistes).filter(local)))
  assert.equal(lifts.length, 21)
  assert.deepEqual(new Set(lifts.map(lift => lift.id)), new Set(Object.keys(catalog.lifts).filter(local)))
  assert.equal(graph.lifts.get('villeneuve/foret').exit.id, 'hub/return')
  assert.deepEqual(new Set(pistes.map(e => e.piste)), new Set(Object.keys(graph.pistes).filter(local)))
})

test('every local junction can be reached from the summit and can return', () => {
  const outbound = reachable('hub/summit')
  const inbound = reachable('hub/summit', { reverse: true })
  for (const node of graph.nodes.values()) {
    if (!local(node.id) && node.id !== 'hub/cucumelle') continue
    assert.ok(outbound.has(node), 'No approach to ' + node.id)
    assert.ok(inbound.has(node), 'Stranded at ' + node.id)
  }
})

test('Vallons connects the two sectors through the same col, with no compulsory black run', () => {
  const col = graph.nodes.get('hub/cucumelle')
  assert.deepEqual(col.point, [-3154, 2368])
  const vallons = graph.lifts.get('villeneuve/vallons')
  assert.equal(vallons.to.id, col.id)
  assert.equal(vallons.exit.piste, 'villeneuve/cucumelle')
  const accept = edge => edge.sign?.[2] !== 'black'
  assert.ok(reachable('hub/summit', { accept }).has(col))
  assert.ok(reachable(col.id, { accept }).has(graph.nodes.get('hub/foret-base')))
})

test('the lift transfers across Aravet, Forêt and the col are skiable in both directions', () => {
  const ski = edge => Boolean(edge.segments)
  const easy = edge => ski(edge) && !['red', 'black'].includes(edge.sign?.[2])
  const cote = graph.lifts.get('villeneuve/cote-chevalier')
  const vallons = graph.lifts.get('villeneuve/vallons')
  const foret = graph.lifts.get('villeneuve/foret')
  const aravet = graph.lifts.get('villeneuve/aravet')
  assert.ok(reachable(aravet.to.id, { accept: easy }).has(foret.from))
  assert.ok(reachable(foret.to.id, { accept: easy }).has(graph.nodes.get('hub/fangeas')))
  assert.ok(reachable('hub/fangeas', { accept: easy }).has(vallons.from))
  assert.ok(reachable('hub/genepi', { accept: easy }).has(vallons.from))
  assert.ok(reachable(vallons.to.id, { accept: ski }).has(cote.from))
  assert.ok(reachable(cote.to.id, { accept: easy }).has(foret.to))
})

test('Forêt feeds both arms and Marteau runs through Aravet to the snow front', () => {
  const on = (start, piste, end) => {
    const accept = edge => edge.piste === 'villeneuve/' + piste
    assert.ok(reachable(start, { accept }).has(graph.nodes.get(end)), start + ' → ' + end)
  }
  on('hub/oree', 'foret', 'hub/foret-link')
  on('hub/alpage', 'foret', graph.lifts.get('villeneuve/alpage').from.id)
  on(graph.lifts.get('villeneuve/casse-du-boeuf').to.id, 'marteau', 'hub/aravet')
  on('hub/aravet', 'marteau', graph.lifts.get('villeneuve/mickey').to.id)
  on('hub/lievre', 'route-aravet', 'hub/chene-aravet')
  on('hub/chene-aravet', 'route-aravet', graph.lifts.get('villeneuve/aravet').from.id)
})

test('each boarding area and exit is reachable at its surveyed station', () => {
  for (const lift of lifts) {
    const { id, from, to, points, exit } = lift
    assert.ok(from.in.length, id)
    assert.equal(graph.boarding(...from.point)?.id, id)
    assert.ok(distance(from.point, points[0]) <= 26, id)
    assert.ok(distance(to.point, points.at(-1)) <= 48, id)
    assert.ok(lift.rise > 0, id)
    assert.equal(exit.from.id, to.id)
    const launch = exit.at(22)
    assert.ok(terrain.sample(launch.e, launch.n) <= to.height + 0.5, id)
    assert.ok(!graph.boarding(...to.point), id)
    for (const approach of from.in) {
      const { e, n } = approach.at(approach.length - 8)
      const departure = course.boarding({ x: e, s: n, air: 0 }, lift.number)
      assert.equal(departure?.id, exit.id, approach.id)
    }
  }
})

test('ski lines clear terminal buildings and lift towers', () => {
  for (const { id, points } of lifts) {
    for (const [i, point] of points.entries()) {
      const nearest = graph.locate(...point)
      const terminal = i === 0 || i === points.length - 1
      assert.ok(!nearest || nearest.distance >= (terminal ? 10 : 4), id + ' at support ' + i)
    }
  }
})

test('all lift arrivals give the skier a clear downhill start', () => {
  for (const { id, to, exit } of lifts) {
    const skier = start('explore', course, 'skis')
    course.place(skier, exit)
    for (let i = 0; i < 2 / dt; i++) advance(skier, {})
    assert.equal(skier.line, exit.id, id)
    assert.ok(skier.travelled > 16 && skier.y < to.height, id)
  }
})

test('every named piste follows its surveyed alignment', () => {
  for (const [id, { sources }] of Object.entries(graph.pistes)) {
    if (!local(id)) continue
    const surveyed = sources.flatMap(key => survey.lines[key].points)
    const used = new Set(pistes.filter(edge => edge.piste === id).flatMap(edge => edge.points.map(String)))
    const exact = surveyed.filter(point => used.has(String(point)))
    assert.ok(exact.length >= surveyed.length * 2 / 3, id)
  }
})

test('pistes descend with bounded local rise, including the uphill traverse on ENSA', () => {
  for (const edge of graph.edges.values()) {
    if (!local(edge.id)) continue
    if (edge.piste) assert.ok(edge.drop > 0, edge.id)
    let low = edge.top
    for (let d = 1; d <= Math.ceil(edge.length); d++) {
      const { e, n } = edge.at(d)
      const height = terrain.sample(e, n)
      low = Math.min(low, height)
      // The short rise on the ENSA ridge is part of the surveyed trail.
      const ridge = edge.id === 'villeneuve/ensa' && d >= 60 && d < 180
      assert.ok(height - low < (ridge ? 3.4 : edge.piste ? 2 : 3), edge.id + ' at ' + d + ' m')
    }
  }
})

test('landmarks and village centres stay clear of pistes and lift terminals', () => {
  assert.ok(graph.landmarks.length && graph.villages.length)
  for (const { name, at } of graph.landmarks) {
    assert.equal(graph.locate(...at), null, name)
    for (const { from, to } of lifts) {
      assert.ok(distance(at, from.point) > 30 && distance(at, to.point) > 30, name)
    }
  }
  for (const [e, n, radius] of graph.villages) {
    assert.equal(graph.locate(e, n), null)
    for (const { from, to } of lifts) {
      assert.ok(distance([e, n], from.point) > radius + 30 && distance([e, n], to.point) > radius + 30)
    }
  }
})

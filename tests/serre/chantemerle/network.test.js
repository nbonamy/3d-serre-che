import '../../../src/setup.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { advance, dt, start } from '@nbonamy/3d-snow-sim/run.js'
import { openCourse } from '@nbonamy/3d-snow-sim/explore/course.js'
import { catalog, network, survey, terrain } from '../data.js'

const graph = network(['chantemerle'])
const local = id => id.startsWith('chantemerle/')
const edges = [...graph.edges.values()]
const lifts = [...graph.lifts.values()].filter(l => local(l.id))
const piste = name => edges.filter(e => e.piste === 'chantemerle/' + name)

function reachable(start, links = n => n.out) {
  const seen = new Set([start])
  for (const n of seen) for (const edge of links(n)) seen.add(edge.to)
  return seen
}

test('the 22 pistes include the shared spine and follow the surveyed runs to their ends', () => {
  const ids = Object.keys(catalog.pistes).filter(local)
  assert.equal(ids.length, 22)
  for (const id of ids) {
    const runs = edges.filter(e => e.piste === id)
    assert.ok(runs.length, id)
    let surveyed = 0
    for (const key of catalog.pistes[id].sources) {
      const { points } = survey.lines[key]
      for (const [i, [e, n]] of points.entries()) {
        assert.ok(graph.locate(e, n), id + ' at ' + key + '[' + i + ']')
        if (i) surveyed += Math.hypot(e - points[i - 1][0], n - points[i - 1][1])
      }
    }
    // Shared sections and the last few metres inside lift buildings count only once.
    const length = runs.reduce((sum, e) => sum + e.length, 0)
    if (surveyed) assert.ok(length > surveyed * 0.9 && length < surveyed * 1.12, id)
  }
})

test('both sides of Prorel and the Villeneuve links work from the summit alone', () => {
  const summit = graph.nodes.get('hub/summit')
  const prorel = graph.lifts.get('chantemerle/prorel')
  const cable = graph.lifts.get('chantemerle/serre-chevalier')
  const downhill = reachable(summit)
  assert.ok(downhill.has(prorel.from))
  assert.equal(prorel.to.id, 'hub/prorel')
  assert.ok(reachable(prorel.to).has(cable.from))
  for (const id of ['hub/fangeas', 'hub/chene-aravet', 'hub/foret-base']) {
    assert.ok(downhill.has(graph.nodes.get(id)), id)
  }
  assert.ok(reachable(graph.nodes.get('hub/foret-top')).has(cable.from))
  const all = reachable(summit, n => [...n.out, ...n.lifts])
  const back = new Set([summit])
  for (const n of back) for (const way of [...n.in, ...n.arrivals]) back.add(way.from)
  for (const n of graph.nodes.values()) {
    if (local(n.id)) assert.ok(all.has(n) && back.has(n), n.id)
  }
})

test('Trois Croix crosses Draye and Pylônes twice each at selectable junctions', () => {
  for (const name of ['draye', 'pylones']) {
    for (const side of ['haut', 'bas']) {
      const n = graph.nodes.get('hub/' + name + '-trois-' + side)
      for (const branch of [name, 'trois-croix']) {
        const id = 'chantemerle/' + branch
        assert.ok(n.in.some(e => e.piste === id) && n.out.some(e => e.piste === id), n.id)
      }
    }
  }
})

test('Luc Alphand follows the entire black line beside the green Briance return', () => {
  const luc = piste('luc-alphand').sort((a, b) => b.top - a.top)
  const [first, ...rest] = luc
  let node = first.to
  const trace = [...first.points]
  for (const e of rest) {
    assert.equal(e.from.id, node.id)
    trace.push(...e.points.slice(1))
    node = e.to
  }
  assert.deepEqual(trace, survey.lines['5878e4d'].points)
  const green = reachable(graph.nodes.get('hub/briance'), n => n.out.filter(e => e.piste === 'chantemerle/briance'))
  assert.ok(green.has(node))
  assert.equal(luc.filter(e => green.has(e.from)).length, 6)
  assert.deepEqual(node.out.flatMap(e => e.to.lifts.map(l => l.name)).sort(), ['Blétonet', 'Ratier'])
})

test('the reconstructed Mur descends to Combes and the traverses avoid hidden climbs', () => {
  const [mur] = piste('mur-chevalier')
  assert.equal(mur.from.id, 'hub/summit')
  assert.ok(mur.to.out.some(e => e.piste === 'chantemerle/combes'))
  assert.ok(mur.drop / mur.length > 0.4)
  for (const edge of edges.filter(e => local(e.id))) {
    if (edge.piste) assert.ok(edge.drop > 0, edge.id)
    else assert.ok(edge.length < 200, edge.id)
    let low = edge.top
    const allowance = edge === mur ? 0 : edge.piste ? 3 : 5
    for (let s = 4; s < edge.length + 4; s += 4) {
      const { e, n } = edge.at(s)
      const height = terrain.sample(e, n)
      assert.ok(height <= low + allowance, edge.id + ' at ' + s)
      low = Math.min(low, height)
    }
  }
})

test('all 16 lift pens select the right lift and give three seconds of clear departure', () => {
  const course = openCourse(graph, terrain, 'hub/depart')
  const stations = [...graph.lifts.values()].flatMap(({ type, points }) => {
    const radius = ['chair_lift', 'gondola', 'cable_car'].includes(type) ? 10 : 4
    return [points[0], points.at(-1)].map(([e, n]) => ({ e, n, radius }))
  })
  assert.equal(lifts.length, 16)
  assert.equal(graph.lifts.get('chantemerle/ratier').exit.to.id, 'hub/cable')
  for (const lift of lifts) {
    // Coast into the pen from every incoming line, including the paired drag lifts.
    const [r] = lift.from.in.map(approach => {
      const { e, n } = approach.at(approach.length - 16)
      const [x, s] = lift.from.point
      const heading = Math.atan2(x - e, s - n)
      const skier = start('explore', course, 'skis')
      Object.assign(skier, { x: e, s: n, y: terrain.sample(e, n), vy: 0, heading, board: heading, line: approach.id })
      for (let i = 0; i < 4 / dt; i++) advance(skier, {})
      assert.equal(graph.boarding(skier.x, skier.s)?.id, lift.id, approach.id)
      assert.ok(skier.speed < 0.2 && !skier.air, approach.id)
      return skier
    })
    const before = r.travelled
    advance(r, { lift: lift.number })
    assert.equal(r.exit, lift.exit.id)
    assert.equal(graph.boarding(r.x, r.s), null)
    for (let i = 0; i < 3 / dt; i++) {
      advance(r, {})
      const here = graph.locate(r.x, r.s, r.line, r.heading)
      assert.equal(here?.edge.id, lift.exit.id, lift.id)
      assert.ok(here.distance < lift.exit.width / 2, lift.id)
      assert.ok(stations.every(t => Math.hypot(r.x - t.e, r.s - t.n) > t.radius), lift.id)
    }
    assert.ok(r.travelled - before > 22 && r.y < lift.to.height, lift.id)
  }
})

test('place markers and chalet clusters stay clear of skiing and boarding areas', () => {
  const villages = graph.villages.map(([e, n, radius]) => ({ name: 'Chalets', at: [e, n], radius }))
  assert.ok(graph.landmarks.length && villages.length)
  for (const { name, at, radius = 0 } of [...graph.landmarks, ...villages]) {
    assert.equal(graph.locate(...at), null, name)
    for (const lift of lifts) {
      assert.ok(lift.points.every(([e, n]) => Math.hypot(e - at[0], n - at[1]) > radius + 16), name)
    }
  }
})

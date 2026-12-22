import assert from 'node:assert/strict'
import test from 'node:test'
import { foundation, network, survey, terrain } from './serre/data.js'

const graph = network([])
test('both lines at the Draye junction share one point and the same measured snow', () => {
  const { out, point } = graph.nodes.get('hub/fork')
  assert.deepEqual(point, survey.lines.d31074c.points[10])
  assert.deepEqual(out.map(e => e.piste), ['villeneuve/foret', 'chantemerle/draye'])
  for (const edge of out) {
    assert.equal(edge.points[0], point)
    assert.equal(edge.top, terrain.sample(...point))
    assert.ok(edge.drop > 35)
    const p = edge.at(65)
    const here = graph.locate(p.e, p.n, 'hub/approach', p.bearing)
    assert.equal(here.edge, edge)
    assert.ok(here.distance < 0.001)
  }
})
test('the two real lifts have continuous approaches, safe exits and an onward descent', () => {
  for (const lift of graph.lifts.values()) {
    assert.ok(lift.rise > 400)
    assert.equal(lift.exit.from, lift.to)
    assert.ok(lift.exit.drop > 0)
    assert.ok(lift.from.in.length)
    assert.ok(lift.to.out.length)
    assert.equal(graph.boarding(...lift.from.point), lift)
    assert.equal(graph.boarding(...lift.to.point), null)
  }
  assert.equal(graph.lifts.size, 2)
  assert.equal(graph.boarding(0, 900), null)
})
test('the graph rejects ownership conflicts, unknown survey slices, missing links and distant lift pads', () => {
  const broken = (fn) => {
    const hub = structuredClone(foundation)
    fn(hub)
    return () => network([], { hub })
  }
  assert.throws(broken(h => h.edges.push(h.edges[0])), /duplicate/)
  assert.throws(broken(h => h.edges[0].from = 'hub/no-such-place'), /unknown node/)
  assert.throws(broken(h => h.edges[0].piste = 'hub/fiction'), /unknown piste/)
  assert.throws(broken(h => h.edges[1].path = [['c96e90a', 1, 999]]), /survey/)
  assert.throws(broken(h => h.lifts[0].from = 'hub/cable'), /boarding/)
  assert.throws(broken(h => h.lifts[0].exit = 'hub/depart'), /exit/)
  assert.throws(() => network([], { briancon: { nodes: { 'hub/bad': [0, 0] }, edges: [], lifts: [] } }), /owner/)
})

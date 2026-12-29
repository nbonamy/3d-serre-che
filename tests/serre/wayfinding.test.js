import '../../src/setup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { network, terrain } from './data.js'
import { boards, nets } from '@nbonamy/3d-snow-sim/explore/wayfinding.js'
import { labels } from '@nbonamy/3d-snow-sim/explore/scenery.js'

const g = network()
const signs = boards(g, terrain.sample)
const at = id => signs.find(b => b.edge.id === id)

test('physical signs show the three arms at Draye and the restaurant spur on Fangeas', () => {
  const values = id => at(id).blades.map(b => [b.name, b.arrow, b.colour])
  assert.deepEqual(values('hub/approach'), [
    ['Forêt','↖','blue'], ['Draye','↑','red'], ['Eftanis','↗','blue'],
  ])
  assert.deepEqual(values('hub/draye-east'), [['Pylônes','↖','black'], ['Draye','↗','red']])
  assert.deepEqual(values('villeneuve/fangeas-low'), [
    ['Fangeas','↖','blue'], ['L’Échaillon · Restaurant','↗',null],
  ])
})

test('the directional signs stay outside ski lines, away from one another and within the sign texture', () => {
  const atlas = new Set()
  labels(g, (name,colour,icon,key) => atlas.add(key))
  assert.ok(atlas.size + 2 <= 400)
  for (const [i, sign] of signs.entries()) {
    const {e,n,edge,blades} = sign
    const here = g.locate(e,n)
    assert.ok(!here || here.distance >= here.edge.width / 2 + 2,edge.id)
    assert.ok(blades.every(b => atlas.has(b.key)),edge.id)
    for (const other of signs.slice(0,i)) {
      assert.ok(Math.hypot(e-other.e,n-other.n) > 8,edge.id)
    }
  }
})

test('safety mesh follows the exposed shoulder without closing a piste at a bend', () => {
  const spans = nets(g, terrain.sample)
  assert.ok(spans.length > 10)
  for (const line of spans) for (const [e,h,n] of line) {
    const here = g.locate(e,n)
    assert.ok(!here || here.distance >= here.edge.width / 2)
    assert.equal(h, terrain.sample(e,n))
  }
})

import '../../src/setup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { network, terrain } from './data.js'
import { labels } from '@nbonamy/3d-snow-sim/explore/scenery.js'
import { loadingSigns, liftPaths } from '@nbonamy/3d-snow-sim/explore/lift-signs.js'

const g = network()

test('boarding signs distinguish parallel lift types and never use a piste texture', () => {
  const keys = new Map()
  labels(g, (name, colour, icon, key = name) => keys.set(key, [name, icon]))
  for (const lift of g.lifts.values()) {
    assert.deepEqual(keys.get('lift/' + lift.id), [lift.name, lift.type])
    assert.ok(liftPaths[lift.type], lift.type)
    if (g.pistes[lift.id]) assert.equal(keys.get(lift.id)[1], 'round')
  }
  const signs = Array.from(g.lifts.values(), lift => liftPaths[lift.type])
  assert.equal(new Set(signs).size, 7)
})

test('all lift signposts stay clear of centre lines and ski-through crossings at loading pens', () => {
  const signs = loadingSigns(g, terrain.sample)
  assert.equal(signs.length, g.lifts.size)
  for (const [i, { lift, e, n, h, face }] of signs.entries()) {
    assert.ok(Math.hypot(e - lift.from.point[0], n - lift.from.point[1]) <= 15, lift.id)
    assert.equal(h, terrain.sample(e, n))
    assert.ok(g.locate(e, n).distance >= 5, lift.id)
    for (const side of [-2.6, 2.6]) {
      const along = g.locate(e + side * Math.cos(face), n - side * Math.sin(face))
      assert.ok(!along || along.distance > 2.3, lift.id)
    }
    for (const other of signs.slice(0, i)) assert.ok(Math.hypot(e - other.e, n - other.n) > 6, lift.id)
    for (const site of g.sites) {
      const gallery = ['prorel-mid', 'prorel-base'].includes(site.model) && lift.id.startsWith('briancon/prorel-')
      assert.ok(Math.hypot(e - site.at[0], n - site.at[1]) >= (gallery ? 13 : site.clearance ?? 12), lift.id)
    }
  }
})

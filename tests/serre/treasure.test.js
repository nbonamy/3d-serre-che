import test from 'node:test'
import assert from 'node:assert/strict'
import { network, terrain } from './data.js'
import { treasures } from '../../src/serre/adventure/trail.js'

const g = network()
const trail = treasures(g)
test('every sector has 25 reachable stars, two jumps and one clearing just off the piste', () => {
  const ids = new Set()
  for (const sector of Object.keys(g.catalog.sectors)) {
    const local = trail.all.filter(p => p.sector === sector)
    assert.equal(local.filter(p => !p.secret).length, 25, sector)
    assert.equal(local.filter(p => p.jump).length, 2, sector)
    assert.equal(local.filter(p => p.secret).length, 1, sector)
    for (const p of local) {
      assert(!ids.has(p.id))
      ids.add(p.id)
      const { x, s, edge, offset, metre, id } = p
      assert(edge.sign && metre > 12 && metre < edge.length - 12, id)
      assert.equal(edge.sector, sector)
      assert(terrain.sample(x, s) > 1100)
      const near = g.locate(x, s)
      if (p.secret) {
        assert(near.distance >= near.edge.width / 2 + 8, id)
        assert(Math.abs(offset) <= edge.width / 2 + 10)
      } else {
        assert(Math.abs(offset) <= edge.width / 2 - 2, id)
        assert(near.distance <= near.edge.width / 2, id)
      }
      assert(!g.boarding(x, s), id)
      for (const site of g.sites) assert(Math.hypot(site.at[0]-x, site.at[1]-s) > (site.clearance ?? 12) + 2, id + ' by ' + site.name)
      for (const q of trail.all) if (q !== p) assert(Math.hypot(q.x-x,q.s-s) > 55, id + ' near ' + q.id)
    }
  }
  assert.equal(ids.size, 104)
})

test('crossing a cell boundary never hides a star inside the draw radius', () => {
  for (const p of trail.all) {
    for (const dx of [-95, 0, 95]) for (const ds of [-95, 0, 95]) {
      const nearby = trail.near(p.x+dx, p.s+ds)
      assert(nearby.includes(p))
      assert(nearby.filter(q => !q.secret && Math.hypot(p.x+dx-q.x, p.s+ds-q.s) <= 95).length <= 4)
    }
  }
})

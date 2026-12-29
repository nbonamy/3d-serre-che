import '../../src/setup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { network, terrain } from './data.js'
import { start, advance } from '@nbonamy/3d-snow-sim/run.js'
import { openCourse } from '@nbonamy/3d-snow-sim/explore/course.js'
import { passport } from '@nbonamy/3d-snow-sim/explore/adventure/passport.js'
import { treasures } from '@nbonamy/3d-snow-sim/explore/adventure/trail.js'
import { createModelBuilder } from '@nbonamy/3d'
import { hideout } from '@nbonamy/3d-snow-sim/explore/adventure/hideouts.js'
import { starField } from '@nbonamy/3d-snow-sim/explore/adventure/stars.js'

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

test('each hideout fits one small streamed clearing outside the groomed piste', () => {
  for (const p of trail.all.filter(p => p.secret)) {
    const b = createModelBuilder(64)
    hideout(b, p, terrain.sample)
    const {position, normal} = b.finish().geometry.attributes
    assert(position.count > 200 && position.count < 6000, p.id + ' ' + position.count)
    assert(position.array.every(Number.isFinite) && normal.array.every(Number.isFinite))
    for (let i=0; i<position.count; i++) {
      const x = position.getX(i), s = -position.getZ(i)
      assert(Math.hypot(x - p.x, s - p.s) < 8, p.id)
      const near = g.locate(x, s)
      if (near) assert(near.distance > near.edge.width / 2 + 1, p.id)
    }
  }
})

test('the pooled stars disappear on pickup without leaving geometry on the previous piste', () => {
  const b = createModelBuilder(64), found = new Set()
  const draw = starField(b, { network: g, ground: terrain.sample }, found)
  const model = b.finish(), {position} = model.geometry.attributes
  assert(position.count < 1800)
  for (const p of trail.all.filter(p => !p.secret)) {
    const r = {x:p.x, s:p.s-10}
    for (const collected of [false, true]) {
      if (collected) found.add(p.id)
      draw(model, r, 12.5)
      let close = 0
      for (let i=0; i<position.count; i++) if (position.getY(i) > 0) {
        const d = Math.hypot(position.getX(i) - p.x, -position.getZ(i) - p.s)
        assert(d < 110)
        if (d < 3) close++
      }
      assert.equal(close > 0, !collected)
    }
  }
})

test('all stars and hideouts can be reached from the piste on each ride', () => {
  const course = openCourse(g, terrain, 'hub/depart')
  for (const ride of ['skis', 'board']) {
    const book = passport()
    for (const p of trail.all) {
      // Start on the groomed centre line uphill. Only steer, brake and jump
      // from there, including on the four approaches beyond the poles.
      const r = start('explore', course, ride)
      course.place(r, p.edge, 0, Math.max(0, p.metre - 46))
      book.track(r)
      const found = p.secret ? book.data.secrets : book.data.stars
      let jumped = false, input
      for (let i = 0; i < 1200 && !found.has(p.id); i++) {
        if (i % 8 === 0) {
          const dx = p.x - r.x, ds = p.s - r.s, distance = Math.hypot(dx, ds)
          const yaw = Math.atan2(dx, ds) - r.heading
          const error = Math.atan2(Math.sin(yaw), Math.cos(yaw)) - 0.123 * r.turn
          input = { turn: Math.abs(error) > 0.05 ? Math.sign(error) : 0, brake: r.speed > 12 && distance > 8 }
          if (p.jump && !jumped && distance < r.speed * 0.46) input.jump = jumped = true
        }
        advance(r, input)
        input.jump = false
        if (i % 4 === 0) book.track(r)
      }
      assert(found.has(p.id), ride + ' missed ' + p.id)
    }
    assert.equal(book.data.stars.size, 100)
    assert.equal(book.data.secrets.size, 4)
  }
})

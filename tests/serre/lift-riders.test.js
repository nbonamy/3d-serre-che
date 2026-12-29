import '../../src/setup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createModelBuilder } from '@nbonamy/3d'
import { lifts } from '@nbonamy/3d-snow-sim/tour/lifts.js'
import { installation } from '@nbonamy/3d-snow-sim/explore/terminals.js'

// A straight northbound line makes the chair's cable, direction and physical
// identity observable without a test-only API in the renderer.
function line(name, type = 'chair_lift', reverse = false) {
  const b = createModelBuilder(1)
  const items = []
  const movable = b.movable
  b.movable = (item, draw) => {
    items.push(item)
    movable(item, draw)
  }
  const ground = (_, n) => 1500 + (reverse ? -n : n) / 4
  const points = [0, 429].map(n => ({ e: 0, n, z: ground(0, n), stop: true }))
  const lift = { name, type, points }
  const move = lifts(b, { lifts: [lift], ground, network: {}, finish: Infinity }, () => {}, false)
  const model = b.finish()
  const shapes = new Map()
  for (const item of items) {
    const parts = model.copyParts(item)
    assert.equal(parts.length, 1)
    const [geometry] = parts
    const { position, pigment } = geometry.attributes
    assert.ok(position.array.every(Number.isFinite))
    geometry.computeBoundingBox()
    const { min, max } = geometry.boundingBox
    // Only the passengers wear fabric (material 26).
    let coat = null
    for (let i = 0; i < pigment.count; i++) {
      if (pigment.getW(i) !== 26) continue
      coat = [pigment.getX(i), pigment.getY(i), pigment.getZ(i)].join(',')
      break
    }
    if (coat) {
      assert.ok(min.y > -4.8 && max.y < 0.1, 'Skis stay above the clearance envelope')
      assert.ok(min.z < -1.1 && max.z < 0.6, 'The passenger faces uphill with skis in front')
      assert.ok(position.count < 1750, 'Seated groups share one lightweight mesh')
    }
    shapes.set(item, coat)
  }
  return (time, n = 214.5) => {
    const carriers = []
    move({ updateTransform(item, transform) {
      const m = transform.elements
      if (m[13] > 0) carriers.push({ side: Math.sign(m[12]), n: -m[14], outfit: shapes.get(item) })
    } }, 0, n, time)
    return carriers
  }
}

test('only a few uphill chairs carry skiers, without extra moving parts', () => {
  for (const name of ['Yret', 'Bachas', 'Vallons']) {
    const chairs = line(name)(0)
    assert.equal(chairs.length, 22)
    const occupied = chairs.filter(c => c.outfit)
    assert.ok(occupied.length >= 3 && occupied.length <= 5, name + ': ' + occupied.length)
    assert.ok(occupied.every(c => c.side === 1), name)
    assert.ok(new Set(occupied.map(c => c.outfit)).size >= 3, name)
  }
})

test('uphill follows the elevation, and only open chairs use the seated poses', () => {
  const reversed = line('Bachas', 'chair_lift', true)(36).filter(c => c.outfit)
  assert.ok(reversed.length && reversed.every(c => c.side === -1))
  for (const [name, type] of [['Ratier', 'gondola'], ['Serre Chevalier', 'cable_car'], ['Champcella', 'platter']]) {
    const carriers = line(name, type)(0)
    assert.ok(carriers.length && carriers.every(c => !c.outfit), name)
  }
})

test('outfits stay with the same chair as distance order changes and the rope advances a full spacing', () => {
  for (const name of ['Yret', 'Bachas', 'Vallons']) {
    const ride = line(name)
    const speed = installation({ name, type: 'chair_lift' }).type === 'fixed' ? 2.35 : 4.7
    const before = ride(0).filter(c => c.side === 1 && c.n > 100 && c.n < 275)
    assert.ok(before.some(c => c.outfit))
    for (const step of [0.3, 0.79, 1]) {
      const after = ride(39 * step / speed, 280)
      for (const c of before) {
        const same = after.find(p => p.side === 1 && Math.abs(p.n - c.n - 39 * step) < 0.001)
        assert.equal(same?.outfit, c.outfit)
      }
    }
  }
})

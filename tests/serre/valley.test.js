import '../../src/setup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createModelBuilder } from '@nbonamy/3d'
import rows from '../../public/serre/valley.json' with { type: 'json' }
import { settlements, townscape } from '@nbonamy/3d-snow-sim/explore/valley.js'
import { labels } from '@nbonamy/3d-snow-sim/explore/scenery.js'
import { signLayout } from '@nbonamy/3d-snow-sim/tour/signs.js'
import { network, terrain } from './data.js'

const g = network()
const blocks = settlements(g, terrain.sample, rows)

test('the valley has measured roofs behind all four bases with no extra blocks at the Vauban skyline', () => {
  assert.ok(blocks.length > 3300 && blocks.length <= rows.length)
  for (const [e, n] of [
    [6360, -1580],
    [3100, 2520],
    [850, 3850],
    [-3250, 7160],
  ]) {
    const near = blocks.filter((b) => Math.hypot(b.x - e, b.y - n) < 700)
    assert.ok(near.length > 120, [e, n, near.length])
  }
  for (const { x, y, z, w, d, a, base } of blocks) {
    assert.ok(x < 7215 || x > 7590 || y < -1502 || y > -1050)
    assert.ok(z > terrain.sample(x, y) + 2)
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const e = x + Math.cos(a) * w * i + Math.sin(a) * d * j,
          n = y + Math.sin(a) * w * i - Math.cos(a) * d * j
        assert.ok(terrain.sample(e, n) > base)
        const hit = g.locate(e, n)
        assert.ok(!hit || hit.distance > hit.edge.width / 2 + 3, [e, n, hit?.edge.id])
        assert.ok(!g.boarding(e, n))
      }
  }
})

test('the townscape uses bounded geometry and leaves room for all piste, direction, site and lift signs', () => {
  const signs = new Set(),
    occupied = new Set()
  const atlas = signLayout(10, 40)
  function add(name, c, icon, key = name) {
    if (signs.has(key)) return
    signs.add(key)
    const round = icon === 'round'
    const { x, y } = atlas.reserve(round)
    for (let dx = 0; dx < (round ? 256 : 512); dx += 256) {
      assert.ok(x + dx < 5120 && y < 38 * 128)
      const cell = [x + dx, y].join()
      assert.ok(!occupied.has(cell), name)
      occupied.add(cell)
    }
  }
  labels(g, add)
  add('Serre Chevalier')
  add('SERRE CHEVALIER')
  assert.ok(atlas.slots <= 380 && signs.size - atlas.slots >= 45)
  const b = createModelBuilder(64)
  townscape(b, blocks)
  const { attributes, index } = b.finish().geometry
  assert.ok(attributes.position.count < 150000)
  assert.ok(index.count < 300000)
  for (const a of Object.values(attributes)) assert.ok(a.array.every(Number.isFinite))
  assert.ok(attributes.uv.array.every((v) => v >= 0 && v <= 1))
  assert.ok(attributes.pigment.array.some((v) => v === 30))
})

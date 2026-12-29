import '../../src/setup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { textureAxis, valleyFloor } from '@nbonamy/3d-snow-sim/explore/landscape.js'
import { terrain } from './data.js'

test('the 4 m valley texture and outer horizon address the same surveyed points at every ring', () => {
  const [, , size, limit, curve] = terrain.map
  assert.equal(size / terrain.resolution, 4)
  const project = textureAxis(terrain.map)
  for (let t = -size / 2; t <= size / 2; t += 4) {
    const far = Math.max(0, Math.abs(t) - limit)
    const world = t + Math.sign(t) * far ** 2 / (curve - far)
    assert.ok(Math.abs((project(world) - 0.5) * size - t) < 1e-8)
  }
  for (const d of [terrain.sight + 7600, -terrain.sight - 7400]) assert.ok(project(d) > 0 && project(d) < 1)
})

test('the Guisane and D1091 cross the four actual bases in a sparse, local field', () => {
  const bytes = gunzipSync(readFileSync(new URL('../../public/serre/valley-floor.bin', import.meta.url)))
  assert.ok(bytes.length < 5_000_000)
  const floor = valleyFloor(bytes)
  for (const [e, n] of [
    [-3334, 6945],
    [893, 3867],
    [2784, 2488],
    [6342, -1557],
  ]) {
    assert.ok(floor(e, n) < -0.1, [e, n, floor(e, n)])
  }
  for (const [e, n] of [
    [-3277, 7212],
    [883, 3815],
    [2912, 2629],
    [6177, -602],
  ]) {
    assert.ok(floor(e, n) > 0.1, [e, n, floor(e, n)])
  }
  assert.equal(floor(0, 0), 0)
  assert.equal(floor(-25000, 10000), 0)
  assert.throws(() => valleyFloor(bytes.subarray(1)))
})

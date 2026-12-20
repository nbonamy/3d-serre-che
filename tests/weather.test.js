import test from 'node:test'
import assert from 'node:assert/strict'
import { start } from '../src/run.js'
import { powder } from '../src/spray.js'

test('snow falls in world space, stays around the rider and freezes on pause', () => {
  const r = start('freeride', 'cape')
  r.x = -28
  r.s = 1295
  r.y = r.course.height(r.x, r.s)
  function flakes(weather, t) {
    let list
    powder(Math.random, weather)({ setSprites: (s) => (list = s) }, r, t, 0, false)
    return list.filter((p) => p.textured === false)
  }
  const a = flakes('snow', 5)
  const b = flakes('snow', 5.1)
  assert.ok(a.length > flakes('sunny', 5).length * 5)
  assert.ok(a.every((p) => Math.abs(p.x - r.x) < 22))
  assert.ok(a.filter((p, i) => b[i].y < p.y).length > 0.9 * a.length)
  assert.deepEqual(a, flakes('snow', 5))
})

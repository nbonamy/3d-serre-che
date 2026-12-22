import test from 'node:test'
import assert from 'node:assert/strict'
import { start } from './fixture.js'
import { powder } from '../src/spray.js'

test('snow falls in world space, stays around the rider and freezes on pause', () => {
  const r = start('freeride')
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

test('open-world weather follows the skier on southbound and cross-valley descents', () => {
  const r = start('freeride')
  r.x = -3221
  r.s = 5000
  r.y = 1450
  r.course = { ...r.course, network: true, height: () => 1450, centre: () => 0, depth: () => 0 }
  for (const heading of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    r.heading = heading
    for (const weather of ['snow', 'sunny']) {
      let list
      powder(Math.random, weather)({ setSprites: s => { list = s } }, r, 61, 0, false)
      const grains = list.filter(p => p.textured === false)
      assert.ok(grains.every(p => Math.hypot(p.x - r.x, p.z + r.s) < 33))
      const ahead = grains.filter(p => (p.x - r.x) * Math.sin(heading) - (p.z + r.s) * Math.cos(heading) >= 1)
      assert.ok(ahead.length > grains.length * 0.3)
    }
  }
})

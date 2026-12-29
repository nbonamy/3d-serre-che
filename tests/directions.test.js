import '../src/setup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { buildTour, decode } from '@nbonamy/3d-snow-sim/tour/course.js'
import { tour } from '@nbonamy/3d-snow-sim/tour/index.js'
import { directions } from '@nbonamy/3d-snow-sim/directions.js'

function terrain(id) {
  const data = decode(gunzipSync(readFileSync(new URL('../src/tour/data/' + id + '.bin', import.meta.url))))
  return buildTour(data, 'freeride', tour[id])
}

test('hairpins, linked turns and course changes are signposted on Luc Alphand', () => {
  for (const id of Object.keys(tour)) {
    const c = terrain(id)
    const turns = directions(c)
    assert.ok(turns.length >= 2, id)
    for (const [i, t] of turns.entries()) {
      if (i > 0) assert.ok(t.s - turns[i - 1].s >= 32, id + ' overlapping signs ' + t.s)
      assert.ok(t.dir * (t.x - c.centre(t.s)) < 0, 'wrong side ' + id + ' ' + t.s)
      assert.ok(Number.isFinite(t.yaw))
      assert.ok(t.posts.every((post) => t.h - post.base > 3.6))
      assert.ok(t.width > 4)
      const s = Math.max(0, t.s - 49)
      const eye = c.world?.(c.centre(s), s) ?? { e: c.centre(s), n: s }
      const facing = (eye.e - t.e) * Math.sin(t.yaw) + (t.n - eye.n) * Math.cos(t.yaw)
      assert.ok(facing > 15, id + ' sign facing away ' + t.s)
    }

  }
})

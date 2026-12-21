import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { buildTour, decode } from '../src/tour/course.js'
import { tour } from '../src/tour/index.js'
import { slopes } from '../src/courses.js'
import { directions } from '../src/directions.js'

function terrain(id) {
  const data = decode(gunzipSync(readFileSync(new URL('../src/tour/data/' + id + '.bin', import.meta.url))))
  return buildTour(data, 'freeride', tour[id])
}

test('the ridge points right then left before the blind entry to Corbet’s', () => {
  const turns = directions(terrain('corbet'))
  assert.ok(turns.some((t) => t.s > 135 && t.s < 181 && t.dir === 1))
  assert.ok(turns.some((t) => t.s >= 193 && t.s < 235 && t.dir === -1))
  assert.ok(!turns.some((t) => t.s >= 238 && t.s < 345), 'keep the couloir clear')
})

test('hairpins, linked turns and course changes are signposted on both types of terrain', () => {
  for (const id of [...Object.keys(slopes), ...Object.keys(tour)]) {
    const c = tour[id] ? terrain(id) : slopes[id].modes.freeride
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
    if (id === 'zermatt') {
      for (const [at, dir] of [
        [10112, 1],
        [10336, -1],
        [12316, 1],
        [12392, -1],
      ])
        assert.ok(
          turns.some((t) => t.s >= at - 42 && t.s <= at + 5 && t.dir === dir),
          'missing turn ' + at,
        )
    }
  }
})

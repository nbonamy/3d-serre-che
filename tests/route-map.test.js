import test from 'node:test'
import assert from 'node:assert/strict'
import { routePreview } from '../src/route-map.js'

const straight = { centre: () => 0, finish: 1000 }
const rider = { course: straight, s: 250, x: 0, heading: 0 }

test('the preview follows travel direction and keeps the arrow on the piste across a carve', () => {
  const { ahead, past, arrow } = routePreview(rider)
  assert.deepEqual(ahead[0], past.at(-1))
  assert.equal(arrow.x, ahead[0].x)
  assert.equal(arrow.y, ahead[0].y)
  assert.ok(past[0].y > arrow.y && ahead.at(-1).y < arrow.y - 100)
  assert.ok(ahead.every((p) => p.x === arrow.x))
  assert.ok(Math.abs(arrow.angle) < 1e-8)
  for (const heading of [-0.4, 0.4]) {
    const centre = routePreview({ ...rider, heading })
    assert.ok(centre.arrow.angle * heading > 0)
    for (const x of [-14, 14]) assert.deepEqual(routePreview({ ...rider, x, heading }), centre)
  }
  assert.deepEqual(routePreview({ ...rider, backwards: true, board: Math.PI, spin: 3 }), routePreview(rider))
})

test('a surveyed bend is visible even with a constant cross-track centre', () => {
  const world = (x, s) => ({ e: x + Math.max(0, s - 280) * 0.7, n: s, bearing: 0 })
  const course = { ...straight, world }
  const map = routePreview({ ...rider, course })
  assert.ok(map.ahead.at(-1).x > map.arrow.x + 45)
  const west = (x, s) => ({ e: -s, n: x, bearing: -Math.PI / 2 })
  const rotated = routePreview({ ...rider, course: { ...straight, world: west } })
  assert.ok(rotated.ahead.every((p) => Math.abs(p.x - rotated.arrow.x) < 0.001))
})

test('a fork previews both lines, highlights the rider’s lane and follows the selected route', () => {
  const loop = { ...straight, centre: (s) => Math.max(0, s - 280) * 0.6 }
  const course = { ...straight, fork: { split: 280, offset: 3, loop } }
  assert.equal(routePreview({ ...rider, course, s: 100 }).branch.length, 0)
  const left = routePreview({ ...rider, course, x: 3 })
  assert.ok(left.branch.at(-1).x > left.ahead.at(-1).x + 45)
  const right = routePreview({ ...rider, course, x: 4 })
  assert.ok(right.branch.at(-1).x < right.ahead.at(-1).x - 45)
  assert.ok(right.branch[0].y < right.arrow.y)
  for (const { ahead, past, arrow } of [left, right]) {
    assert.deepEqual(ahead[0], { x: arrow.x, y: arrow.y })
    assert.deepEqual(past.at(-1), ahead[0])
  }
  // Multiplayer keeps the closed branch for its sign and safety net.
  const closed = { ...straight, closedLoop: course.fork, fork: null }
  assert.deepEqual(routePreview({ ...rider, course: closed, x: 4 }), routePreview({ ...rider, x: 4 }))
  for (const live of [course, loop]) {
    const map = routePreview({ ...rider, course: live, s: 312, x: live.centre(312) })
    assert.equal(map.branch.length, 0)
    assert.deepEqual(map.ahead[0], { x: map.arrow.x, y: map.arrow.y })
  }
})

test('the preview ends at the finish and never draws imaginary terrain before the start', () => {
  const course = {
    ...straight,
    centre(s) {
      assert.ok(s >= 0 && s <= this.finish)
      return 0
    },
  }
  assert.equal(routePreview({ ...rider, course, s: 0 }).past.length, 1)
  const near = routePreview({ ...rider, course, s: 991 })
  assert.ok(Math.abs(near.arrow.y - near.ahead.at(-1).y - 9) < 1)
  assert.equal(routePreview({ ...rider, course, s: 1000 }).ahead.length, 1)
})

test('the rider and preview stay inside the frame through a hairpin and across a wide shortcut', () => {
  const course = {
    ...straight,
    world(x, s) {
      const bearing = (s - rider.s) / 30
      return { e: 12560 + (x - 30) * Math.cos(bearing), n: 13200 + (30 - x) * Math.sin(bearing), bearing }
    },
  }
  for (const x of [-96, 0, 96]) {
    for (const heading of [-1.34, 0, 1.34]) {
      const { arrow, past, ahead } = routePreview({ ...rider, course, x, heading })
      assert.ok(Number.isFinite(arrow.angle))
      assert.deepEqual(ahead[0], { x: arrow.x, y: arrow.y })
      assert.deepEqual(past.at(-1), ahead[0])
      for (const pt of [arrow, ...past, ...ahead]) {
        assert.ok(pt.x >= 12 && pt.x <= 188)
        assert.ok(pt.y >= 12 && pt.y <= 168)
      }
    }
  }
})

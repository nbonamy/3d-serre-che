import '../../src/setup.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { createModelBuilder } from '@nbonamy/3d'
import { grooming } from '@nbonamy/3d-engine-snow/grooming.js'
import { relief } from '@nbonamy/3d-engine-snow/terrain.js'
import { advance, start } from '@nbonamy/3d-snow-sim/run.js'
import { openCourse } from '@nbonamy/3d-snow-sim/explore/course.js'
import { sceneryTiles } from '@nbonamy/3d-snow-sim/explore/tiles.js'
import { network, terrain } from './data.js'
import { driver } from './driver.js'

const course = openCourse(network(), terrain, 'villeneuve/cucumelle-high')
const span = 192

// Use the game's actual buffers and powder strips. A small post in each
// incoming tile records the frame when its static scenery is constructed.
function scene(posts) {
  const b = createModelBuilder(1)
  const piste = grooming(course, 'sunny')
  // The track renderer samples the piste when it actually cuts the grooves.
  const marks = [], contains = piste.contains
  piste.contains = (e, n, c) => {
    marks.push([e, n])
    return contains(e, n, c)
  }
  relief(b, course, 0, piste)
  const { builder, setup } = sceneryTiles(b, course, 0, piste)
  const built = []
  for (const [i, j] of posts) {
    builder.group((i + 0.5) * span, 0, -(j + 0.5) * span, 0, () => {
      built.push(i * 65536 + j)
      builder.box(0, 0, 0, 1, 2, 1, [1, 0, 0, 8])
    })
  }
  const model = b.finish()
  return { update: setup(model), geometry: model.geometry, built, marks }
}

test('Corneilles prepares the incoming rows across frames without exposing them before the crossing', () => {
  const rows = [21, 22] // 4,032 m and 4,224 m north
  const fringe = [[-3, 2], [-2, 3], [-1, 4], [0, 4], [1, 4], [2, 3], [3, 2]]
  const posts = rows.flatMap(j => fringe.map(([x, y]) => [x - 16, j + y]))
  const { update, geometry, built, marks } = scene(posts)
  const cold = scene(posts)
  const ride = start('explore', course, 'skis')
  const { hike } = course.network
  const steer = driver({ edges: new Map([[hike.id, hike]]) }, [hike.id])
  advance(ride, { teleport: course.travel.hike })
  advance(ride, {})
  let visible, input, crossed = 0
  // Steer at 10 Hz, with two 120 Hz physics ticks per frame.
  for (let frame = 0; frame < 4500 && crossed < rows.length; frame++) {
    if (frame % 6 === 0) input = steer(ride)
    advance(ride, input)
    advance(ride, input)
    const version = geometry.index.version, ready = built.length
    const next = update(ride.x, ride.s)
    if (next === visible) {
      assert.equal(geometry.index.version, version)
      assert.equal(marks.length, 0, 'preparation must not draw the tracks')
      assert.ok(built.length - ready <= 1, 'several tiles started on the same frame')
      continue
    }
    const direct = cold.update(ride.x, ride.s)
    assert.deepEqual([...next.keys()], [...direct.keys()])
    assert.deepEqual(marks, cold.marks, 'draw the same strips in the same order at the crossing')
    if (Math.floor(ride.s / span) === rows[crossed]) {
      assert.ok(marks.length > 0)
      assert.equal(ready, fringe.length, 'all seven tiles should be ready at ' + Math.round(ride.travelled) + ' m')
      assert.equal(built.length, ready, 'crossing should only copy prepared meshes')
      for (const key of built) {
        assert.ok(!visible.has(key))
        assert.ok(next.get(key))
      }
      crossed++
    }
    visible = next
    cold.marks.length = marks.length = built.length = 0
  }
  assert.equal(crossed, rows.length)
})

test('a sudden turn can finish a partial tile, double back and then teleport clear of the cache', () => {
  // Beyond the forest, put a single post on one side and a dense tile on
  // the other. The two are never part of the same visible window.
  const posts = [[36, 40], ...Array(65).fill([45, 40])]
  const { update, built } = scene(posts)
  const x = 41 * span, n = 40.5 * span
  const left = update(x - 10, n)
  assert.equal(built.length, 1)
  assert.equal(update(x - 9, n), left)
  assert.ok(built.length > 1 && built.length < posts.length, 'split dense tile into batches')
  const right = update(x + 1, n)
  assert.equal(built.length, posts.length)
  const vertices = left.get(built[0]).attributes.position.count
  assert.equal(right.get(built[1]).attributes.position.count, 65 * vertices)
  assert.equal(update(x - 1, n).get(built[0]), left.get(built[0]))
  assert.equal(built.length, posts.length)
  update(-x, n)
  assert.notEqual(update(x + 1, n).get(built[1]), right.get(built[1]))
  assert.equal(built.length, posts.length + 65)
})

test('a corner approach covers both edges and the diagonal even when the skier changes direction', () => {
  const { update, built } = scene([[45, 40], [40, 45], [44, 43]])
  const corner = 41 * span
  for (let d = 30; d > 0; d--) {
    const count = built.length
    assert.equal(update(corner - d, corner - d).size, 0)
    assert.ok(built.length - count <= 1)
  }
  assert.equal(built.length, 3)
  assert.equal(update(corner + 1, corner - 1).size, 1)
  assert.equal(update(corner + 1, corner + 1).size, 3)
  assert.equal(update(corner - 1, corner + 1).size, 1)
  assert.equal(built.length, 3)
})

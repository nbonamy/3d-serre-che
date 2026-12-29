import '../../src/setup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { start, advance } from '@nbonamy/3d-snow-sim/run.js'
import { openCourse } from '@nbonamy/3d-snow-sim/explore/course.js'
import { logFor } from '@nbonamy/3d-snow-sim/explore/ski-day.js'
import { network, terrain } from './data.js'
import { driver } from './driver.js'

const graph = network()
const skier = (line) => start('explore', openCourse(graph, terrain, line), 'skis')
const coast = (r, seconds) => {
  for (let i = 0; i < seconds * 120; i++) advance(r, {})
}

test('the day counts skiing along a piste, ignores brief crossings and separates namesake lifts', () => {
  const r = skier('hub/foret-high')
  const day = logFor(r)
  coast(r, 4)
  assert.ok(r.travelled > 30 && r.travelled < 100)
  assert.equal(day.pistes.size, 0)
  const steer = driver(graph, ['foret-high'])
  for (let i = 0; i < 5 * 120; i++) advance(r, steer(r))
  assert.ok(r.travelled > 100)
  assert.deepEqual([...day.pistes], ['villeneuve/foret'])
  assert.equal(day.lifts.size, 0)
  assert.equal(day.boardings, 0)
  assert.ok(day.vertical > 1)
  const { vertical } = day
  advance(r, { recover: true })
  assert.equal(day.vertical, vertical)
  assert.equal(day.boardings, 0)
  coast(r, 4)
  assert.ok(day.vertical > vertical)
  assert.equal(day.pistes.size, 1)
  assert.equal(logFor(skier('hub/foret-high')).pistes.size, 0)
})

test('only successful lift boardings count and checkpoint replay cannot double the totals', () => {
  const r = skier('hub/queue')
  const day = logFor(r)
  const lift = graph.lifts.get('villeneuve/foret').number
  advance(r, { lift })
  assert.equal(day.boardings, 0)
  coast(r, 12)
  assert.equal(day.pistes.size, 0)
  const snapshot = { ...r }
  const up = () => {
    advance(r, { lift })
    coast(r, 3)
  }
  up()
  assert.equal(day.boardings, 1)
  assert.deepEqual([...day.lifts], ['villeneuve/foret'])
  assert.ok(!day.pistes.has('villeneuve/foret'))
  const { vertical } = day
  Object.assign(r, snapshot)
  up()
  assert.equal(day.boardings, 1)
  assert.equal(day.vertical, vertical)
  assert.equal(logFor(r), day)
  assert.ok(!('day' in r), 'day stays off the network')
})

test('lunch and the terrace exit add no vertical, lift or piste credit', () => {
  const r = skier('villeneuve/restaurant-approach')
  coast(r, 30)
  const day = logFor(r)
  const { vertical } = day
  advance(r, { dine: true })
  assert.ok(r.dining)
  coast(r, 3)
  advance(r, { dine: true })
  assert.equal(day.vertical, vertical)
  assert.equal(day.boardings, 0)
  assert.equal(day.pistes.size, 0)
})

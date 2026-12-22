import { follow } from './driving.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { start, advance, dt, slopes } from '../src/run.js'
import {
  eventFor,
  isPersonalBest,
  resultFor,
  saveBest,
  bestFor,
  recorder,
  validTrail,
  sample,
} from '../src/arcade.js'

test('record prompts compare penalized times at leaderboard precision and require a positive score', () => {
  const race = { ...start('race'), time: 58.2341, next: 4, hits: 3 }
  const timed = { board: 'ambre-race-board', metric: 'time' }
  const points = { board: 'ambre-freestyle-board', metric: 'points' }
  const time = resultFor(race)
  assert.ok(isPersonalBest(timed, time))
  saveBest(timed, '', 59000)
  saveBest(timed, 'A?', 59000)
  assert.equal(bestFor(timed), null)
  saveBest(timed, 'ACE', time)
  assert.deepEqual(bestFor(timed), { name: 'ACE', value: 60234 })
  assert.ok(isPersonalBest(timed, 60233))
  assert.ok(!isPersonalBest(timed, time))
  assert.ok(!isPersonalBest(timed, 60235))
  assert.ok(!isPersonalBest(points, 0))
  assert.ok(isPersonalBest(points, 880))
  saveBest(points, 'B2B', 880)
  saveBest(points, 'ZZZ', 780)
  assert.deepEqual(bestFor(points), { name: 'B2B', value: 880 })
  assert.ok(isPersonalBest(points, 881))
  assert.ok(!isPersonalBest(points, 880))
  assert.ok(!isPersonalBest(points, 879))
})

test('arcade boards separate slope, mode and equipment and include time penalties', () => {
  assert.deepEqual(eventFor({ slope: 'gorge', run: 'race', ride: 'sled' }), {
    board: 'gorge-race-sled',
    metric: 'time',
  })
  assert.equal(resultFor({ ...start(), time: 87.1236, next: 10, hits: 8 }), 91124)
  assert.equal(resultFor({ ...start('freeride'), time: 73.47 }), 73470)
  assert.equal(eventFor({ slope: 'cape', run: 'freestyle', ride: 'skis' }).metric, 'points')
  assert.equal(resultFor({ ...start('freestyle'), points: 3940 }), 3940)
})

test('re-routed mountains keep times and ghosts on separate boards from their original lines', () => {
  for (const slope of ['caron', 'remarkables']) {
    const old = { board: slope + '-race-board', metric: 'time' }
    saveBest(old, 'SKI', 130000)
    const current = eventFor({ slope, run: 'race', ride: 'board' })
    assert.equal(current.board, slope + '-v2-race-board')
    assert.ok(isPersonalBest(current, 800000))
    assert.equal(bestFor(old).value, 130000)
  }
})

test('ghost samples replay the actual line, independent of penalties and collision physics', () => {
  const r = start('race')
  const capture = recorder()
  while (!r.finished && r.time < 120) {
    advance(r, { turn: follow(r) })
    capture(r)
  }
  const ghost = capture(r)
  assert.ok(validTrail(ghost, r.course))
  assert.deepEqual(ghost.frames[0], Array(16).fill(0))
  assert.equal(ghost.frames[1][0], 100)
  assert.equal(ghost.frames.at(-1)[0], Math.round(r.time * 1000))
  assert.equal(ghost.frames.at(-1)[1], r.course.finish)
  assert.ok(resultFor(r) > ghost.frames.at(-1)[0])
  assert.ok(JSON.stringify(ghost).length < 512 * 1024)
  const [a, b] = ghost.frames.slice(3, 5)
  assert.equal(sample(ghost.frames, 350)[1], (a[1] + b[1]) / 2)
  const legacy = { version: 1, frames: ghost.frames.map((frame) => frame.slice(0, 4)) }
  assert.ok(validTrail(legacy, r.course))
  assert.deepEqual(sample(ghost.frames, 350).slice(0, 4), sample(legacy.frames, 350))
})

test('reject malformed, implausible and wrong-slope ghosts', () => {
  const r = start('freeride')
  const capture = recorder()
  while (!r.finished && r.time < 120) {
    advance(r, { turn: follow(r) })
    capture(r)
  }
  const ghost = capture(r)
  assert.ok(validTrail(ghost, r.course))
  assert.ok(!validTrail(ghost, start('freeride', 'cape').course))
  for (const bad of [null, {}, { version: 2, frames: ghost.frames }, { version: 1, frames: [] }])
    assert.ok(!validTrail(bad, r.course))
  for (const bad of [
    null,
    [100, 1, 0],
    [100, NaN, 0, 0],
    [100, 1, 999, 0],
    [0, 1, 0, 0],
    [100, 1, 0, -2],
    [100, 1, 0, 500],
    [100, 200, 0, 0],
  ]) {
    for (const width of [4, 16]) {
      const frames = ghost.frames.map((frame) => frame.slice(0, width))
      frames[1] = bad?.length === 4 ? [...bad, ...frames[1].slice(4)] : bad
      assert.ok(!validTrail({ version: 1, frames }, r.course))
    }
  }
  for (const [field, value] of [
    [4, 200],
    [6, -2],
    [9, 1.1],
    [12, -0.5],
    [14, Infinity],
    [15, 20],
  ]) {
    const frames = ghost.frames.slice()
    frames[1] = frames[1].with(field, value)
    assert.ok(!validTrail({ version: 1, frames }, r.course))
  }
  assert.ok(!validTrail({ version: 1, frames: ghost.frames.with(1, ghost.frames[1].slice(0, 4)) }, r.course))
})

test('a long run keeps the start and finish and stays under the frame budget', () => {
  const r = start('freeride')
  const capture = recorder()
  for (let i = 1; i <= 700 / dt; i++) {
    r.time = i * dt
    r.s = (r.course.finish * i) / (700 / dt)
    r.x = r.course.centre(r.s)
    r.y = r.course.height(r.x, r.s)
    r.finished = i === 700 / dt
    capture(r)
  }
  const ghost = capture(r)
  assert.ok(ghost.frames.length <= 5000 && validTrail(ghost, r.course))
  assert.equal(ghost.frames.at(-1)[0], 700000)
  assert.ok(JSON.stringify(ghost).length < 511 * 1024)
})

test('every slope, mode and ride produces a playable trail', () => {
  for (const id of Object.keys(slopes)) {
    for (const mode of ['race', 'freeride', 'freestyle']) {
      for (const ride of ['board', 'skis', 'sled']) {
        const r = start(mode, id, ride)
        const capture = recorder()
        while (!r.finished && r.time < 420) {
          advance(r, { turn: follow(r) })
          capture(r)
        }
        assert.ok(validTrail(capture(r), r.course), eventFor({ slope: id, run: mode, ride }).board)
      }
    }
  }
})

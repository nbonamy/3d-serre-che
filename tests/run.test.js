import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, coast, lane, score, start } from './fixture.js'

test('crossing the edge of a gate only counts once and keeps misses pending', () => {
  for (const [offset, hits] of [
    [3, 1],
    [4, 0],
  ]) {
    const r = start()
    const gate = r.course.gates[0]
    r.x = gate.x + offset
    r.s = gate.s - 0.01
    r.y = r.course.height(r.x, r.s)
    for (let i = 0; i < 20; i++) advance(r, {})
    assert.equal(r.next, 1)
    assert.equal(r.hits, hits)
    assert.equal(r.pendingGates, 1 - hits)
    assert.equal(score(r), r.time)
  }
})

function slalom(gates, finish = 8) {
  return start('race', { ...lane, height: () => 0, gates, finish })
}

test('a tucked rider earns the gate reward once and a miss breaks the streak', () => {
  const r = slalom([{ s: 1, x: 0 }, { s: 2, x: 6 }])
  while (r.next < 1 && !r.finished) advance(r, { tuck: true })
  assert.equal(r.move, 'Gate')
  assert.equal(r.pendingBoost, 2)
  assert.equal(r.chain, 1)
  while (r.next < 2 && !r.finished) advance(r, { tuck: true })
  assert.equal(r.chain, 0)
  assert.equal(r.hits, 1)
})

test('an airborne finish settles the last missed gate and locks the race result', () => {
  const r = slalom([{ s: 1, x: 6 }], 2)
  advance(r, { jump: true })
  while (!r.finished) advance(r, {})
  assert.ok(r.air)
  const result = r.time + 2
  assert.equal(score(r), result)
  for (let i = 0; i < 480; i++) coast(r)
  assert.equal(score(r), result)
})

test('a clean gate immediately charges all outstanding misses once, then the finish settles the rest', () => {
  const r = slalom([7, -7, 0, 0, -7, 0, 7].map((x, i) => ({ s: i + 1, x })))
  for (const [s, hits, pending, seconds, charge] of [
    [1, 0, 1, 0, 0],
    [2, 0, 2, 0, 0],
    [3, 1, 0, 4, 4],
    [4, 2, 0, 4, 0],
    [5, 2, 1, 4, 0],
    [6, 3, 0, 6, 2],
    [7, 3, 1, 6, 0],
    [8, 3, 0, 8, 2],
  ]) {
    while (r.s < s) advance(r, {})
    assert.equal(r.hits, hits)
    assert.equal(r.pendingGates, pending)
    assert.equal(r.splitPenalty, charge)
    assert.equal(score(r), r.time + seconds)
  }
  const final = score(r)
  advance(r, {})
  coast(r)
  assert.equal(score(r), final)
})

test('a shortcut cannot erase skipped gates or count them as hits at the new position', () => {
  const r = slalom([
    { s: 1, x: 0 },
    { s: 2, x: 0 },
    { s: 3, x: 0 },
  ])
  r.s = 2.98
  advance(r, {})
  assert.deepEqual([r.next, r.hits, r.pendingGates], [3, 1, 0])
  assert.equal(score(r), r.time + 4)
})

test('a fast diagonal crosses each gate at its own position within a tick', () => {
  const r = slalom([
    { s: 0.02, x: 0 },
    { s: 0.1, x: 0 },
  ])
  Object.assign(r, { x: 3.55, speed: 28, heading: 0.7, board: 0.7 })
  advance(r, {})
  assert.deepEqual([r.next, r.hits, r.passed, r.pendingGates], [2, 1, false, 1])
})

test('skipping the whole course still pays for every gate at the line', () => {
  const r = slalom(
    [
      { s: 1, x: 8 },
      { s: 2, x: -8 },
      { s: 2.02, x: 8 },
    ],
    2.03,
  )
  while (!r.finished) advance(r, {})
  assert.equal(r.hits, 0)
  assert.equal(r.next, 3)
  assert.equal(score(r), r.time + 6)
})

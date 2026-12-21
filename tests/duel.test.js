import test from 'node:test'
import assert from 'node:assert/strict'
import { Heat, winner, validSetup } from '../src/duel.js'
import { advance, start } from '../src/run.js'

const settings = { slope: 'ambre', ride: 'board', run: 'race', weather: 'sunny', night: false }
function pair(ride = 'board', mode = 'race') {
  const course = start(mode).course
  return [true, false].map((host) => new Heat(host, start(mode, course, ride)))
}
const straight = () => ({})
const steer = (n) => () => ({
  turn: Math.sin(n * 0.08),
  spin: -1,
  flip: 1,
  brake: n % 43 === 0,
  tuck: n < 15,
  jump: n === 16,
  grab: n > 18 && n < 28,
  drift: n > 60,
})
const copy = (data) => JSON.parse(JSON.stringify(data))

test('only known multiplayer options reach the course loader', () => {
  assert.ok(validSetup(settings))
  for (const [k, v] of [
    ['ride', 'bike'],
    ['night', 'false'],
    ['weather', 'sun'],
    ['slope', 'constructor'],
    ['run', 'jump'],
  ]) {
    assert.equal(validSetup({ ...settings, [k]: v }), false)
  }
  assert.equal(validSetup(null), false)
})

for (const ride of ['board', 'skis', 'sled']) {
  test(
    ride + ' starts side by side, predicts immediately and replays the same guest inputs on the host',
    () => {
      const [host, guest] = pair(ride, 'freestyle')
      assert.ok(host.me.x < 0 && guest.me.x > 0)
      assert.deepEqual(host.other, guest.me)
      assert.deepEqual(host.me, guest.other)
      for (let i = 1; i <= 200; i++) {
        host.step(i * 6, steer(-i))
        guest.step(i * 6, steer(i))
        if (i === 1) assert.notEqual(guest.me.x, host.other.x)
        // Drop a batch (including the pop at i=16), then deliver the next
        // batch twice. The original tap must survive exactly once.
        if (i % 7 !== 2) {
          const input = copy(guest.inputs())
          host.accept(input)
          host.accept(input)
          assert.deepEqual(host.other, guest.me)
        }
        if (i % 5 === 3) continue // lost acknowledgement
        const before = { ...guest.me }
        assert.ok(guest.sync(copy(host.snapshot(i % 20 === 0))))
        assert.deepEqual(copy(guest.other), copy(host.me))
        assert.deepEqual(copy(guest.me), copy(before))
      }
    },
  )
}
test('guest movement is limited by host ticks, ignoring forged progress, gaps and malformed controls', () => {
  const [host, guest] = pair()
  const original = { ...host.other }
  guest.step(24, steer(1))
  host.step(10, straight)
  const input = guest.inputs()
  for (const changes of [
    { from: 1 },
    { from: -3 },
    { keys: [null] },
    { keys: [999999] },
    { keys: '1' },
    { keys: Array(5000).fill(1) },
  ])
    host.accept({ ...input, ...changes })
  assert.deepEqual(host.other, original)
  host.accept({ ...input, points: 99999999, s: 1020, finished: true })
  assert.equal(host.other.points, 0)
  assert.equal(host.other.finished, false)
  assert.equal(host.other.time, host.me.time)
  host.step(24, straight)
  host.accept(input)
  assert.deepEqual(host.other, guest.me)
})
test('an authoritative correction preserves in-flight inputs, stale packets cannot rewind either rider', () => {
  const [host, guest] = pair()
  guest.step(22, steer(1))
  host.step(10, straight)
  host.accept(guest.inputs())
  const older = copy(host.snapshot(true))
  const correct = { ...guest.me }
  guest.me.x += 5
  guest.sync(older)
  assert.deepEqual(guest.me, correct)
  assert.equal(guest.inputs().from, 10)
  host.step(23, steer(2))
  host.accept(guest.inputs())
  guest.sync(copy(host.snapshot(true)))
  guest.sync(older)
  assert.deepEqual(copy(guest.other), copy(host.me))
  assert.deepEqual(host.other, guest.me)
})
test('a mid-carve checkpoint restores the remaining push and accepts hosts with instant rewards', () => {
  const [host, guest] = pair('board', 'freeride')
  const carve = (heat) => () => ({ turn: heat.me.time < 0.52 ? 1 : -1 })
  host.step(110, carve(host))
  guest.step(118, carve(guest))
  host.accept(guest.inputs())
  const checkpoint = copy(host.snapshot(true))
  assert.ok(checkpoint.leader.pendingBoost > 0 && checkpoint.guest.pendingBoost > 0)
  const expected = { ...guest.me }
  guest.me.pendingBoost = 0
  assert.ok(guest.sync(checkpoint))
  assert.deepEqual(guest.me, expected)
  assert.deepEqual(guest.other, host.me)

  delete checkpoint.leader.pendingBoost
  delete checkpoint.guest.pendingBoost
  assert.ok(guest.sync(checkpoint))
  assert.equal(guest.other.pendingBoost, 0)
  assert.equal(guest.me.pendingBoost, 0)
  assert.ok(Number.isFinite(guest.me.speed))
})
test('the displayed opponent keeps moving between packets without affecting the official run', () => {
  const [host, guest] = pair()
  host.step(6, straight)
  guest.step(6, straight)
  guest.sync(copy(host.snapshot(true)))
  guest.step(14, straight)
  const predicted = guest.opponent()
  const actual = { ...host.me }
  for (let i = 0; i < 8; i++) advance(actual, {})
  assert.ok(Math.abs(predicted.s - actual.s) < 0.001)
  assert.deepEqual(copy(guest.other), copy(host.me))
  guest.step(104, straight)
  assert.ok(guest.opponent().s < 6)
})
test('use gate penalties for races, points for freestyle and wait for both riders to finish', () => {
  const [host] = pair()
  const a = { ...host.me, finished: true, time: 60, next: 4, hits: 3, points: 500 }
  const b = { ...host.other, finished: true, time: 61, next: 4, hits: 4, points: 10 }
  assert.equal(winner(a, { ...b, finished: false }), null)
  assert.equal(winner(a, b), 'Rival wins')
  assert.equal(winner(b, a), 'You win')
  assert.equal(winner(a, a), 'Tie')
  assert.equal(winner(a, { ...b, time: 62.00000000001 }), 'Tie')
  assert.equal(winner(a, { ...b, time: 62.008 }), 'You win')
  assert.equal(winner({ ...a, mode: 'freestyle' }, { ...b, mode: 'freestyle' }), 'You win')
})

test('the live gap compares times at the same distance, even when the network delivers uneven updates', () => {
  const [heat] = pair()
  function split(myTime, myDistance, rivalTime, rivalDistance) {
    Object.assign(heat.me, { time: myTime, s: myDistance })
    Object.assign(heat.other, { time: rivalTime, s: rivalDistance })
    return Number(heat.standings().gap.toFixed(3))
  }
  assert.equal(split(4, 40, 3.8, 38), 0)
  assert.deepEqual(heat.standings(), { you: 3.8, rival: 3.8, gap: 0, mark: 38 })
  assert.equal(split(6, 70, 5.5, 58), 0.3)
  assert.equal(split(8, 100, 8, 85), 1)
  heat.me.next = 1 // a missed gate adds two seconds
  assert.equal(split(9, 115, 9, 100), -1)
  heat.other.next = 1
  assert.equal(split(10, 130, 10, 100), 2)
  assert.equal(split(11, 130, 11, 160), -0.5)
  heat.me.finished = heat.other.finished = true
  assert.equal(split(52.5, 1024, 50.25, 1040), -2.25)
  assert.equal(split(62.4666666667, 1030, 62.4916666667, 1040), 0.025)
  assert.equal(heat.standings().you, 64.467)
  assert.equal(heat.standings().rival, 64.492)
})

test('the freestyle lead uses only landed points, and each new heat starts level', () => {
  const [host, guest] = pair('skis', 'freestyle')
  host.me.points = 1430
  host.other.points = 2010
  guest.sync(host.snapshot(true))
  assert.equal(host.standings().gap, -580)
  assert.equal(guest.standings().gap, 580)
  assert.equal(pair()[0].standings().gap, 0)
})

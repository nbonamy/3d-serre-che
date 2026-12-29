import test from 'node:test'
import assert from 'node:assert/strict'
import { Heat, winner, validSetup } from '../src/duel.js'
import { advance, dt, lane, start } from './fixture.js'

const settings = { slope: 'alphand', ride: 'board', run: 'race', weather: 'sunny', night: false }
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
    ['ride', 'sled'],
    ['night', 'false'],
    ['weather', 'sun'],
    ['slope', 'constructor'],
    ['run', 'jump'],
  ]) {
    assert.equal(validSetup({ ...settings, [k]: v }), false)
  }
  assert.equal(validSetup(null), false)
  assert.throws(() => start('freeride', lane, 'sled'), /ride/)
})

for (const ride of ['board', 'skis']) {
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
test('a ground switch survives duplicate input and mid-turn checkpoints without repeating in prediction', () => {
  const [host, guest] = pair()
  host.step(10, straight)
  guest.step(9, straight)
  guest.step(10, () => ({ switchStance: true }))
  const tap = copy(guest.inputs())
  host.accept(tap)
  host.accept(tap)
  assert.equal(host.other.backwards, true)
  assert.deepEqual(host.other, guest.me)
  host.step(24, straight)
  assert.equal(host.opponent().backwards, true)
  guest.step(24, straight)
  assert.deepEqual(host.opponent(), guest.me)
  host.accept(guest.inputs())
  guest.step(41, straight)
  const at = { ...guest.me }
  guest.me.backwards = false
  assert.ok(guest.sync(copy(host.snapshot(true))))
  assert.deepEqual(guest.me, at)
})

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
test('a guest restores a partial tuck and accepts checkpoints from before progressive glide', () => {
  const [host, guest] = pair('skis', 'freeride')
  const tuck = () => ({ tuck: true })
  host.step(120, tuck)
  guest.step(120, tuck)
  host.accept(guest.inputs())
  const snapshot = copy(host.snapshot(true))
  assert.ok(snapshot.guest.glide > 0 && snapshot.guest.glide < 1)
  guest.me.glide = 0
  assert.ok(guest.sync(snapshot))
  assert.deepEqual(guest.me, host.other)
  assert.deepEqual(guest.other, host.me)
  snapshot.guest.glide = 2
  assert.ok(!guest.sync(snapshot))
  delete snapshot.guest.glide
  delete snapshot.leader.glide
  assert.ok(guest.sync(snapshot))
  assert.equal(guest.me.glide, 0)
  assert.equal(guest.other.glide, 0)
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

test('missed trick values survive a checkpoint without affecting either score', () => {
  const [host, guest] = pair('board', 'freestyle')
  Object.assign(host.other, { points: 550, loss: { name: 'Rough landing', points: 1075, multiplier: 1.25 } })
  host.me.atRisk = 430
  const snapshot = copy(host.snapshot(true))
  assert.ok(guest.sync(snapshot))
  assert.deepEqual(guest.me.loss, host.other.loss)
  assert.equal(guest.other.atRisk, 430)
  assert.equal(guest.standings().gap, 550)
  for (const rider of [snapshot.leader, snapshot.guest]) {
    delete rider.loss
    delete rider.atRisk
  }
  assert.ok(guest.sync(snapshot))
  assert.equal(guest.me.loss, null)
  assert.equal(guest.other.atRisk, 0)
  assert.equal(guest.standings().gap, 550)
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

// Put both clients into the same flight before the first checkpoint.
function airbornePair(ride) {
  const course = { ...lane, height: () => 0 }
  return [true, false].map((lead) => {
    const heat = new Heat(lead, start('freestyle', course, ride))
    for (const r of [heat.me, heat.other]) Object.assign(r, { air: dt, y: 3, vy: 23.6 })
    return heat
  })
}

test('a perfect guest landing counts once on both scoreboards after a checkpoint', () => {
  const [host, guest] = airbornePair('skis')
  for (let tick = 6; tick <= 720 && !guest.me.award; tick += 6) {
    host.step(tick, straight)
    guest.step(tick, () => ({ spin: guest.me.spin < 0.47 ? 1 : 0 }))
    host.accept(guest.inputs())
    assert.ok(guest.sync(copy(host.snapshot(true))))
  }
  const { award, points } = guest.me
  assert.equal(award.perfect, true)
  assert.equal(points, Math.round(award.base * 1.5))
  assert.equal(host.standings().gap, -points)
  assert.equal(guest.standings().gap, points)
  assert.deepEqual(host.other.award, award)
  assert.ok(guest.sync(copy(host.snapshot(true))))
  assert.equal(guest.me.points, points)
})

test('a guest keeps both halves of a reversal across mid-jump checkpoints', () => {
  const [host, guest] = airbornePair('board')
  let midair
  for (let tick = 6; tick < 1400 && !guest.me.award; tick += 6) {
    host.step(tick, straight)
    guest.step(tick, () => {
      const { air } = guest.me
      return { spin: air < 0.3 ? 0 : air < 1.2 ? 1 : air < 1.3 ? 0 : air < 2.2 ? -1 : 0 }
    })
    host.accept(guest.inputs())
    const snapshot = host.snapshot(true)
    if (guest.me.air > 1.35 && !midair) midair = snapshot
    assert.ok(guest.sync(copy(snapshot)))
  }
  assert.deepEqual(midair.guest.spinStops, [1])
  assert.equal(guest.me.move, '360 + 360')
  assert.equal(guest.me.landings, 1)
  assert.equal(guest.me.points, host.other.points)
  assert.ok(guest.me.points > 1200)
  const packet = copy(host.snapshot(true))
  for (const invalid of [null, 2, [0.25], ['1'], [Infinity], Array(100).fill(1)]) {
    packet.guest.spinStops = invalid
    assert.equal(guest.sync(packet), false)
  }
  delete packet.guest.spinStops
  packet.guest.flipStops = [0.5]
  assert.equal(guest.sync(packet), false)
  delete packet.guest.flipStops
  assert.ok(guest.sync(packet))
  assert.deepEqual(guest.me, host.other)
})

test('a grab held across an older checkpoint still counts once', () => {
  const [host, guest] = pair('skis', 'freestyle')
  const packet = copy(host.snapshot(true))
  const rider = packet.guest
  Object.assign(rider, { air: 0.4, y: rider.y + 4, grabbing: true, grabTime: 0.2 })
  delete rider.grabHold
  delete rider.grabCount
  assert.ok(guest.sync(packet))
  assert.equal(guest.me.grabHold, rider.grabTime)
  guest.step(18, () => ({ grab: true }))
  assert.equal(guest.me.grabCount, 1)
  assert.ok(guest.me.grabTime > 0.34)
})

test('before either rider finishes, only landed points count in freestyle', () => {
  const [host, guest] = pair('skis', 'freestyle')
  host.me.points = 1430
  host.other.points = 2010
  guest.sync(host.snapshot(true))
  assert.equal(host.standings().gap, -580)
  assert.equal(guest.standings().gap, 580)
  assert.equal(pair()[0].standings().gap, 0)
})

test('the first freestyle finish starts a 100 pt/s deduction that stops at the second finish', () => {
  const [host, guest] = pair('skis', 'freestyle')
  const first = host.me
  const late = host.other
  Object.assign(first, { points: 1000, time: 40, finished: true })
  Object.assign(late, { points: 1200, time: 39.9 })
  function check(remaining) {
    assert.ok(guest.sync(copy(host.snapshot(true))))
    assert.deepEqual(host.standings(), { you: 1000, rival: remaining, gap: 1000 - remaining })
    assert.deepEqual(guest.standings(), { you: remaining, rival: 1000, gap: remaining - 1000 })
  }
  check(1200) // The peer's confirmed clock hasn't caught up yet.
  late.time = 40.25
  check(1175)
  assert.equal(winner(first, late), null)
  late.points += 150
  late.time = 41.5
  check(1200)
  late.time = 43.5
  check(1000)
  late.finished = true
  assert.equal(winner(first, late), 'Tie')
  late.time = 43.525
  check(997)
  assert.equal(winner(first, late), 'You win')
  assert.equal(winner(guest.me, guest.other), 'Rival wins')
  host.step(120, straight)
  check(997)
  assert.equal(late.points, 1350)
})

test('finishing first wins a scoreless freestyle duel and a rematch has no time debt', () => {
  const [host] = pair('board', 'freestyle')
  Object.assign(host.other, { finished: true, time: 50 })
  host.me.time = 51
  assert.deepEqual(host.standings(), { you: -100, rival: 0, gap: -100 })
  host.me.finished = true
  assert.equal(winner(host.me, host.other), 'Rival wins')
  host.me.time = 50
  assert.equal(winner(host.me, host.other), 'Tie')
  assert.deepEqual(pair('board', 'freestyle')[0].standings(), { you: 0, rival: 0, gap: 0 })
})

test('pending gates survive checkpoints but only settled misses change the shared split', () => {
  const [host, guest] = pair()
  Object.assign(host.me, { next: 2, hits: 0, pendingGates: 2, time: 12, s: 160 })
  Object.assign(host.other, { next: 2, hits: 2, time: 12, s: 160 })
  assert.ok(guest.sync(copy(host.snapshot(true))))
  assert.equal(host.standings().gap, 0)
  assert.equal(guest.standings().gap, 0)
  Object.assign(host.me, { next: 3, hits: 1, pendingGates: 0, time: 14, s: 190 })
  Object.assign(host.other, { next: 3, hits: 3, time: 14, s: 190 })
  assert.ok(guest.sync(copy(host.snapshot(true))))
  assert.equal(host.standings().gap, -4)
  assert.equal(guest.standings().gap, 4)
  const old = copy(host.snapshot(true))
  delete old.leader.pendingGates
  delete old.leader.splitPenalty
  assert.ok(guest.sync(old))
  assert.equal(guest.standings().gap, 4)
})

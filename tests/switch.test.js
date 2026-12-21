import test from 'node:test'
import assert from 'node:assert/strict'
import { start, advance, canTrick, ridingYaw } from '../src/run.js'

function takeoff(ride, backwards = false) {
  const r = start('freestyle', 'ambre', ride)
  r.backwards = backwards
  while (r.s < 70 && !canTrick(r)) advance(r, {})
  assert.ok(canTrick(r))
  return r
}

function land(r, spin, input = {}) {
  while (r.air && Math.abs(r.spin) < Math.abs(spin) - 0.035) advance(r, { ...input, spin: Math.sign(spin) })
  while (r.air) advance(r, input)
  return r
}

for (const ride of ['board', 'skis', 'sled']) {
  test(ride + ' lands a half turn in either direction and keeps carving downhill in switch', () => {
    for (const sign of [-1, 1]) {
      const r = land(takeoff(ride), sign * 0.5)
      assert.equal(r.backwards, true)
      assert.ok(Math.cos(ridingYaw(r)) < -0.99)
      assert.equal(r.move, '180')
      assert.equal(r.stumble, 0)
      assert.ok(r.points > 0 && r.points < 500)
      const normal = { ...r, backwards: false }
      const s = r.s
      for (let i = 0; i < 80; i++) {
        advance(r, { turn: sign })
        advance(normal, { turn: sign })
      }
      assert.equal(r.backwards, true)
      assert.ok(r.s > s && sign * r.heading > 0.1)
      assert.equal(r.heading, normal.heading)
      assert.equal(r.s, normal.s)
      assert.equal(start('freestyle', 'ambre', ride).backwards, false)
    }
  })
  test(ride + ' can return to regular with another 180 or stay switch through a 360', () => {
    const regular = land(takeoff(ride, true), -0.5)
    assert.equal(regular.backwards, false)
    assert.ok(Math.cos(ridingYaw(regular)) > 0.99)
    assert.equal(regular.move, 'Switch 180')
    const full = land(takeoff(ride, true), 1)
    assert.equal(full.backwards, true)
    assert.equal(full.move, 'Switch 360')
  })
}

test('a late hold released near 180 earns exactly half a turn', () => {
  const r = takeoff('board')
  const baseline = land({ ...r }, 0.5)
  while (r.time < baseline.time - 0.44) advance(r, {})
  assert.ok(canTrick(r))
  land(r, 0.43)
  assert.equal(r.move, '180')
  assert.equal(r.backwards, true)
  assert.equal(r.points, baseline.points)
})

test('a long hold can land a 540 in switch while a short hop cannot start a spin', () => {
  const r = takeoff('board')
  land(r, -1.5)
  assert.equal(r.move, '540')
  assert.equal(r.backwards, true)
  const hop = start('freeride')
  advance(hop, { jump: true })
  while (hop.air) advance(hop, { spin: 1 })
  assert.equal(hop.backwards, false)
})

test('a backwards sled freewheels downhill, ignores gas and only drives after facing forward', () => {
  const r = land(takeoff('sled'), 0.5, { tuck: true })
  const free = { ...r }
  const travel = r.trackTravel
  for (let i = 0; i < 80; i++) {
    const s = r.s
    advance(r, { tuck: true })
    advance(free, {})
    assert.ok(r.s > s)
    assert.equal(r.speed, free.speed)
  }
  assert.ok(r.trackTravel < travel)
  const regular = land(takeoff('sled', true), 0.5)
  const idle = { ...regular }
  for (let i = 0; i < 80; i++) {
    advance(regular, { tuck: true })
    advance(idle, {})
  }
  assert.ok(regular.speed > idle.speed)
})

test('releasing a direction carried through takeoff can land a half turn', () => {
  const r = takeoff('board')
  for (let i = 0; i < 20; i++) advance(r, { spin: -1 })
  assert.ok(r.spin < 0 && r.spin > -0.2)
  land(r, -0.5)
  assert.equal(r.move, '180')
  assert.equal(r.backwards, true)
})

test('the sled can link two natural jumps while holding gas, returning to power on the second landing', () => {
  const r = land(takeoff('sled'), 0.5)
  while (r.s < 200 && !canTrick(r)) {
    advance(r, { tuck: true })
    assert.equal(r.backwards, true)
    assert.equal(r.tuck, 0)
  }
  assert.ok(canTrick(r))
  land(r, 0.5, { tuck: true })
  assert.equal(r.move, 'Switch 180')
  assert.equal(r.backwards, false)
  advance(r, { tuck: true })
  assert.ok(r.tuck > 0)
})

test('a slightly off-centre landing settles into switch without snapping the pose', () => {
  const r = takeoff('skis')
  const baseline = land({ ...r }, 0.5)
  while (r.time < baseline.time - 0.51) advance(r, {})
  while (r.air && r.spin > -0.42) advance(r, { spin: -1 })
  while (r.air) {
    const yaw = ridingYaw(r)
    advance(r, {})
    assert.ok(Math.cos(ridingYaw(r) - yaw) > 0.995)
  }
  assert.equal(r.move, '180')
  assert.ok(Math.abs(r.settle) > 0.1)
  for (let i = 0; i < 36; i++) advance(r, {})
  assert.ok(Math.abs(r.settle) < 0.01)
  assert.ok(Math.cos(ridingYaw(r)) < -0.999)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { start, advance, dt, canTrick, ridingYaw, trickScore } from '../src/run.js'

function takeoff(ride = 'board') {
  const r = start('freestyle', 'ambre', ride)
  while (r.s < 53) advance(r, { tuck: r.s > 38 })
  advance(r, { jump: true })
  while (r.air && !canTrick(r)) advance(r, {})
  assert.ok(canTrick(r))
  return r
}

function run(r, seconds, input) {
  for (let i = 0; i < Math.round(seconds / dt); i++) advance(r, input)
}
function land(r, input = {}) {
  while (r.air) advance(r, input)
}

for (const ride of ['board', 'skis', 'sled']) {
  test(ride + ' a tap only nudges the pose, with no free spin, flip or credit', () => {
    for (const input of [{ spin: 1 }, { flip: -1 }, { jump: true }]) {
      const r = takeoff(ride)
      run(r, 0.05, input)
      run(r, 0.26, {})
      assert.ok(Math.abs(r.spin) < 0.07 && Math.abs(r.flip) < 0.07)
      assert.equal(trickScore(r), null)
      land(r)
      assert.equal(r.stumble, 0)
      assert.equal(r.backwards, false)
      assert.equal(r.points, 0)
    }
  })

  test(ride + ' holds turn continuously, release brakes it and opposite input unwinds it', () => {
    const r = takeoff(ride)
    run(r, 0.28, { spin: 1 })
    const part = r.spin
    assert.ok(part > 0.13 && part < 0.35)
    run(r, 0.24, {})
    assert.ok(Math.abs(part - r.spin) < 0.045)
    const released = ridingYaw(r)
    run(r, 0.2, {})
    assert.ok(Math.abs(released - ridingYaw(r)) < 0.002)
    assert.equal(trickScore(r), null)
    run(r, 0.28, { spin: -1 })
    land(r)
    assert.equal(r.stumble, 0)
    assert.equal(r.points, 0)
    assert.equal(r.backwards, false)
  })

  test(ride + ' can trim a flip independently of a spin', () => {
    const r = takeoff(ride)
    while (r.air && r.spin < 0.42) advance(r, { spin: 1, flip: -1 })
    const half = r.spin
    while (r.air && r.flip > -0.94) advance(r, { flip: -1 })
    assert.ok(Math.abs(r.spin - half) < 0.045 && r.flip < -0.9)
    land(r)
    assert.equal(r.move, '180 + Backflip')
    assert.ok(r.points > 750)
    assert.equal(r.backwards, true)
  })
}

test('holding through touchdown still rotates past a full turn and loses the trick', () => {
  const r = takeoff()
  run(r, 1.3, { spin: 1 })
  assert.ok(r.spin > 1.18)
  const angle = r.spin
  land(r, { spin: 1 })
  assert.ok(angle > 1 && r.stumble > 0)
  assert.equal(r.move, 'Rough landing')
  assert.equal(r.points, 0)
})

test('release tolerance favours a nearly straight landing and rejects a sideways board or inverted flip', () => {
  for (const spin of [-1, 0, 0.5, 1.5]) {
    for (const [error, ok] of [
      [-0.08, true],
      [0.08, true],
      [0.13, false],
      [-0.21, false],
    ]) {
      const r = takeoff()
      r.spin = spin + error
      assert.equal(!!trickScore(r), ok && spin !== 0)
      land(r)
      assert.equal(!r.stumble, ok)
      assert.equal(r.points > 0, ok && spin !== 0)
    }
  }
  for (const flip of [0.47, -0.67, 0.88, 1.12]) {
    const r = takeoff()
    r.flip = flip
    land(r)
    assert.equal(r.move, 'Rough landing')
    assert.equal(r.points, 0)
  }
})

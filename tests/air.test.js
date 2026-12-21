import test from 'node:test'
import assert from 'node:assert/strict'
import { start, advance, dt, canTrick, ridingYaw, trickScore, releasePose } from '../src/run.js'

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

function beforeContact(r, input = {}) {
  let last
  while (r.air) {
    last = { ...r }
    advance(r, input)
  }
  return last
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

test('a released spin can land up to 45 degrees off in either direction without awarding an extra half turn', () => {
  for (const spin of [-1, 0, 0.5, 1.5]) {
    for (const [error, ok] of [
      [-45, true],
      [45, true],
      [-46, false],
      [46, false],
      [-90, false],
    ]) {
      const r = takeoff()
      r.spin = spin + error / 360
      assert.equal(!!trickScore(r), ok && spin !== 0)
      land(r)
      assert.equal(!r.stumble, ok)
      assert.equal(r.points > 0, ok && spin !== 0)
      if (ok && spin) {
        assert.equal(r.move, String(360 * Math.abs(spin)))
        assert.equal(r.backwards, !Number.isInteger(spin))
      }
    }
  }
})

test('frontflips and backflips share the 45 degree margin, including in combination with a spin', () => {
  for (const sign of [-1, 1]) {
    for (const error of [-180, -46, -45, 45, 46]) {
      const r = takeoff()
      r.spin = (sign * (180 - 42)) / 360
      r.flip = (sign * (360 + error)) / 360
      const ok = Math.abs(error) <= 45
      const pending = trickScore(r)
      assert.equal(!!pending, ok)
      land(r)
      assert.equal(!r.stumble, ok)
      assert.equal(r.points > 0, ok)
      assert.equal(r.move, ok ? (sign > 0 ? '180 + Frontflip' : '180 + Backflip') : 'Rough landing')
    }
  }
})

test('letting go of a grab on the last tick counts even as the arm swings back', () => {
  for (const ride of ['board', 'skis', 'sled']) {
    const r = takeoff(ride)
    const last = beforeContact(r, { grab: true })
    assert.equal(r.move, 'Rough landing')
    assert.equal(r.points, 0)
    advance(last, { grab: false })
    assert.equal(last.air, 0)
    assert.ok(last.grab > 0.8)
    assert.ok(last.points > 0)
    assert.equal(last.stumble, 0)
  }
})

test('releasing on cue lands spins and flips throughout a window of at least 200 ms', () => {
  for (const ride of ['board', 'skis', 'sled']) {
    for (const input of [{ spin: 1 }, { flip: -1 }]) {
      const r = takeoff(ride)
      let ticks = 0
      while (r.air) {
        advance(r, input)
        if (!r.air) break
        const preview = releasePose(r)
        if (!preview.aligned || !(input.spin ? preview.spins === 0.5 : preview.flips === 1)) continue
        ticks++
        const released = { ...r }
        land(released)
        assert.equal(released.move, input.spin ? '180' : 'Backflip', ride + ' at ' + (r.spin || r.flip) * 360)
      }
      assert.ok(ticks * dt >= 0.2, ride + ' release window ' + ticks * dt)
    }
  }
})

test('the release cue cannot rely on coasting through the snow', () => {
  const r = takeoff()
  const last = beforeContact({ ...r })
  const rotation = { spin: 130 / 360, spinRate: 1 / 0.87 }
  assert.ok(releasePose({ ...r, ...rotation }).aligned)
  Object.assign(last, rotation)
  assert.equal(releasePose(last).aligned, false)
  advance(last, {})
  assert.equal(last.air, 0)
  assert.equal(last.move, 'Rough landing')
})

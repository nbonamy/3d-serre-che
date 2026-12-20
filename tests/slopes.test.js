import test from 'node:test'
import assert from 'node:assert/strict'
import { start, advance, coast, clamp, canPop, score, slopes } from '../src/run.js'

test('each descent has its own distance, line and records', () => {
  const starts = Object.keys(slopes).map((id) => start('freeride', id))
  assert.equal(starts.length, 5)
  for (const key of ['finish', 'centre', 'height', 'id']) {
    assert.equal(new Set(starts.map((r) => r.course[key])).size, 5)
  }
})

for (const id of ['cape', 'birch', 'gorge', 'bell']) {
  test(id + ' has a continuous line, playable takeoffs and a runout in every mode', () => {
    for (const mode of ['freeride', 'freestyle', 'race']) {
      const r = start(mode, id)
      const { finish, centre, width, height, jumps, gates, hazards } = r.course
      for (const h of hazards)
        assert.ok(Math.abs(h.x - centre(h.s)) + h.radius < width(h.s), JSON.stringify(h))
      for (const j of jumps) {
        assert.ok(canPop({ ...r, x: j.x, s: j.s - 2 }))
        assert.ok(height(j.x, j.s) - height(j.x, j.s + 3) > 1)
      }
      let flight = 0
      while (!r.finished && r.time < 115) {
        const gate = gates[r.next]
        const target = gate ? gate.x : centre(r.s + 12)
        advance(r, { turn: clamp((target - r.x - r.heading * r.speed * 0.62) * 0.19, -1, 1) })
        assert.ok(Math.abs(r.x - centre(r.s)) <= width(r.s) + 1e-6)
        assert.ok(r.y >= height(r.x, r.s) - 1e-6)
        flight = Math.max(flight, r.air)
      }
      assert.equal(r.s, finish)
      if (mode === 'race') {
        assert.ok(gates.length >= 10)
        assert.equal(r.hits, gates.length)
      }
      if (mode === 'freestyle') assert.ok(flight > 1)
      if (mode === 'freeride') assert.equal(r.collisions, 0)
      const result = score(r)
      for (let i = 0; i < 600; i++) coast(r)
      assert.equal(score(r), result)
      assert.equal(r.speed, 0)
      assert.equal(r.air, 0)
    }
  })
}

test('Black Cape lets a tucked rider skim two rollers and launch from the third', () => {
  const r = start('freeride', 'cape')
  const peaks = []
  let peak = 0
  while (r.s < 260) {
    const takeoff = r.s >= 184 && r.s < 187 && canPop(r)
    const airborne = r.air > 0
    const turn = clamp((r.course.centre(r.s + 12) - r.x - r.heading * r.speed * 0.62) * 0.19, -1, 1)
    advance(r, { turn, tuck: r.s < 184, jump: takeoff })
    peak = Math.max(peak, r.y - r.course.height(r.x, r.s))
    if (airborne && !r.air) {
      peaks.push(peak)
      peak = 0
    }
  }
  assert.equal(peaks.length, 3)
  assert.ok(peaks[0] < 1.2 && peaks[1] < 1.2 && peaks[2] > 5)
})

test('the forest opens onto slippery ice, while the gorge has alternating high banks', () => {
  const { icy, depth, centre } = slopes.birch.modes.freeride
  assert.ok(depth(0, 360) > 0.7)
  assert.ok(!icy(centre(600), 600) && icy(centre(1140), 1140))
  const gorge = slopes.gorge.modes.freeride
  const difference = (s) => gorge.height(gorge.centre(s) + 10, s) - gorge.height(gorge.centre(s) - 10, s)
  assert.ok(difference(175) > 2 && difference(245) < -2)
})

test('all four new parks have a line for combining tricks without collisions', () => {
  for (const id of ['cape', 'birch', 'gorge', 'bell']) {
    const r = start('freestyle', id)
    while (!r.finished && r.time < 100) {
      const lip = r.course.jumps.find((j) => j.s > r.s)
      const remaining = lip ? lip.s - r.s : Infinity
      const aim = remaining < 46 ? lip.x : r.course.centre(r.s + 12)
      const jump = remaining < 3 && canPop(r)
      advance(r, {
        turn: clamp((aim - r.x - r.heading * r.speed * 0.62) * 0.19, -1, 1),
        jump,
        tuck: remaining < 14 && !jump,
        spin: !r.spins && r.air ? 1 : 0,
        grab: r.air > 0.3 && r.air < 0.68,
      })
    }
    assert.ok(r.finished)
    assert.equal(r.collisions, 0, id)
    assert.ok(r.landings >= 8 && r.points > 4000, id)
    assert.match(r.bestTrick.name, /360 \+ Grab/)
  }
})

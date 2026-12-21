import test from 'node:test'
import assert from 'node:assert/strict'
import { start, advance, slopes, coast, canPop } from '../src/run.js'

function sample(ride, input, steps) {
  const r = start('freeride', 'ambre', ride)
  for (let i = 0; i < steps; i++) advance(r, input)
  return r
}

test('skis change edges quickest, a sled takes a wider arc and has a powered track', () => {
  const [skis, board, sled] = ['skis', 'board', 'sled'].map((ride) => sample(ride, { turn: 1 }, 56))
  assert.ok(skis.heading > board.heading * 1.1)
  assert.ok(sled.heading < board.heading * 0.85)
  assert.ok(sample('sled', { tuck: true }, 125).speed > sample('sled', {}, 125).speed + 3)
  assert.ok(sample('sled', { tuck: true, brake: true }, 125).speed < sled.speed)
  assert.deepEqual(board, sample(undefined, { turn: 1 }, 56))
})

for (const ride of ['skis', 'sled']) {
  test(ride + ' can land a spin with a signature trick', () => {
    const r = start('freestyle', 'ambre', ride)
    while (r.time < 8 && !r.landings) {
      const pop = r.s >= 51 && r.s < 55 && canPop(r)
      advance(r, {
        jump: pop,
        tuck: r.s > 38 && r.s < 51,
        spin: r.air && !r.spins ? 1 : 0,
        grab: r.air > 0.2 && r.air < 0.65,
      })
    }
    assert.ok(r.points > 700)
    assert.equal(r.bestTrick.name, ride === 'skis' ? '360 + Mute grab' : '360 + No-hander')
  })
  test(ride + ' reaches the finish on every course and stops even under throttle', () => {
    for (const id of Object.keys(slopes))
      for (const mode of ['race', 'freeride', 'freestyle']) {
        const r = start(mode, id, ride)
        assert.equal(r.ride, ride)
        while (!r.finished && r.time < 200) advance(r, { tuck: true })
        assert.ok(r.finished, id + ' ' + mode)
        for (let i = 0; i < 720; i++) coast(r)
        assert.equal(r.speed, 0)
        assert.equal(r.air, 0)
      }
  })
}

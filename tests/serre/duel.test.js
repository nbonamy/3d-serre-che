import '../../src/setup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Heat, validSetup } from '@nbonamy/3d-snow-sim/duel.js'
import { starts } from '@nbonamy/3d-snow-sim/explore/index.js'
import { openCourse } from '@nbonamy/3d-snow-sim/explore/course.js'
import { start } from '@nbonamy/3d-snow-sim/run.js'
import { network, terrain } from './data.js'

const g = network()
const wire = (v) => JSON.parse(JSON.stringify(v))
function pair(id) {
  const course = openCourse(g, terrain, starts[id].departure)
  const [host, guest] = [true, false].map((flag) => new Heat(flag, start('explore', course, 'skis')))
  function step(a = {}, b = a, ticks = 1) {
    for (let i = 0; i < ticks; i += 6) {
      const t = host.tick + Math.min(ticks - i, 6)
      host.step(t, () => a)
      guest.step(t, () => b)
      host.accept(wire(guest.inputs()))
      assert.equal(host.peerTick, t)
      assert.ok(guest.sync(wire(host.snapshot(true))))
    }
    for (const [me, seen] of [
      [host.me, guest.other],
      [guest.me, host.other],
    ]) {
      const { course: _, ...pose } = me
      const { course: __, ...other } = seen
      assert.deepEqual(wire(pose), wire(other))
    }
  }
  return { host, guest, step }
}

test('every explore start supports two lanes on the correct terrain, with signed world positions', () => {
  const settings = { run: 'explore', weather: 'sunny', night: false, ride: 'skis' }
  for (const slope of Object.keys(starts)) {
    assert.ok(validSetup({ ...settings, slope }))
    assert.ok(!validSetup({ ...settings, slope, run: 'race' }))
    const { host, guest, step } = pair(slope)
    assert.equal(host.me.exit, starts[slope].departure)
    assert.ok(Math.abs(Math.hypot(host.me.x - guest.me.x, host.me.s - guest.me.s) - 1.88) < 0.001)
    for (const r of [host.me, guest.me]) assert.equal(r.y, terrain.sample(r.x, r.s))
    step({ turn: -1 }, { turn: 1 }, 24)
    assert.ok(host.standings().gap > 1)
    assert.equal(host.standings().gap, guest.standings().gap)
  }
  assert.ok(!validSetup({ ...settings, slope: 'alphand' }))
})

test('the host checks boarding distance, recovery and lift taps survive reconciliation exactly once', () => {
  const { host, guest, step } = pair('aravet')
  const lift = g.lifts.get('villeneuve/foret').number
  step({}, { lift: g.lifts.get('monetier/yret').number })
  assert.equal(guest.me.leg, 0)
  step({}, {}, 750)
  assert.equal(g.boarding(guest.me.x, guest.me.s)?.number, lift)
  step({}, { lift })
  assert.equal(guest.me.leg, 1)
  assert.equal(host.other.exit, 'hub/return')
  assert.equal(host.me.leg, 0)
  step({ lift }, { recover: true })
  assert.equal(guest.me.leg, 2)
  assert.equal(host.me.exit, 'hub/return')
  host.step(host.tick + 24, () => ({}))
  assert.equal(host.opponent().leg, 2)
  const bad = wire(host.snapshot(true))
  bad.guest.exit = 'nowhere'
  assert.equal(guest.sync(bad), false)
  const input = { from: host.peerTick, keys: [127 | (1 << 8) | (1 << 10) | (63 << 18)] }
  host.accept(input)
  assert.equal(host.peerTick, input.from)
})

test('a Corneilles rejoin uses the requesting skier’s position and survives a room checkpoint', () => {
  const { host, guest, step } = pair('monetier-cucumelle')
  const walk = { teleport: guest.me.course.travel.hike }
  step({}, walk)
  assert.equal(guest.me.exit, g.hike.id)
  for (let i = 0; i < 60 && !g.hike.action(guest.me); i++) step({}, {}, 60)
  const here = g.hike.position(guest.me)
  assert.ok(here.lost)
  step(walk, walk)
  // The host stayed on Eychauda and is no longer within walking range.
  assert.equal(host.me.leg, 0)
  assert.equal(guest.me.leg, 2)
  assert.equal(host.other.exitAt, Math.floor(here.at - 40))
  const { x, s } = guest.me
  step({}, {}, 120)
  step({}, { recover: true })
  assert.deepEqual([host.other.x, host.other.s], [x, s])
})

test('one skier can order lunch while the other continues, including a full checkpoint at the table', () => {
  const { host, guest, step } = pair('echaillon')
  step({ dine: true })
  assert.equal(guest.me.dining, false)
  for (let i = 0; !guest.me.course.canDine(guest.me) && i < 320; i++) step({}, {}, 12)
  assert.ok(guest.me.course.canDine(guest.me))
  step({}, { dine: true })
  assert.equal(host.other.dining, true)
  const time = guest.me.time
  step({ tuck: true }, {}, 240)
  assert.equal(guest.me.time, time)
  assert.ok(host.me.time > time + 1.9)
  step({}, { dine: true })
  assert.equal(host.other.dining, false)
  assert.equal(host.other.line, g.restaurant.exit.id)
})

test('both riders can teleport separately without credit, prediction repeats or out-of-range moves', () => {
  const { host, guest, step } = pair('serre')
  const travel = host.me.course.travel
  const piste = travel.pistes.find(item => item.id === 'villeneuve/foret')
  step({ teleport: travel.restaurant.teleport }, { teleport: piste.teleport })
  assert.equal(host.other.line, 'hub/foret-high')
  assert.equal(host.me.line, 'villeneuve/restaurant-approach')
  assert.ok(host.me.course.canDine(host.me))
  assert.equal(guest.me.travelled, 0)
  assert.equal(guest.other.travelled, 0)
  host.step(host.tick + 15, () => ({}))
  assert.equal(host.opponent().leg, 1)
  assert.ok(host.opponent().travelled > 0)
  const before = host.peerTick
  host.accept({ from: before, keys: [2 ** 26 + 999999] })
  assert.equal(host.peerTick, before)
  const bad = wire(host.snapshot(true))
  bad.guest.exitAt = 99999
  assert.equal(guest.sync(bad), false)
})

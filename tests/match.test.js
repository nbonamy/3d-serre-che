import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../src/match.js'
import { Heat } from '../src/duel.js'
import { start } from '../src/run.js'

const options = { run: 'race', ride: 'board', slope: 'ambre', night: false, weather: 'sunny' }
const idle = () => ({})
const open = () => {
  const roster = [
    { id: 'p1', connected: true },
    { id: 'p2', connected: true },
  ]
  let time = 10000
  function mock(id) {
    return Object.assign(new EventTarget(), {
      id,
      hostId: 'p1',
      isHost: id === 'p1',
      connected: true,
      players: roster,
      now: () => time,
      emit(event, detail) {
        this.dispatchEvent(new CustomEvent(event, { detail }))
      },
      lock(locked) {
        this.locked = locked
      },
      leave() {
        this.emit('close', 'left')
      },
    })
  }
  const a = mock('p1'),
    b = mock('p2')
  a.publish = (data) => {
    a.snapshot = b.snapshot = { data: JSON.parse(JSON.stringify(data)) }
    b.emit('snapshot', b.snapshot)
  }
  b.send = (data) => a.emit('message', { from: b.id, data })
  const host = new Match(a, options, () => {})
  host.open()
  const guest = new Match(b, options, () => {})
  guest.open()
  return {
    a,
    b,
    host,
    guest,
    tick(ms) {
      time += ms
    },
  }
}
const ready = (m) => m.loaded(new Heat(m.host, start(m.settings.run, m.settings.slope, m.settings.ride)))

test('host selects the event, locks admission and waits for both course loads before countdown', () => {
  const { a, host, guest, tick } = open()
  guest.choose({ ...options, ride: 'skis' })
  guest.start()
  assert.equal(guest.phase, 'lobby')
  assert.deepEqual(host.settings, options)
  host.choose({ ...options, ride: 'sled', night: true, ghost: { name: 'YOU' } })
  assert.deepEqual(guest.settings, { ...options, ride: 'sled', night: true })
  host.start()
  assert.equal(a.locked, true)
  ready(host)
  tick(5000)
  assert.equal(host.phase, 'loading')
  assert.equal(guest.phase, 'loading')
  ready(guest)
  assert.equal(host.countdown, 3)
  tick(2004)
  assert.equal(guest.countdown, 1)
  tick(1050)
  host.frame(idle)
  guest.frame(idle)
  assert.equal(host.heat.tick, 6)
  assert.equal(guest.heat.tick, 6)
  assert.deepEqual(host.heat.other, guest.heat.me)
  assert.equal(host.heat.me.ride, 'sled')
})

test('room controls are host-only except asking to pause, ignore stale and forged inputs', () => {
  const { a, host, guest, tick } = open()
  host.start()
  ready(guest)
  ready(host)
  tick(3150)
  host.frame(idle)
  a.emit('message', { from: 'p3', data: { action: 'pause', round: 1 } })
  assert.equal(host.phase, 'running')
  guest.frame(idle)
  guest.pause()
  const at = host.heat.tick
  assert.equal(host.phase, 'paused')
  guest.resume()
  guest.lobby()
  assert.equal(guest.phase, 'paused')
  tick(5000)
  host.resume()
  assert.equal(host.countdown, 3)
  tick(3051)
  host.frame(idle)
  assert.equal(host.heat.tick, at + 6)
  host.pause()
  host.lobby()
  assert.equal(a.locked, false)
  host.start()
  ready(host)
  a.emit('message', { from: 'p2', data: { action: 'ready', round: 1 } })
  assert.equal(host.phase, 'loading')
  ready(guest)
  assert.equal(host.round, 2)
  assert.equal(guest.heat.tick, 0)
})
test('disconnect pauses both riders, a returning guest can continue and a departing one frees the seat', () => {
  const { a, b, host, guest } = open()
  host.start()
  ready(host)
  ready(guest)
  b.players[1].connected = false
  a.emit('players')
  assert.equal(host.phase, 'paused')
  host.resume()
  assert.equal(host.phase, 'paused')
  b.players[1].connected = true
  a.emit('players')
  b.emit('reconnected')
  assert.equal(guest.phase, 'paused')
  host.resume()
  assert.equal(guest.phase, 'running')
  a.players.pop()
  a.emit('players')
  assert.equal(host.phase, 'lobby')
  assert.equal(a.locked, false)
  host.start()
  assert.equal(host.phase, 'lobby')
})

test('a malformed host pose cannot change the run state', () => {
  const { a, b, host, guest } = open()
  host.start()
  ready(host)
  ready(guest)
  const data = a.snapshot.data
  for (const change of [
    { leader: { ...data.leader, x: NaN } },
    { key: -1 },
    { ack: 1000 },
    { leader: { ...data.leader, s: -1 } },
    { leader: { ...data.leader, hits: -1 } },
    { guest: { ...data.guest, pendingGates: 1 } },
    { guest: { ...data.guest, next: -42 } },
  ]) {
    b.emit('snapshot', { data: { ...data, ...change, phase: 'paused' } })
    assert.equal(guest.phase, 'running')
    assert.equal(guest.heat.other.s, 0)
  }
})

test('a late freestyle finish ignores pauses, reconnection time and the next countdown', () => {
  const { host, guest, a, b, tick } = open()
  host.choose({ ...options, run: 'freestyle' })
  host.start()
  ready(host)
  ready(guest)
  tick(3000)
  const first = host.heat.me
  Object.assign(first, { s: first.course.finish, finished: true, speed: 0 })
  function check(ms, penalty) {
    tick(ms)
    host.frame(idle)
    guest.frame(idle)
    assert.equal(host.heat.standings().rival, -penalty)
    assert.equal(guest.heat.standings().you, -penalty)
  }
  check(501, 50)
  guest.pause()
  check(5000, 50)
  host.resume()
  check(3000, 50)
  check(251, 75)
  b.players[1].connected = false
  a.emit('players')
  check(7000, 75)
  b.players[1].connected = true
  b.emit('reconnected')
  host.resume()
  check(3251, 100)
})

test('both riders can rematch or change the event in the same room after a finish', () => {
  const { host, guest, tick, a } = open()
  host.start()
  for (const round of [1, 2]) {
    ready(host)
    ready(guest)
    tick(3100)
    host.frame(idle)
    guest.frame(idle)
    host.heat.me.finished = host.heat.other.finished = true
    host.frame(idle)
    assert.equal(guest.phase, 'finished')
    guest.lobby()
    assert.equal(host.phase, 'finished')
    if (round === 1) {
      host.start()
      assert.equal(guest.phase, 'loading')
      assert.deepEqual(guest.settings, options)
    }
  }
  host.lobby()
  assert.equal(guest.phase, 'lobby')
  assert.equal(a.locked, false)
  assert.equal(guest.heat, null)
  const next = { ...options, run: 'freestyle', slope: 'hirafu', ride: 'skis' }
  host.choose(next)
  host.start()
  assert.deepEqual(guest.settings, next)
  assert.equal(guest.round, 3)
})

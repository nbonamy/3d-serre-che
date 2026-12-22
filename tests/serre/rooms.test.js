import test from 'node:test'
import assert from 'node:assert/strict'
import { createRooms } from '../../src/serre/relay.js'

function enter(service, options = {}) {
  const events = []
  const wire = service((packet) => events.push(structuredClone(packet)))
  wire.read({ type: 'enter', ...options })
  return { ...wire, events, welcome: events[0], last: () => events.at(-1) }
}

test('two riders share host setup and inputs, closing the room releases everyone', () => {
  const service = createRooms()
  const host = enter(service)
  const { code, id, token } = host.welcome
  assert.match(code, /^[A-HJ-NP-Z2-9]{6}$/)
  assert.ok(token && id)
  const setup = { phase: 'lobby', round: 0, settings: { slope: 'serre' } }
  host.read({ type: 'snapshot', data: setup })
  const guest = enter(service, { code })
  assert.deepEqual(guest.welcome.snapshot, { data: setup })
  assert.equal(guest.welcome.hostId, id)
  assert.ok(!JSON.stringify(guest.welcome).includes(token))
  assert.equal(host.last().players.length, 2)
  assert.equal(enter(service, { code }).last().reason, 'full')
  guest.read({ type: 'snapshot', data: { phase: 'fake' } })
  assert.equal(host.last().type, 'players')
  guest.read({ type: 'message', from: id, data: { action: 'ready' } })
  assert.equal(host.last().from, guest.welcome.id)
  assert.deepEqual(host.last().data, { action: 'ready' })
  host.read({ type: 'lock', locked: true })
  assert.equal(enter(service, { code }).last().reason, 'locked')
  host.read({ type: 'snapshot', data: { phase: 'loading' } })
  assert.equal(guest.last().data.phase, 'loading')
  host.read({ type: 'leave' })
  assert.equal(guest.last().reason, 'host-left')
  assert.equal(enter(service, { code }).last().reason, 'not-found')
})

test('interruption reserves the same seat, stale sockets cannot publish or evict the new owner', async () => {
  const service = createRooms(30)
  const host = enter(service)
  const { code } = host.welcome
  const guest = enter(service, { code })
  guest.disconnect()
  assert.equal(host.last().players[1].connected, false)
  assert.equal(enter(service, { code, token: 'invalid' }).last().reason, 'not-found')
  assert.equal(enter(service, { code }).last().reason, 'full')
  const same = enter(service, { code, token: guest.welcome.token })
  assert.equal(host.last().players[1].connected, true)
  assert.equal(same.welcome.id, guest.welcome.id)
  guest.read({ type: 'leave' })
  assert.equal(host.last().players.length, 2)
  same.disconnect()
  await new Promise((resolve) => setTimeout(resolve, 70))
  assert.equal(host.last().players.length, 1)
  host.read({ type: 'leave' })
})

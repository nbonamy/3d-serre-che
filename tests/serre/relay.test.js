import assert from 'node:assert/strict'
import { on, once } from 'node:events'
import test from 'node:test'
import { WebSocket } from 'ws'
import { createRoomServer } from '../../tools/serre/rooms.js'

const site = new URL('https://serre-che.example')

test('the production relay serves only its own game behind the HTTPS proxy', { timeout: 5000 }, async (t) => {
  const server = createRoomServer(site)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const sockets = []
  t.after(() => {
    for (const socket of sockets) socket.terminate()
    server.close()
  })
  const address = '127.0.0.1:' + server.address().port
  assert.equal((await fetch('http://' + address + '/')).status, 404)

  async function connect(origin = site.origin, host = site.host, path = '/serre-che-room') {
    const ws = new WebSocket('ws://' + address + path, { origin, headers: { Host: host } })
    sockets.push(ws)
    await once(ws, 'open')
    return ws
  }
  await assert.rejects(connect('http://' + site.host))
  await assert.rejects(connect('https://other.example'))
  await assert.rejects(connect(site.origin, 'other.example'))
  await assert.rejects(connect(site.origin, site.host, '/other'))

  async function enter(ws, code) {
    ws.send(JSON.stringify({ type: 'enter', code }))
    const [welcome] = await once(ws, 'message')
    return JSON.parse(welcome)
  }
  const host = await connect()
  const room = await enter(host)
  const updates = on(host, 'message')
  const guest = await connect()
  const joined = await enter(guest, room.code)
  assert.equal(joined.hostId, room.id)
  assert.equal(joined.players.length, 2)
  guest.send(JSON.stringify({ type: 'message', data: { ready: true } }))
  for await (const [message] of updates) {
    const packet = JSON.parse(message)
    if (packet.type === 'players') continue
    assert.deepEqual(packet, { type: 'message', from: joined.id, data: { ready: true } })
    break
  }
})

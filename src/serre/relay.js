// The same two-seat relay runs in the local preview and in a SharedWorker
// for a static copy. Only a host can admit players and publish checkpoints.
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
function invite() {
  const values = crypto.getRandomValues(new Uint8Array(6))
  return Array.from(values, (v) => alphabet[v % alphabet.length]).join('')
}
function roster(room) {
  return room.seats.map((s) => ({ id: s.id, connected: !!s.send }))
}
function notify(room) {
  const players = roster(room)
  for (const seat of room.seats) seat.send?.({ type: 'players', players })
}

export function createRooms(grace = 20000) {
  const rooms = new Map()
  return function attach(send) {
    let room,
      seat,
      closed = false
    function end(reason) {
      closed = true
      send({ type: 'close', reason })
    }
    function enter({ code, token }) {
      if (token) {
        room = rooms.get(code)
        seat = room?.seats.find((s) => s.token === token)
        if (!seat || seat.send) return end('not-found')
        clearTimeout(seat.expiry)
        seat.send = send
      } else {
        if (code) {
          room = rooms.get(code)
          if (!room || !room.seats[0].send) return end('not-found')
          if (room.locked) return end('locked')
          if (room.seats.length === 2) return end('full')
        } else {
          if (rooms.size >= 64) return end('busy')
          do {
            code = invite()
          } while (rooms.has(code))
          room = { code, seats: [], locked: false }
          rooms.set(code, room)
        }
        seat = { id: crypto.randomUUID(), token: crypto.randomUUID(), send }
        room.seats.push(seat)
      }
      send({
        type: 'welcome',
        code,
        id: seat.id,
        token: seat.token,
        hostId: room.seats[0].id,
        players: roster(room),
        snapshot: room.snapshot,
        now: Date.now(),
      })
      notify(room)
    }
    function release() {
      if (seat === room.seats[0]) {
        rooms.delete(room.code)
        const guest = room.seats[1]
        if (guest) {
          clearTimeout(guest.expiry)
          guest.send?.({ type: 'close', reason: 'host-left' })
        }
        room.seats.length = 0
      } else if (seat === room.seats[1]) {
        room.seats.pop()
        notify(room)
      }
    }
    function disconnect() {
      if (closed) return
      closed = true
      if (!seat || seat.send !== send || !room.seats.includes(seat)) return
      seat.send = null
      notify(room)
      seat.expiry = setTimeout(release, grace)
      seat.expiry.unref?.()
    }
    function read(packet) {
      if (closed || !packet) return
      const { type, data } = packet
      if (!seat) return type === 'enter' ? enter(packet) : end('not-found')
      if (seat.send !== send || !room.seats.includes(seat)) return
      if (type === 'leave') {
        release()
        end('left')
      } else if (type === 'ping') {
        send({ type: 'pong', now: Date.now(), sent: packet.sent })
      } else if (seat === room.seats[0]) {
        if (type === 'lock') room.locked = !!packet.locked
        if (type === 'snapshot') {
          room.snapshot = { data }
          room.seats[1]?.send?.({ type, data })
        }
      } else if (type === 'message') room.seats[0].send?.({ type, from: seat.id, data })
    }
    return { read, disconnect }
  }
}

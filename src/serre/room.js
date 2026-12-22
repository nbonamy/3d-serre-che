// Vite advertises a local, same-origin relay. A plain static build can
// also play between tabs of the same browser without a WebSocket server.
async function transport() {
  const response = await fetch(location.href, { method: 'HEAD', cache: 'no-store' })
  return response.headers.get('X-Serre-Che-Rooms') === 'local'
}
function channel(local, open, receive, disconnected) {
  if (!local) {
    const worker = new SharedWorker(new URL('./room-worker.js', import.meta.url), { type: 'module' })
    const { port } = worker
    worker.onerror = disconnected
    port.onmessage = (event) => receive(event.data)
    queueMicrotask(open)
    return { send: (packet) => port.postMessage(packet), close: () => port.close() }
  }
  const url = new URL('/serre-che-room', location.href)
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  const socket = new WebSocket(url)
  socket.onopen = open
  socket.onmessage = (event) => receive(JSON.parse(event.data))
  socket.onclose = disconnected
  return {
    send(packet) {
      if (socket.readyState !== WebSocket.OPEN) throw Error('disconnected')
      if (socket.bufferedAmount > 131072) throw Error('backpressure')
      socket.send(JSON.stringify(packet))
    },
    close: () => socket.close(),
  }
}
export async function connect(code) {
  const local = await transport()
  return new Promise((resolve, reject) => {
    const room = new EventTarget()
    const emit = (type, detail) => room.dispatchEvent(new CustomEvent(type, { detail }))
    let link,
      token,
      offset = 0,
      closed = false,
      retry,
      deadline,
      ping
    function end(reason) {
      if (closed) return
      closed = true
      clearTimeout(retry)
      clearTimeout(deadline)
      clearInterval(ping)
      room.connected = false
      link?.close()
      if (token) emit('close', reason)
      else reject(Error(reason))
    }
    function send(packet) {
      if (!room.connected) throw Error('disconnected')
      link.send(packet)
    }
    Object.assign(room, {
      now: () => Date.now() + offset,
      lock: (locked) => send({ type: 'lock', locked }),
      publish: (data) => send({ type: 'snapshot', data }),
      send: (data) => send({ type: 'message', data }),
      leave() {
        if (room.connected) {
          try {
            send({ type: 'leave' })
          } catch {
            /* Already closing. */
          }
        }
        end('left')
      },
    })
    function receive(packet) {
      if (closed) return
      const { type, data, players } = packet
      if (type === 'close') return end(packet.reason)
      if (type === 'welcome') {
        const reconnecting = !!token
        const { id, hostId, snapshot } = packet
        token = packet.token
        code = packet.code
        offset = packet.now - Date.now()
        clearTimeout(deadline)
        Object.assign(room, { code, id, hostId, players, snapshot, isHost: id === hostId, connected: true })
        ping = setInterval(() => {
          try {
            send({ type: 'ping', sent: Date.now() })
          } catch {
            link.close()
          }
        }, 5000)
        if (reconnecting) emit('reconnected')
        else resolve(room)
      } else if (type === 'players') {
        room.players = players
        emit(type)
      } else if (type === 'snapshot') {
        room.snapshot = { data }
        emit(type, room.snapshot)
      } else if (type === 'message') emit(type, { from: packet.from, data })
      else if (type === 'pong' && Date.now() - packet.sent < 250) {
        const difference = packet.now - (Date.now() + packet.sent) / 2
        offset += (difference - offset) / 4
      }
    }
    function disconnected() {
      if (closed) return
      if (!token) return end('disconnected')
      if (room.connected) {
        room.connected = false
        clearInterval(ping)
        emit('reconnecting')
        deadline = setTimeout(() => end('disconnected'), 16000)
      }
      retry = setTimeout(open, 450)
    }
    function open() {
      if (closed) return
      link = channel(local, () => link.send({ type: 'enter', code, token }), receive, disconnected)
    }
    deadline = setTimeout(() => end('disconnected'), 8000)
    open()
  })
}

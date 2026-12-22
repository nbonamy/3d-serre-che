import { WebSocketServer, WebSocket } from 'ws'
import { createRooms } from '../../src/serre/relay.js'

// Vite dev and preview only. Rooms are held in memory by this game process.
function rooms(server) {
  const http = server.httpServer
  if (!http) return
  const sockets = new WebSocketServer({ noServer: true, maxPayload: 16384, perMessageDeflate: false })
  const attach = createRooms()
  server.middlewares.use((request, response, next) => {
    if (request.method === 'HEAD') response.setHeader('X-Serre-Che-Rooms', 'local')
    next()
  })
  http.on('upgrade', (request, socket, head) => {
    if (request.url !== '/serre-che-room') return
    const { host, origin } = request.headers
    if (!host || (origin !== 'http://' + host && origin !== 'https://' + host)) return socket.destroy()
    sockets.handleUpgrade(request, socket, head, (client) => {
      const session = attach((packet) => {
        if (client.readyState !== WebSocket.OPEN) return
        if (client.bufferedAmount > 262144) return client.terminate()
        client.send(JSON.stringify(packet))
        if (packet.type === 'close') client.close()
      })
      let allowance = 120,
        last = Date.now()
      const timeout = setTimeout(() => client.terminate(), 30000)
      timeout.unref()
      client.on('message', (message, binary) => {
        const now = Date.now()
        allowance = Math.min(120, allowance + (now - last) * 0.06) - 1
        last = now
        if (binary || allowance < 0) return client.terminate()
        timeout.refresh()
        try {
          session.read(JSON.parse(message))
        } catch {
          client.close(1007)
        }
      })
      client.on('error', () => client.terminate())
      client.on('close', () => {
        clearTimeout(timeout)
        session.disconnect()
      })
    })
  })
  http.once('close', () => sockets.close())
}
export const localRooms = { name: 'serre-che-rooms', configureServer: rooms, configurePreviewServer: rooms }

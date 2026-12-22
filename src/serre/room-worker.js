import { createRooms } from './relay.js'

const attach = createRooms()
self.onconnect = ({ ports: [port] }) => {
  let timeout
  const session = attach((packet) => {
    port.postMessage(packet)
    if (packet.type === 'close') {
      clearTimeout(timeout)
      port.close()
    }
  })
  port.onmessage = ({ data }) => {
    clearTimeout(timeout)
    timeout = setTimeout(session.disconnect, 45000)
    session.read(data)
  }
}

import { createRoomServer as create } from '@nbonamy/3d-snow-sim/rooms.js'

export const createRoomServer = site => create('serre-che', site)

if (import.meta.main) {
  createRoomServer(process.env.ROOM_ORIGIN).listen(Number(process.env.PORT), '127.0.0.1')
}

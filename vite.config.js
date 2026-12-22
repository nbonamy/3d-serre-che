import { localRooms } from './tools/serre/rooms.js'

export default {
  resolve: { dedupe: ['three'] },
  plugins: [localRooms],
}

import { snowEngine } from '@nbonamy/3d-engine-snow/vite.js'
import { localRooms } from './tools/serre/rooms.js'

export default {
  build: { rolldownOptions: { input: { index: 'index.html', backup: 'passport/index.html' } } },
  server: { proxy: { '/api/analytics': 'http://127.0.0.1:8787' } },
  plugins: [snowEngine(), localRooms],
}

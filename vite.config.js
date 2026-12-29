import { snowEngine } from '@nbonamy/3d-engine-snow/vite.js'
import { snowSim } from '@nbonamy/3d-snow-sim/vite.js'
import resort from './src/area.js'

export default {
  server: { proxy: { '/api/analytics': 'http://127.0.0.1:8787' } },
  plugins: [snowEngine(), snowSim(resort)],
}

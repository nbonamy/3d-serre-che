// A straight timing lane for game rules, network checkpoints and saved trails.
import { start as begin } from '../src/run.js'
export { advance, coast, dt, score, ridingYaw, ridingPitch } from '../src/run.js'

export const lane = {
  finish: 1020,
  centre: () => 0,
  width: () => 20,
  height: (_, s) => -0.25 * s,
  icy: () => false,
  depth: () => 0,
  launch: 11,
  limit: 31,
  drag: 0.0043,
  hazards: [],
  jumps: [],
  gates: [],
}
const race = { ...lane, gates: [55, 128, 190].map((s, i) => ({ s, x: i % 2 ? -6 : 6 })) }
export function start(mode = 'race', course = mode === 'race' ? race : lane, ride) {
  return begin(mode, course, ride)
}

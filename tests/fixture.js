// Repeatable short test surface for gate, jump, stance, collision and replay physics.
import { start as begin, clamp, zone, dt } from '../src/run.js'
export * from '../src/run.js'

export const finish = 1020
const { sin, cos, abs } = Math
export const centre = (s) => 7 * sin(s * 0.022) + 4 * sin(s * 0.043) - 3 * sin(s * 0.013)
export const chute = (s) => zone(s, 115, 352, 72)
export const glacier = (s) => zone(s, 503, 698, 55)
export const glade = (s) => zone(s, 307, 548, 49) + zone(s, 711, 1030, 60)
// The piste is groomed up to the markers. Across them the snow rolls
// into banks, stands of trees, canyon walls and village streets.
function shoulders(groomed, finish) {
  return (s, side = 0) => {
    const w = groomed(s)
    if (!side) return w
    const extra = 9 - 5 * chute(s) - (side > 0 ? 7 : 3) * glacier(s)
    return w + extra * clamp((finish - s - 8) / 60)
  }
}

export const width = shoulders(
  (s) =>
    14 +
    1.4 * cos(s * 0.046) -
    6 * chute(s) +
    3.6 * glade(s) -
    3 * glacier(s) +
    3 * zone(s, 40, 129, 35) -
    4.8 * zone(s, 677, 765, 38),
  finish,
)
export const iceCentre = (s) => 3.5 - 2 * sin(s * 0.105)
export const iceWidth = (s) => Math.min(7.7 + 1.5 * sin(s * 0.081), (s - 542) * 0.43, (665 - s) * 0.4)
export const icy = (x, s) => abs(x - centre(s) - iceCentre(s)) < iceWidth(s)
export const lips = [108, 245, 423, 515, 716, 849, 951]

const kickers = [55, 151, 257, 371, 479, 582, 681, 795, 910]
// Roll off the quadratic bank at the edge so a crossing is playable.
// Physics, board tracks and the rendered terrain share this profile.
function shoulderHeight(d, s, side) {
  return 0.4 * Math.min(d, 1.6) + 0.08 * d + 0.22 * sin(d * 0.74) * cos(s * 0.23 + side)
}
export function height(x, s, park = false) {
  const dx = x - centre(s)
  const u = clamp(dx, -width(s), width(s)),
    side = abs(u)
  x = centre(s) + u
  const bank = Math.max(0, side - width(s) * 0.61)
  let y = -s * 0.302 + 1.65 * sin(s * 0.043) - 1.1 * sin(s * 0.072) + 0.32 * sin(s * 0.126)
  y += 0.15 * sin(x * 0.45 + s * 0.057) + 0.08 * cos(x * 0.74 - s * 0.2) + u * 0.042 * sin(s * 0.043)
  y += 0.039 * bank * bank
  // Exposed spine, steep headwall, rolling runout and a banked ice channel.
  y += zone(s, 47, 150, 48) * (2.9 - 0.012 * u * u)
  y -= 4.4 * zone(s, 154, 354, 84)
  y += glacier(s) * (0.014 * u * u - u * 0.077)
  y += glade(s) * (0.54 * cos(u * 0.38 + s * 0.087) + 0.61 * sin(s * 0.114))
  y += zone(s, 620, 808, 77) * (4.4 - 0.007 * u * u)
  for (const lip of park ? kickers : lips) {
    const t = s - lip
    if (park && t > -15 && t < 5) {
      // A long upward transition and a steep drop to the landing.
      const rise = t < 0 ? (1 + t / 15) ** 2 : (1 - t / 5) ** 2
      y += rise * (3.45 + 0.32 * sin(lip)) * (1 - clamp((side - 5) / 4))
    } else if (!park && t > -11 && t < 6) {
      const shape = t < 0 ? (1 + t / 11) ** 2 : (1 - t / 6) ** 2
      y += shape * (1.35 + 0.28 * sin(lip)) * (1 - clamp((side - 4) / 9))
    }
  }
  return y + shoulderHeight(abs(dx - u), s, Math.sign(dx))
}

export const gateRadius = 3.6
export const gates = [55, 128, 190, 268, 331, 395, 462, 527, 590, 650, 738, 807, 883, 970].map((s, i) => ({
  s,
  x: centre(s) + (i % 2 ? -1 : 1) * (3.5 + 1.6 * sin(s)),
}))

// Short obstacles can be ollied. A spruce calls for a line around it.
export const hazards = [
  [33, 0, 'rock'],
  [77, 7, 'tree'],
  [155, -6, 'rock'],
  [204, 0, 'tree'],
  [229, -4, 'log'],
  [298, 4, 'tree'],
  [352, 8, 'log'],
  [381, 1, 'tree'],
  [475, 0, 'rock'],
  [498, -8, 'tree'],
  [558, -3, 'ice'],
  [615, 5, 'ice'],
  [680, 1, 'tree'],
  [701, 2, 'log'],
  [782, -5, 'tree'],
  [822, 1, 'log'],
  [908, 6, 'tree'],
  [932, 0, 'rock'],
  [994, -2, 'tree'],
].map(([s, x, type]) => ({
  s,
  x,
  type,
  radius: type === 'tree' ? 0.9 : type === 'log' ? 3 : 1.55,
  top: type === 'tree' ? 7 : type === 'log' ? 0.52 : 1.04,
}))

// Pocket glades. The narrow inside lines reward precision. Out wide there
// is room to bank around the entire stand or pop off its windward drift.
const stands = [
  [66, -9, 'rock'],
  [88, 5, 'rock'],
  [153, -4, 'rock'],
  [199, 3, 'rock'],
  [235, -3, 'rock'],
  [290, 4, 'rock'],
  [324, -6],
  [341, 9],
  [360, -9],
  [364, -5],
  [369, -6],
  [385, 3],
  [389, 7],
  [398, 11],
  [419, -3],
  [423, -7],
  [431, -12],
  [451, 8],
  [465, 5],
  [477, -8],
  [492, -4],
  [495, -8],
  [501, -10],
  [515, 8],
  [556, 6, 'ice'],
  [604, 4, 'ice'],
  [643, -5, 'ice'],
  [683, 6, 'rock'],
  [713, -4, 'rock'],
  [751, -6],
  [775, 7],
  [780, 4],
  [787, 9],
  [807, -5],
  [810, -9],
  [822, -11],
  [845, 5],
  [853, 9],
  [861, -10],
  [875, -4],
  [880, -7],
  [884, -10],
  [906, 3],
  [911, 7],
  [915, 11],
  [938, -4],
  [948, -7],
  [972, 6],
  [990, -9],
].map(([s, u, type = 'tree']) => ({
  s,
  x: centre(s) + u,
  type,
  radius: type === 'tree' ? 1 : 1.55,
  top: type === 'tree' ? 8.8 + 3.4 * sin(s) : 1.24,
}))
export const courses = {
  freeride: {
    height,
    launch: 18,
    gates: [],
    hazards: stands,
  },
  freestyle: { height: (x, s) => height(x, s, true), launch: 19, gates: [], hazards: [] },
  race: { height, launch: 11, gates, hazards },
}

// A course owns both the rideable surface and its markers. Coordinates of
// features are [distance, signed offset from centre, rise, optional type].
const packed = () => 0
const modes = ['freeride', 'freestyle', 'race']
for (const mode of modes) {
  const park = mode === 'freestyle'
  Object.assign(courses[mode], {
    id: 'fixture',
    finish,
    centre,
    width,
    icy,
    depth: packed,
    limit: park ? 26 : 31,
    drag: mode === 'freeride' ? 0.0034 : 0.0043,
    jumps: (park ? kickers : lips).map((s) => ({ s, x: centre(s), radius: park ? 9 : 13 })),
    park,
  })
}

export const slopes = { fixture: { modes: courses } }
export function start(mode = 'race', course, ride) {
  return begin(mode, !course || course === 'fixture' ? courses[mode] : course, ride)
}

// Isolate edge response and long aerial sequences from bumps, jumps and banks.
export const flat = {
  ...courses.freestyle,
  centre: () => 0,
  width: () => 300,
  height: () => 0,
  icy: () => false,
  jumps: [],
}
export function launch(r) {
  // Start just past takeoff with 3.1 seconds to touchdown.
  return Object.assign(r, { air: dt, y: 3, vy: 23.6 })
}

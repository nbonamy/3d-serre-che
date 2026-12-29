import { rides } from './rides.js'
import { createRun, move, dodge, reward, dt, mix } from '@nbonamy/3d-engine-snow/run.js'
import { gateRadius } from './courses.js'

export {
  airLabel,
  canPop,
  canTrick,
  coast,
  hasRotation,
  landingPoints,
  multiplier,
  perfectBonus,
  releasePose,
  ridingPitch,
  ridingYaw,
  trickScore,
} from '@nbonamy/3d-engine-snow/run.js'
export * from './courses.js'

export function start(mode, slope, ride = 'board') {
  if (!rides.includes(ride)) throw new RangeError('Unsupported ride')
  const r = createRun(mode, slope.direct ?? slope, ride)
  if (r.course.network) r.dining = false
  return r
}

// Compare riders at the same place before and after a fork. Both lines
// still use their full physical length for movement and displayed distance.
export const progress = ({ course, s }) => course.progress?.(s) ?? s
export const gateSeconds = 2
export const gatePenalty = ({ next, hits, pendingGates = 0 }) => gateSeconds * (next - hits - pendingGates)
export const score = (r) => (r.mode === 'freestyle' ? r.points : r.time + gatePenalty(r))

// A clean gate settles the misses since the previous one. Keep elapsed time
// untouched for physics and replays, even when a shortcut skips several gates.
function crossGates(r, s, x) {
  const { gates } = r.course
  const before = gatePenalty(r)
  while (r.next < gates.length && gates[r.next].s <= r.s) {
    const g = gates[r.next++]
    const crossingX = r.s === s ? r.x : mix(x, r.x, (g.s - s) / (r.s - s))
    r.passed = g.s >= s && Math.abs(crossingX - g.x) <= gateRadius
    if (r.passed) {
      r.hits++
      r.pendingGates = 0
      reward(r, 'Gate', 2)
    } else {
      r.chain = 0
      r.pendingGates++
    }
  }
  if (r.finished) r.pendingGates = 0
  r.splitPenalty = gatePenalty(r) - before
  r.split = r.time
}

export function advance(r, input) {
  if (r.finished) return
  const { s, x, course } = r
  if (course.network && input.dine && (r.dining || course.canDine(r))) return course.lunch(r)
  if (r.dining) return
  if (course.network && (input.lift || input.recover || input.teleport)) {
    const travel = input.teleport && course.travel.destination(input.teleport, r)
    const lift = input.recover || travel ? 0 : input.lift
    const exit = travel?.edge ?? (input.recover ? course.network.departure(r.exit) : course.boarding(r, lift))
    if (exit) {
      const { time, peak, leg, travelled } = r
      const offset = travel?.offset ?? (input.recover ? r.exitAt : 0)
      Object.assign(r, start(r.mode, course, r.ride), { time: time + dt, peak, leg: leg + 1, travelled })
      course.place(r, exit, lift, offset, travel?.climb)
      return
    }
  }
  move(r, input)
  if (course.network) {
    r.travelled += Math.hypot(r.x - x, r.s - s)
    course.follow(r, x, s)
  }
  const fork = course.fork
  if (fork && s < fork.split && r.s >= fork.split) {
    const crossing = mix(x, r.x, (fork.split - s) / (r.s - s))
    if (crossing > course.centre(fork.split) + fork.offset) r.course = fork.loop
  }
  r.time += dt
  dodge(r)
  r.peak = Math.max(r.peak, r.speed)
  r.finished = r.s === r.course.finish
  const gate = r.course.gates[r.next]
  if ((gate && r.s >= gate.s) || (r.finished && r.pendingGates)) crossGates(r, s, x)
}

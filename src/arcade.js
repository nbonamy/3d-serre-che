import { score, clamp, mix, ridingPitch, ridingYaw } from './run.js'

export function eventFor({ slope, run, ride }) {
  // The old runs finish at the Caron cable car or start on Calypso.
  const course = slope === 'caron' || slope === 'remarkables' ? slope + '-v2' : slope
  return { board: [course, run, ride].join('-'), metric: run === 'freestyle' ? 'points' : 'time' }
}

export const resultFor = (r) => (r.mode === 'freestyle' ? r.points : Math.round(score(r) * 1000))

// Only named saves qualify. Older, anonymous times had no reliable owner.
const sessionBests = new Map()
const bestKey = ({ board }) => 'alpenglow.best.' + board
export const validName = (name) => typeof name === 'string' && /^[A-Z0-9]{3}$/.test(name)

export function bestFor(event) {
  const key = bestKey(event)
  if (sessionBests.has(key)) return sessionBests.get(key)
  try {
    const best = JSON.parse(localStorage.getItem(key))
    return validName(best?.name) && Number.isSafeInteger(best.value) && best.value > 0 ? best : null
  } catch {
    return null
  }
}

export function isPersonalBest(event, value) {
  const best = bestFor(event)
  if (!Number.isSafeInteger(value) || value <= 0) return false
  return !best || (event.metric === 'points' ? value > best.value : value < best.value)
}

export function saveBest(event, name, value) {
  if (!validName(name) || !isPersonalBest(event, value)) return
  const key = bestKey(event)
  const best = { name, value }
  try {
    localStorage.setItem(key, JSON.stringify(best))
    sessionBests.delete(key)
  } catch {
    sessionBests.set(key, best)
  }
}

const round = (n) => Math.round(n * 100) / 100
const angle = (n) => round(Math.atan2(Math.sin(n), Math.cos(n)))
const poseWidth = 16

// Use elapsed time for playback, even when the final score includes missed gates.
// The original four numbers still describe the entire line. New runs also
// capture the pose, including the final facing direction after a switch landing.
export function recorder() {
  const ghost = { version: 1, frames: [Array(poseWidth).fill(0)] }
  let interval = 100
  return (r) => {
    const ms = Math.round(r.time * 1000)
    const last = ghost.frames.at(-1)[0]
    if (ms > last && (ms - last >= interval || r.finished)) {
      if (ghost.frames.length === 5000) {
        ghost.frames = ghost.frames.filter((_, i) => i % 2 === 0)
        interval *= 2
      }
      ghost.frames.push([
        ms,
        round(r.s),
        round(r.x),
        r.air || r.rail ? Math.max(0, round(r.y - r.course.height(r.x, r.s))) : 0,
        angle(r.heading),
        round(r.board - r.heading),
        round(r.turn),
        round(r.lean),
        round(r.pressure),
        round(r.tuck),
        round(r.drift),
        round(r.braking),
        round(r.grab),
        round(r.impact),
        angle(ridingYaw(r)),
        angle(ridingPitch(r)),
      ])
    }
    return ghost
  }
}

// A recording ends at its timing arch. This identifies the chosen line
// without adding a field to every frame or changing the replay format.
export function trailCourse(frames, course) {
  const base = course.direct ?? course
  return base.fork && frames.at(-1)?.[1] === base.fork.loop.finish ? base.fork.loop : base
}

export function validTrail(ghost, course) {
  const frames = ghost?.frames
  if (ghost?.version !== 1 || !Array.isArray(frames) || frames.length < 2 || frames.length > 5000)
    return false
  course = trailCourse(frames, course)
  const width = frames[0]?.length
  if (width !== 4 && width !== poseWidth) return false
  let prev
  for (const frame of frames) {
    if (!Array.isArray(frame) || frame.length !== width || !frame.every(Number.isFinite)) return false
    if (width === poseWidth) {
      if (Math.abs(frame[4]) > Math.PI || Math.abs(frame[5]) > 1) return false
      if (Math.abs(frame[6]) > 1 || Math.abs(frame[7]) > 1) return false
      for (let i = 8; i <= 13; i++) if (frame[i] < 0 || frame[i] > 1) return false
      if (Math.abs(frame[14]) > Math.PI || Math.abs(frame[15]) > Math.PI) return false
    }
    const [ms, s, x, air] = frame
    if (!Number.isInteger(ms) || ms > 3600000 || s < 0 || s > course.finish || air < 0 || air > 80)
      return false
    const offset = x - course.centre(s)
    if (Math.abs(offset) > course.width(s, Math.sign(offset)) + 0.05) return false
    if (!prev) {
      if (frame.some((n) => n !== 0)) return false
    } else {
      const elapsed = ms - prev[0]
      if (elapsed <= 0 || elapsed > 1600 || s < prev[1]) return false
      const reach = elapsed * 0.09 + 0.2
      if (Math.hypot(s - prev[1], x - prev[2]) > reach) {
        // Several course metres can fit into one metre of a hairpin.
        // Verify the actual step and reject jumps between nearby bends.
        if (!course.world || s - prev[1] > elapsed * 0.27 + 0.2) return false
        const a = course.world(prev[2], prev[1])
        const b = course.world(x, s)
        if (Math.hypot(b.e - a.e, b.n - a.n) > reach) return false
      }
    }
    prev = frame
  }
  return prev[1] === course.finish
}

// Replay follows the run clock and never feeds back into the physics.
export function sample(frames, ms) {
  let lo = 0,
    hi = frames.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (frames[mid][0] <= ms) lo = mid
    else hi = mid
  }
  const a = frames[lo],
    b = frames[hi]
  const t = clamp((ms - a[0]) / (b[0] - a[0]))
  return a.map((n, i) => {
    // Heading, spin and flip can cross the ±π seam between samples.
    if ((i === 4 || i === 14 || i === 15) && Math.abs(b[i] - n) > Math.PI)
      return mix(n, b[i] + Math.sign(n - b[i]) * 2 * Math.PI, t)
    return mix(n, b[i], t)
  })
}

import { score, clamp, mix } from './run.js'

export function eventFor({ slope, run, ride }) {
  return { board: [slope, run, ride].join('-'), metric: run === 'freestyle' ? 'points' : 'time' }
}

export const resultFor = (r) => (r.mode === 'freestyle' ? r.points : Math.round(score(r) * 1000))
const round = (n) => Math.round(n * 100) / 100

// Use elapsed time for playback, even when the final score includes missed gates.
// Store distance down the course, lateral position and clearance above local snow.
export function recorder() {
  const ghost = { version: 1, frames: [[0, 0, 0, 0]] }
  let interval = 100
  return (r) => {
    const ms = Math.round(r.time * 1000)
    const last = ghost.frames.at(-1)[0]
    if (ms > last && (ms - last >= interval || r.finished)) {
      if (ghost.frames.length === 5000) {
        ghost.frames = ghost.frames.filter((_, i) => i % 2 === 0)
        interval *= 2
      }
      ghost.frames.push([ms, round(r.s), round(r.x), r.air ? round(r.y - r.course.height(r.x, r.s)) : 0])
    }
    return ghost
  }
}

export function validTrail(ghost, course) {
  const frames = ghost?.frames
  if (ghost?.version !== 1 || !Array.isArray(frames) || frames.length < 2 || frames.length > 5000)
    return false
  let prev
  for (const frame of frames) {
    if (!Array.isArray(frame) || frame.length !== 4 || !frame.every(Number.isFinite)) return false
    const [ms, s, x, air] = frame
    if (!Number.isInteger(ms) || ms > 3600000 || s < 0 || s > course.finish || air < 0 || air > 80)
      return false
    if (Math.abs(x - course.centre(s)) > course.width(s) + 0.05) return false
    if (!prev) {
      if (ms || s || x || air) return false
    } else {
      const elapsed = ms - prev[0]
      if (elapsed <= 0 || elapsed > 1600 || s < prev[1]) return false
      if (Math.hypot(s - prev[1], x - prev[2]) > elapsed * 0.09 + 0.2) return false
    }
    prev = frame
  }
  return prev[1] === course.finish
}

// Look up either time or course distance. No simulation input comes from a replay.
export function sample(frames, value, axis) {
  let lo = 0,
    hi = frames.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (frames[mid][axis] <= value) lo = mid
    else hi = mid
  }
  const a = frames[lo],
    b = frames[hi]
  const t = clamp((value - a[axis]) / (b[axis] - a[axis] || 1))
  return a.map((n, i) => mix(n, b[i], t))
}

const cyan = [0.01, 1.3, 1.8]
const blue = [0.005, 0.095, 0.63]

export function trailSprites(sprites, r, { frames }) {
  const ms = r.time * 1000
  const head = sample(frames, ms, 0)
  const { height, finish } = r.course
  // The dots show the chosen line even when the other rider has fallen behind.
  // Brighten the wake immediately behind the replay's moving beacon.
  for (let s = Math.ceil(r.s); s <= Math.min(finish, r.s + 44); s++) {
    const [time, , x, air] = sample(frames, s, 1)
    const wake = clamp(1 - (ms - time) / 1200) * Number(time <= ms)
    const y = height(x, s) + air + 0.2
    const size = 0.56 + (s - r.s) * 0.011
    sprites.push({ x, y, z: -s, size, color: blue, opacity: 0.94, textured: false })
    if (wake || s % 3 === 0)
      sprites.push({
        x,
        y: y + 0.05,
        z: -s,
        size: size * 0.78,
        color: cyan,
        opacity: 0.62 + 0.38 * wake,
        textured: false,
      })
  }
  const [, s, x, air] = head
  if (s < r.s - 1 || Math.hypot(s - r.s, x - r.x) < 2 || s > r.s + 110 || ms > frames.at(-1)[0]) return
  const y = height(x, s) + air
  for (let i = 0; i < 7; i++) {
    sprites.push({
      x,
      y: y + 0.24 + i * 0.19,
      z: -s,
      size: 0.48,
      color: blue,
      opacity: 0.84,
      textured: false,
    })
  }
  sprites.push({ x, y: y + 1.5, z: -s, size: 0.82, color: blue, opacity: 0.95, textured: false })
  sprites.push({ x, y: y + 1.5, z: -s, size: 0.52, color: cyan, opacity: 1, textured: false })
}

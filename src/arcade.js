import { score, clamp, mix } from './run.js'

export function eventFor({ slope, run, ride }) {
  return { board: [slope, run, ride].join('-'), metric: run === 'freestyle' ? 'points' : 'time' }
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
    const offset = x - course.centre(s)
    if (Math.abs(offset) > course.width(s, Math.sign(offset)) + 0.05) return false
    if (!prev) {
      if (ms || s || x || air) return false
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

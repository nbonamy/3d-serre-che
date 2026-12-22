import { canyonWall, arch } from './canyon.js'
// Geometry in each 20 m slice is streamed with the surrounding snow.
// Scenery helpers take positive downhill station s, while vertices use -Z.
import { zone } from './courses.js'

const { sin, cos, abs, PI } = Math
const snow = [0.92, 0.94, 1, 23]
const wood = [0.14, 0.066, 0.04, 7]
const frame = [0.03, 0.02, 0.025, 8]
const bulb = [6, 2.45, 0.54, 29]

function beam(mesh, x, y, s, w, h, depth, color, pitch = 0) {
  const { vertex, quad } = mesh
  // Six separate faces keep the edges of a lit window or roof sharp.
  const corners = []
  for (const z of [-depth / 2, depth / 2])
    for (const v of [-h / 2, h / 2])
      for (const u of [-w / 2, w / 2])
        corners.push([x + u * cos(pitch) - v * sin(pitch), y + u * sin(pitch) + v * cos(pitch), z - s])
  for (const face of [
    [4, 5, 6, 7],
    [1, 0, 3, 2],
    [0, 4, 2, 6],
    [5, 1, 7, 3],
    [6, 7, 2, 3],
    [0, 1, 4, 5],
  ]) {
    const indices = face.map((i) => vertex(...corners[i], color))
    quad(...indices)
  }
}

function limb(mesh, x, y, s, dx, dy, ds, r, color) {
  const { vertex, quad } = mesh
  const length = Math.hypot(dx, dy, ds)
  const angle = Math.atan2(ds, dx)
  for (let k = 0; k <= 4; k++) {
    const a = (k * PI) / 2
    const u = sin(angle) * cos(a) - (cos(angle) * sin(a) * dy) / length
    const v = (sin(a) * Math.hypot(dx, ds)) / length
    const w = -cos(angle) * cos(a) - (sin(angle) * sin(a) * dy) / length
    const i = vertex(x + r * u, y + r * v, -s - r * w, color)
    vertex(x + dx + 0.35 * r * u, y + dy + 0.35 * r * v, -s - ds - 0.35 * r * w, color)
    if (k) quad(i - 2, i, i - 1, i + 1)
  }
}

export function birchTree(x, y, s, h, mesh) {
  const { random, vertex, quad, pillow } = mesh
  const bend = random() - 0.5
  const radius = h * 0.018
  const bark = [0.54, 0.5, 0.48, 8]
  const dark = [0.085, 0.058, 0.05, 8]
  // Streaks of dark bark break up the silvery trunk.
  for (let i = 0; i <= 20; i++) {
    const t = i / 20
    const r = radius * (1.2 - t)
    for (let k = 0; k <= 6; k++) {
      const a = (k * PI) / 3
      const v = vertex(
        x + bend * t + cos(a) * r,
        y - 0.3 + h * t + sin(5 * i + a) * 0.07,
        -s + sin(a) * r,
        random() < 0.14 ? dark : bark,
      )
      if (i && k) quad(v - 8, v - 1, v - 7, v)
    }
  }
  for (let i = 0; i < 13; i++) {
    const t = 0.3 + i * 0.05
    const a = i * 2.4 + bend * 4
    const l = h * (1.2 - t) * (0.13 + random() * 0.17)
    const dx = cos(a) * l,
      ds = sin(a) * l
    const base = y + t * h - 0.3
    limb(mesh, x + t * bend, base, s, dx, l * 0.66, ds, 0.068, dark)
    limb(mesh, x + t * bend, base + 0.056, s, dx, l * 0.66, ds, 0.098, snow)
    for (const side of [-1, 1]) {
      const fx = x + t * bend + dx,
        fy = base + l * 0.66,
        fs = s + ds
      const ax = dx * 0.4 + side * ds * 0.3
      const az = ds * 0.4 - side * dx * 0.3
      const rise = h * (0.11 + 0.1 * random())
      limb(mesh, fx, fy, fs, ax, rise, az, 0.054, bark)
      // Thin, frost-coated sprays split at the end of each limb. Use
      // the snowy tips of the branch atlas to keep the fine silhouette.
      for (let k = 0; k < 3; k++) {
        const angle = a + k * 2.4
        const reach = rise * (0.48 + 0.09 * k)
        const ox = fx + ax * 0.42,
          oz = fs + az * 0.42
        const tip = fy + rise * 0.33
        for (let j = 0; j <= 2; j++) {
          const u = j / 2
          const px = ox + cos(angle) * reach * u
          const pz = oz + sin(angle) * reach * u
          const py = tip + u * rise * 0.53
          const m = [0.83, 0.93, 1, 22]
          const v = vertex(px, py - 0.24 * reach, -pz, m, 0.32 + u * 0.675, 0.005)
          vertex(px, py + 0.38 * reach, -pz, m, 0.32 + u * 0.675, 0.245)
          if (j) quad(v - 2, v - 1, v, v + 1)
        }
      }
    }
  }
  pillow(x, y, s, 0.82, 0.31, 0.65, h)
}

// A fractured basalt column with a sloping snow cap.
function basalt(mesh, x, s, radius, h) {
  const { ground, random, vertex, quad } = mesh
  const y = ground(x, s)
  const tilt = random() - 0.5
  for (const [j, level] of [-h - 3, 0.82 * h, h, h + 0.25, h + 0.32].entries()) {
    for (let i = 0; i <= 6; i++) {
      const angle = (i * PI) / 3 + tilt
      const r = radius * [1.32, 1, 0.95, 0.92, 0][j]
      const tint = 0.1 + 0.11 * random()
      const v = vertex(
        x + cos(angle) * r,
        y + level + cos(angle) * r * tilt,
        -s + sin(angle) * r,
        j > 2 ? snow : [tint, tint * 1.07, tint * 1.29, 31],
      )
      if (i && j) quad(v - 8, v - 1, v - 7, v)
    }
  }
}

// Lamp pools are baked into the snow tint, with the same spacing and
// alternating sides as the actual lanterns.
export function lampSnow(u, s) {
  const index = Math.floor(s / 20)
  const d = u - (index % 2 ? -13 : 13)
  const glow = Math.exp(-(d * d + (s - index * 20 - 10) ** 2) / 43)
  return [0.8 + 5.2 * glow, 0.82 + 1.25 * glow, 0.95 - glow * 0.35, 23]
}

function chalet(mesh, x, s, w, h, tower) {
  const y = mesh.ground(x, s) + h
  const d = w * 0.93
  const front = s - d / 2
  beam(mesh, x, y - h / 2 - 2, s, w, h + 4, d, tower ? [0.55, 0.44, 0.37, 8] : wood)
  beam(mesh, x, y - 0.25, s, w + 0.35, 0.28, d + 0.35, frame)
  if (tower) {
    // Tall tapered slate spire and an illuminated clock facing uphill.
    const { vertex, quad } = mesh
    for (let i = 0; i <= 8; i++) {
      const a = (i * PI) / 4
      const v = vertex(x + 0.78 * w * cos(a), y, -s + 0.78 * w * sin(a), frame)
      vertex(x + 0.14 * cos(a), y + 9, -s + 0.14 * sin(a), i % 2 ? snow : frame)
      if (i) quad(v - 2, v - 1, v, v + 1)
    }
    beam(mesh, x, y + 9.5, s, 0.15, 2, 0.15, bulb)
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6
      beam(mesh, x + sin(a) * 1.4, y - 2.5 + cos(a) * 1.4, front - 0.09, 0.12, 0.27, 0.1, bulb, -a)
    }
    beam(mesh, x + 0.3, y - 2.1, front - 0.1, 0.12, 1.16, 0.12, bulb, -0.65)
    beam(mesh, x - 0.36, y - 2.35, front - 0.1, 0.1, 0.85, 0.12, bulb, 1.17)
    return
  }
  for (const sign of [-1, 1]) {
    const pitch = -sign * 0.51
    const reach = w * 0.25 + 0.33
    const rx = x + sign * reach
    const ry = y + reach * Math.tan(0.51) - 0.24
    beam(mesh, rx, ry, s, w * 0.58 + 0.8, 0.34, d + 1.6, frame, pitch)
    beam(mesh, rx, ry + 0.32, s, w * 0.58 + 0.88, 0.43, d + 1.7, snow, pitch)
  }
  for (let i = 0; i < 7; i++) beam(mesh, x, y + i * w * 0.04, s, w * (1 - i / 7), w * 0.041, d, wood)
  beam(mesh, x + 0.28 * w, y + 1.5, s + 0.23 * d, 0.76, 2.9, 0.84, frame)
  for (let level = y - 1.6; level >= y - h; level -= 2.8) {
    beam(mesh, x, level - 0.91, front - 0.27, w + 0.12, 0.16, 0.76, snow)
    for (const k of [-1, 0, 1]) {
      const pane = mesh.random() < 0.25 ? frame : [3.7, 1.12 + mesh.random(), 0.32, 29]
      const wx = x + k * w * 0.31
      beam(mesh, wx, level, front - 0.08, 1.14, 1.45, 0.15, frame)
      beam(mesh, wx, level, front - 0.18, 0.94, 1.22, 0.1, pane)
      beam(mesh, wx, level, front - 0.25, 0.07, 1.23, 0.04, wood)
      beam(mesh, wx, level + 0.2, front - 0.25, 1, 0.07, 0.04, wood)
      beam(mesh, x - Math.sign(x) * (w / 2 + 0.03), level, s + k * 2, 0.1, 1.22, 0.84, pane)
    }
  }
}

function village(course, base, mesh) {
  const { centre, width, finish, jumps, height } = course
  const { ground, random, fir } = mesh
  const mid = base + 10
  const side = base % 40 ? -1 : 1
  const post = centre(mid) + side * (width(mid, side) + 0.65)
  const high = ground(post, mid) + 4.2
  beam(mesh, post, high - 2.6, mid, 0.12, 5.3, 0.12, frame)
  beam(mesh, post, high, mid, 0.33, 0.59, 0.33, bulb)
  beam(mesh, post, high + 0.34, mid, 0.58, 0.14, 0.58, frame)
  for (const sign of [-1, 1]) {
    const town = mid < 140 || (mid > 220 && mid < 380) || (mid > 510 && mid < 1160) || mid > 1320
    const clock = mid === finish + 30 && sign === 1
    if (town || clock) {
      const s = mid + random() * 6
      chalet(
        mesh,
        centre(s) + sign * (width(s, sign) + 8 + random() * 3),
        s,
        clock ? 5 : 6 + random() * 3,
        clock ? 18 : 4 + random() * 5,
        clock,
      )
      chalet(mesh, centre(mid) + sign * 38, mid, 9, 7 + random() * 5, false)
    }
    for (let i = 0; i < (town ? 6 : 21); i++) {
      const s = base + random() * 20
      fir(centre(s) + sign * (width(s, sign) + 3 + random() * 30), s, 5 + random() * 8)
    }
  }
  for (const j of jumps) {
    if (!j.roof || j.s < base || j.s >= base + 20) continue
    // Planked roof and rows of lanterns over the outer slopes of the
    // ramp. Follow the physics surface so the board can cross either edge.
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 18; i++) {
        const s = j.s - i * 0.5
        for (let k = 0; k <= 6; k++) {
          const x = j.x + sign * (2.31 + k * 0.34)
          const y = height(x, s)
          const pitch = Math.atan((height(x + 0.17, s) - height(x - 0.17, s)) / 0.34)
          const m = k === 0 || k === 6 ? frame : i % 2 ? wood : [0.23, 0.12, 0.06, 7]
          beam(mesh, x, y, s, 0.38 / cos(pitch), 0.13, 0.52, m, pitch)
        }
        const x = j.x + sign * 2.45
        const y = height(x, s)
        if (!(i % 3)) beam(mesh, x, y + 0.14, s, 0.18, 0.2, 0.19, bulb)
      }
    }
    for (let i = -10; i <= 10; i++) {
      const x = j.x + i * 0.28
      const y = height(x, j.s)
      beam(mesh, x, y - 0.5, j.s + 0.36, 0.29, 0.92, 0.5, wood)
      beam(mesh, x, y - 0.04, j.s + 0.28, 0.29, 0.11, 0.7, snow)
      if (i % 2 === 0) beam(mesh, x, y - 0.18, j.s + 0.65, 0.09, 0.08, 0.09, bulb)
    }
  }
}

export function scenery(course, base, mesh) {
  const { id, centre, width } = course
  const { fir, random, crag, ground } = mesh
  if (id === 'bell') return village(course, base, mesh)
  if (course.stadium) {
    const stadium = base > course.stadium.s - 55
    for (const sign of [-1, 1]) {
      const gap = sign < 0 ? 14 : 3
      for (let i = 0; i < (stadium ? 13 : 26); i++) {
        const s = base + random() * 20
        const d = (stadium ? 21 : gap) + 43 * random() ** 1.5
        const x = centre(s) + sign * (width(s) + d)
        fir(x, s, 4 + random() * (stadium ? 10 : 14), d < 6)
      }
      if (base > course.finish + 24 || (stadium && base % 60 === 0)) {
        const x = base > course.finish + 24 ? 17 + 10 * random() : width(base) + 16
        chalet(mesh, sign * x, base + 10, 10 + random() * 5, 6 + random() * 9)
      }
      if (!stadium && base % 80 === 0) crag(sign * 46, base + 8, 8, 12, false)
    }
    return
  }
  for (const sign of [-1, 1]) {
    if (id === 'cape') {
      const mid = base + 10
      const mass = 0.5 + 0.5 * sin(mid * 0.036 + sign * 1.6)
      const s = mid + random() * 10
      for (let i = 0; i < 14; i++) {
        const d = s + random() * 12 - 6
        const u = width(d, sign) + 3.2 + random() * 7
        basalt(mesh, centre(d) + sign * u, d, 0.79 + random() * 1.8, 3 + mass * (4 + random() * 10))
      }
      crag(centre(s) + sign * (width(s, sign) + 3.5), s, 2.8, 4.6, false)
    } else if (id === 'birch') {
      const lake = zone(base + 10, 1540, 2000, 100)
      for (let i = 0; i < 26; i++) {
        const s = base + random() * 20
        const x = centre(s) + sign * (width(s, sign) + 1.6 + 31 * lake + random() ** 1.5 * 39)
        const h = 6 + random() * 10
        if (i < 5) birchTree(x, ground(x, s), s, h, mesh)
        else fir(x, s, h)
      }
    } else if (id === 'gorge') {
      canyonWall(course, base, sign, mesh)
    }
  }
  if (id === 'gorge' && [380, 1040, 1440].includes(base)) arch(course, base + 10, mesh)
}

// A covered crossing divides the street. The two openings are clear
// from bank to pier and the warm lanterns mark the solid centre support.
export function footbridge(course, mesh, x, s) {
  const mid = course.centre(s)
  const span = Math.max(course.width(s, 1), course.width(s, -1)) + 4
  const y = course.height(mid, s) + 10.5
  for (const post of [x, mid - span, mid + span]) {
    beam(mesh, post, y - 6, s, 2.7, 12, 2.2, wood)
    beam(mesh, post, y - 10, s, 3.2, 5, 2.6, frame)
    for (const side of [-1, 1]) {
      beam(mesh, post + side * 1.12, y - 5, s - 1.22, 0.27, 10, 0.34, frame)
      beam(mesh, post + side * 1.48, y - 6.4, s - 1.52, 0.28, 1.3, 0.32, bulb)
      if (post === x || side * (post - mid) < 0)
        beam(mesh, post + side * 2.7, y - 1.7, s, 0.48, 5, 1.4, wood, -side * 0.83)
    }
    beam(mesh, post, y - 7.5, s - 1.4, 3.5, 0.26, 3.2, snow)
  }
  beam(mesh, mid, y, s, 2 * span + 3, 0.8, 3.8, wood)
  beam(mesh, mid, y + 2.6, s, 2 * span + 4, 0.42, 4, frame)
  beam(mesh, mid, y + 2.97, s, 2 * span + 4.4, 0.48, 4.2, snow)
  for (let i = -6; i <= 6; i++) {
    const u = mid + (i * span) / 6
    beam(mesh, u, y + 1.4, s - 1.4, 0.24, 2.4, 0.28, wood)
    beam(mesh, u, y - 0.4, s - 2, 0.18, 0.18, 0.18, bulb)
  }
}

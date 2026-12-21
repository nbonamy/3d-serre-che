import { clamp, zone } from './courses.js'

const { sin, cos, abs, PI } = Math
const snow = [0.87, 0.9, 0.98, 23]
const stone = (light) => [light, 0.81 * light, 0.78 * light, 31]

// Fairly level sediment beds cut through the descending ravine. Only the
// softer beds recess, leaving a hard lip above each dark undercut.
function erosion(y, s) {
  const bed = y * 0.86 + 0.045 * s + 0.31 * sin(s * 0.16) + 0.16 * sin(y * 1.7)
  const notch = Math.max(0, sin(bed)) ** 6
  const joint = Math.max(0, cos(s * 0.77 + 0.6 * sin(s * 1.52) + y * 0.086)) ** 12
  const flutes = abs(sin(0.23 * s + 0.17 * cos(y * 0.34)) + 0.29 * sin(0.81 * s + 0.08 * y))
  return {
    depth: 0.69 * notch + 1.22 * joint - 1.15 * flutes + 0.13 * cos(y * 2.83 + s * 0.35),
    tint: (0.83 + 0.17 * sin(0.42 * bed) + 0.09 * sin(bed * 2.2)) * (1 - 0.44 * notch - 0.51 * joint),
  }
}

// Sample both sides of each section at the same stations, including
// the last row, so the wall is continuous across terrain chunks.
export function canyonWall(course, base, side, mesh) {
  const { vertex, quad, ground } = mesh
  const layers = 38
  for (let i = 0; i <= 40; i++) {
    const s = base + i / 2
    const edge = course.centre(s) + side * course.width(s, side)
    const pinch =
      zone(s, 305, 490, 62) + zone(s, 671, 801, 43) + zone(s, 976, 1160, 57) + zone(s, 1382, 1516, 39)
    const headland = 0.5 + 0.5 * sin(0.066 * s + side * 1.45 + 0.55 * sin(0.17 * s))
    const canyon = clamp(pinch + headland * 0.82)
    const gap = (1 - canyon) * (8.5 + 3 * sin(s * 0.091))
    const floor = ground(edge, s)
    const baseY = floor - 5
    const rim = floor + 1.7 + 17 * canyon + 2.4 * cos(0.18 * s) + 1.4 * sin(0.41 * s + side)
    for (let j = 0; j <= layers; j++) {
      const t = j / layers
      const y = baseY + (rim - baseY) * t
      const bend = 0.45 * sin(s * 0.107 + t * 5.2 + side) + 0.28 * sin(s * 0.35)
      const { depth, tint } = erosion(y, s + side * 7.4)
      const crest = Math.max(0, (t - 0.88) / 0.12)
      const d = 2.96 + gap + bend + depth + 2.6 * crest ** 2 + t * sin(s * 0.19)
      const v = vertex(edge + side * Math.max(0.72, d), y, -s, j === layers ? snow : stone(tint))
      if (i && j) {
        const a = v - layers - 2
        if (side > 0) quad(v - 1, a, v, a + 1)
        else quad(a, v - 1, a + 1, v)
      }
    }
  }
  // Large detached fins are only visible where erosion opens the canyon.
  for (let i = 0; i < 2; i++) {
    const s = base + 3 + i * 10
    const x = course.centre(s) + side * (course.width(s, side) + 19 + 6 * cos(s * 0.122))
    const radius = 7 + 2 * cos(s * 0.19)
    const h = 16 + 8 * sin(s * 0.061 + side) + 5 * cos(s * 0.14)
    // Follow the outside of the bend even at the wide foot of the mesa.
    sandstone(mesh, x, s, radius, h, 1.5, (px, ps) => {
      const edge = course.centre(ps) + side * (course.width(ps, side) + 1.6)
      return edge + side * Math.max(0, side * (px - edge))
    })
  }
}

// Erosion breaks each mesa into unequal blocks. A hard sandstone bed
// projects above a recessed seam, with talus flaring at the foot.
export function sandstone(mesh, x, s, radius, h, aspect, outside = (x) => x) {
  const { vertex, quad, ground } = mesh
  const foot = ground(x, s)
  const sides = 20
  function block(cx, cs, w, height, phase) {
    const layers = height > 8 ? 24 : 14
    const tilt = sin(phase) * 0.28
    const rings = []
    for (let j = 0; j <= layers; j++) rings.push([j / layers, 1])
    rings.push([1.014, 0.94], [1.022, 0.74], [1.024, 0])
    for (let j = 0; j < rings.length; j++) {
      const [t, cap] = rings[j]
      for (let i = 0; i <= sides; i++) {
        const a = (2 * PI * i) / sides
        const squared = 1 / Math.pow(abs(cos(a)) ** 4 + abs(sin(a)) ** 4, 0.25)
        const y = foot + height * (1.55 * t - 0.55) + cap * w * (tilt * cos(a) + 0.03 * sin(5 * a + phase))
        const { depth, tint } = erosion(y, cs + 3.9 * sin(a) + 1.2 * cos(a * 4))
        const notch = 0.12 * zone(t, 0.56, 0.72, 0.048) + 0.15 * zone(t, 0.85, 0.96, 0.04)
        const shape = 1 + 0.086 * cos(5 * a + phase) + 0.057 * sin(8 * a + 3 * t)
        const r = cap * w * squared * shape * (0.94 - 0.1 * depth - 0.23 * t + 1.14 * (1 - t) ** 4 - notch)
        const ps = cs - aspect * r * sin(a),
          px = outside(cx + r * cos(a), ps)
        // The rim can fall away steeply beneath a wide pedestal.
        const py = j === 0 ? Math.min(y, ground(px, ps) - 2) : y
        const v = vertex(px, py, -ps, j > layers ? snow : stone(tint * (1 - 2 * notch)))
        if (i && j) {
          const prev = v - sides - 2
          // Both triangles end on this ring, so the snow boundary
          // follows the entire ledge instead of cutting across the face.
          quad(prev + 1, prev, v, v - 1)
        }
      }
    }
  }
  const sign = sin(s) > 0 ? 1 : -1
  block(x + sign * radius * 0.23, s, radius * 0.72, h, s)
  block(x - sign * radius * 0.49, s + radius * 0.11, radius * 0.53, h * (0.68 + 0.19 * cos(s)), s + 3)
  block(x - sign * radius * 0.14, s - radius * 0.53, radius * 0.47, h * (0.37 + 0.12 * sin(s)), s + 5)
}

// Natural bridges span the slots. The inner edge stays above the
// takeoffs and the ends bury into the canyon walls.
export function arch(course, s, mesh) {
  const { vertex, quad } = mesh
  const mid = course.centre(s)
  const y = course.height(mid, s)
  const half = Math.max(course.width(s, 1), course.width(s, -1)) + 7
  for (let i = 0; i <= 56; i++) {
    const u = i / 28 - 1
    const rise = 16 - 12 * u ** 4 + 0.53 * sin(u * 7)
    for (let j = 0; j <= 24; j++) {
      const a = (2 * PI * j) / 24
      const r = 2.1 + 1.2 * u ** 2 + 0.31 * sin(3 * a + u * 6) + 0.18 * cos(14 * u + a)
      const v = vertex(
        mid + half * u,
        y + rise + r * sin(a),
        -s + r * cos(a) + 1.5 * sin(3 * u),
        sin(a) > 0.86 ? snow : stone(0.68 + 0.19 * sin(a) - 0.11 * cos(a * 7)),
      )
      if (i && j) quad(v - 26, v - 1, v - 25, v)
    }
  }
}

import { faces, fir, footing, glass, larch, lit, metal, plaster, rail, roof, sides, slate, snow, stone, wall, windows } from './architecture.js'

const blue = [0.018, 0.13, 0.36, 9]
const cream = [0.85, 0.8, 0.71, 8]
const clay = [0.72, 0.46, 0.33, 8]
const paint = { cream, peach: [0.85, 0.59, 0.47, 8], ochre: [0.77, 0.55, 0.27, 8], grey: [0.47, 0.46, 0.42, 8] }

// Follow the Guisane between the outer road bridges. The first and last
// level water sections turn with the decks to hide both ends underneath.
function channel(b, ground) {
  const section = [
    [-127.8, -191, 8, 0.94, -2.4], [-125, -189, 8, 0.94],
    [-107, -177, 11], [-73, -153, 10], [-43, -133, 10],
    [-20, -113, 8], [-9, -103, 6], [-4, -93, 6], [1, -83, 5.2], [3, -73, 6],
    [3, -43, 6], [1, -23, 6], [0, -7, 6], [-1, 7, 5.7], [-2, 27, 5.3],
    [0, 47, 4.3], [3, 67, 4.3], [4, 87, 5.1], [6, 105, 5], [10, 127, 4.4],
    [13, 147, 4.4], [18, 167, 4.5], [27, 187, 5.1], [32, 193.3, 5.4, 0.51],
    [33.5, 195.9, 5.4, 0.51, -2],
  ]
  const water = [], edges = [], stonework = [], coping = []
  let previous
  for (let i = 1; i < section.length; i++) {
    const a = section[i - 1], end = section[i]
    const divisions = Math.ceil((end[1] - a[1]) / 4)
    for (let j = i === 1 ? 0 : 1; j <= divisions; j++) {
      const t = j / divisions
      const [x, z, w, yaw, drop] = [0, 1, 2, 3, 4].map(k => (a[k] ?? 0) * (1 - t) + (end[k] ?? 0) * t)
      const dx = w * Math.cos(yaw), dz = -w * Math.sin(yaw)
      const y = Math.max(ground(x - dx, z - dz), ground(x, z), ground(x + dx, z + dz)) + 0.31 + drop
      const row = [-1, -0.5, 0.5, 1].map(k => [x + dx * k, y, z + dz * k])
      const banks = sides.map(k => {
        const u = x + dx * k, v = z + dz * k
        const bottom = Math.min(ground(u, v), y) - 2
        return [
          [u - k * 0.4, bottom, v], [u - k * 0.4, y + 0.85, v],
          [u - k * 0.53, y + 1.07, v], [u + k * 0.53, y + 1.07, v],
          [u + k * 0.4, y + 0.85, v], [u + k * 0.4, bottom, v],
        ]
      })
      if (previous) {
        const strip = (a, b, j) => [a[j], b[j], b[j + 1], a[j + 1]]
        for (let p = 0; p < 3; p++) {
          const target = p === 1 ? water : edges
          target.push(strip(previous.row, row, p))
        }
        for (let k = 0; k < 2; k++) for (let q = 0; q < 5; q++) {
          const face = strip(previous.banks[k], banks[k], q)
          const target = q === 0 || q === 4 ? stonework : coping
          target.push(k ? face : face.reverse())
        }
      }
      previous = { row, banks }
    }
  }
  faces(b, [0.056, 0.169, 0.193, 9], edges)
  faces(b, [0.037, 0.118, 0.145, 9], water)
  faces(b, stone, stonework)
  faces(b, snow, coping)
}

export function roadBridge(b, site, panel, night, ground) {
  const { span: length, breadth: width, west, east } = site
  const half = length / 2
  const grade = Math.max(-0.12, Math.min(0.12, (ground(half, 0) - ground(-half, 0)) / length))
  const deck = Math.max(ground(-half, 0) + grade * half, ground(half, 0) - grade * half, ground(0, 0)) + 2.12
  const span = Math.hypot(length, grade * length)
  const rotation = [0, 0, Math.atan(grade)]
  const paving = [0.21, 0.23, 0.26, 8]
  b.group(0, deck, 0, 0, () => {
    b.box(0, -0.44, 0, span, 0.74, width, stone, 0, rotation)
    b.box(0, -0.05, 0, span, 0.11, width, paving, 0, rotation)
    const approaches = [], retaining = []
    const foot = ([u, , v]) => [u, ground(u, v) - deck - 1.1, v]
    for (const k of sides) {
      const end = k * grade * half
      wall(b, k * (half - 0.75), 0, 1.61, width, ground(k * half, 0) - deck - 2, end - 0.22, stone)
      b.box(0, 0.07, k * (width / 2 - 0.32), span, 0.18, 0.65, snow, 0, rotation)
      rail(b, 0, 0, k * (width / 2 - 0.07), length, slate, 3.2, grade)
      const run = k < 0 ? west : east
      let prev
      for (let i = 0; i <= 8; i++) {
        const u = k * (half + run * i / 8)
        const row = sides.map(t => {
          const v = t * width / 2
          const y = ground(u, v) - deck + (i === 8 ? -0.36 : 0.16)
          return [u, i === 0 ? end : Math.max(y, end + (y - end) * Math.min(1, i / 7)), v]
        })
        if (prev) {
          const patch = [prev[0], prev[1], row[1], row[0]]
          approaches.push(k > 0 ? patch : patch.reverse())
          for (let j = 0; j < 2; j++) {
            const edge = [prev[j], row[j], foot(row[j]), foot(prev[j])]
            retaining.push(k === sides[j] ? edge.reverse() : edge)
          }
        }
        prev = row
      }
    }
    faces(b, paving, approaches)
    faces(b, stone, retaining)
  })
}

export function guisane(b, site, panel, night, ground) {
  channel(b, ground)
  const level = ground(-21.5, 4.8) + 3.16  // Prorel 1 gallery
  const yaw = -0.146
  b.group(0, level, 0, yaw, () => {
    b.box(0, -0.25, 0, 31.7, 0.5, 6.15, metal)
    rail(b, 0, 0, -0.32, 31.6, blue, 3.2)
    for (const k of sides) {
      b.box(k * 10.83, -2.64, 0, 2, 4.43, 6.02, stone)
      b.box(k * 10.83, -1.32, 0, 2.91, 1.77, 6.32, cream)
      b.box(0, -0.9, k * 2.81, 31.67, 0.31, 0.28, blue)
      const end = k < 0 ? 12.87 : 16.84
      rail(b, (end - 15.8) / 2, 0, k * 3, end + 15.8, blue)
      for (let i = 0; i < 16; i++) {
        const a = -15.76 + 1.97 * i
        b.rod([a, -0.84, k * 2.81], [a + 1.97, -0.37, k * 2.81], 0.093, blue, 0.093, 4)
      }
    }
    // The east end meets the apartment podium. Turn along the river
    // to descend to the embankment, leaving both bridge lanes open.
    b.box(16.37, -0.24, 0, 1.16, 0.48, 6.14, metal)
    b.box(14.86, -0.24, -4.7, 4.15, 0.48, 3.31, metal)
    rail(b, 16.46, 0, -6.31, 0.75, blue)
    b.group(16.84, 0, -1.65, Math.PI / 2, () => rail(b, 0, 0, 0, 9.3, blue))
    b.group(12.87, 0, -4.65, Math.PI / 2, () => rail(b, 0, 0, 0, 3.3, blue))
    const foot = ground(14.5 * Math.cos(yaw) - 13 * Math.sin(yaw), -14.5 * Math.sin(yaw) - 13 * Math.cos(yaw))
    const drop = Math.max(0.1, level - foot)
    for (let i = 0; i < 17; i++) {
      wall(b, 14.48, -6.51 - i * 0.4, 3.33, 0.42, -drop - 1.3, -drop * i / 17, metal)
    }
    for (const x of [12.87, 16.09]) {
      b.rod([x, 1.02, -6.3], [x, 1.02 - drop, -13.1], 0.084, blue, 0.084, 4)
      for (let i = 0; i <= 5; i++) b.box(x, 0.45 - drop * i / 5, -6.3 - i * 1.36, 0.14, 1.29, 0.14, blue)
    }
  })
}

function dormer(b, x, y, z, light) {
  b.box(x, y + 0.61, z, 2.72, 1.38, 2.82, fir)
  b.box(x, y + 0.64, z + 1.44, 2.02, 1.11, 0.11, light)
  roof(b, x, y + 1.3, z, 2.74, 2.9, 0.92, fir, false, 0.24)
}

function balconies(b, x, z, w, floors, step, paint) {
  for (let i = 1; i < floors; i++) {
    const y = i * step
    b.box(x, y, z + 0.67, w, 0.2, 1.56, paint)
    b.box(x, y + 0.48, z + 1.37, w, 0.74, 0.12, paint)
    b.box(x, y + 1, z + 1.37, w, 0.09, 0.15, metal)
  }
  for (const k of sides) b.box(x + k * (w / 2 - 0.1), floors * step / 2, z + 1.33, 0.22, floors * step, 0.23, paint)
}

// Three offset octagons flank the north car park beside the Guisane.
export function octagons(b, site, panel, night, ground) {
  const bottom = footing(ground, 0, 0, 19, 38)
  wall(b, 0, 0, 5.72, 21, bottom, 11.6, stone)
  b.box(0, 11.73, 0, 5.91, 0.29, 21.3, snow)
  for (const [x, z, r] of [[-4.2, -13.1, 6.42], [3.48, -2.72, 6.35], [0.86, 12.52, 7.04]]) {
    const fill = x < 0 ? cream : paint.peach
    const spin = -0.18
    const axis = [0, spin + Math.PI / 8, 0]
    b.cyl(x, (11.8 + bottom) / 2, z, r, 11.8 - bottom, fill, r, axis, 8)
    for (let j = 1; j <= 4; j++) b.cyl(x, 2.96 * j, z, r + 0.22, 0.26, stone, r + 0.22, axis, 8)
    b.cyl(x, x < 0 ? 12.18 : 12.12, z, r + 0.34, 0.36, snow, r + 0.34, axis, 8)
    for (let j = 0; j < 8; j++) b.group(x, 0, z, spin + j * Math.PI / 4, () => {
      windows(b, 0, 1.71, r * Math.cos(Math.PI / 8) + 0.07, 4.68, 2, 4, 2.96, night, j)
    })
  }
}

// L'Aigle Bleu has a projecting timber gable and a dormer row. Across
// the water, the taller blocks have recessed loggias and dark attic ends.
export function residence(b, site, panel, night, ground) {
  const { width: w, depth: d, floors: f, tone, style } = site
  const skin = paint[tone]
  const timber = style === 'aigle'
  const seed = site.at[0] + site.at[1]
  const step = 3.03, h = f * step
  const base = footing(ground, 0, 0, w, d, 2.6)
  wall(b, 0, 0, w, d, base, 0.68, stone)
  wall(b, 0, 0, w, d, 0.68, h, skin)
  if (style === 'tower') {
    b.box(0, h - 0.03, 0, w + 0.7, 0.57, d + 0.7, slate)
    b.box(0, h + 0.4, 0, w + 0.76, 0.32, d + 0.76, snow)
    b.box(1, h + 1.1, 0, w * 0.46, 1.7, d * 0.46, plaster)
    b.box(1, h + 1.99, 0, w * 0.5, 0.22, d * 0.51, snow)
  } else {
    if (timber) b.box(0, h - 1.71, 0, w + 0.04, 3.43, d + 0.04, fir)
    roof(b, 0, h, 0, w, d, d * 0.26, slate, true, 0.86)
    for (const k of sides) b.box(k * w * 0.31, h + d * 0.25, 1.4, 1.22, 3.5, 1.31, slate)
  }
  for (const k of sides) {
    b.group(0, 0, 0, k < 0 ? Math.PI : 0, () => {
      windows(b, 0, 1.89, d / 2 + 0.08, w - 1.25, Math.round(w / 3.4), f, step, night, seed + k)
    })
    b.group(0, 0, 0, k * Math.PI / 2, () => {
      windows(b, 0, 1.89, w / 2 + 0.08, d - 1.2, Math.round(d / 3.6), f, step, night, seed + k * 2)
      if (style === 'loggia') {
        b.box(0, h - 0.22, w / 2 + 0.11, d, 0.41, 0.23, slate)
        b.box(0, h + d * 0.09, w / 2 + 0.09, d * 0.29, 1.23, 0.21, glass)
        if (k === (site.front < 300 ? -1 : 1)) balconies(b, 0, w / 2, d * 0.54, f, step, tone === 'peach' ? clay : slate)
      }
    })
  }
  if (!style || style === 'tower') return
  const z = d / 2
  for (const k of sides) {
    balconies(b, k * w * 0.34, z, w * 0.21, f, step, timber ? larch : slate)
    for (let j = 0; j < 2; j++) dormer(b, k * w * (0.214 + j * 0.19), h, z - 1.39, night && j ? lit : glass)
  }
  if (timber) {
    wall(b, 0, z, 11.6, 7.9, 0, h, fir)
    roof(b, 0, h, z, 11.6, 7.9, 4.43, larch, false, 0.96)
    windows(b, 0, 1.8, z + 4, 9.6, 3, f, step, night)
    balconies(b, 0, z + 4, 8.7, f, step, larch)
    for (const x of [-4.3, 0, 4.3]) b.box(x, h / 2 + 0.85, z + 5.24, 0.27, h + 1.7, 0.27, fir)
    b.box(0, step + 0.25, z + 2.44, w, 0.29, 6.4, snow)
  } else {
    balconies(b, 0, z, w * 0.25, f, step, clay)
    b.box(0, 1.77, z + 0.12, w * 0.21, 2.69, 0.36, night ? lit : glass)
  }
}

// Low, stepped frontage on the south side of the Prorel arrival.
export function forecourt(b, site, panel, night, ground) {
  wall(b, 0, 0, 19.8, 15.6, footing(ground, 0, 0, 19.8, 15.6), 4.3, stone)
  wall(b, -1.1, -0.6, 17.6, 14.4, 4.3, 12.6, cream)
  b.box(-1.1, 12.66, -0.6, 18.1, 0.54, 15.1, slate)
  b.box(-1.1, 13.02, -0.6, 18.3, 0.27, 15.3, snow)
  b.box(-4, 13.36, -3.32, 7.1, 1.1, 5.53, metal)
  b.box(-4, 14.02, -3.32, 7.37, 0.24, 5.89, snow)
  windows(b, -1.08, 6.64, 6.68, 16, 5, 2, 3.33, night)
  b.group(7.79, 0, -0.6, Math.PI / 2, () => windows(b, 0, 6.64, 0, 13, 4, 2, 3.33, night, 2))
  for (let i = -3; i <= 3; i++) {
    b.box(i * 2.56, 2.12, 7.91, 2.41, 2.99, 0.28, i === 0 || !night ? glass : lit)
  }
  b.box(0, 4.18, 8.19, 20.23, 0.49, 2.66, blue)
  b.box(0, 4.54, 8.19, 20.36, 0.26, 2.71, snow)
  b.box(0, 6.06, 8.27, 8.73, 2.41, 0.47, slate)
  panel(0, 6.06, 8.54, 8.38, 2.09)
}

export function hillside(b, site, panel, night, ground) {
  const { width: w, depth: d, floors, tone } = site
  const h = 2.98 * floors
  const paintwork = paint[tone]
  wall(b, 0, 0, w, d, footing(ground, 0, 0, w, d, 3), h, paintwork)
  b.box(0, h - 0.29, 0, w + 0.08, 0.53, d + 0.07, fir)
  roof(b, 0, h, 0, w, d, d * 0.29, fir, true)
  b.box(w * 0.31, h + d * 0.29, -1.33, 0.78, 2.72, 0.87, stone)
  for (const k of sides) {
    b.group(0, 0, 0, k > 0 ? 0 : Math.PI, () => windows(b, 0, 1.54, d / 2 + 0.06, w - 1, 4, floors, 2.98, night, floors + k))
    b.group(0, 0, 0, k * Math.PI / 2, () => windows(b, 0, 1.54, w / 2 + 0.06, d - 1, 2, floors, 2.98, night, 4 + k))
  }
  b.box(0, 2.9, d / 2 + 0.55, w * 0.9, 0.24, 1.48, fir)
  b.box(0, 3.42, d / 2 + 1.17, w * 0.9, 0.8, 0.16, larch)
}

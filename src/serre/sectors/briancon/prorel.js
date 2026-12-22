import { faces, fir, footing, glass, lit, metal, rail, red, roof, sides, slate, snow, wall } from './architecture.js'

const blue = [0.018, 0.145, 0.43, 9]
const silver = [0.59, 0.64, 0.69, 9]
const visor = [0.016, 0.035, 0.049, 9]
const concrete = [0.73, 0.71, 0.65, 8]
const apricot = [0.83, 0.35, 0.16, 8]
const stonePanel = [0.22, 0.19, 0.17, 8]

// Fluted aluminium casing. The line rises into the front visor at the
// two departures. Leave the underside and both hanger slots open there.
function capsule(b, back, front, frame, departure) {
  const section = []
  for (const k of [1, -1]) for (let i = -3; i <= 3; i++) {
    const a = i * Math.PI / 6
    section.push([k * (4.22 + 1.82 * Math.cos(a)), k * 1.94 * Math.sin(a)])
  }
  const point = ([x, y], z, scale = 1) => [scale * x, 12.38 + y * scale, z + Math.sign(z) * y * 0.33]
  const band = (a, c) => section.map((p, i) => {
    const q = section[(i + 1) % section.length]
    return [a(p), a(q), c(q), c(p)]
  })
  const skin = band(p => point(p, back), p => point(p, front))
  if (departure) skin.pop()
  faces(b, silver, skin)
  for (const z of [back, front]) {
    const k = Math.sign(z)
    const open = departure && k > 0
    const ring = band(p => point(p, z + 0.075 * k, k > 0 ? 1.02 : 0.94),
      p => point(p, z + 0.075 * k, k > 0 ? 0.94 : 1.02))
    if (open) {
      ring.pop()
      const pane = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(p => point(p, z))
      const pieces = [section.slice(0, 7).map(p => point(p, z)), section.slice(7).map(p => point(p, z)),
        pane(-1.43, -1.94, 2.86, 3.88)]
      for (const x of [-4.22, 1.43]) {
        pieces.push(pane(x, -0.22, 0.96, 2.16), pane(x + 1.82, -0.22, 0.97, 2.16), pane(x + 0.96, 1.5, 0.86, 0.44))
      }
      faces(b, visor, pieces)
    } else {
      const pane = section.map(p => point(p, z))
      faces(b, visor, [k > 0 ? pane : pane.reverse()])
    }
    faces(b, frame, ring)
    for (const x of [-4.2, -1.42, 1.42, 4.2]) {
      b.box(x, 12.38, z + k * 0.13, 0.16, 4.13, 0.15, frame, 0, [k * 0.32, 0, 0])
    }
    if (open) {
      for (const x of [-4.56, 0, 4.56]) b.box(x, 12.38, z + 0.12, 2.91, 0.14, 0.14, frame)
    } else b.box(0, 12.38, z + k * 0.12, 12.05, 0.14, 0.14, frame)
  }
  const length = front - back, mid = (front + back) / 2
  for (let z = back + 3.2; z < front - 2; z += 4.3) {
    const rib = band(p => point(p, z, 1.009), p => point(p, z + 0.1, 1.009))
    if (departure) rib.pop()
    faces(b, metal, rib)
  }
  for (const k of sides) {
    b.box(k * 6.05, 12.38, mid, 0.1, 0.24, length, frame)
    for (const dy of [-1.46, -1.05, -0.65, -0.33, 0.33, 0.65, 1.05, 1.46]) {
      const radius = 4.22 + 1.82 * Math.sqrt(1 - (dy / 1.94) ** 2)
      b.box(k * radius, 12.38 + dy, mid, 0.09, 0.055, length - 1.55, metal)
    }
    if (departure) {
      b.box(k * 4.3, 12.18, mid, 0.17, 3.5, length - 1.42, slate)
      b.box(k * 1.36, 12.18, mid, 0.15, 3.5, length - 1.42, slate)
    }
  }
  b.box(0, 14.39, mid, 8.53, 0.23, length + 1.05, snow)
  b.box(0, 9.94, mid, 2.78, 1.09, length - 1.31, concrete)
  b.box(0, 9.97, 0, 10.02, 0.99, 5.2, metal)
  for (const k of sides) b.box(k * 4.69, 9.74, mid, 0.86, 1.47, length - 1.55, silver)
  // Corrugated soffit seen by skiers passing under the galleries.
  const slats = []
  for (let z = back + 0.78; z < front - 0.8; z += 0.42) {
    slats.push([[-1.38, 9.38, z], [1.38, 9.38, z], [1.38, 9.38, z + 0.095], [-1.38, 9.38, z + 0.095]])
  }
  faces(b, metal, slats)
}

// The two cabin centres are 2.76 m to either side. Keep the supports
// between, or entirely outside, those tracks.
function pier(b, ground, x, z, padding) {
  const base = ground(x, z)
  b.cyl(x, (base + 9.36) / 2, z, 0.74, 11.24 - base, concrete, 0.81, null, 10)
  if (padding) b.box(x, base + 0.98, z, 1.86, 2.33, 1.86, red)
  b.box(x, 9.84, z, 2.3, 0.83, 2.64, concrete)
}

function returnWheel(b) {
  b.group(0, 8, -3.48, 0, () => {
    b.cyl(0, 0.78, 0, 0.51, 2.06, metal, 0.51, null, 10)
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 8
      b.box(0, 0, 0, 5.48, 0.23, 0.15, slate, 0, [0, a, 0])
      for (const k of sides) {
        b.box(k * 2.76 * Math.sin(a), 0, k * 2.76 * Math.cos(a), 1.11, 0.43, 0.17, metal, 0, [0, a, 0])
      }
    }
  })
}

function platform(b, x, y, z, w, d) {
  b.box(x, y - 0.17, z, w, 0.34, d, metal)
  for (const k of sides) {
    b.box(x, y - 0.48, z + k * (d / 2 - 0.44), w - 0.18, 0.44, 0.28, slate)
    b.box(x + k * (w / 2 - 0.17), y - 0.29, z, 0.33, 0.56, d, blue)
  }
}

function truss(b, x, y, z, width) {
  const count = Math.ceil(width / 1.42)
  const span = width / count
  for (const h of [y - 0.08, y - 0.8]) b.box(x, h, z, width, 0.13, 0.13, metal)
  for (let i = 0; i < count; i++) {
    const u = x - width / 2 + i * span
    const rise = i % 2 === 0
    b.rod([u, y - (rise ? 0.8 : 0.08), z], [u + span, y - (rise ? 0.08 : 0.8), z], 0.08, metal, 0.08, 4)
  }
}

function nameplate(b, panel, x, y, z, yaw, width) {
  b.group(x, y, z, yaw, () => {
    b.box(0, 0, 0, width + 0.29, width / 4 + 0.26, 0.23, slate)
    panel(0, 0, 0.14, width, width / 4)
  })
}

// Two beds of photovoltaic modules, with a central aisle on the flat
// Pra Long roof. The uphill approach looks down onto this surface.
function solarRoof(b) {
  const cells = []
  for (const k of sides) {
    const centre = -13.42 + k * 9.94
    b.box(centre, 16.97, 0, 18.85, 0.14, 20.82, metal)
    for (let i = 0; i < 10; i++) {
      const x = centre - 8.44 + i * 1.87
      for (let j = 0; j < 12; j++) {
        const z = -10.21 + j * 1.71
        cells.push([[x - 0.87, 17.19, z], [x - 0.87, 17.19, z + 1.63],
          [x + 0.87, 17.06, z + 1.63], [x + 0.87, 17.06, z]])
      }
    }
  }
  faces(b, [0.038, 0.076, 0.123, 9], cells)
}

function staircase(b, x, top, z, yaw, width, run, end) {
  const steps = Math.ceil((top - end) / 0.22)
  b.group(x, top, z, yaw, () => {
    const drop = top - end
    for (let i = 0; i < steps; i++) {
      wall(b, 0, (i + 0.5) * run / steps, width, run / steps + 0.012, -drop - 1.1, -i * drop / steps, metal)
    }
    for (const k of sides) {
      const u = k * (width / 2 - 0.055)
      b.rod([u, 1.03, 0], [u, 1.03 - drop, run], 0.068, blue, 0.068, 5)
      for (let i = 0; i <= 5; i++) b.box(u, 0.45 - drop * i / 5, run * i / 5, 0.12, 1.29, 0.12, blue)
    }
  })
}

export function baseStation(b, site, panel, night, ground) {
  capsule(b, -11.42, 17.89, blue, true)
  returnWheel(b)
  pier(b, ground, 0, 14.48, false)
  pier(b, ground, 0, 3.05, false)
  const base = footing(ground, -2.54, -2.12, 12.94, 8.86)
  wall(b, -2.54, -2.12, 12.94, 8.86, base, 2.68, concrete)
  // North wing meets the blue double footbridge over the Guisane.
  platform(b, -3.32, 3.16, -0.46, 15.26, 8.74)
  wall(b, 0, -6.19, 8.77, 7.18, base, 3.15, concrete)
  wall(b, 0, -6.19, 8.77, 7.18, 3.15, 7.53, metal)
  for (const k of sides) {
    b.box(k * 4.42, 5.55, -6.3, 0.14, 2.3, 5.58, night ? lit : glass)
    for (let i = -2; i <= 2; i++) b.box(k * 4.53, 5.56, -6.3 + i, 0.09, 2.39, 0.075, silver)
    const door = k < 0 ? -5.06 : -3.64
    b.box(k * 4.47, 4.58, door, 0.24, 2.86, 1.76, blue)
    b.box(k * 4.63, 4.81, door, 0.1, 1.84, 1.32, glass)
  }
  b.box(0, 7.71, -6.22, 9.11, 0.45, 7.5, slate)
  b.box(0, 8.62, -7.52, 4.31, 1.57, 4.52, metal)
  b.box(0, 5.55, -2.55, 7.63, 2.31, 0.16, night ? lit : glass)
  b.box(0, 5.55, -9.83, 7.63, 2.31, 0.16, night ? lit : glass)
  for (const k of sides) for (let i = -2; i <= 2; i++) {
    b.box(i * 1.35, 5.55, -6.19 + k * 3.75, 0.086, 2.39, 0.082, silver)
  }
  truss(b, -3.32, 2.83, 3.61, 15.12)
  b.group(-10.84, 3.16, -0.44, Math.PI / 2, () => rail(b, 0, 0, 0, 8.64, blue))
  b.group(4.21, 3.16, 0.83, Math.PI / 2, () => rail(b, 0, 0, 0, 5.99, blue))
  rail(b, -7.49, 3.16, 3.81, 6.56, blue)
  staircase(b, 4.34, 3.16, -3.48, Math.PI / 2, 2.61, 5.6, ground(9.94, -3.48))
  nameplate(b, panel, 5.13, 9.43, -1.32, Math.PI / 2, 6.6)
}

export function midStation(b, site, panel, night, ground) {
  capsule(b, -30, 24.44, metal, true)
  for (const k of sides) {
    b.group(k * 3.92, 14.47, 18.9, Math.PI / 2, () => rail(b, 0, 0, 0, 11.26, metal, 2.9))
  }
  rail(b, 0, 14.47, 24.53, 7.84, metal, 2.8)
  pier(b, ground, 0.77, -22.52, true)
  pier(b, ground, 0, 5.05, true)
  platform(b, 0.96, 2.55, 0, 9.18, 5.65)
  wall(b, 1.58, 0, 6.92, 4.13, -2.23, 2.17, stonePanel)
  staircase(b, 5.34, 2.55, -2.81, Math.PI, 1.82, 6.43, ground(5.34, -9.24))
  // The transfer goes through the north bay. Support the hall on opposite
  // sides of that lane and cantilever the uphill nose over nursery-access.
  const cream = [0.73, 0.72, 0.67, 8]
  const wallBase = footing(ground, -31.8, -2.45, 7.2, 19.8)
  wall(b, -31.8, -2.45, 7.2, 19.8, wallBase, 10.54, slate)
  wall(b, 7.45, -5.3, 2.24, 14.6, footing(ground, 7.45, -5.3, 2.24, 14.6), 15.9, apricot)
  b.box(8.61, 11.74, -0.29, 0.15, 7.89, 22.8, cream)
  b.box(8.62, 4.61, -5.07, 0.17, 6.44, 12.62, stonePanel)
  b.box(8.68, 6.54, -5.07, 0.25, 2.33, 12.63, night ? lit : glass)
  for (let i = -3; i <= 3; i++) b.box(8.84, 6.54, -5.07 + 2.04 * i, 0.13, 2.36, 0.16, metal)
  b.box(8.88, 3.09, -0.4, 0.18, 4.24, 1.84, slate)
  b.box(9, 3.84, -0.4, 0.13, 1.78, 1.63, night ? lit : glass)
  for (const k of sides) {
    b.box(-31.8, 4.97, k * 10 - 2.45, 7.34, 3.75, 0.3, stonePanel)
    b.box(-31.8, 7.81, k * 10 - 2.45, 7.34, 1.86, 0.36, night ? lit : glass)
    b.box(-13.49, 14.93, k * 12.97, 43.45, 1.37, 0.47, cream)
    b.box(7.7, 12.03, k * 12.9, 1.73, 6.21, 0.56, apricot)
    b.box(-7.28, 12.08, k * 12.9, 0.97, 6.2, 0.55, apricot)
    for (let i = 0; i < 5; i++) {
      const x = -32.3 + i * 5.43
      b.box(x, 12.36, k * 12.88, 5.02, 5.28, 0.11, k < 0 ? [0.29, 0.33, 0.29, 8] : concrete)
      for (let j = -2; j <= 2; j++) b.box(x + j * 0.93, 12.36, k * 12.96, 0.055, 5.31, 0.07, silver)
    }
  }
  wall(b, -21.1, 0, 28.1, 25.6, 9.27, 16.37, cream)
  b.box(-13.42, 15.95, 0, 43.62, 1.43, 26.3, cream)
  b.box(-13.42, 16.79, 0, 43.96, 0.3, 26.65, snow)
  solarRoof(b)
  b.box(-16.4, 8.5, 0, 21.76, 1.82, 6.8, night ? lit : glass)
  for (let i = 0; i <= 9; i++) b.box(-27.21 + i * 2.4, 8.48, 0, 0.16, 1.92, 7.02, metal)
  b.box(-16.4, 7.64, 0, 22.45, 0.36, 7.06, slate)
  b.box(-27.9, 7.18, 0, 1.1, 3.61, 7.1, metal)
  for (const z of [-8.7, -4.6, -0.5, 3.6]) {
    b.box(-28.13, 4.93, z, 0.23, 3.88, 3.78, stonePanel)
    b.box(-28.06, 6.42, z, 0.29, 1.24, 3.78, night ? lit : glass)
  }
  b.box(-28.09, 1.51, 5.56, 0.34, 3.62, 1.93, metal)
  b.box(-27.88, 1.9, 5.56, 0.16, 1.72, 1.44, night ? lit : glass)
  b.box(-34.2, 1.32, 7.68, 1.94, 3.9, 0.33, metal)
  b.box(-34.2, 1.8, 7.87, 1.37, 1.87, 0.13, night ? lit : glass)
  for (let j = 0; j < 5; j++) b.box(-35.19 + 1.64 * j, 4.97, 7.77, 0.12, 3.78, 0.12, slate)
  // The last section of the service stair climbs the north face.
  b.box(-35.5, 3.09, -2.1, 0.72, 6.24, 14.4, stonePanel)
  b.box(-35.6, 7.6, -2.13, 1.05, 0.34, 14.85, metal, 0, [-0.2, 0, 0])
  for (let i = 0; i <= 7; i++) b.box(-36.1, 6.75 + i * 0.42, -9 + i * 2, 0.09, 1.25, 0.09, metal)
  b.rod([-36.1, 7.38, -9], [-36.1, 10.32, 5], 0.07, metal, 0.07, 5)
  nameplate(b, panel, -21.31, 12.23, 13.21, 0, 8.18)
}

export function topStation(b, site, panel, night, ground) {
  capsule(b, -11.94, 19.11, blue, false)
  returnWheel(b)
  pier(b, ground, -6.13, 13.58, true)
  pier(b, ground, -5.72, -3.22, false)
  b.box(-2.87, 10.29, 13.58, 8.27, 0.49, 1.83, concrete)
  b.box(-2.87, 9.97, -3.22, 8.27, 0.49, 1.83, concrete)
  // The apron curves south around the brow. The deck is on one side,
  // leaving the whole of Grande Gargouille open under the cantilever.
  platform(b, -8.13, 3.14, -0.12, 9.52, 13.5)
  for (const k of sides) truss(b, -8.13, 2.83, k * 6.55 - 0.12, 9.39)
  wall(b, -8.68, 0.1, 7.08, 10.13, footing(ground, -8.68, 0.1, 7.08, 10.13), 2.77, stonePanel)
  b.group(-9.85, 3.14, -0.63, 0, () => {
    wall(b, 0, 0, 5.63, 6.69, 0, 3.37, fir)
    roof(b, 0, 3.37, 0, 5.63, 6.69, 1.67, fir, false, 0.82)
    for (const k of sides) {
      b.box(0, 1.82, k * 3.39, 4.91, 1.51, 0.13, night ? lit : glass)
      b.box(0, 1.82, k * 3.48, 0.13, 1.65, 0.12, concrete)
      b.box(0, 0.94, k * 3.53, 5.35, 0.18, 0.49, fir)
      rail(b, 1.23, 0, k * 6.6 + 0.51, 8.19, metal)
    }
    b.box(2.85, 1.82, 0, 0.17, 1.51, 5.51, night ? lit : glass)
  })
  platform(b, -14.04, 3.14, 4.64, 2.36, 3.87)
  rail(b, -14.04, 3.14, 6.48, 2.27, metal)
  staircase(b, -14.04, 3.14, 2.76, Math.PI, 2.28, 9.8, ground(-14.04, -7.04))
  for (const k of sides) {
    b.box(-8.68, 0.56, 0.1 + k * 5.11, 5.91, 1.59, 0.16, night ? lit : glass)
    b.box(-9.18, 0.45, 0.1 + k * 5.24, 0.13, 1.94, 0.13, concrete)
    b.box(-6.48, -0.62, 0.1 + k * 5.3, 1.51, 4.16, 0.17, blue)
  }
  nameplate(b, panel, 5.17, 9.24, -6.94, Math.PI / 2, 6.22)
}

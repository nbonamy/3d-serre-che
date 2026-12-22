import { IcosahedronGeometry } from 'three'
import { faces, fir, footing, glass, larch, lit, metal, plaster, rail, red, roof, sides, slate, snow, stone, wall, windows } from './architecture.js'

const canvas = [0.86, 0.81, 0.69, 8]
const pine = [0.55, 0.32, 0.15, 8]
const blue = [0.012, 0.065, 0.18, 8]

function banner(b, x, y, z) {
  b.box(x, y + 1.65, z, 0.07, 3.5, 0.07, metal)
  b.box(x + 0.26, y + 2.45, z, 0.53, 1.91, 0.045, red)
  b.box(x + 0.26, y + 1.68, z, 0.54, 0.12, 0.06, snow)
}

function deck(b, ground, x, top, z, w, d) {
  b.box(x, top - 0.21, z, w, 0.42, d, larch)
  const n = Math.ceil(w / 3)
  for (const k of sides) {
    const row = z + k * (d / 2 - 0.35)
    b.box(x, top - 0.49, row, w, 0.27, 0.27, fir)
    for (let i = 0; i <= n; i++) {
      const col = x + (w - 0.7) * (i / n - 0.5)
      const foot = ground(col, row) - 0.8
      if (foot < top - 0.36) wall(b, col, row, 0.25, 0.25, foot, top - 0.36, fir)
      if (i < n && top - foot > 2.4) {
        const next = col + (w - 0.7) / n
        b.rod([col, top - 1.89, row], [next, top - 0.52, row], 0.104, fir, 0.104, 4)
      }
    }
  }
}

function cafe(b, x, z, light) {
  const seat = light ? pine : slate, legs = light ? blue : slate
  b.box(x, 0.8, z, 1.34, 0.08, 0.84, light ? snow : fir)
  for (const k of sides) {
    b.box(x + k * 0.48, 0.4, z, 0.07, 0.93, 0.57, legs, 0, [0, 0, k * 0.42])
    b.box(x, 0.44, z + k * 0.8, 0.55, 0.09, 0.52, seat)
    b.box(x, 0.71, z + k * 1.035, 0.54, 0.53, 0.07, seat, 0, [k * 0.16, 0, 0])
    for (const i of sides) b.box(x + i * 0.21, 0.22, z + k * 0.8, 0.06, 0.45, 0.42, seat)
  }
}

export function serreBlanc(b, site, panel, night, ground) {
  const base = footing(ground, 0, 0, 7.2, 9.2)
  wall(b, 0, 0, 7.2, 9.2, base, 3.35, fir)
  roof(b, 0, 3.35, 0, 7.2, 9.2, 2.1, larch, false, 1.03)
  for (const k of sides) {
    b.box(k * 3.36, 1.67, 0, 0.29, 3.43, 9.87, larch)
    b.group(0, 0, 0, k * Math.PI / 2, () => {
      windows(b, 0, 2.04, 3.65, 8.6, 4, 1, 0, night)
      b.box(0, 1.2, 3.76, 8.9, 0.14, 0.36, larch)
    })
    for (let i = 0; i < 7; i++) b.box(0, 0.17 + i * 0.46, 4.6 * k, 7.46, 0.045, 0.08, larch)
  }
  b.box(0, 1.49, 4.69, 5.86, 1.91, 0.17, night ? lit : glass)
  for (let i = -2; i <= 2; i++) b.box(i * 1.4, 1.5, 4.8, 0.13, 2.02, 0.14, larch)
  b.box(0, 0.66, 4.95, 6.4, 0.23, 0.78, pine)
  b.box(-1.88, 5.21, -1.6, 0.6, 3.1, 0.62, slate)
  b.box(-1.88, 6.79, -1.6, 0.82, 0.16, 0.84, metal)
  // The deck looks south. The approach from Chauvet sees the other gable.
  b.group(0, 3.62, -4.7, Math.PI, () => {
    b.box(0, 0, 0, 4.42, 1.21, 0.21, fir)
    panel(0, 0, 0.13, 4.2, 1.05)
    b.box(-1.83, -1.96, 0, 1.41, 2.63, 0.2, larch)
    b.box(0.94, -1.34, 0, 2.21, 1.08, 0.25, night ? lit : glass)
  })
  const y = 0.23
  deck(b, ground, 0, y, 7.64, 17.8, 6.1)
  b.group(0, y, 7.64, 0, () => {
    for (const x of [-7, -4.4, -1.8, 1.8, 4.4, 7]) for (const z of [-1.3, 1.38]) cafe(b, x, z, true)
    rail(b, 0, 0, 2.98, 17.6, fir)
    for (const k of sides) banner(b, 8.34 * k, 0, -2.83)
  })
  for (let i = 0; i < 5; i++) {
    const x = -10.3 + i * 1.28, z = 2.1
    const h = ground(x, z)
    b.box(x, h + 0.59, z, 0.87, 1.46, 0.09, red, 0, [-0.48, 0, 0])
    for (const k of sides) b.box(x + 0.38 * k, h + 0.37, z, 0.07, 1.3, 0.09, slate, 0, [0.83, 0, 0])
  }
}

export function belvedere(b, site, panel, night, ground) {
  const y = Math.max(ground(-8, -5), ground(8, -5), ground(0, -6)) + 0.18
  deck(b, ground, 0, y, 0, 19, 13)
  b.group(0, y, 0, 0, () => {
    for (let i = -2; i <= 2; i++) {
      b.box(i * 4.4, 1.56, -6.21, 0.22, 3.2, 0.22, fir)
      if (i < 2) b.box(i * 4.4 + 2.2, 1.66, -6.21, 4.27, 2.45, 0.055, canvas)
    }
    b.group(0, 1.74, -6.29, Math.PI, () => panel(0, 0, 0, 4.04, 1.01))
    // Octagonal picnic tables, wraparound benches and a row of plank loungers.
    for (const z of [-3.35, 0.45]) for (const x of [-6.6, -2.2, 2.2, 6.6]) {
      b.cyl(x, 0.85, z, 1.15, 0.14, pine, 1.15, [0, Math.PI / 8, 0], 8)
      for (let k = 0; k < 4; k++) b.group(x, 0, z, k * Math.PI / 2, () => {
        b.box(0, 0.45, 1.29, 1.26, 0.14, 0.36, pine)
        b.box(0, 0.41, 0.85, 0.29, 1.18, 0.18, larch, 0, [-0.82, 0, 0])
      })
    }
    for (let i = -4; i <= 4; i++) b.group(i * 1.97, 0, 4.85, 0.025 * i, () => {
      b.box(0, 0.68, -0.1, 0.89, 1.69, 0.12, larch, 0, [-0.53, 0, 0])
      b.box(0, 0.37, 0.5, 0.89, 0.12, 0.98, pine, 0, [-0.16, 0, 0])
      for (const k of sides) b.box(0.32 * k, 0.27, -0.15, 0.1, 1.07, 0.11, fir, 0, [1.01, 0, 0])
    })
    for (const k of sides) b.group(k * 9.35, 0, 0, Math.PI / 2, () => rail(b, 0, 0, 0, 12.7, fir))
  })
}

export function pralong(b, site, panel, night, ground) {
  const base = footing(ground, 0, -3, 19, 26)
  wall(b, 0, -3, 19, 26, base, 3.1, plaster)
  wall(b, 0, -0.5, 19, 21, 3.1, 6.5, larch)
  roof(b, 0, 6.5, -0.5, 19, 21, 4.9, fir, false, 1.18)
  b.box(4.3, 9.97, -1.5, 1.26, 4.36, 1.44, stone)
  b.box(4.3, 12.22, -1.5, 1.57, 0.26, 1.7, slate)
  // The lower cross wing and its east gable face the learner lift.
  wall(b, 0, -11.9, 19.5, 9.4, 3.08, 6.86, fir)
  roof(b, 0, 6.86, -11.9, 19.5, 9.4, 2.62, larch, true, 0.9)
  for (const k of sides) {
    b.group(k * 9.5, 0, 0, Math.PI / 2 * k, () => {
      windows(b, 0, 4.86, 0.08, 15, 6, 1, 0, night)
      windows(b, k * 11.9, 4.9, 0.29, 6.6, 3, 1, 0, night, 3)
      b.box(0, 3.73, 0.34, 15.8, 0.23, 0.68, fir)
      b.box(0, 2.94, 0.15, 25.9, 0.27, 0.41, fir)
      for (let i = -2; i <= 2; i++) {
        b.box(i * 4.18, 1.21, 0.07, 2.53, 1.48, 0.19, night && i % 2 ? lit : glass)
        b.box(i * 4.18, 1.21, 0.19, 0.13, 1.6, 0.16, fir)
      }
    })
  }
  b.group(0, 0, -16.61, Math.PI, () => {
    windows(b, 0, 5.2, 0.08, 17.8, 7, 1, 0, night)
    b.box(0, 3.2, 0.11, 19.65, 0.32, 0.38, larch)
    b.box(0, 1.46, -0.5, 2.91, 2.97, 0.27, fir)
    for (const k of sides) {
      b.box(k * 5.78, 1.67, -0.51, 4.66, 1.22, 0.26, night ? lit : glass)
      b.box(k * 5.78, 1.66, -0.36, 0.14, 1.31, 0.13, fir)
      for (let i = 0; i < 3; i++) b.box(k * (2 + 3.36 * i), 4.93, 0.19, 0.24, 3.93, 0.3, larch)
    }
  })
  const pane = night ? lit : glass
  b.box(0, 4.84, 10.1, 17.8, 3.25, 0.13, pane)
  faces(b, pane, [[[-8.9, 6.42, 10.1], [8.9, 6.42, 10.1], [0, 11.04, 10.1]]])
  for (let i = -4; i <= 4; i++) {
    wall(b, i * 2.2, 10.27, 0.26, 0.32, 3, 11.25 - Math.abs(i) * 1.13, larch)
  }
  for (const k of sides) {
    b.rod([0, 11.12, 10.37], [k * 9.4, 6.37, 10.37], 0.21, larch, 0.21, 5)
    b.rod([k * 4.4, 6.32, 10.35], [0, 10.8, 10.35], 0.16, larch, 0.16, 5)
  }
  b.box(0, 6.39, 10.3, 19.2, 0.32, 0.4, larch)
  b.box(0, 6.39, 10.54, 7.15, 1.84, 0.18, fir)
  panel(0, 6.39, 10.65, 6.8, 1.7)
  const y = 3.13
  deck(b, ground, 0, y, 15.12, 21.6, 10.24)
  b.group(0, y, 15.12, 0, () => {
    rail(b, 0, 0, 5.01, 21.4, fir)
    for (const k of sides) {
      b.group(k * 10.64, 0, 0, Math.PI / 2, () => rail(b, 0, 0, 0, 9.96, fir))
      banner(b, k * 10.12, 0, 4.47)
      for (let i = 0; i < 3; i++) for (const z of [-2.7, 0.2, 3.06]) cafe(b, k * (2.24 + i * 3.11), z, false)
    }
  })
}

// Pelvoux drops beside a short bank of boulders below the operations hut.
export function retainingWall(b, site, panel, night, ground) {
  for (let i = 0; i < 15; i++) {
    const x = (i - 8) * 1.55
    const base = ground(x, 0)
    const h = Math.min(1, (i + 1) / 4, (15 - i) / 3)
    for (let j = 0; j < 3; j++) {
      const r = Math.sin(i * 13 + j * 7)
      const rock = new IcosahedronGeometry(1)
      rock.rotateY(i + j).rotateZ(r * 0.25).scale(1.3, 0.84 * h, 1.19)
      rock.translate(x + (j % 2) * 0.48, base + h * (0.1 + j * 0.95), -j * 0.27)
      b.emit(rock, r < 0 ? stone : [0.43, 0.39, 0.33, 8])
    }
    b.box(x, base + h * 2.58, -0.84, 1.85, 0.39, 1.68, snow, 0, [0.22, 0, 0.08])
  }
}

export function booth(b, site, panel, night, ground) {
  wall(b, 0, 0, 5.2, 4.3, footing(ground, 0, 0, 5.2, 4.3), 3.34, larch)
  roof(b, 0, 3.34, 0, 5.2, 4.3, 1.32, fir)
  for (const k of sides) {
    b.box(k * 2.61, 2, 0, 0.09, 1.22, 3.1, night ? lit : glass)
    b.box(k * 2.63, 1.25, 0, 0.27, 0.16, 4.42, fir)
  }
  b.box(0.72, 1.93, 2.19, 3, 1.24, 0.13, night ? lit : glass)
  b.box(-1.64, 1.24, 2.22, 1.03, 2.5, 0.16, fir)
}

// On the twin-chair apron one hut is timber, the other has a conspicuous
// blue-black solar array on the sunward pitch.
export function chairHut(b, { solar }, panel, night, ground) {
  const w = solar ? 7.4 : 6.7
  wall(b, 0, 0, w, 5.5, footing(ground, 0, 0, w, 5.5), 3.06, solar ? plaster : fir)
  roof(b, 0, 3.06, 0, w, 5.5, 1.87, larch, true)
  if (solar) {
    const tilt = Math.atan2(1.87, 2.75)
    for (const x of [-3.02, 0, 3.02]) b.box(x, 4.06, 1.91, 0.13, 0.36, 3.24, slate, 0, [tilt, 0, 0])
    b.box(0, 4.19, 1.95, 7.72, 0.14, 3.48, metal, 0, [tilt, 0, 0])
    for (let i = -3; i <= 3; i++) for (const k of sides) {
      b.box(i * 1.076, 4.3 - k * 0.47, 2.02 + k * 0.69, 1.03, 0.11, 1.59, glass, 0, [tilt, 0, 0])
    }
  } else windows(b, 0, 1.75, 2.81, 5.43, 2, 1, 0, night)
  for (const k of sides) {
    b.box(w * k * 0.5, 1.62, 0, 0.19, 1.22, 3.24, night ? lit : glass)
    b.box(w * k * 0.5, 0.87, 0, 0.46, 0.15, 3.7, larch)
  }
}

export function shed(b, site, panel, night, ground) {
  wall(b, 0, 0, 11.6, 3.73, footing(ground, 0, 0, 11.6, 3.73), 3.12, pine)
  b.box(0, 3.2, 0, 12.1, 0.43, 4.12, slate, 0, [0.09, 0, 0])
  b.box(0, 3.58, 0, 12.22, 0.38, 4.23, snow, 0, [0.09, 0, 0])
  for (const x of [-4.3, -1.45, 1.45, 4.3]) {
    b.box(x, 1.15, 1.94, 2.36, 2.7, 0.22, fir)
    b.box(x, 1.82, 2.06, 1.63, 0.64, 0.09, glass)
  }
}

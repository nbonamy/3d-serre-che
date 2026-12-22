import {
  chalk, flue, gable, glass, iron, larch, lime, navy, pane, pine, rail, sign,
  slate, steel, stone, timber, wall, windowBay,
} from './carpentry.js'

function shuttered(b, x, y, z, lit, color = timber) {
  windowBay(b, x, y, z, 1.16, 1.54, lit, 2, larch)
  for (const k of [-1, 1]) b.box(x + k * 0.96, y, z + 0.08, 0.58, 1.71, 0.13, color)
  b.box(x, y - 0.91, z + 0.13, 1.54, 0.11, 0.38, stone)
}

export function grange(b, panel, night, ground, site) {
  const { w, d, h } = site
  const face = d / 2, high = h > 6
  const threshold = ground(0, face)
  wall(b, 0, 0, w, d, -3.2, h, high ? lime : stone)
  gable(b, 0, h, 0, w, d, w * 0.38, high ? timber : larch, slate, 0.34)
  flue(b, -w * 0.24, h + w * 0.26 + 0.49, -d / 4)
  b.box(0, h + 0.82, face, 1.21, 1.38, 0.16, timber)
  for (const k of [-1, 1]) {
    const x = w * 0.28 * k
    shuttered(b, x, h - 1.64, face, night && k < 0)
    b.box(k * w / 2, h - 1.67, 0, 0.12, 1.43, d * 0.63, pane(night && k > 0))
    b.box(k * w / 2, h - 1.67, 0, 0.14, 1.52, d * 0.22, lime)
    if (high) {
      b.box(x, h - 4.65, face, 1.1, 1.21, 0.19, glass)
      b.box(x, h - 4.65, -face, 1.04, 1.32, 0.18, timber)
      b.box(k * w / 2, h - 4.65, d / 4, 0.13, 1.23, 1.19, glass)
    }
  }
  // The door follows the local snow line, even on the steep downhill walls.
  b.box(0, threshold + 1.16, face, high ? 1.51 : 2.8, 2.71, 0.23, timber)
  b.box(0, threshold + 2.59, face + 0.11, high ? 2 : 3.17, 0.18, 0.39, larch)
  if (h - threshold > 8) windowBay(b, 0, h - 4.85, face, 1.04, 1.47, false)
  if (high) {
    b.box(0, h - 2.91, face + 0.49, w - 0.38, 0.21, 1.25, timber)
    rail(b, 0, h - 2.82, face + 1.02, w - 0.55, 6, iron, true)
    b.box(0, h - 1.76, face, 1.2, 2.16, 0.19, timber)
  }
  if (site.name) sign(b, panel, 0, h + 0.48, face + 0.13, 4.08, larch)
}

function arch(b, x, y, z, w, h, color) {
  for (const j of [0, 1]) {
    const r = w / 2 + (1 - j) * 0.15, v = z + j * 0.08
    const paint = j ? color : chalk
    b.box(x, y + h / 2, v, r * 2, h, 0.13, paint)
    b.cyl(x, y + h, v, r, 0.12, paint, r, [Math.PI / 2, 0, 0], 12)
  }
}

function cross(b, x, y, z, size) {
  b.box(x, y + size / 2, z, size / 11, size, size / 11, iron)
  b.box(x, y + size * 0.69, z, 0.62 * size, size / 11, size / 11, iron)
}

export function chapel(b, panel, night, ground, site) {
  const { w, d, h } = site
  wall(b, 0, 0, w, d, -2.93, h, lime)
  gable(b, 0, h, 0, w, d, w * 0.344, lime, slate, 0.36, 0.34)
  const base = ground(0, d / 2)
  b.box(0, 1.11 + base, d / 2 + 0.04, 1.36, 2.41, 0.23, timber)
  b.box(0, 2.4 + base, d / 2 + 0.09, 1.89, 0.21, 0.36, stone)
  b.box(0, 1.68 + base, d / 2 + 0.16, 1.07, 0.86, 0.071, iron)
  for (let i = -2; i <= 2; i++) b.box(i * 0.18, 1.68 + base, d / 2 + 0.21, 0.047, 0.89, 0.06, larch)
  for (const k of [-1, 1]) b.box(k * w / 2, h - 1.1, -0.75, 0.14, 0.87, 0.64, glass)
  if (site.cross) cross(b, 0, h + w * 0.344 + 0.45, d / 2 - 0.16, 0.98)
}

function sundial(b, x, y, z) {
  b.box(x, y, z, 2.37, 2.68, 0.09, larch)
  b.box(x, y, z + 0.05, 2.12, 2.42, 0.08, pine)
  gable(b, x, y + 1.31, z, 2.49, 0.14, 0.78, navy, larch, 0, 0.01)
  b.cyl(x, y + 0.84, z + 0.11, 0.18, 0.06, navy, 0.18, [Math.PI / 2, 0, 0], 8)
  for (let i = -2; i <= 2; i++) b.rod([x, y + 0.84, z + 0.105], [x + i * 0.48, y - 1.07, z + 0.105], 0.017, timber, 0.017, 4)
  b.rod([x, y + 0.84, z + 0.13], [x - 0.4, y - 0.08, z + 0.84], 0.035, iron, 0.035, 5)
}

export function bez(b, panel, night) {
  // Deep eaves, ochre dial and dark double barn door on the long plaster wall.
  wall(b, 0, 0, 13.1, 8.31, -1.8, 7.07, lime)
  b.group(0, 0, 0, Math.PI / 2, () => {
    gable(b, 0, 7.07, 0, 8.31, 13.1, 3.83, timber, slate, 0.31)
    for (const k of [-1, 1]) b.box(0, 8.16, 6.56 * k, 1.14, 1.49, 0.19, larch)
  })
  flue(b, -3.59, 10.77, -1.52)
  arch(b, -1.34, 0.54, 4.18, 2.31, 1.99, timber)
  b.box(-1.34, 2.03, 4.39, 0.074, 3.11, 0.14, larch)
  for (const x of [-4.62, -1.43, 4.86]) shuttered(b, x, 5.28, 4.16, night && x < 0)
  for (const x of [-4.62, 4.86]) shuttered(b, x, 2.38, 4.16, night)
  sundial(b, 1.63, 4.44, 4.21)
  b.box(2.81, 1.61, 6.06, 0.18, 3.71, 0.19, timber)
  sign(b, panel, 2.81, 3, 6.16, 3.44)
}

export function villeneuve(b, panel, night) {
  const ochre = [0.85, 0.433, 0.163, 8]
  wall(b, 0, 0, 12.62, 10.47, -1.14, 0.78, stone)
  wall(b, 0, 0, 12.62, 10.47, 0.78, 8.37, ochre)
  b.group(0, 0, 0, Math.PI / 2, () => gable(b, 0, 8.37, 0, 10.47, 12.62, 3.46, ochre))
  flue(b, 4.68, 12.17, 0.94)
  for (const x of [-4.25, 0, 4.25]) {
    shuttered(b, x, 6.06, 5.28, night && x >= 0, chalk)
    b.box(x, 6.97, 5.36, 1.62, 0.22, 0.28, lime)
    b.box(x, 7.01, 5.43, 0.23, 0.34, 0.19, larch)
    if (x !== 0) shuttered(b, x, 2.17, 5.28, night && x < 0, chalk)
  }
  b.box(0, 1.56, 5.28, 1.84, 3.15, 0.18, timber)
  windowBay(b, 0, 2.06, 5.4, 1.38, 1.64, night)
  sign(b, panel, 0, 4.05, 5.25, 4.45)
  for (let i = -8; i <= 8; i++) b.box(i * 0.74, 8.06, 5.39, 0.23, 0.49, 0.44, stone)
  for (const k of [-1, 1]) b.group(k * 6.32, 0, 0, k * Math.PI / 2, () => {
    for (const x of [-2.26, 2.26]) shuttered(b, x, 6.06, 0, night && x < 0, chalk)
  })
}

function clock(b) {
  b.cyl(0, 15.14, 1.99, 0.83, 0.19, iron, 0.83, [Math.PI / 2, 0, 0], 16)
  b.cyl(0, 15.14, 2.1, 0.75, 0.08, chalk, 0.75, [Math.PI / 2, 0, 0], 16)
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6
    b.box(0.61 * Math.sin(a), 15.14 + 0.61 * Math.cos(a), 2.15, 0.057, 0.12, 0.05, iron, 0, [0, 0, -a])
  }
  b.rod([0, 15.14, 2.19], [-0.31, 15.39, 2.19], 0.053, iron, 0.046, 5)
  b.rod([0, 15.14, 2.19], [0.42, 15.47, 2.19], 0.038, iron, 0.035, 5)
}

export function saintRoch(b, panel, night) {
  wall(b, -2.02, -1.48, 6.82, 17.4, -2.23, 6.51, lime)
  gable(b, -2.02, 6.51, -1.48, 6.82, 17.4, 2.79, lime)
  arch(b, -2.34, -0.3, 7.25, 1.61, 2.41, timber)
  b.group(1.42, 0, -3.76, Math.PI / 2, () => {
    arch(b, -4.13, -0.07, 0.02, 1.45, 2.02, timber)
    for (const x of [-4.33, -0.12, 4.31]) {
      b.box(x, 4.74, 0.04, 0.89, 1.32, 0.13, chalk)
      b.box(x, 4.74, 0.11, 0.72, 1.13, 0.09, pane(night))
    }
  })
  for (const z of [-6.89, -2.56, 1.52]) {
    b.box(-5.46, 4.27, z, 0.12, 1.77, 0.91, chalk)
    b.box(-5.53, 4.27, z, 0.08, 1.48, 0.65, pane(night))
  }
  b.group(1.98, 0, 5.32, 0, () => {
    wall(b, 0, 0, 3.9, 3.9, -1.63, 16.34, stone)
    for (const y of [6.36, 10.12, 16.37]) b.box(0, y, 0, 4.26, 0.23, 4.26, chalk)
    for (let i = 0; i < 4; i++) b.group(0, 0, 0, Math.PI * i / 2, () => {
      b.box(1.81, 8.04, 1.81, 0.36, 16.6, 0.36, lime)
      for (let j = 0; j < 17; j++) b.box(1.75, j * 0.93 + 0.88, 1.75, 0.53, 0.39, 0.53, lime)
      b.cyl(1.81, 17.06, 1.81, 0.29, 1.42, slate, 0.03, [0, Math.PI / 4, 0], 4)
      b.cyl(0, 8.37, 1.94, 0.63, 0.13, chalk, 0.63, [Math.PI / 2, 0, 0], 12)
      b.cyl(0, 8.37, 2.02, 0.49, 0.09, glass, 0.49, [Math.PI / 2, 0, 0], 12)
      arch(b, 0, 11.28, 1.98, 1.26, 1.97, iron)
      b.cyl(0, 11.82, 2.13, 0.4, 0.66, [0.27, 0.162, 0.074, 9], 0.16, null, 8)
      if (i % 2 === 0) clock(b)
      b.box(0, 17.04, 1.81, 0.58, 1.06, 0.27, iron)
      b.cyl(0, 17.82, 1.75, 0.53, 0.88, slate, 0.05, [0, Math.PI / 4, 0], 4)
    })
    b.cyl(0, 20.48, 0, 2.14, 8.09, steel, 0.056, [0, Math.PI / 8, 0], 8)
    for (const k of [-1, 1]) for (const j of [-1, 1]) {
      b.rod([k * 1.41, 16.42, j * 1.41], [0, 24.55, 0], 0.048, slate, 0.071, 5)
    }
    cross(b, 0, 24.44, 0, 1.32)
  })
}

export function touron(b) {
  b.cyl(0, 0.18, 0, 1.85, 1.32, stone, 1.82, null, 8)
  b.cyl(0, 0.86, 0, 1.69, 0.06, glass, 1.69, null, 8)
  b.cyl(0, 1.46, 0, 0.25, 1.28, lime, 0.24, null, 8)
  b.cyl(0, 2.12, 0, 0.39, 0.23, stone, 0.28, null, 8)
  b.cyl(0, 2.45, 0, 0.31, 0.43, lime, 0.08, null, 8)
  b.box(0, 1.83, 0, 1.64, 0.08, 0.11, iron)
  wall(b, 0, -4.82, 2.93, 4.32, -1.3, 0.97, stone)
  b.box(0, 1, -4.82, 2.51, 0.08, 3.93, glass)
  for (const k of [-1, 1]) {
    for (const z of [-2.59, -7.09]) wall(b, k * 1.71, z, 0.23, 0.23, -1.04, 2.93, timber)
    b.box(k * 1.71, 2.91, -4.84, 0.24, 0.26, 5.47, larch)
  }
  gable(b, 0, 3.03, -4.84, 4.33, 5.31, 1.23, timber, slate, 0.26)
}

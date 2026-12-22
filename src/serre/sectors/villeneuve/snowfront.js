import { ExtrudeGeometry, Shape } from 'three'
import {
  chalk, deck, festoon, flue, gable, glass, iron, larch, lime, navy, pane, rack, rail, scarlet,
  sign, slate, snow, steel, stone, table, timber, wall, windowBay,
} from './carpentry.js'

// Polygon of the services building only. The eastern spur ends before the gondola.
const frontage = [[-22.4, 8.6], [-21.2, 10.1], [-13, 13.18], [-5.42, 14.56], [4.1, 14.9], [12.4, 13.4]]
const outline = [...frontage, [12.4, 4.1], [21, 4.1], [21, -1.7], [18.1, -5.2],
  [10, -5.2], [9.6, -10.72], [3.1, -17.2], [-0.5, -24.3], [-1.4, -30.4],
  [-6.4, -34.51], [-16.55, -34.51], [-22.4, -27.37]]
const shape = new Shape()
for (const [i, [x, z]] of outline.entries()) {
  if (i) shape.lineTo(x, -z)
  else shape.moveTo(x, -z)
}
shape.closePath()

function slab(b, y, h, color) {
  const part = new ExtrudeGeometry(shape, { depth: h, bevelEnabled: false })
  b.emit(part.rotateX(-Math.PI / 2).translate(0, y, 0), color)
}

function offPiste(b, panel, night, ground) {
  const green = [0.017, 0.183, 0.128, 8]
  b.group(9.81, 0, -7.91, Math.PI / 2 + 0.073, () => {
    windowBay(b, 0, 2.17, 0.08, 4.95, 3.59, night, 3, iron)
    windowBay(b, 0, 6.09, 0.08, 4.98, 2.49, night, 3, iron)
  })
  deck(b, ground, 14.08, 4.59, -9.29, 9.16, 8.19, 3)
  rail(b, 14.08, 4.59, -13.27, 8.9, 3, iron, true)
  b.group(18.52, 4.59, -9.29, Math.PI / 2, () => rail(b, 0, 0, 0, 7.92, 3, iron, true))
  for (const z of [-12.71, -9.27, -5.84]) {
    for (const x of [9.66, 18.36]) b.box(x, 6.23, z, 0.09, 3.41, 0.09, iron)
    festoon(b, 14.03, 7.86, z, 8.74, night)
  }
  for (const z of [-11.47, -7.81]) {
    for (const x of [12.49, 16.32]) {
      b.box(x, 5.37, z, 2.41, 0.1, 0.76, larch)
      for (const k of [-1, 1]) {
        b.box(x, 5.04, z + k * 0.81, 2.42, 0.12, 0.37, larch)
        for (const j of [-1, 1]) b.box(x + j * 0.85, 4.98, z + k * 0.31, 0.12, 0.95, 0.14, iron, 0, [k * 0.88, 0, 0])
      }
    }
  }
  windowBay(b, 16.61, 2.18, 4.15, 7.48, 3.37, false, 4, iron)
  windowBay(b, 16.61, 6.18, 4.15, 7.77, 2.57, night, 5, iron)
  sign(b, panel, 16.61, 4.51, 4.25, 4.62, green)
  b.group(21.02, 0, 1.21, Math.PI / 2, () => windowBay(b, 0, 6.18, 0, 4.89, 2.57, night, 3, iron))
}

export function pontillas(b, panel, night, ground) {
  slab(b, -1.47, 5.85, [0.43, 0.428, 0.405, 8])
  slab(b, 4.38, 0.34, iron)
  slab(b, 4.72, 3.04, larch)
  slab(b, 7.76, 0.51, slate)
  slab(b, 8.27, 0.24, snow)
  // Follow the shallow arc at the snow front, with continuous timber fins above the glazing.
  for (let i = 1; i < frontage.length; i++) {
    const [x, z] = frontage[i], [u, v] = frontage[i - 1]
    const len = Math.hypot(x - u, z - v)
    b.group((u + x) / 2, 0, (v + z) / 2, -Math.atan2(z - v, x - u), () => {
      if (i > 1) windowBay(b, 0, 2.45, 0.06, len - 0.88, 2.87, night && i % 2, 4, iron)
      for (let j = 0.15; j < len; j += 0.52) b.box(j - len / 2, 6.25, 0.08, 0.16, 3.02, 0.32, timber)
      b.box(0, 4.49, 0.56, len + 0.39, 0.27, 1.53, iron)
      b.box(0, 4.68, 0.56, len + 0.42, 0.16, 1.59, snow)
      if (i > 1) b.box(-len / 2 + 0.21, 2.17, 0.97, 0.28, 4.46, 0.28, steel)
      if (i === 2 || i === 4) {
        windowBay(b, 0, 2.01, 0.29, 3.38, 3.07, night && i === 4, 2, steel)
        const trim = i === 2 ? scarlet : navy
        b.box(0, 3.81, 0.31, 3.6, 0.41, 0.36, trim)
        for (const k of [-1, 1]) {
          b.box(k * 0.21, 1.79, 0.51, 0.075, 0.86, 0.09, steel)
          b.box(k * 0.81, 2.32, 0.47, 1.52, 0.085, 0.07, chalk)
        }
      }
    })
  }
  // Sawtooth glazing above the drop-off and a dark grid on the upper roof.
  for (let i = 0; i < 4; i++) {
    const z = -11.5 - i * 4.51
    b.box(-12.2, 8.83, z, 13.2, 0.98, 3.83, steel)
    for (let j = 0; j < 3; j++) b.box(-16.43 + j * 4.24, 9.51, z, 4.05, 0.28, 4.01, glass, 0, [0.14, 0, 0])
  }
  wall(b, 3.69, 3.02, 14.29, 17.51, 8.41, 10.42, iron)
  windowBay(b, 3.69, 9.43, 11.84, 13.47, 1.57, false, 6, steel)
  b.box(3.69, 10.51, 3.02, 14.84, 0.29, 17.97, steel)
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
    b.box(-2.16 + i * 2.34, 10.71, -4.23 + j * 2.9, 2.23, 0.12, 2.79, navy)
  }
  offPiste(b, panel, night, ground)
  b.group(-22.41, 0, -9.52, -Math.PI / 2, () => {
    windowBay(b, 0, 2.1, 0, 26.38, 2.74, false, 11, iron)
    for (let i = -16; i <= 16; i++) b.box(i * 1.02, 6.25, 0.07, 0.17, 3, 0.31, timber)
  })
  for (const x of [-10.49, -8.97, -7.45]) {
    const y = ground(x, 15.36)
    b.box(x, y + 0.87, 15.36, 1.04, 1.86, 0.76, steel)
    b.box(x, y + 1.35, 15.76, 0.76, 0.53, 0.1, glass)
    b.box(x, y + 0.91, 15.8, 0.51, 0.063, 0.12, iron)
  }
  rack(b, 6.23, ground(6.23, 16.77), 16.77)
}

export function chalet(b, panel, night, ground, { w, d, h }) {
  const f = d / 2
  wall(b, 0, 0, w, d, -1.68, h, lime)
  gable(b, 0, h, 0, w, d, w * 0.255, timber, slate, 0.45, 0.81)
  flue(b, -w * 0.23, h + w * 0.21, -d * 0.24)
  for (const k of [-1, 1]) {
    windowBay(b, w * 0.28 * k, h - 1.74, f, 2.71, 1.95, night && k < 0)
    b.box(k * w / 2, h - 1.75, 0, 0.16, 1.71, d * 0.62, glass)
    b.box(k * w / 2, h - 1.75, 0, 0.22, 1.76, 1.41, lime)
    b.box(0, h + 0.83, k * f, 1.44, 1.66, 0.16, glass)
    if (h > 5.5) b.box(w * 0.29 * k, 1.89, f, 1.32, 1.12, 0.23, timber)
  }
  b.box(0, 1.74, f, 1.81, 2.81, 0.19, timber)
  b.box(0, h - 2.96, f + 0.78, w - 1.41, 0.24, 1.63, timber)
  rail(b, 0, h - 2.85, f + 1.49, w - 1.65, 8, larch)
}

function block(b, w, night) {
  const brick = [0.346, 0.084, 0.057, 8]
  wall(b, 0, 0, w, 10.6, -3.1, 9.21, lime)
  wall(b, 0, 0, w, 11.66, 9.21, 12.63, brick)
  b.box(0, 12.71, 0, w + 0.21, 0.33, 12.07, chalk)
  b.box(0, 12.98, 0, w + 0.23, 0.26, 12.1, snow)
  const bays = Math.round(w / 4.21)
  for (const k of [-1, 1]) {
    b.box(0, 10.77, k * 6.24, w, 3.52, 0.19, brick, 0, [k * -0.21, 0, 0])
    for (let i = 0; i < bays; i++) {
      const x = w * ((i + 0.5) / bays - 0.5)
      b.box(x, 10.84, k * 6.32, 1.49, 1.57, 0.47, chalk)
      b.box(x, 10.87, k * 6.57, 1.29, 1.28, 0.17, pane(night && i % 2 === 0))
    }
    for (let i = 0; i < 3; i++) {
      const y = i * 2.92
      b.box(0, y + 1.82, k * 5.33, w - 0.23, 2.19, 0.12, pane(night && i === 1 && k > 0))
      b.box(0, y + 0.46, k * 5.93, w, 0.27, 1.69, stone)
      b.box(0, y + 1.08, k * 6.74, w, 0.96, 0.13, timber)
      b.box(0, y + 1.6, k * 6.74, w, 0.07, 0.15, steel)
    }
    for (let i = 0; i <= bays; i++) {
      const x = w * (i / bays - 0.5)
      b.box(x, 4.1, k * 5.94, 0.24, 10.35, 1.66, chalk)
    }
  }
}

export function residence(b, panel, night, ground, site) {
  const bend = site.bend
  b.group(10.43, 0, 0, 0, () => block(b, 20.86, night))
  b.group(-8.98, 0, bend * 6.17, 0.602 * bend, () => block(b, 21.77, night))
  b.box(0, 6.09, 0, 5.99, 13.29, 12.2, lime)
  b.box(0, 12.92, 0, 6.13, 0.39, 12.39, snow)
}

export function chazelay(b, panel, night, ground) {
  wall(b, -1.3, -3.39, 16.96, 9.51, -2.05, 6.63, lime)
  gable(b, -1.3, 6.63, -3.39, 16.96, 9.51, 3.39, timber, slate, 0.46)
  for (const x of [-4.3, 1.84]) flue(b, x, 10.49, -2.69, 1.31)
  for (const x of [-6.34, -1.27, 3.8]) windowBay(b, x, 5.31, 1.37, 2.22, 1.68, night)
  deck(b, ground, 0.11, 1.73, 6.24, 26, 12.51, 6, true)
  // Enclosed veranda sits next to the outdoor terrace with its open aluminium truss.
  b.box(5.36, 3.32, 4.72, 13.13, 3.13, 6.93, glass)
  gable(b, 5.36, 4.91, 4.72, 13.13, 6.93, 1.47, steel, slate, 0.26)
  windowBay(b, 5.36, 3.33, 8.22, 12.87, 2.79, night, 7, chalk)
  for (const x of [-12.29, -2.37]) {
    b.box(x, 5.78, 6.54, 0.21, 0.18, 10.71, steel)
    for (const z of [1.32, 11.79]) b.box(x, 3.76, z, 0.16, 4.19, 0.16, steel)
  }
  for (const z of [1.32, 11.79]) {
    b.box(-7.33, 5.78, z, 10.09, 0.19, 0.21, steel)
    b.box(-7.33, 5.47, z, 10.09, 0.09, 0.11, steel)
    for (let i = 0; i < 17; i++) {
      b.box(-12.05 + i * 0.59, 5.62, z, 0.68, 0.057, 0.071, steel, 0, [0, 0, i % 2 ? -0.5 : 0.5])
    }
  }
  windowBay(b, -5.74, 3.16, 1.46, 7.44, 2.72, night, 4)
  rail(b, -7.33, 1.73, 11.79, 10.01, 5)
  sign(b, panel, -7.33, 2.66, 11.88, 5.89)
  for (const x of [-10.71, -7.22, -3.73]) {
    table(b, x, 1.73, 4.43, iron)
    table(b, x, 1.73, 8.39, iron)
  }
  for (const x of [1.09, 5.35, 9.61]) table(b, x, 1.73, 10.86, timber)
  b.cyl(11.62, 4.43, 10.4, 0.053, 5.49, iron, 0.053, null, 6)
  b.box(11.07, 5.97, 10.4, 1.06, 2.32, 0.09, scarlet, 0, [0, 0, -0.14])
}

import {
  chalk, deck, festoon, flue, gable, glass, iron, larch, lime, lounger, navy, pane, pine, rack,
  rail, scarlet, shed, sign, slate, snow, steel, steps, stone, table, timber, wall, windowBay,
} from './carpentry.js'

function balcony(b, x, y, z, w) {
  b.box(x, y - 0.11, z + 0.72, w, 0.23, 1.53, timber)
  rail(b, x, y, z + 1.39, w - 0.14, 4)
  for (let u = -w / 2 + 0.24; u < w / 2; u += 0.34) b.box(x + u, y + 0.54, z + 1.39, 0.12, 1.01, 0.11, larch)
  for (const k of [-1, 1]) {
    const u = x + k * (w / 2 - 0.09)
    b.box(u, y + 1.07, z + 0.7, 0.13, 0.14, 1.46, timber)
    b.box(u, y - 0.65, z + 0.55, 0.16, 1.46, 0.18, timber, 0, [0.83, 0, 0])
  }
}

export function pimai(b, panel, night, ground) {
  // Two stepped gables face down the valley. The long wall with the dormer faces the piste.
  for (const [x, z, w, d, y] of [[-0.5, 2.67, 9.12, 13.42, 7.68], [0.34, -5.77, 7.78, 21.74, 6.26]]) {
    b.group(x, 0, z, Math.PI / 2, () => {
      wall(b, 0, 0, w - 0.18, d - 0.18, -3.58, y - 5.94, lime)
      wall(b, 0, 0, w, d, y - 5.94, y, timber)
      gable(b, 0, y, 0, w, d, w * 0.402, timber, slate, 0.48, 0.8)
      for (const k of [-1, 1]) {
        b.box(k * (w / 2 - 0.24), y - 2.97, d / 2, 0.27, 5.96, 0.23, larch)
        windowBay(b, k * 1.56, y - 1.63, d / 2, 1.42, 1.98, night && k < 0, 2, larch)
        windowBay(b, k * 1.56, y - 4.49, d / 2, 1.23, 1.59, night && k > 0, 2, larch)
      }
      windowBay(b, 0, y + 0.68, d / 2, 1.92, 1.43, false, 2, larch)
      for (const v of [y - 2.85, y - 5.59]) balcony(b, 0, v, d / 2, w * 0.81)
      b.box(0, y - 2.24, -d / 2, w * 0.65, 1.09, 0.23, glass)
    })
  }
  wall(b, 0.85, 5.69, 2.4, 2.42, 7.58, 9.57, timber)
  gable(b, 0.85, 9.57, 5.69, 2.4, 2.42, 0.98, timber, slate, 0.31, 0.31)
  windowBay(b, 0.85, 8.86, 6.91, 1.53, 1.13, false, 2, larch)
  flue(b, -4.49, 11.59, 1.36, 0.65)
  for (const x of [-5.59, -2.47, 0.72, 4.65]) {
    windowBay(b, x, 3.12, 7.23, 1.59, 1.73, night, 2, larch)
    windowBay(b, x, 5.89, 7.23, 1.33, 1.59, night && x < 0, 2, larch)
  }
  for (const x of [-6.91, -3.98, -0.86, 2.71, 5.94]) b.box(x, 4.51, 7.29, 0.17, 6.01, 0.22, larch)
  for (const z of [-8.66, -4.58]) b.box(11.25, 1.21, z, 0.51, 1.3, 0.65, timber)
  balcony(b, -3.96, 4.75, 7.23, 5.72)
  sign(b, panel, 2.66, 4.52, 7.27, 3.56, larch)
  deck(b, ground, -0.5, 1.63, 9.34, 13.99, 4.43, 4, true)
  rail(b, 1.36, 1.63, 11.37, 9.94, 5)
  steps(b, -5.68, 1.63, 11.55, 1.98, 1.58, 2.73)
  for (const x of [-4.94, -1.32, 2.36]) table(b, x, 1.63, 9.64, timber)
  rack(b, -8.67, ground(-8.67, 8.1), 8.1)
}

function logChalets(b, panel, night, ground) {
  for (const k of [-1, 1]) {
    const x = 5.83 * k, z = 0.67 * k
    wall(b, x, z, 11.64, 15.52, -3.81, 1.41, stone)
    wall(b, x, z, 11.64, 15.52, 1.41, 4.69, larch)
    gable(b, x, 4.69, z, 11.64, 15.52, 3.37, larch, timber, 0.41, 0.94)
    flue(b, x + 1.17, 8.65, z - 2.17)
    for (let i = 0; i < 10; i++) {
      b.box(x, 1.72 + i * 0.36, z + 7.77, 11.93, 0.094, 0.14, timber)
      b.box(x + k * 5.82, 1.72 + i * 0.36, z, 0.13, 0.094, 15.72, timber)
    }
    for (const u of [-3.61, 3.61]) windowBay(b, x + u, 3.16, z + 7.91, 2.71, 2.04, night && k > 0)
    windowBay(b, x, 3.02, z + 7.91, 2.02, 2.74, night)
    b.box(x, 6.31, z + 7.84, 0.29, 3.19, 0.34, timber)
    b.box(x, 5.09, z + 7.96, 10.77, 0.34, 0.31, timber)
    b.group(x + 5.92 * k, 0, z, Math.PI * k / 2, () => {
      windowBay(b, 0, 3.16, 0, 9.67, 1.74, night && k < 0, 5)
    })
    b.group(x, 0, z - 7.81, Math.PI, () => windowBay(b, 0, 3.19, 0, 7.46, 1.52, false, 4))
  }
  sign(b, panel, 5.83, 5.37, 8.64, 5.34, scarlet)
  b.group(-5.83, 0, -0.67, -Math.PI / 2, () => {
    for (const x of [-3.34, 3.34]) b.box(x, 8.69, 0, 0.1, 1.42, 0.1, iron)
    sign(b, panel, 0, 9.92, 0, 8.01, scarlet)
  })
  b.cyl(5.83, 9.38, 6.94, 0.051, 3.33, iron, 0.05, null, 6)
  b.box(6.52, 10.15, 6.94, 1.35, 1.52, 0.06, iron, 0, [0, 0, -0.15])
  deck(b, ground, 0, 1.44, 11.97, 24.9, 9.83, 7, true)
  rail(b, 7.23, 1.44, 16.69, 10.09, 5, timber, true)
  steps(b, -3.92, 1.44, 16.85, 2.31, 1.27, 2.3)
  // The après-ski terrace has strings of lamps and silver mirror balls.
  for (const z of [11.61, 15.58]) {
    for (const x of [-12.17, 0, 12.17]) wall(b, x, z, 0.13, 0.13, 1.41, 5.64, timber)
    for (const x of [-6.08, 6.08]) {
      festoon(b, x, 5.59, z, 12.16, night)
      b.box(x, 4.84, z, 0.043, 0.44, 0.043, iron)
      b.cyl(x, 4.47, z, 0.31, 0.35, steel, 0.31, null, 8)
      b.cyl(x, 4.21, z, 0.14, 0.18, chalk, 0.31, null, 8)
    }
  }
  for (const x of [-10.2, -6.12, -2.04, 2.04, 6.12, 10.2]) {
    for (const z of [10.33, 14.19]) table(b, x, 1.44, z, timber)
    if (x === -2.04) continue
    for (const u of [x - 0.64, x + 0.64]) lounger(b, u, ground(u, 19.29), 19.29, scarlet)
  }
  rack(b, -9.83, 1.44, 16.42)
}

export function bivouac(b, panel, night, ground) {
  // The terrace meets the high western shoulder of the Casse ridge.
  const offset = ground(-12.28, 16.72) - 1.29
  b.group(0, offset, 0, 0, () => logChalets(b, panel, night, (x, z) => ground(x, z) - offset))
}

export function lacets(b, panel, night) {
  wall(b, 0, 0, 5.1, 3.87, -1.32, 0.73, timber)
  wall(b, 0, 0, 5.1, 3.87, 0.73, 3.23, larch)
  gable(b, 0, 3.23, 0, 5.1, 3.87, 1.41, larch, timber, 0.27)
  windowBay(b, 0.46, 1.99, 1.96, 2.64, 1.86, night, 3, timber)
  b.box(-1.61, 1.91, 1.99, 1.11, 2.34, 0.15, timber)
  b.box(0, 3.42, 2, 2.72, 0.39, 0.16, scarlet)
  for (const k of [-1, 1]) {
    b.cyl(1.59 * k, 3.42, 2.04, 0.21, 0.12, chalk, 0.21, [Math.PI / 2, 0, 0], 8)
    b.box(2.48 * k, 2.06, 2.32, 0.17, 2.67, 0.18, timber)
    b.box(2.56 * k, 2.03, 0.35, 0.13, 1.12, 1.18, glass)
  }
}

export function alpage(b, panel, night, ground) {
  wall(b, -2.87, 0, 16.42, 13.07, -2.8, 2.56, stone)
  wall(b, -2.87, 0, 16.42, 13.07, 2.56, 5.97, larch)
  b.group(-2.87, 0, 0, Math.PI, () => shed(b, 0, 5.97, 0, 16.42, 13.07, 2.23, pine))
  windowBay(b, -2.43, 4.41, 6.54, 13.31, 2.43, night, 6, iron)
  b.box(-2.54, 5.88, 7.8, 15.44, 0.29, 3.06, iron)
  b.box(-2.54, 6.09, 7.8, 15.46, 0.18, 3.12, snow)
  for (const x of [-9.69, -2.68, 4.66]) {
    b.box(x, 4.33, 8.89, 0.21, 3.39, 0.23, pine)
    b.box(x + 0.46, 5.31, 8.89, 0.16, 1.39, 0.16, larch, 0, [0, 0, -0.82])
  }
  sign(b, panel, -5.99, 5.59, 9.31, 3.96)
  wall(b, 8.87, -0.72, 7.06, 9.74, -2.8, 5.22, larch)
  gable(b, 8.87, 5.22, -0.72, 7.06, 9.74, 1.65, larch, timber, 0.31)
  windowBay(b, 8.87, 3.94, 4.16, 4.75, 1.64, false, 3)
  deck(b, ground, 0.57, 2.67, 8.22, 23.41, 8.18, 6)
  for (const x of [-8.19, -4.29, -0.39, 3.51, 7.41, 10.74]) table(b, x, 2.67, 10.18, scarlet)
  for (const x of [-7.47, 7.92]) rail(b, x, 2.67, 12.21, 7.11, 3, timber, true)
  b.cyl(11.57, 5.36, 7.95, 0.056, 5.62, steel, 0.051, null, 6)
  for (const [i, color] of [navy, chalk, scarlet].entries()) b.box(11.84 + i * 0.53, 7.51, 7.95, 0.53, 1.11, 0.055, color)
}

// The rescue building is beside the Pontillas arrival, separate from the cableway.
export function mea(b, panel, night, ground) {
  const yellow = [1, 0.83, 0.016, 8]
  wall(b, 0, 0, 12, 21, -2.71, 4.41, lime)
  wall(b, 0, 0, 12, 21, 4.41, 5.97, larch)
  gable(b, 0, 5.97, 0, 12, 21, 3.24, larch, timber, 0.38, 1.01)
  b.box(0, 6.67, 10.51, 0.19, 4.57, 0.21, timber)
  b.box(0, 6.93, 10.56, 8.36, 0.23, 0.25, timber)
  for (const k of [-1, 1]) {
    windowBay(b, k * 3.52, 2.69, 10.51, 1.75, 1.17, night && k > 0, 2, iron)
    b.box(k * 0.69, 5.64, 10.57, 1.33, 2.43, 0.18, pine)
    b.box(k * 6.04, 2.56, -2.37, 0.19, 1.12, 8.21, glass)
  }
  b.box(0, 1.88, 10.54, 1.55, 3, 0.19, iron)
  b.box(0, 2.73, 10.65, 1.31, 1.1, 0.09, glass)
  b.box(3.54, 3.98, 10.56, 1.16, 1.06, 0.21, yellow)
  b.box(3.54, 3.98, 10.69, 0.19, 0.73, 0.07, iron)
  b.box(3.54, 3.98, 10.69, 0.73, 0.19, 0.07, iron)
  rack(b, 4.18, ground(4.18, 11.75), 11.75)
  const base = ground(-3.84, 11.78)
  b.box(-3.84, base + 0.28, 11.78, 2.47, 0.41, 0.69, scarlet)
  for (const k of [-1, 1]) b.box(-3.84, base + 0.069, 11.78 + k * 0.31, 2.72, 0.09, 0.065, iron)
}

export function casse(b, panel, night) {
  wall(b, 0, 0, 7.3, 8.62, -1.62, 1.13, stone)
  wall(b, 0, 0, 7.3, 8.62, 1.13, 4.31, timber)
  gable(b, 0, 4.31, 0, 7.3, 8.62, 1.87, larch)
  b.box(1.47, 2.37, 4.39, 1.46, 2.59, 0.17, larch)
  windowBay(b, -1.56, 2.94, 4.34, 2.36, 1.26, night)
  b.box(-3.66, 2.73, 0, 0.14, 1.27, 3.7, glass)
}

// Static DVA checkpoints. The indicator stays dark.
export function checkpoint(b, panel) {
  for (const x of [-0.71, 0.71]) b.cyl(x, 1.13, 0, 0.059, 3.69, steel, 0.059, null, 6)
  b.box(0, 1.92, 0, 1.41, 1.88, 0.09, scarlet)
  sign(b, panel, 0, 2.57, 0.06, 1.16, scarlet)
  b.box(0, 1.59, 0.17, 0.57, 0.73, 0.32, [0.89, 0.26, 0.016, 8])
  b.box(0, 1.59, 0.34, 0.42, 0.59, 0.05, chalk)
  b.cyl(0, 2.06, 0.19, 0.122, 0.21, [0.021, 0.22, 0.117, 9], 0.07, null, 7)
  b.box(0, 2.93, 0, 1.62, 0.13, 0.29, snow)
}

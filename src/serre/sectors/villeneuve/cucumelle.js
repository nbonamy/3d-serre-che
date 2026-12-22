import {
  chalk, deck, gable, glass, iron, larch, lime, lounger, navy, orange, pine, rack,
  rail, scarlet, sign, slate, snow, steel, steps, stone, timber, wall, windowBay,
} from './carpentry.js'

function picnicTable(b, x, z) {
  b.group(x, 0.69, z, Math.PI / 8, () => {
    b.cyl(0, 0.78, 0, 0.85, 0.1, larch, 0.85, null, 8)
    for (let i = 0; i < 4; i++) b.group(0, 0, 0, Math.PI * i / 2, () => {
      b.box(0, 0.42, 0.99, 0.95, 0.11, 0.32, larch)
      b.box(0, 0.35, 0.57, 0.13, 0.88, 0.16, timber, 0, [-0.73, 0, 0])
      b.box(0, 0.29, 0.76, 0.14, 0.14, 0.68, timber)
    })
  })
}

export function picnic(b, panel, night, ground) {
  deck(b, ground, 0, 0.69, 0, 20.25, 8.52, 6)
  // The open entrance has four tall bare uprights. Cable guards only on the outside.
  for (const x of [-5.47, -3.08, -0.69, 1.7]) {
    b.cyl(x, 2.92, 3.84, 0.155, 4.68, timber, 0.145, null, 8)
    b.cyl(x, 5.29, 3.84, 0.149, 0.09, snow, 0.148, null, 8)
  }
  rail(b, 0, 0.69, -4.06, 19.8, 8, iron, true)
  for (const k of [-1, 1]) b.group(k * 9.91, 0.69, 0, k * Math.PI / 2, () => {
    rail(b, 0, 0, 0, 8.12, 4, iron, true)
  })
  // Timber shelter and cooking counter at the far end of the platform.
  b.box(-9.75, 2.06, -1.32, 0.23, 2.74, 5.61, timber)
  b.box(-8.48, 2.06, -3.98, 2.61, 2.74, 0.24, timber)
  b.box(-8.41, 3.51, -1.32, 3.39, 0.24, 6.27, timber, 0, [0, 0, 0.1])
  b.box(-8.41, 3.75, -1.32, 3.45, 0.28, 6.32, snow, 0, [0, 0, 0.1])
  wall(b, -8.67, -1.51, 1.71, 4.87, 0.69, 1.61, larch)
  b.box(-8.67, 1.69, -1.51, 1.9, 0.18, 5.06, iron)
  for (const z of [-2.57, -0.41]) b.box(-8.62, 1.94, z, 0.76, 0.32, 1.49, steel)
  b.cyl(-9.32, 3.85, 1.13, 0.053, 5.97, steel, 0.04, null, 6)
  sign(b, panel, -8.43, 2.91, 1.45, 2.68)
  for (let i = 0; i < 3; i++) b.box(-9.68 + i * 1.27, 2.04, 1.35, 0.13, 2.71, 0.15, timber)
  rail(b, -7.94, 0.69, 3.92, 3.76, 2, timber, true)
  b.box(-7.91, 1.14, 3.54, 3.54, 0.11, 0.51, larch)
  for (const x of [-5.48, -1.83, 1.82]) picnicTable(b, x, -1.97)
  for (const x of [-4.56, -0.92, 2.72]) picnicTable(b, x, 1.31)
  for (let i = 0; i < 6; i++) {
    b.group(5.14 + (i % 3) * 1.62, 0.69, i < 3 ? -2.57 : -0.17, 0.26, () => lounger(b, 0, 0, 0, larch))
  }
  rack(b, 7.72, 0.69, 3.54)
}

// Low, offset gables behind the two chair arrivals. The lift machinery is built separately.
export function patrol(b, panel, night, ground) {
  wall(b, -2.84, -0.74, 10.96, 6.58, -4.3, 0.95, stone)
  wall(b, -2.84, -0.74, 10.96, 6.58, 0.95, 4.19, lime)
  b.group(-2.84, 0, -0.74, Math.PI / 2, () => {
    gable(b, 0, 4.19, 0, 6.58, 10.96, 1.94, timber, slate, 0.4)
    for (const k of [-1, 1]) b.box(1.38 * k, 3.02, -5.49, 1.33, 1.31, 0.11, glass)
  })
  wall(b, 5.28, -0.27, 5.31, 7.52, -4.4, 0.25, stone)
  wall(b, 5.28, -0.27, 5.31, 7.52, 0.25, 4.29, lime)
  gable(b, 5.28, 4.29, -0.27, 5.31, 7.52, 1.98, timber, slate, 0.4)
  for (const [x, z] of [[-5.73, 2.56], [5.26, 3.5]]) windowBay(b, x, 3, z, 2.65, 1.39, night && x < 0, 2, iron)
  for (const x of [-2.82, -1.35, 1.22]) {
    b.box(x, 2.19, 2.59, 1.4, 3.18, 0.21, x < 0 ? larch : iron)
    b.box(x + 0.45, 1.83, 2.72, 0.17, 0.07, 0.17, steel)
  }
  deck(b, ground, -0.75, 0.62, 3.44, 6.37, 1.86, 3)
  steps(b, -2.02, 0.62, 4.35, 2.18, 0.83 - ground(-2.02, 6.99), 2.64)
  rail(b, 0.87, 0.62, 4.27, 2.83, 2, timber, true)
  b.cyl(-4.11, 7.24, -2.03, 0.078, 4.88, steel, 0.046, null, 6)
  b.box(-4.11, 9.4, -2.03, 1.16, 0.08, 0.08, iron)
  b.box(-3.74, 9.21, -2.03, 0.26, 0.34, 0.26, chalk)
  // Exposed strip of roofing under the retreating snow.
  b.box(-3.19, 4.84, 2.45, 10.11, 0.14, 1.22, slate, 0, [0.535, 0, 0])
}

export function service(b, panel, night, ground, site) {
  const booth = site.map
  wall(b, 0, 0, 5.01, 4.81, -2.61, 1.13, timber)
  wall(b, 0, 0, 5.01, 4.81, 1.13, 3.71, larch)
  gable(b, 0, 3.71, 0, 5.01, 4.81, 1.57, timber, slate, 0.35)
  b.box(-0.74, 2.23, 2.42, 1.37, 2.37, 0.14, timber)
  windowBay(b, 1.1, 2.75, 2.42, 1.11, 0.92, booth && night, 1)
  gable(b, -0.74, 3.53, 2.74, 1.51, 1.13, 0.55, timber, slate, 0.19, 0.15)
  for (const k of [-1, 1]) {
    for (let i = 0; i < 9; i++) b.box(2.51 * k, 2.42, -2.05 + i * 0.51, 0.08, 2.56, 0.09, pine)
    b.box(2.57 * k, 1.76, 1.15, 0.13, 0.47, 1.02, steel)
  }
  if (!booth) {
    b.cyl(-0.5, 5.24, -0.94, 0.28, 0.78, steel, 0.28, null, 8)
    b.cyl(-0.5, 5.64, -0.94, 0.38, 0.14, slate, 0.38, null, 8)
    return
  }
  b.group(0.82, ground(0.82, 4.82), 4.82, 0.46, () => {
    for (const x of [-1.25, 1.25]) wall(b, x, 0, 0.2, 0.25, -0.87, 4.74, timber)
    b.box(0, 3.39, 0, 2.48, 2.78, 0.15, [0.18, 0.38, 0.65, 8])
    b.box(0, 2.98, 0.08, 2.33, 1.84, 0.06, chalk)
    b.box(0, 4.82, 0, 2.98, 0.14, 0.62, slate)
    b.box(0, 4.97, 0, 3, 0.18, 0.67, snow)
    for (let i = 0; i < 5; i++) {
      b.box(-0.82 + i * 0.41, 3.01, 0.13, 0.063, 1.18, 0.055, i % 2 ? scarlet : navy, 0, [0, 0, 0.59 - i * 0.3])
    }
    b.box(-1.25, 0.66, 0, 0.57, 2.21, 0.6, orange)
  })
}

export function webcam(b, panel, night, ground) {
  b.cyl(0, 2.83, 0, 0.13, 6.36, steel, 0.092, null, 8)
  for (const [x, z] of [[1.12, 0.68], [-1.12, 0.68], [0, -1.31]]) {
    b.rod([x, ground(x, z) - 0.24, z], [0, 2.96, 0], 0.055, iron, 0.064, 5)
  }
  b.cyl(0, 0.67, 0, 0.46, 1.83, orange, 0.46, null, 8)
  b.cyl(0, 6.08, 0, 0.39, 0.34, glass, 0.39, null, 10)
  b.cyl(0, 6.33, 0, 0.49, 0.16, chalk, 0.26, null, 10)
  b.box(0, 5.32, -0.24, 0.32, 0.53, 0.26, chalk)
}

import { BufferGeometry, Float32BufferAttribute } from 'three'
import {
  beam, fir, glass, iron, larch, light, lime, red, sides, slate, snow, stone, zinc,
  plaque, roof, windows,
} from './timber.js'

// The parked groomer is visible past Aya from the lower Bachas chair.
export function groomer(b, site, panel, night, ground) {
  const rear = ground(0, -3.49)
  b.box(0, 0.81, -0.07, 2.85, 0.72, 4.12, iron)
  b.box(0, 1.28, -0.95, 2.88, 0.62, 2.31, red)
  b.box(0, 1.63, -1.11, 1.78, 0.11, 1.59, slate)
  b.box(0, 1.37, 1.17, 2.72, 0.66, 2.41, red)
  b.box(0, 2.08, 1.12, 2.63, 1.17, 2.09, glass)
  b.box(0, 2.1, 2.16, 2.47, 1.25, 0.32, glass, 0, [-0.31, 0, 0])
  b.box(0, 2.76, 1.09, 2.88, 0.2, 2.28, red)
  b.box(0, 2.89, 1.82, 2.04, 0.13, 0.18, iron)
  for (const k of sides) {
    b.box(k * 1.32, 0.34, 0, 1.28, 1.13, 4.47, slate)
    for (let i = -2; i <= 2; i++)
      b.cyl(k * 1.97, 0.44, i * 0.85, 0.33, 0.08, iron, 0.33, [0, 0, Math.PI / 2], 8)
    for (let i = -7; i <= 7; i++) b.box(k * 1.36, 0.93, i * 0.31, 1.36, 0.1, 0.11, zinc)
    b.box(k * 1.27, 2.11, 2.26, 0.11, 1.29, 0.14, red, 0, [-0.31, 0, 0])
    b.box(k * 1.34, 2.1, 0.83, 0.1, 1.3, 0.12, red)
    b.box(k * 0.66, 2.91, 1.94, 0.56, 0.13, 0.08, night ? light : snow)
    b.cyl(k * 1.21, 3.01, 0.34, 0.13, 0.29, [1.1, 0.31, 0.014, 8], 0.11)
    b.rod([k * 1.31, 2.52, 1.93], [k * 1.77, 2.41, 1.97], 0.041, iron)
    b.box(k * 1.76, 2.29, 1.97, 0.22, 0.39, 0.14, iron)
    b.rod([k * 1.16, 1.3, -2.16], [k * 1.16, 1.97, -2.16], 0.055, snow)
    b.rod([k * 1.16, 1.97, -2.16], [k * 1.16, 1.97, -0.14], 0.055, snow)
    b.rod([k * 1.16, 1.97, -0.14], [k * 1.16, 1.3, -0.14], 0.055, snow)
    b.rod([k * 0.62, 1.66, 2.51], [k * 0.07, 2.29, 2.32], 0.027, iron)
    b.rod([k * 0.71, 0.87, 2.01], [k * 1.45, 0.52, 3.43], 0.12, iron)
    b.box(k * 2.24, 0.72, 3.63, 1, 1.19, 0.22, zinc, 0, [0, -0.37 * k, 0])
    b.box(k * 2.71, 1.08, 3.82, 0.09, 1.8, 0.12, red)
    b.rod([k * 0.93, 1.12, -1.83], [k * 1.81, rear + 0.44, -3.4], 0.12, iron)
  }
  b.box(0, 0.72, 3.44, 3.67, 1.19, 0.25, zinc, 0, [0.09, 0, 0])
  b.box(0, 0.31, 3.54, 3.68, 0.15, 0.19, iron)
  for (let i = -4; i <= 4; i++) b.box(i * 0.41, 0.31, 3.66, 0.067, 0.07, 0.064, zinc)
  b.box(0, rear + 0.35, -3.41, 5.38, 0.48, 0.99, red)
  b.box(0, rear + 0.11, -3.94, 5.47, 0.3, 0.33, slate)
}

// A relief sketch made of original triangles under the Bachas canopy.
export function board(b) {
  for (const x of [-2.26, 2.26]) b.box(x, 1.32, 0, 0.29, 4.16, 0.31, fir)
  roof(b, 4.83, 0.84, 3.31, 0.43, beam, 0.17)
  b.box(0, 2.04, 0, 4.42, 2.63, 0.24, larch)
  b.box(0, 2.04, 0.13, 4.14, 2.33, 0.061, [0.044, 0.197, 0.38, 8])
  function face(paint, z, ax, ay, bx, by, cx, cy) {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute([ax, ay, z, bx, by, z, cx, cy, z], 3))
    b.emit(geometry, paint)
  }
  const blue = [0.16, 0.37, 0.56, 8]
  for (const [i, [x, y, left, right]] of [
    [-1.46, 2.34, -2.05, -0.55], [0.31, 2.51, -0.97, 1.59],
    [1.32, 2.19, 0.42, 2.06], [-0.62, 2.63, -1.87, 0.92],
  ].entries()) {
    const z = 0.18 + i * 0.02
    face(i > 1 ? blue : zinc, z, left, 1.49, right, 1.49, x, y)
    face(snow, z + 0.006, (left + x) / 2, (1.49 + y) / 2, x + 0.25, y - 0.31, x, y)
    face(glass, z + 0.009, (left + x) / 2, 1.49, x, 1.49, x, y)
  }
  for (let i = 0; i < 17; i++) {
    const x = (i - 8) * 0.237
    face(fir, 0.26, x - 0.13, 1.51, x + 0.13, 1.51, x, 1.71 + i % 3 * 0.065)
  }
  b.box(0, 1.21, 0.29, 4.19, 0.67, 0.06, glass)
  for (const x of [-1.34, 0, 1.34]) b.box(x, 1.22, 0.33, 1.12, 0.33, 0.08, lime)
}

// The low L-shaped building west of the ticket hall has two transverse
// roofs on its long wing and a third gable facing the snowfront.
export function sagnes(b, site, panel, night) {
  b.group(7.16, 0, -7.52, 0.036, () => {
    b.box(0, 1.68, 0, 13.52, 7.5, 54.41, stone)
    b.box(0, 4.36, 0, 13.64, 2.19, 54.44, fir)
    for (const z of [-13.61, 13.61]) {
      b.group(0, 0, z, Math.PI / 2, () => {
        roof(b, 27.1, 13.69, 5.44, 3.77, fir)
        windows(b, 0, 0.61, 6.87, 24.11, 2.65, 9, night)
      })
    }
  })
  b.group(-0.19, 0, 23.6, 0.27, () => {
    b.box(0, 1.73, 0, 23.67, 7.5, 18.01, stone)
    b.box(0, 4.69, 0, 23.71, 1.71, 18.08, fir)
    roof(b, 23.71, 18.08, 5.54, 3.87, fir, 0.91)
    windows(b, 0, 0.73, 9.07, 20.89, 3.13, 9, night)
    windows(b, 0, 5.57, 9.11, 11.46, 1.67, 5, night)
    b.box(0, 4.46, 10.44, 24.41, 0.35, 3.07, beam)
    b.box(0, 4.73, 10.44, 24.67, 0.23, 3.18, snow)
    for (let i = -3; i <= 3; i++) b.box(i * 3.74, 1.8, 11.62, 0.26, 5.22, 0.26, larch)
  })
}

// Interlocking buildings beside Rochamout. The arrays follow the south
// slope of the larger hall and almost all of the lower roof to the east.
function panels(b, x, y, z, width, length, pitch) {
  function strip(u, v, w, d, colour, offset = 0) {
    b.box(x + u, y + offset - v * Math.sin(pitch), z + v * Math.cos(pitch),
      w, 0.067, d, colour, 0, [pitch, 0, 0])
  }
  strip(0, 0, width, length, [0.029, 0.046, 0.091, 9])
  for (let i = 1; i < width / 2; i++) strip(-width / 2 + i * 2, 0, 0.049, length, zinc, 0.03)
  for (let i = 1; i < length / 3; i++) strip(0, -length / 2 + i * 3, width, 0.056, zinc, 0.04)
}

export function depot(b, site, panel, night) {
  b.group(-9, 0, -2.29, Math.PI / 2, () => {
    b.box(0, 2.53, 0, 24.9, 13.2, 21.77, stone)
    roof(b, 24.9, 21.77, 9.11, 2.16, iron, 0.5)
  })
  panels(b, -6.42, 10.51, 5.07, 15, 9.84, Math.atan2(2.16, 12.45))
  for (const x of [-16.71, -9.13, -1.55]) {
    b.box(x, 4.46, 10.2, 5.66, 6.13, 0.19, zinc)
    windows(b, x, 5.04, 10.31, 5.04, 0.84, 4, night, iron)
    for (const y of [2.78, 4.01, 6.44]) b.box(x, y, 10.32, 5.62, 0.07, 0.09, iron)
  }
  b.box(10.47, 1.24, 1.81, 17.68, 10.42, 25.89, fir)
  b.box(10.47, 6.47, 1.81, 18.55, 0.36, 26.48, snow)
  panels(b, 6.22, 6.74, 1.8, 5.41, 24.66, 0)
  panels(b, 14.29, 6.74, 1.14, 9.12, 23.57, 0)
  windows(b, 10, 2.04, 14.81, 13, 2.94, 7, night)
}

export function bourg(b, site, panel) {
  for (const k of sides) {
    b.box(k * 3, 0, 0, 0.83, 1.77, 0.82, stone)
    b.box(k * 3, 1.97, 0, 0.32, 2.67, 0.4, larch)
  }
  plaque(b, panel, 0, 2.23, 0.22, 5.7)
  b.box(0, 3.16, 0, 6.92, 0.29, 1.02, fir)
  b.box(0, 3.4, 0, 6.99, 0.21, 1.08, snow)
}

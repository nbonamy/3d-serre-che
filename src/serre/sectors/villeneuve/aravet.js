import {
  chalk, deck, flue, gable, glass, iron, larch, lime, lounger, navy, orange, pine, rack,
  rail, scarlet, shed, sign, slate, snow, steel, steps, stone, table, timber, wall, windowBay,
} from './carpentry.js'

function windscreen(b, x, z, length, count) {
  b.box(x, 6.87, z, length, 0.56, 0.06, [0.19, 0.313, 0.36, 9])
  b.box(x, 7.15, z, length, 0.06, 0.08, steel)
  b.box(x, 7.73, z, length, 0.07, 0.1, steel)
  for (let i = 0; i <= count; i++) b.box(x + length * (i / count - 0.5), 7.14, z, 0.09, 1.22, 0.11, iron)
}

// Short return on the west wall, visible on the ski-school approach.
function woodstore(b) {
  wall(b, -12.43, 0.46, 3.86, 8.18, 1.15, 5.66, larch)
  b.group(-12.43, 0, 0.46, Math.PI, () => shed(b, 0, 5.66, 0, 3.86, 8.18, 0.71, larch))
  b.box(-12.4, 4.25, 4.57, 3.17, 2.37, 0.24, timber)
  for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) {
    const color = (i + j) % 3 === 0 ? larch : pine
    b.cyl(-13.73 + j * 0.36 + i % 2 * 0.14, 3.34 + i * 0.32, 4.74, 0.175, 0.44, color, 0.17, [Math.PI / 2, 0, 0], 6)
  }
  for (let i = 0; i < 7; i++) b.box(-14.39, 3.51 + i * 0.29, 0.46, 0.08, 0.056, 7.93, timber)
}

export function aravet(b, panel, night, ground) {
  // A pair of offset mono-pitch roofs. The higher east side sits over the sign and stone stack.
  wall(b, 0, 0, 21, 16, -4, 2.85, stone)
  wall(b, 0, 0, 21.1, 16.1, 2.85, 6.56, timber)
  wall(b, -6.5, -0.5, 8, 15, 6.56, 9.91, pine)
  wall(b, 4, 0, 13, 16, 6.56, 10.1, pine)
  shed(b, -6.5, 9.91, -0.5, 8, 15, 1.55, pine)
  shed(b, 4, 10.1, 0, 13, 16, 2.27, pine)
  woodstore(b)
  b.box(9.42, 8.32, 7.8, 1.86, 3.78, 1.5, stone)
  flue(b, 8.95, 11.33, 5.7, 0.86)
  for (let i = 0; i < 7; i++) {
    b.box(9.14 + (i % 2) * 0.48, 6.89 + i * 0.46, 8.56, 0.87, 0.42, 0.11, i % 3 ? lime : timber)
  }
  for (const [i, x] of [-9, -6.5, -4].entries()) {
    const h = 3.78 - i * 0.43
    windowBay(b, x, 6.76 + h / 2, 7.02, 1.98, h, night && i !== 1, 1, iron)
    b.box(x, 8.51, 7.16, 2.05, 0.11, 0.11, iron)
  }
  windowBay(b, 2.89, 7.82, 8, 10.07, 2.21, night, 6, iron)
  sign(b, panel, 2.23, 10.06, 8, 7.15, larch)
  for (const x of [-10.32, -7.78, -5.24, -2.63, 8.17]) {
    const h = x > 0 ? 10.37 : 9.91 + (-x - 2.5) * 0.194
    b.box(x, h - 0.57, x > 0 ? 8.24 : 7.24, 0.21, 1.39, 0.21, timber, 0, [0.65, 0, 0])
  }
  for (const k of [-1, 1]) b.group(k * 10.49, 0, -1, k * Math.PI / 2, () => {
    windowBay(b, 0, 8.27, 0, 11.75, 2.53, night && k < 0, 6, iron)
    windowBay(b, 0, 4.65, 0.05, 11.75, 2.12, false, 6, iron)
  })
  b.group(0, 0, -8, Math.PI, () => {
    windowBay(b, 0, 8.16, 0, 17.4, 2.39, false, 8)
    windowBay(b, 0, 4.82, 0.06, 17.4, 1.89, night, 8)
  })

  deck(b, ground, 1.45, 6.56, 12.63, 19.3, 9.44, 5, true)
  b.box(-9.44, 6.38, 8.74, 2.63, 0.36, 3.6, larch)
  steps(b, -9.43, 6.56, 10.51, 2.48, 3.14, 5.32)
  rail(b, -4.43, 6.56, 17.21, 7, 4, iron, true)
  windscreen(b, 5.03, 17.21, 11.87, 5)
  b.group(11, 0, 12.55, Math.PI / 2, () => windscreen(b, 0, 0, 9.31, 4))
  const blue = [0.027, 0.105, 0.341, 8]
  for (const x of [-5.68, -1.96, 1.92, 5.68, 9.34]) {
    table(b, x, 6.56, 10.46, blue)
    table(b, x, 6.56, 14.42, blue)
  }
  // Step the lower café down the contour, leaving the full width of the exit clear.
  for (const [i, x] of [-6.19, -2.29, 1.61, 5.51, 9.41].entries()) {
    const y = ground(x - 1.85, 16.16) + 0.17
    wall(b, x, 12.02, 3.9, 8.2, y - 2.1, y, larch)
    windowBay(b, x, (y + 5.93) / 2, 8.06, 3.28, 5.73 - y, night && i !== 2, 2, iron)
    table(b, x, y, 14.38, scarlet)
    if (i % 2) continue
    const base = ground(x, 18)
    b.cyl(x, base + 0.44, 18, 0.41, 1.14, timber, 0.42, null, 9)
    for (const h of [0.26, 0.8]) b.cyl(x, base + h, 18, 0.443, 0.071, steel, 0.443, null, 9)
  }
  rack(b, 13.82, ground(13.82, 16.48), 16.48)
  for (const z of [20.4, 22.56]) {
    for (let x = -6.6; x <= 11; x += 1.13) {
      if (x > -1.4 && x < 1.8) continue
      const y = ground(x, z)
      lounger(b, x, y, z, navy)
      b.box(x, y + 1.01, z - 0.391, 0.44, 0.064, 0.065, chalk, 0, [-0.53, 0, 0])
    }
  }
  for (const [i, x] of [1.4, 3.21, 6.22, 8.07].entries()) {
    b.box(x, ground(x, 25.71) + 0.24, 25.71, 1.53, 0.64, 1.55, i % 3 ? scarlet : navy, 0, [0.24, i * 0.17, 0])
  }
}

export function timing(b, panel, night) {
  wall(b, 0, 0, 7.39, 4.87, -1.1, 2.93, lime)
  wall(b, 0, 0, 7.75, 5, 2.93, 5.14, larch)
  gable(b, 0, 5.14, 0, 7.75, 5, 2.05, larch, slate, 0, 0.82)
  windowBay(b, 0, 4.41, 2.51, 3.12, 1.79, night, 2)
  b.box(0, 3.37, 2.76, 4.07, 0.22, 0.57, timber)
  b.box(0, 5.55, 2.94, 3.92, 0.18, 1.02, chalk, 0, [0.23, 0, 0])
  for (const k of [-1, 1]) {
    b.box(3.46 * k, 4.09, 2.58, 0.32, 2.29, 0.28, timber)
    b.box(2.92 * k, 0.47, 2.68, 1.55, 1.35, 0.48, orange, 0, [-0.18, 0, 0])
    b.box(k * 3.89, 4.39, 0, 0.16, 1.01, 2.35, glass)
    b.box(k * 2.77, 5.59, 2.57, 0.22, 1.81, 0.23, timber, 0, [0, 0, k * 0.84])
    b.box(k * 3.91, 3.42, 0, 0.14, 0.09, 4.76, timber)
  }
  b.box(0, 7.36, 0, 0.41, 0.12, 6.71, snow)
  b.box(2.37, 1.73, 2.46, 1.46, 0.58, 0.14, stone)
  b.cyl(0, 8, -0.24, 0.045, 2, steel, 0.034, null, 6)
  b.box(0, 8.76, -0.24, 0.7, 0.052, 0.05, iron)
}

export function school(b, panel, night) {
  wall(b, 0, 0, 5, 3.7, -0.88, 0.38, timber)
  wall(b, 0, 0, 5, 3.7, 0.38, 2.7, pine)
  gable(b, 0, 2.7, 0, 5, 3.7, 1.6, pine, slate, 0, 0.39)
  for (const k of [-1, 1]) {
    for (let i = 0; i < 5; i++) b.box(k * (0.32 + i * 0.59), 4.24 - i * 0.378, 0, 0.08, 0.06, 4.48, iron)
    b.box(k * 2.36, 3, -0.94, 0.99, 0.16, 1.65, snow, 0, [0, 0, -0.566 * k])
  }
  for (const x of [-2.32, -0.92, 0.53, 1.94]) b.box(x, 1.53, 1.87, 0.12, 2.36, 0.17, larch)
  windowBay(b, 0.81, 1.78, 1.97, 2.43, 1.09, night)
  b.box(-1.6, 1.46, 1.91, 1.05, 2.08, 0.17, timber)
  b.box(0.82, 1.18, 2.12, 2.89, 0.14, 0.4, timber)
  b.box(1, 0.72, 1.95, 2.89, 0.72, 0.17, navy)
  b.box(-0.88, 1.51, 2.01, 0.29, 0.51, 0.08, chalk)
  for (const k of [-1, 1]) {
    b.box(k * 2.51, 1.69, 0.13, 0.14, 1.16, 1.47, glass)
    b.box(k * 2.52, 1.69, -1, 0.17, 1.21, 0.62, scarlet)
  }
}

export function stoneHut(b) {
  wall(b, 0, 0, 4.66, 3.38, -1.1, 2.09, lime)
  gable(b, 0, 2.09, 0, 4.66, 3.38, 0.84, stone, timber, 0.15, 0.34)
  for (const k of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const w = i % 2 ? 0.43 : 0.75
      b.box((2.35 - w / 2) * k, 0.24 + i * 0.52, 0, w, 0.47, 3.48, stone)
    }
    b.box(2.37 * k, 1.28, 0.12, 0.09, 0.66, 0.58, timber)
  }
  windowBay(b, 0.38, 1.28, 1.69, 0.71, 0.68, false)
  b.box(-0.88, 0.85, 1.71, 0.52, 0.32, 0.17, stone)
  b.box(1.44, 1.44, 1.71, 0.38, 0.44, 0.17, stone)
}

export function cabane(b, panel, night, ground) {
  const red = [0.48, 0.038, 0.049, 8]
  deck(b, ground, 0, 2.46, 9.74, 23.8, 6.59, 6)
  for (const k of [-1, 1]) {
    const x = k * 5.7, z = k * 0.52
    wall(b, x, z, 11.4, 13, -4.2, 2.46, stone)
    wall(b, x, z, 11.4, 13, 2.46, 8.44, red)
    gable(b, x, 8.44, z, 11.4, 13, 2.16, red, chalk, 0.35, 0.36)
    for (const u of [-5.54, 5.54]) b.box(x + u, 5.41, z + 6.56, 0.17, 5.95, 0.13, chalk)
    b.group(x, 0, z - 6.5, Math.PI, () => windowBay(b, 0, 6.72, 0, 7.76, 1.55, false, 5, chalk))
    b.group(11.4 * k, 0, z, k * Math.PI / 2, () => windowBay(b, 0, 4.22, 0, 8.94, 1.5, night, 5, chalk))
  }
  for (const x of [-8.59, -2.86]) {
    windowBay(b, x, 6.89, 6, 4.44, 1.65, night, 3, chalk)
    windowBay(b, x, 4.13, 6, 4.62, 1.54, false, 3, chalk)
  }
  sign(b, panel, 5.75, 7.61, 7.04, 7.33, chalk)
  for (const x of [1.65, 9.7]) b.box(x, 3.79, 7.09, 1.63, 2.65, 0.23, timber)
  b.box(5.67, 5.91, 8.02, 11.52, 0.21, 2.4, timber, 0, [0.21, 0, 0])
  b.box(5.67, 6.24, 8.02, 11.59, 0.53, 2.47, snow, 0, [0.21, 0, 0])
  rail(b, -5.66, 2.46, 12.85, 11.84, 5, chalk)
  for (const x of [-9.59, -6.19, -2.79]) table(b, x, 2.46, 9.78, chalk)
  rack(b, 5.71, 2.46, 11.7)
  steps(b, 10.04, 2.46, 13.03, 2.16, 1.72, 3.2)
}

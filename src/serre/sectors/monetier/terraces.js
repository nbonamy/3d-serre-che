import {
  beam, fir, glass, iron, larch, light, lime, red, sides, slate, snow, stone,
  flue, plaque, rail, roof, skis, table, windows,
} from './timber.js'

// Two high glazed halls and a single low colonnade facing the ski school.
export function halte(b, site, panel, night, ground) {
  b.box(1, 1, -0.8, 67, 6, 16, stone)
  b.box(1, 4, -0.8, 67.5, 0.34, 16.4, slate)
  b.box(1, 4.26, -0.8, 67.6, 0.28, 16.6, snow)
  for (const x of [-10.5, 15]) {
    b.group(x, 0, 0, 0, () => {
      b.box(0, 4.96, 0, 16.6, 2.3, 16.2, fir)
      b.box(0, 5.19, 8.12, 16.5, 2, 0.11, glass)
      roof(b, 16.6, 16.22, 6.1, 3.38, glass, 0.95)
      b.box(0, 6.01, 8.13, 17.4, 0.25, 0.21, larch)
      for (let i = -3; i <= 3; i++) {
        const height = 5.22 - Math.abs(i) * 0.94
        b.box(i * 2.3, 4.23 + height / 2, 8.15, 0.27, height, 0.28, larch)
      }
      for (const k of sides)
        b.box(k * 1.24, 8.13, 8.19, 3.1, 0.22, 0.29, larch, 0, [0, 0, k * 0.53])
    })
  }
  // Angled return at the west end of the ticket hall.
  b.group(-35.6, 0, -0.65, 0.65, () => {
    b.box(0, 1, 0, 7.8, 6, 22, stone)
    b.box(0, 4.18, 0, 8.5, 0.36, 22.8, snow)
    windows(b, 0, 0.29, 11.03, 6, 2.91, 4, night)
  })
  for (const x of [-22.5, -7.5, 7.5, 22.5]) {
    windows(b, x, 0.75, 7.23, 14.85, 2.79, 6, night)
    b.box(x, 2.96, 7.34, 15, 0.13, 0.14, larch)
  }
  b.box(0, 3.92, 9.27, 68.5, 0.33, 4.5, beam)
  b.box(0, 4.21, 9.27, 68.8, 0.32, 4.65, snow)
  for (let x = -32; x <= 32; x += 4) {
    b.box(x, 1.69, 11.2, 0.21, 4.28, 0.22, larch)
    b.box(x, 3.65, 9.28, 0.23, 0.26, 4.56, fir)
  }
  flue(b, 1.2, 6.6, -1.5, 0.37)
  plaque(b, panel, 15, 5.34, 8.43, 7.24)

  // The snack counter, red chairs, fire bowl and ski racks sit on the
  // uphill side. The terrace rises slightly from the ticket hall.
  const floor = 1.07
  b.box(15.7, 0.41, 15.26, 31.7, 1.32, 11.05, fir)
  b.box(15.7, floor - 0.05, 15.26, 31.84, 0.1, 11.23, stone)
  for (let i = 0; i < 9; i++) {
    const x = 2.15 + i * 3.36
    table(b, x, floor, 13.95, red, (i % 3 - 1) * 0.26)
    if (i !== 4) table(b, x - 0.35, floor, 17.89, red, (i % 4 - 1) * -0.23)
  }
  for (const x of [4, 21, 28]) skis(b, x, ground(x, 22), 22, 0)
  b.cyl(15.15, floor + 0.42, 18, 0.59, 0.81, iron, 1.17, null, 12)
  b.cyl(15.15, floor + 0.83, 18, 0.64, 0.09, light, 0.55, null, 10)
  for (const k of sides) b.box(15.2, floor + 0.92, 18, 0.73, 0.13, 0.18, beam, 0, [0, k * 0.8, k * 0.22])
  b.box(29.83, 1.48, 9.37, 5.5, 1.33, 1.2, fir)
  b.box(29.83, 2.18, 9.37, 5.63, 0.12, 1.44, larch)
  for (const x of [-26, -22, -18, -14]) {
    b.box(x, 2.04, 7.58, 2.6, 0.17, 0.75, fir)
    b.box(x, 3.27, 7.55, 2.6, 0.46, 0.12, red)
  }
}

// Le Flocon has interlocking round logs, an east-facing porch and a
// lower gable turned towards the long south terrace.
export function flocon(b, site, panel, night, ground) {
  const floor = 0.89
  b.group(4.1, floor, -2.35, 0, () => {
    b.box(0, -1.75, 0, 13.7, 3.6, 21.3, stone)
    b.box(0, 2.04, 0, 13.56, 4.08, 21.26, fir)
    for (const k of sides) {
      for (let i = 0; i < 9; i++) {
        const y = 0.19 + i * 0.45
        b.rod([k * 6.77, y, -11.12], [k * 6.77, y, 11.12], 0.24, i % 2 ? fir : larch, 0.24, 8)
        b.rod([-7.35, y + 0.17, k * 10.61], [7.35, y + 0.17, k * 10.61], 0.24, fir, 0.24, 8)
      }
    }
    roof(b, 13.7, 21.3, 4.17, 3.52, beam, 1.18)
    for (let i = -2; i <= 2; i++) {
      const h = 3.2 - Math.abs(i) * 1.14
      b.box(i * 2.31, 4.22 + h / 2, 10.7, 0.24, h, 0.27, larch)
      b.rod([i * 2.31, 4.17 + h, 10.5], [i * 2.31, 4.17 + h, 11.94], 0.21, fir, 0.21, 8)
    }
    windows(b, 0, 0.14, 10.91, 6.8, 2.87, 4, night)
    b.group(-7.04, 0, 3.4, -Math.PI / 2, () => windows(b, 0, 0.85, 0, 11.5, 1.77, 6, night))
    flue(b, 2.6, 8.27, -5.2, 0.36)
    b.group(0, 0, 13.25, 0, () => {
      roof(b, 9.29, 5.4, 3.06, 2.25, null, 0.84)
      b.box(0, 3.01, 2.39, 9.88, 0.37, 0.38, fir)
      for (const k of sides) {
        b.cyl(k * 4.28, 1.43, 2.39, 0.23, 3.16, larch, 0.2, null, 10)
        b.rod([k * 4.28, 2, 2.39], [k * 3, 3.1, 2.39], 0.14, fir)
        b.rod([0, 3, 2.39], [k * 2.54, 4.02, 2.39], 0.13, fir)
      }
      b.box(0, 4.13, 2.39, 0.24, 2.14, 0.29, fir)
      plaque(b, panel, 0, 2.96, 2.72, 4.15)
    })
  })
  b.group(-7.4, floor, -9.48, -Math.PI / 2, () => {
    b.box(0, -1.82, 0, 10.5, 3.65, 10.85, stone)
    b.box(0, 1.6, 0, 10.5, 3.2, 10.85, fir)
    roof(b, 10.5, 10.85, 3.2, 2.65, fir, 0.85)
    windows(b, 0, 0.16, 5.44, 8.9, 2.59, 5, night)
    b.group(5.3, 0, 0, Math.PI / 2, () => windows(b, 0, 0.68, 0, 8.4, 1.99, 4, night))
  })
  b.box(-8.31, floor - 0.2, 4.91, 14.78, 0.4, 18.89, fir)
  b.box(4.17, floor - 0.25, 11.11, 10.18, 0.5, 6.24, fir)
  for (const z of [-4, 0, 4, 8, 12, 14]) {
    const bottom = ground(-15.35, z) - 0.46
    b.cyl(-15.35, (floor + 1 + bottom) / 2, z, 0.23, floor + 1 - bottom, larch, 0.19, null, 8)
  }
  rail(b, -15.44, floor, 4.96, 18.47, Math.PI / 2)
  rail(b, -10.7, floor, 14.13, 9.54)
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) table(b, -13.1 + i * 2.72, floor, -1.65 + j * 4.06, iron, ((i + j) % 3 - 1) * 0.21)
  }
  skis(b, -10.58, floor, 14.24, 0)
  skis(b, -4.61, ground(-4.61, 14.75), 14.75, -0.16)
}

// La Chapka faces back towards the arriving chairs. On the other side
// of the gabled entrance a lower canopy wraps around the dining room.
export function chapka(b, site, panel, night, ground) {
  const floor = 0.53
  b.box(0, -0.36, 0, 10.83, 2.26, 18.5, stone)
  b.box(0, 2.83, 0, 10.86, 4.65, 18.54, fir)
  roof(b, 10.86, 18.54, 5.13, 2.91, beam, 1.31)
  windows(b, -0.29, 0.73, 9.32, 9.4, 2.14, 6, night)
  windows(b, 0, 3.27, 9.32, 7.8, 1.86, 5, night)
  b.box(0, 3.12, 9.99, 9.42, 0.26, 1.87, beam)
  for (const k of sides) {
    b.box(k * 2.65, 3.53, 10.48, 0.23, 6.46, 0.25, larch)
    b.box(k * 4.67, 2.79, 10.48, 0.26, 5.48, 0.28, larch)
    b.rod([k * 2.65, 5.49, 10.48], [k * 1.54, 7.19, 10.48], 0.14, fir)
    b.rod([k * 4.67, 4.04, 10.48], [k * 3.62, 6.02, 10.48], 0.13, fir)
  }
  plaque(b, panel, 0, 6.29, 10.58, 3.52)
  flue(b, -1.32, 8.98, -4.12, 0.32)
  b.box(-1.61, 3.67, 10.81, 5.91, 0.58, 0.4, larch)
  b.box(-1.61, 4.04, 10.81, 6, 0.23, 0.49, [0.057, 0.136, 0.048, 8])
  b.box(-1.61, 4.21, 10.81, 6.09, 0.12, 0.52, snow)
  b.group(0.23, floor, 11.06, 0, () => {
    b.box(0, 1.17, 0, 3.47, 2.36, 3.76, larch)
    roof(b, 3.47, 3.76, 2.34, 0.98, fir, 0.41)
    windows(b, 0, 0.95, 1.92, 1.98, 1.24, 2, night)
    b.box(0, 0.47, 1.93, 2.1, 0.94, 0.09, fir)
    b.box(0, 1.11, 1.99, 0.09, 2.22, 0.1, larch)
  })

  // Exterior stair and its handrails run down the right of the porch.
  for (let i = 0; i < 13; i++)
    b.box(1.63 + i * 0.32, 3.12 - i * 0.214, 10.23, 0.37, 0.13, 1.62, fir)
  for (const h of [0.64, 1.07])
    b.rod([1.52, 3.12 + h, 11], [5.66, 0.48 + h, 11], 0.071, fir)
  for (const x of [1.71, 3.6, 5.52]) {
    const bottom = ground(x, 11) - 0.47
    const top = 5.25 - x * 0.67
    b.box(x, (top + bottom) / 2, 11, 0.17, top - bottom, 0.14, larch)
  }
  for (let row = 0; row < 7; row++) {
    for (let i = 0; i < 10 - row; i++) {
      b.cyl(2.06 + 0.25 * i, floor + 0.126 + row * 0.209, 10.1,
        0.121, 1.17, row % 2 ? fir : larch, 0.117, [Math.PI / 2, 0, 0], 6)
    }
  }
  b.group(5.46, 0, 0, Math.PI / 2, () => windows(b, -2.01, 1.19, 0, 9.18, 1.6, 5, night))
  b.group(-5.47, 0, 0, -Math.PI / 2, () => {
    windows(b, 0, 1.27, 0, 16.91, 1.71, 8, night)
    b.box(0, 3.5, 1.02, 18.51, 0.18, 3.18, fir, 0, [0.29, 0, 0])
    b.box(0, 3.71, 1.02, 18.67, 0.23, 3.24, snow, 0, [0.29, 0, 0])
    b.group(-6.48, 0, 1.46, 0, () => roof(b, 5, 3.4, 3.38, 1.31, fir, 0.21))
    for (let i = -2; i <= 2; i++) {
      b.box(i * 4.36, 1.79, 2.33, 0.19, 2.81, 0.21, larch)
      b.rod([i * 4.36, 2.11, 2.33], [i * 4.36, 3.55, 1], 0.092, fir)
    }
  })
  b.box(-8.57, floor - 0.27, 2.2, 6.35, 0.54, 23.4, stone)
  b.box(-3.39, floor - 0.27, 11.54, 4.01, 0.54, 4.72, stone)
  b.box(2.22, floor - 0.93, 10.75, 7.21, 1.86, 3, stone)
  b.box(0.39, floor - 0.93, 12.86, 3.55, 1.86, 1.22, stone)
  for (let i = 0; i < 3; i++)
    b.box(0.23, floor - 0.57 - i * 0.18, 13.66 + i * 0.32, 2.26, 0.84, 0.34, fir)
  b.box(-11.49, -0.65, -8.97, 0.31, 2.28, 0.32, beam)
  for (const z of [-5, -2, 1, 4, 7, 10, 13]) {
    b.box(-11.49, -0.5, z, 0.31, 2.01, 0.32, beam)
    table(b, -9.83, floor, z, fir, z * 0.1)
  }
  for (const x of [-7.17, -4.35]) table(b, x, floor, 11.9, larch, -0.12)
  skis(b, -5.71, ground(-5.71, 14.61), 14.61, 0)
}

// Peyra Juana is a low timber front on a steep site. Its rear storey is
// exposed below the deck, with steps at the right of the entrance.
export function peyra(b, site, panel, night, ground) {
  const floor = ground(0, 11) + 0.17
  b.box(0, floor - 2.8, 0, 13.96, 5.6, 8.9, stone)
  b.box(0, floor + 1.41, 0, 14.04, 2.94, 8.98, fir)
  for (let i = -9; i <= 9; i++) b.box(i * 0.73, floor + 1.45, 4.52, 0.08, 2.86, 0.09, beam)
  const roofY = floor + 3.13
  b.box(0, roofY, 0, 15.36, 0.21, 10.2, iron, 0, [0.09, 0, 0])
  b.box(0, roofY + 0.23, 0, 15.46, 0.24, 10.3, snow, 0, [0.09, 0, 0])
  for (const x of [-3.6, 1.5]) flue(b, x, roofY + 1.67, 1.3, 0.23)
  plaque(b, panel, 0.5, floor + 1.69, 4.69, 6.97)
  windows(b, -5.28, floor + 0.2, 4.62, 2.67, 2.09, 2, night)
  b.box(-0.49, floor - 0.17, 7.89, 15.26, 0.34, 7.52, fir)
  b.box(7.7, floor - 0.17, -0.9, 1.48, 0.34, 11.2, beam)
  for (const x of [-7.8, -4.1, -0.4, 3.3, 6.79])
    b.box(x, floor - 1.76, 5.35, 0.26, 3.56, 0.27, beam)
  for (const x of [-6.6, -3.6, -0.6, 2.4, 5.4]) table(b, x, floor, 8.78, lime)
  for (const x of [-5.1, -2.1, 0.9, 3.9]) table(b, x, floor, 6.12, red, 0.15)
  for (const x of [-8, 7]) rail(b, x, floor, 8.6, 5.87, Math.PI / 2)
  rail(b, 8.43, floor, -0.82, 10.89, Math.PI / 2)
  for (let i = 0; i < 7; i++)
    b.box(7.79, floor - i * 0.175 - 0.1, 4.81 + i * 0.35, 1.42, 0.19, 0.37, fir)
  b.rod([8.44, floor + 1, 4.6], [8.44, floor - 0.2, 7.1], 0.083, beam)
  for (const z of [4.6, 7.1]) {
    const foot = ground(8.44, z) - 0.35
    const top = floor + (z < 5 ? 1 : -0.2)
    b.box(8.44, (foot + top) / 2, z, 0.14, top - foot, 0.14, fir)
  }
  b.box(8.68, 0.16, -1.57, 3.31, 3.65, 4.56, beam)
  b.box(8.68, 2.07, -1.57, 3.84, 0.34, 5.12, snow)
  skis(b, -4.9, ground(-4.9, 12), 12, 0)
}

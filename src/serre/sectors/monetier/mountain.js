import {
  beam, fir, glass, iron, larch, light, red, sides, slate, snow, stone, zinc,
  plaque, rail, roof, skis, windows,
} from './timber.js'

// The white cabinet just below Yret has a tilted panel, two short
// aerials beside the mast and a long, much thinner whip above them.
export function relay(b, site, panel, night, ground) {
  b.box(0, -0.43, 0, 3.09, 2.26, 2.16, beam)
  b.box(0, 0.72, 0, 3.23, 0.21, 2.34, zinc)
  b.box(0, 2.06, 0, 2.89, 2.62, 1.87, [0.83, 0.87, 0.9, 8])
  b.box(0, 3.43, 0, 3.22, 0.17, 2.12, zinc)
  for (const x of [-1.4, -0.57, 0.57, 1.4]) b.box(x, 2, 0.941, 0.041, 2.49, 0.06, iron)
  for (const x of [-1.4, 0, 1.4]) b.box(x, 2, -0.941, 0.058, 2.49, 0.066, iron)
  for (const k of sides) b.box(k * 1.45, 2, -0.09, 0.061, 2.49, 0.053, zinc)
  b.box(0.39, 3.99, -0.08, 1.47, 1.29, 0.14, glass, 0, [-0.56, 0, 0])
  b.rod([-1.38, 0.54, 1.13], [-1.38, 8.31, 1.13], 0.106, iron, 0.059)
  b.rod([-1.38, 8.31, 1.13], [-1.38, 11.6, 1.13], 0.031, iron, 0.014)
  for (const y of [5.26, 7.25]) {
    b.box(-1.61, y, 1.13, 0.54, 0.083, 0.086, iron)
    b.box(-1.88, y, 1.13, 0.078, 0.79, 0.082, iron)
  }
  for (const [x, z] of [[-3.52, -1.6], [1.71, 3.16]])
    b.rod([-1.38, 5, 1.13], [x, ground(x, z) - 0.21, z], 0.021, zinc, 0.021, 4)
}

// Open steelwork and a hanging sheave on the rocky lip above Cibouït.
export function mast(b) {
  b.box(0, -0.63, 0, 1.72, 3.09, 1.81, stone)
  for (let i = 0; i < 3; i++) {
    b.group(0, 0, 0, i * Math.PI * 2 / 3, () => {
      b.box(0, 6, 0.423, 0.094, 11, 0.096, zinc)
      for (let j = 0; j < 9; j++)
        b.rod([0, 0.84 + j * 1.14, 0.423], [0.366, 1.98 + j * 1.14, -0.212], 0.047, iron, 0.047, 4)
    })
  }
  b.box(0, 11.51, 0, 1, 0.18, 1, zinc)
  b.rod([0, 11.2, 0], [2.26, 8.64, 0], 0.14, iron)
  b.rod([0, 9.18, 0], [2.26, 8.64, 0], 0.091, iron)
  b.cyl(2.26, 8.54, 0, 0.43, 0.51, slate, 0.43, [Math.PI / 2, 0, 0], 10)
  b.cyl(2.26, 8.54, 0, 0.24, 0.56, zinc, 0.24, [Math.PI / 2, 0, 0], 10)
}

// A small black grouse in profile on a yellow field, beside the shelter.
export function grouse(b, site, panel, night, ground) {
  b.box(0, -0.31, 0, 7.8, 5.11, 4, stone)
  b.box(0, 2.39, 0, 8.18, 0.32, 4.26, snow)
  b.box(1.7, 0.53, 2.04, 1.8, 2.81, 0.15, iron)
  const y = ground(-2.2, 3.66)
  b.group(-2.2, y, 3.66, 0.97, () => {
    for (const k of sides) b.box(k * 0.81, 0.96, 0, 0.13, 3.13, 0.16, fir)
    b.box(0, 1.81, 0, 2.2, 1.56, 0.13, beam)
    b.box(0, 1.81, 0.08, 2.05, 1.39, 0.054, [0.92, 0.58, 0.043, 8])
    b.cyl(0, 1.73, 0.13, 0.33, 0.08, slate, 0.33, [Math.PI / 2, 0, 0], 8)
    b.box(0.27, 1.97, 0.14, 0.23, 0.53, 0.08, slate, 0, [0, 0, -0.27])
    b.box(0.45, 2.11, 0.14, 0.24, 0.066, 0.07, slate)
    for (let i = 0; i < 3; i++)
      b.box(-0.4, 1.68 + i * 0.141, 0.14, 0.62, 0.13, 0.07, slate, 0, [0, 0, 0.26 - i * 0.44])
  })
}

// Windowed huts are separate from the mechanical lift terminals.
export function cabane(b, { width = 5, depth = 4, school }, panel, night, ground) {
  const z = depth / 2
  const h = width > 10 ? 2.86 : 3.19
  b.box(0, h / 2 - 1.65, 0, width, h + 3.3, depth, stone)
  b.box(0, h - 1.34, 0, width + 0.09, 2.73, depth + 0.09, school ? red : fir)
  if (width > 10) b.group(0, 0, 0, Math.PI / 2, () => roof(b, depth, width, h, 1, iron))
  else roof(b, width, depth, h, width * 0.211, beam)
  windows(b, -0.54, h - 1.89, z + 0.092, width - 2, 1.31, Math.ceil(width / 2), night)
  const door = width / 2 - 0.73
  b.box(door, h - 1.71, z + 0.06, 0.99, 2.32, 0.12, beam)
  b.box(door, h - 1.22, z + 0.13, 0.67, 1.06, 0.1, glass)
  for (let i = 0; i < 10; i++) {
    const level = h - 2.89 - i * 0.2
    const step = z + 0.23 + i * 0.29
    const base = ground(door, step) - 0.2
    if (level < base) break
    b.box(door, (base + level) / 2, step, 1.23, level - base, 0.32, fir)
  }
  for (const k of sides) {
    b.box(k * (width / 2 + 0.04), h - 1.24, 0, 0.16, 1.34, depth * 0.7, glass)
    b.box(k * (width / 2 + 0.11), h - 1.24, 0, 0.09, 1.35, 0.12, larch)
  }
  if (school) {
    b.box(-0.53, h - 1.96, z + 0.39, width - 1.7, 0.12, 0.83, larch)
    skis(b, -0.53, ground(-0.53, z + 1.41), z + 1.41, 0)
  }
}

// On the mound east of Bachas a steep timber lean-to covers the porch.
export function lookout(b, site, panel, night, ground) {
  const pine = [0.019, 0.13, 0.084, 8]
  b.box(0, -0.26, 0, 8, 5.43, 4.97, stone)
  b.box(0, 3.92, -0.33, 8.06, 3.03, 4.37, beam)
  b.group(0, 0, -0.33, Math.PI / 2, () => roof(b, 4.37, 8.06, 5.41, 1.99, fir))
  b.box(0, 2.47, 2.66, 8.39, 0.19, 1.96, fir)
  rail(b, 0, 2.59, 3.5, 8.26)
  for (const x of [-3.76, 0, 3.76]) b.rod([x, 0.94, 1.93], [x, 2.4, 3.42], 0.13, fir)
  b.box(0, 4.68, 2.83, 9.18, 0.23, 3.16, iron, 0, [0.73, 0, 0])
  b.box(0, 4.91, 2.83, 9.28, 0.18, 3.2, snow, 0, [0.73, 0, 0])
  windows(b, 0, 3.01, 1.89, 6, 1.66, 4, night)
  b.group(-4.06, 0, -0.5, -Math.PI / 2, () => {
    windows(b, -0.47, 3.19, 0, 2.3, 1.54, 2, night)
    b.box(1.43, 4, 0.04, 0.92, 1.22, 0.11, [0.026, 0.12, 0.45, 8])
  })
  const base = ground(-4.6, 3.02)
  b.cyl(-4.6, base + 3.57, 3.02, 0.17, 7.79, pine, 0.14)
  b.box(-4.6, base + 7.41, 3.02, 0.67, 0.32, 0.48, zinc)
  b.cyl(-4.94, base + 7.41, 3.02, 0.11, 0.13, slate, 0.11, [0, 0, Math.PI / 2])
}

export function booth(b, site, panel, night) {
  b.box(0, -0.62, 0, 4.39, 3.9, 3.74, stone)
  b.box(0, 2.61, 0, 4.53, 2.56, 3.86, beam)
  roof(b, 4.53, 3.86, 3.89, 1.19, fir)
  windows(b, 1.02, 2.16, 1.96, 1.48, 1.24, 2, night)
  b.box(-0.9, 2.47, 2.33, 1.86, 2.42, 0.89, fir)
  for (let i = 0; i < 6; i++) b.box(-0.9, 1.52 + i * 0.36, 2.77, 1.84, 0.046, 0.05, beam)
  b.box(-0.9, 3.77, 2.34, 2.02, 0.19, 1.06, snow)
  b.group(2.29, 0, 0, Math.PI / 2, () => windows(b, 0, 2.15, 0, 2.53, 1.24, 2, night))
}

export function horsSac(b, site, panel, night, ground) {
  b.box(0, -0.76, 0, 5.1, 2.36, 3.21, stone)
  b.box(0, 1.8, 0, 5.16, 3.07, 3.23, beam)
  roof(b, 5.16, 3.23, 3.31, 1.18, beam)
  for (let i = 0; i < 5; i++) b.box(0, 0.55 + i * 0.3, 1.63, 5.16, 0.045, 0.045, fir)
  plaque(b, panel, 0, 2.6, 1.73, 3.35)
  b.group(-2.59, 0, 0, -Math.PI / 2, () => windows(b, 0, 0.96, 0, 2.41, 1.57, 2, night))
  b.box(-0.49, 1.22, -1.67, 1.34, 2.6, 0.16, fir)
  skis(b, -3.32, ground(-3.32, 0), 0, Math.PI / 2)
}

export function annex(b, site, panel, night) {
  b.box(0, -0.46, 0, 7.86, 5.33, 5.71, beam)
  b.box(0, 3.07, -0.78, 6.28, 2.19, 4.16, larch)
  roof(b, 6.28, 4.16, 4.15, 1.12)
  b.box(0, 2.22, 2.41, 8.64, 0.19, 2.42, fir)
  rail(b, 0, 2.33, 3.5, 8.4)
  b.box(0.44, 0.87, 2.91, 0.99, 2.36, 0.12, larch)
  b.box(0.44, 1.32, 2.98, 0.61, 0.85, 0.12, night ? light : glass)
  b.box(1.97, 3.16, 1.38, 0.89, 1.82, 0.08, beam)
  for (let i = 0; i <= 8; i++) b.box(-0.71, 2.49 + i * 0.12, 1.37, 3.46, 0.097, 0.19, fir)
  for (const k of sides) {
    b.box(k * 1.97, 1.26, 2.86, 1.27, 1.17, 0.21, fir)
    for (const y of [0.79, 1.7]) b.box(k * 1.97, y, 3, 1.35, 0.09, 0.07, beam)
  }
}

export function turbine(b) {
  b.box(0, 0.19, 0, 9.85, 7.12, 5.98, stone)
  roof(b, 9.85, 5.98, 3.73, 1.87, stone)
  b.box(-1.91, 0, 3, 3.17, 5.71, 0.18, iron)
  b.box(1.32, 2.36, 3, 2.19, 1.08, 0.14, slate)
  for (let i = 0; i < 4; i++) b.box(1.32, 2 + i * 0.24, 3.11, 2.19, 0.09, 0.12, zinc)
}

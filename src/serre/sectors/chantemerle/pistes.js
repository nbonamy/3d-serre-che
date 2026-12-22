import { m, profile } from './alpine.js'

// Below the last pitch of Luc Alphand the snow crosses the torrent.
// Only the retaining edge and rail are visible from the run.
export function finishWall({ b, ground }) {
  // The railing turns the corner and follows the river below the square.
  function side(sample, padding) {
    for (let i = 0; i < 9; i++) {
      const x = 3.2 * i, y = sample(x), next = sample(x + 3.2)
      const a = Math.atan((next - y) / 3.2), span = 3.24 / Math.cos(a)
      const rot = [0, 0, a], h = (y + next) / 2
      b.box(x + 1.6, h - 0.39, 0, span, 2.56, 1.04, m.stone, 0, rot)
      if (padding) b.box(x + 1.6, h + 0.42, 0.64, span, 0.96, 0.31, m.orange, 0, rot)
      b.box(x + 1.6, h + 0.94, 0, span, 0.14, 1.18, m.snow, 0, rot)
      b.box(x + 1.6, h + 1.71, 0, span, 0.14, 0.18, m.iron, 0, rot)
      b.box(x, y + 1.34, 0, 0.14, 0.87, 0.14, m.iron)
    }
    b.box(28.8, sample(28.8) + 1.34, 0, 0.14, 0.87, 0.14, m.iron)
  }
  b.group(-14.4, 0, 0, 0, () => side(x => ground(x - 14.4, 0), true))
  b.group(-14.4, 0, -0.54, Math.PI / 2, () => side(x => ground(-14.4, -0.54 - x), false))
}

export function hut({ b, base, roof, windows }) {
  base(2.84, 2.99, 2.41, m.timber)
  roof(2.84, 2.99, 2.41, 0.87, m.timber, 0.32)
  windows(0, 1.63, 1.51, 2, 1.15, 1, 0.82)
  b.box(0, 0.71, 1.57, 2.56, 0.79, 0.13, m.red)
  b.box(0, 1.14, 1.69, 2.91, 0.117, 0.49, m.larch)
  for (const k of [-1, 1]) b.box(k * 1.45, 1.51, 0, 0.09, 1.14, 1.53, m.red)
}

export function shed({ b, base, roof, windows }) {
  base(9.8, 6.43, 3.61, m.limestone)
  b.group(0, 0, 0, Math.PI / 2, () => roof(6.43, 9.8, 3.61, 1.59, m.shingle))
  windows(-2.2, 2.14, 3.25, 2, 1.84, 1.31, 1.06)
  b.box(2.55, 0.94, 3.28, 2.74, 3.64, 0.13, m.shingle)
  b.box(2.55, 1.82, 3.39, 2.51, 0.48, 0.1, m.glass)
}

export function lance({ b, post }) {
  post(0, 0, 1.46, 0.65, m.orange)
  b.cyl(0, 1.47, 0, 0.16, 0.57, m.iron, 0.13, null, 6)
  b.rod([0, 1.61, 0], [0, 6.89, 2.72], 0.086, m.metal, 0.052, 6)
  b.rod([0, 6.82, 2.67], [0, 7.04, 2.82], 0.123, m.plaster, 0.132, 6)
  b.rod([0, 1.06, 0.3], [0, 2.73, 0.58], 0.053, m.iron, 0.048, 5)
}

export function briance({ b, roof, base, board, windows, rail, post, table, skis }) {
  base(10.95, 9.7, 0.52)
  b.box(0, 2.34, 0, 11, 3.63, 9.73, m.larch)
  roof(11, 9.73, 4.12, 3.71, m.larch, 1.07)
  profile(b, [[-3.79, 4.26], [3.79, 4.26], [0, 6.84]], 4.97, 0.2, m.glass)
  for (const k of [-1, 1]) {
    b.box(k * 0.21, 5.56, 5.02, 0.22, 2.97, 0.21, m.timber)
    for (let i = 1; i <= 5; i++) {
      const x = k * i * 1.04
      b.box(x, 7.62 - Math.abs(x) * 0.67, 5.46, 0.17, 0.21, 1.21, m.larch)
    }
    windows(k * 3.18, 2.13, 4.89, 2, 1.48, 1.12, 1.75, m.timber)
    b.group(k * 5.51, 0, 0, k * Math.PI / 2, () => {
      windows(0, 2.6, 0, 3, 2.74, 1.28, 1.37)
      b.box(0, 1.72, 0.09, 9.62, 0.16, 0.23, m.timber)
      for (const x of [-4.54, -1.37, 1.37, 4.54]) b.box(x, 2.18, 0.05, 0.24, 3.37, 0.22, m.timber)
    })
  }
  b.box(0, 1.68, 4.94, 2.18, 2.47, 0.24, m.timber)
  windows(0, 1.87, 5.07, 2, 0.93, 0.76, 1.64)
  board(0, 3.56, 5.13, 4.27)
  b.box(-4.2, 4.36, -2.25, 0.51, 4.4, 0.46, m.slate)
  b.box(0, 0.43, 7.78, 13.42, 0.31, 6.25, m.timber)
  base(10.98, 5.03, 0.28, m.stone, 0, 7.34)
  for (const x of [-6.43, -3.2, 0, 3.2, 6.43]) b.box(x, 0.19, 7.78, 0.26, 0.26, 6.38, m.beam)
  for (const x of [-6.43, -3.2, 0, 3.2, 6.43]) post(x, 10.66, 0.39, 0.25)
  rail(-1.28, 0.58, 10.78, 10.8, 12, m.larch)
  b.box(-1.28, 1.62, 10.78, 10.85, 0.13, 0.2, m.snow)
  for (const k of [-1, 1]) b.group(k * 6.58, 0, 7.91, k * Math.PI / 2, () => rail(0, 0.58, 0, 5.63, 7, m.larch))
  // Barrel tables beside the doors and a split-log stack below the gallery.
  for (const x of [-1.52, -2.53]) {
    b.cyl(x, 1.08, 6.03, 0.4, 1, m.timber, 0.43, null, 9)
    for (const y of [0.76, 1.37]) b.cyl(x, y, 6.03, 0.44, 0.096, m.iron, 0.44, null, 9)
    b.cyl(x, 1.57, 6.03, 0.51, 0.09, m.larch, 0.51, null, 9)
  }
  for (let i = 0; i < 11; i++) {
    b.box(-2.95, -0.02 - i * 0.24, 10.43, 5.61, 0.22, i % 2 ? 0.87 : 0.99, i % 2 ? m.timber : m.beam)
  }
  base(5.77, 1.17, -2.44, m.stone, -2.95, 10.41)
  for (const x of [-5.62, -3.2, -0.29]) post(x, 11.02, 0.49, 0.19)
  table(-4.45, 0.58, 8.44)
  table(2.32, 0.58, 8.44)
  skis(1.47, 0.58, 10.1)
}

// The stone lower storeys of the Champcella and Les Souliers chalets step
// down the bank. Broad farmhouses have a ridge parallel to the slope.
export function farm({ b, roof, base, windows, rail }, { width: w, floors }) {
  const high = floors === 2, eave = high ? 5.4 : 3.4
  base(w, 7.52, 1.35, m.limestone)
  b.box(0, (eave + 1.35) / 2, 0, w, eave - 1.35, 7.52, high ? m.timber : m.shingle)
  if (w >= 11) b.group(0, 0, 0, Math.PI / 2, () => roof(7.52, w, eave, 2.04))
  else roof(w, 7.52, eave, 2.47, m.timber, 0.54)
  windows(0, eave - 1.24, 3.79, 3, w / 3.5, 1.37, 1.28)
  if (high) {
    windows(-w * 0.2, 0.49, 3.79, 2, w * 0.25, 1.24, 1.58)
    b.box(w * 0.3, 0.26, 3.83, 1.49, 2.88, 0.17, m.beam)
    b.box(0, 2.86, 4.22, w, 0.19, 1.09, m.beam)
    rail(0, 2.92, 4.69, w, 5)
  }
  b.box(w * 0.26, eave + 1.25, -1.6, 0.56, 3.56, 0.68, m.stone)
  b.box(w * 0.26, eave + 3.08, -1.6, 0.82, 0.19, 0.89, m.snow)
  for (const k of [-1, 1]) b.group(k * w / 2, 0, 0, k * Math.PI / 2,
    () => windows(0, eave - 1.28, 0, 2, 3.05, 0.92, 1.38))
}

export function garage({ b, base, windows }) {
  // The old Grand Alpe intermediate building has three long roof strips.
  base(42.8, 25.6, 7.18, m.limestone)
  for (let i = -1; i <= 1; i++) {
    b.box(0, 7.33, i * 8.8, 44.12, 0.43, 8.79, m.slate, 0, [0.07, 0, 0])
    b.box(0, 7.64, i * 8.8, 44.19, 0.23, 8.81, m.snow, 0, [0.07, 0, 0])
  }
  for (let i = -2; i <= 2; i++) {
    const x = i * 8.19, y = i * 1.04
    b.box(x, y + 1.81, 12.86, 6.95, 5.85, 0.23, m.slate)
    b.box(x, y + 2.03, 13.04, 6.47, 5.39, 0.14, m.shingle)
    windows(x, y + 3.31, 13.14, 4, 1.47, 1.24, 0.78, m.iron)
    b.box(x, y + 1.3, 13.14, 6.33, 0.11, 0.08, m.iron)
  }
  b.box(0, 6.78, 13.69, 43.75, 0.28, 2.39, m.red)
  b.box(0, 7.01, 13.69, 43.91, 0.19, 2.49, m.snow)
}

export function groomer({ b }) {
  for (const k of [-1, 1]) {
    b.box(k * 1.37, 0.25, 0, 1.24, 1.13, 4.63, m.iron)
    for (let j = -4; j <= 4; j++) b.box(k * 1.37, 0.81, j * 0.53, 1.26, 0.12, 0.14, m.metal)
    b.rod([k * 0.89, 0.93, 0.92], [k * 1.09, 0.87, 3.09], 0.12, m.metal)
  }
  b.box(0, 1.04, 0, 2.51, 0.73, 4.69, m.red)
  b.box(0, 1.87, 0.95, 2.32, 1.41, 2.17, m.glass, 0, [-0.11, 0, 0])
  b.box(0, 2.64, 0.95, 2.57, 0.26, 2.48, m.red)
  b.cyl(-0.88, 2.97, 0.3, 0.14, 0.38, m.orange, 0.13, null, 6)
  b.box(0, 1.12, 3.26, 5.07, 1.56, 0.3, m.red, 0, [-0.24, 0, 0])
  b.box(0, 0.39, 3.49, 5.09, 0.18, 0.34, m.metal)
}

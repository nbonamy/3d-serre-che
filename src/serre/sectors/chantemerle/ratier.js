import { m, profile } from './alpine.js'

// Pale sunshades, the small entrance canopy and a slatted pergola face the
// practice area. The front of the deck sits higher than the trees behind it.
export function cafe({ b, base, roof, windows, table, rail, board, skis, post }) {
  base(17.2, 12.7, 2.26)
  b.box(0, 4.12, 0, 17.12, 3.78, 12.6, m.timber)
  b.box(0, 6, 0, 18.07, 0.41, 13.41, m.slate)
  b.box(0, 6.32, 0, 18.23, 0.31, 13.58, m.snow)
  windows(0, 3.91, 6.32, 7, 2.34, 2.18, 2.92)
  for (const k of [-1, 1]) b.group(k * 8.57, 0, 0, k * Math.PI / 2, () => {
    windows(0, 4.07, 0, 5, 2.31, 1.94, 2.26)
    b.box(0, 2.81, 0.21, 12.39, 0.2, 0.44, m.larch)
    for (const z of [-4.94, -1.72, 1.72, 4.94]) b.box(z, 0.98, 0.01, 1.28, 0.65, 0.13, m.glass)
  })
  board(3.43, 6.25, 6.91, 5.79)
  b.group(0, 0, 7.03, 0, () => {
    roof(3.16, 1.63, 4.88, 0.96, m.beam, 0.2)
    for (const k of [-1, 1]) b.box(k * 1.47, 3.58, 0.76, 0.21, 2.9, 0.21, m.beam)
  })
  b.box(0, 2.1, 9.16, 18.83, 0.31, 6.3, m.larch)
  for (const k of [-1, 1]) {
    rail(k * 5.8, 2.26, 12.22, 7, 4)
    for (const x of [3.15, 6.94]) {
      post(x * k, 12.1, 2.02, 0.23)
      table(k * x, 2.26, 9.38)
    }
  }
  for (const x of [-3.15, -6.94]) {
    b.cyl(x, 3.71, 9.38, 0.052, 2.9, m.iron, 0.052, null, 6)
    b.cyl(x, 5.03, 9.38, 1.94, 0.59, x < -5 ? m.gold : m.plaster, 0.06, null, 8)
  }
  for (const x of [1.71, 8.67]) b.box(x, 3.7, 11.41, 0.11, 3.1, 0.12, m.iron)
  b.box(5.18, 5.15, 11.41, 7.4, 0.18, 0.15, m.beam)
  for (let i = 0; i < 21; i++) b.box(1.61 + i * 0.36, 5.46, 9, 0.26, 0.11, 5.23, m.larch, 0, [0.09, 0, 0])
  skis(5.98, 1.93, 12.99)
}

export function relais({ b, base, board, rail, windows, table, skis, post }) {
  base(23.7, 14.37, 0.74, m.stone, 0, -0.75)
  b.box(0, 2.49, -0.75, 23.8, 3.61, 14.4, m.timber)
  b.box(0, 4.39, -0.75, 25.07, 0.4, 15.53, m.beam, 0, [0.054, 0, 0])
  b.box(0, 4.75, -0.75, 25.17, 0.34, 15.61, m.snow, 0, [0.054, 0, 0])
  windows(-6.34, 2.24, 6.47, 4, 2.59, 2.21, 2.13)
  windows(5.97, 2.24, 6.47, 4, 2.38, 2.12, 2.41)
  b.group(0, 0, -7.98, Math.PI, () => windows(0, 2.68, 0, 7, 3.15, 1.75, 1.18))
  for (const k of [-1, 1]) b.group(k * 11.91, 0, -0.75, k * Math.PI / 2, () => {
    windows(1.98, 2.73, 0, 3, 2.7, 2.32, 1.68)
    b.box(-4.51, 2.07, 0.04, 2.23, 3.68, 0.22, m.red)
    windows(-4.51, 3.14, 0.16, 1, 0, 1.81, 0.87)
    for (const x of [-6.4, -2.43, 3.24, 6.65]) b.box(x, 2.58, 0.21, 0.26, 3.6, 0.48, m.beam)
  })
  board(-4.81, 3.85, 7.14, 6.23)
  for (const x of [-11.6, -7.76, -1.32, 1.2, 11.49]) b.box(x, 2.25, 6.69, 0.25, 3.62, 0.52, m.beam)
  b.box(0, 1.94, 6.49, 1.73, 2.5, 0.21, m.red)

  // Glazed windbreak, open left terrace and the steps down to the snow.
  base(22.7, 5.53, 0.74, m.limestone, 0, 9.01)
  b.box(0, 0.78, 9.1, 23.7, 0.16, 5.69, m.timber)
  rail(-6.71, 0.86, 11.79, 10.05, 6)
  for (const x of [-9.16, -5.26, 3.36, 7.11, 10.18]) table(x, 0.86, 9.45)
  for (let i = 0; i < 5; i++) {
    b.box(2.69 + i * 2.03, 1.84, 11.81, 1.98, 1.57, 0.083, m.sky)
    b.box(1.69 + i * 2.03, 1.85, 11.81, 0.118, 2.06, 0.18, m.iron)
  }
  b.box(6.76, 2.8, 11.81, 10.24, 0.13, 0.2, m.iron)
  for (let i = 0; i < 9; i++) b.box(0, 0.72 - i * 0.26, 12 + i * 0.32, 2.92, 0.3, 0.36, m.timber)
  for (const k of [-1, 1]) {
    b.rod([k * 1.47, 1.79, 11.65], [k * 1.47, -0.49, 14.63], 0.082, m.timber)
    b.box(k * 1.47, -0.97, 14.63, 0.15, 1.21, 0.15, m.beam)
  }
  skis(-5.4, -1.03, 12.62)
  post(9.42, 12.71, 5.29, 0.076, m.iron)
  profile(b, [[9.45, 1.37], [10.26, 2.08], [10.51, 4.52], [10.25, 5.1], [9.45, 5.32]], 12.75, 0.07, m.gold)
}

export function refuge({ b, base, roof, board, rail, table, windows, post }) {
  // Very steep bank behind the terrace. Keep a substantial exposed stone storey.
  base(23.2, 17.6, 7.63)
  b.box(0, 8.66, 0, 23.2, 2.16, 17.6, m.shingle)
  roof(23.2, 17.6, 9.74, 7.55, m.beam, 1.04)
  b.box(-1.51, 10.18, 8.83, 6.92, 5.19, 0.15, m.plaster)
  windows(-1.46, 9.13, 8.95, 3, 2.17, 1.25, 1.82)
  windows(-1.52, 12.01, 8.95, 2, 2.48, 1.45, 1.64)
  windows(0, 15.13, 8.86, 2, 1.29, 0.81, 0.8)
  windows(5.59, 9.05, 8.83, 2, 2.96, 2.04, 1.84)
  windows(1.53, 6.15, 8.9, 5, 3.06, 2.61, 2.43)
  b.group(0, 0, -8.81, Math.PI, () => {
    windows(0, 6.41, 0, 4, 3.7, 1.7, 1.51)
    windows(0, 9.18, 0, 6, 3.21, 1.42, 1.46)
    windows(0, 12.08, 0, 3, 2.72, 1.26, 1.52)
    b.box(0, 0.32, 0, 3.46, 5.32, 0.32, m.shingle)
    rail(0, 5.2, 1.15, 19.57, 12)
    b.box(0, 5.1, 0.5, 20.09, 0.28, 1.67, m.beam)
  })
  for (const k of [-1, 1]) b.group(k * 11.61, 0, 0, k * Math.PI / 2, () => {
    windows(0, 5.78, 0, 4, 4.17, 1.68, 2.44)
    windows(0, 8.56, 0, 4, 4.17, 1.38, 1.36)
  })
  profile(b, [[-10.67, 4.51], [-7.45, 4.51], [-7.45, 6.13], [-7.79, 6.8],
    [-8.44, 7.24], [-9.59, 7.24], [-10.36, 6.8], [-10.67, 6.13]], 8.94, 0.21, m.bark)
  for (let i = 0; i < 13; i++) b.box(-10.52 + i * 0.25, 7.51, 9.14, 0.251, 0.11, 0.91,
    i % 2 ? m.red : m.plaster, 0, [0.26, 0, 0])
  for (const x of [-6.31, 6.72]) {
    b.box(x, 6.54, 9.39, 0.91, 3.53, 1.27, m.limestone)
    for (const s of [-1, 1]) b.rod([x, 6.27, 9.6], [x + 1.14 * s, 7.88, 10.01], 0.16, m.beam, 0.16, 4)
  }
  b.box(-5.64, 13.36, 3.4, 1.06, 6.77, 1.14, m.stone)
  b.box(-5.64, 16.77, 3.4, 1.27, 0.31, 1.36, m.slate)
  for (const [x, y, w] of [[1.87, 7.75, 15.53], [-1.27, 10.88, 6.7]]) {
    b.box(x, y, 9.71, w, 0.28, 1.91, m.beam)
    rail(x, y + 0.08, 10.59, w, Math.ceil(w / 1.01))
  }
  board(0, 13.61, 9.05, 4.81)
  for (const x of [-8.35, -3.09, 2.15, 7.17]) {
    post(x, 15.89, 4.19, 0.35)
    table(x, 4.52, 12.96)
  }
  b.box(-0.02, 4.34, 12.74, 21.67, 0.38, 8.17, m.timber)
  for (const x of [-10.31, 9.78]) {
    b.box(x, 6.02, 9.89, 0.39, 3.03, 0.34, m.beam)
    b.rod([x, 6, 9.89], [x, 8.24, 7.4], 0.18, m.beam, 0.18, 4)
  }
  rail(1.32, 4.52, 16.61, 18.64, 14)
  b.box(1.32, 4.99, 16.61, 18.83, 0.94, 0.11, m.sky)
  b.box(1.34, 5.59, 16.58, 18.87, 0.17, 0.25, m.snow)
  for (const k of [-1, 1]) b.group(k * 10.65, 0, 12.9, k * Math.PI / 2, () => rail(0, 4.52, 0, 7.5, 6))
}

// South end of the arrival building outside the station rectangle.
export function concourse({ b, base, windows, board, rail }) {
  base(15.53, 11.87, 4.59, m.limestone)
  b.box(0, 6.02, 0, 15.88, 3.14, 12.07, m.shingle)
  b.box(0, 7.68, 0, 17.34, 0.4, 13.46, m.slate)
  b.box(0, 8.02, 0, 17.46, 0.3, 13.57, m.snow)
  windows(0, 5.98, 6.04, 6, 2.39, 2.12, 2.09, m.iron)
  windows(0, 2.8, 5.96, 4, 3.18, 2.74, 2.65, m.stone)
  for (const k of [-1, 1]) {
    b.group(k * 7.94, 0, 0, k * Math.PI / 2, () => windows(0, 6, 0, 4, 2.68, 2.37, 2.1, m.iron))
  }
  b.box(0, 4.25, 6.53, 15.75, 0.33, 1.65, m.iron)
  rail(0, 4.33, 7.33, 15.56, 10, m.metal)
  board(-1.27, 5.72, 7.51, 6.32)
}

export function mast({ b, base }) {
  base(4.6, 4.1, 2.25, m.limestone)
  b.box(0, 2.39, 0, 4.85, 0.31, 4.45, m.snow)
  for (let i = 0; i < 3; i++) b.group(0, 0, 0, i * Math.PI * 2 / 3, () => {
    b.rod([0, 2.39, 1.03], [0, 18.4, 0.42], 0.084, m.iron, 0.056, 5)
    for (let j = 0; j < 8; j++) {
      const r = 1.03 - j * 0.076, y = 2.39 + 2 * j
      b.rod([0, y, r], [0.866 * (r - 0.076), y + 2, -0.5 * (r - 0.076)], 0.039, m.metal, 0.039, 4)
    }
    b.box(0, 18.55, 0.53, 0.32, 2.41, 0.19, m.plaster)
    b.cyl(0, 13.61 + i * 1.39, 0.83, 0.52, 0.37, m.plaster, 0.62, [Math.PI / 2, 0, 0], 10)
  })
}

export function camp({ b, post, board, ground }) {
  for (const x of [-2.28, 2.28]) {
    post(x, 2.1, 4.07, 0.24, m.larch)
    b.rod([x, ground(x, 1.08), 1.08], [x, 1.94, 2.1], 0.074, m.timber)
  }
  b.box(0, 3.83, 2.1, 5.19, 0.17, 0.56, m.larch)
  b.box(0, 3.96, 2.1, 5.32, 0.15, 0.58, m.snow)
  board(0, 3.24, 2.23, 3.99)
  // Timber crawl-through triangles and the balance logs survive the seasonal snow.
  for (const x of [-1.4, -3.5]) for (const k of [-1, 1]) {
    b.box(x + k * 0.44, ground(x, -1.63) + 0.57, -1.63, 0.16, 1.82, 2.1, m.larch, 0, [0, 0, k * 0.51])
  }
  for (let i = 0; i < 6; i++) {
    const x = 0.62 + 0.69 * i
    post(x, -1.5, 1.14 + i * 0.19, 0.22, m.larch)
  }
  b.box(2.42, 0.64, -1.52, 3.86, 0.18, 0.33, m.timber)
}

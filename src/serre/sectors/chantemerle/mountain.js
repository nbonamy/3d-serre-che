import { m, profile } from './alpine.js'

export function pass({ b, board, post }) {
  for (const x of [-1.46, 1.46]) post(x, 0, 2.58, 0.18)
  b.box(0, 2.67, 0, 4.12, 0.19, 0.52, m.snow)
  board(0, 2, 0.15, 3.81)
}

export function crosses({ b, ground }) {
  for (const k of [-1, 0, 1]) {
    const x = k * 2.35, y = ground(x, 0)
    const h = k ? 2.57 : 3.22
    b.box(x, y, 0, 0.89, 0.93, 0.82, m.stone)
    b.box(x, y + 0.46, 0, 0.95, 0.16, 0.9, m.snow)
    b.box(x, y + h / 2, 0, 0.2, h, 0.19, m.beam)
    b.box(x, y + h * 0.74, 0, h * 0.47, 0.19, 0.21, m.beam)
  }
}

// A folded, fan-winged bird beside the summit photo board. Each feather is
// independent, leaving sky between the tips even in a distant silhouette.
export function eagle({ b, post, board }) {
  const patina = [0.254, 0.124, 0.067, 8]
  for (const x of [-4.47, -1.6, 1.95, 5.34]) post(x, 0, 1.77, 0.17, patina)
  b.box(0, 0.53, 0, 11.55, 0.32, 0.25, patina)
  b.box(1.95, 2.21, 0, 7.72, 0.12, 0.26, patina)
  board(1.96, 1.44, 0.04, 6.78)
  b.group(-3.85, 0.19, 0.14, 0, () => {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const x = 1.98 - 0.19 * i, y = 1.72 + 0.405 * i
        profile(b, [[0, 0.61 + i * 0.11], [side * (x - 0.34), y - 0.59],
          [side * x, y], [side * (x - 0.38), y - 0.21], [0, 1.75]], 0.023 * i, 0.14, patina)
      }
    }
    profile(b, [[-0.6, 0.17], [-0.29, 0.85], [-0.21, 2.64], [0.21, 2.78],
      [0.63, 2.47], [0.17, 2.41], [0.3, 0.83], [0.56, 0.17]], 0.16, 0.26, patina)
  })
}

// The vertical board cladding and twin rows of small windows on the eastern
// flank of the summit building. Keep the shared terminal and its throat clear.
export function gallery({ b, base, windows, roof }) {
  base(8.11, 6.31, 4.23, m.limestone)
  b.box(0, 7.18, 0, 9.02, 6.28, 7.38, m.shingle)
  roof(9, 7.38, 10.32, 1.74, m.shingle, 0.43)
  windows(0, 5.81, 3.74, 3, 2.69, 1.05, 0.87)
  windows(0, 8.56, 3.74, 3, 2.69, 1.05, 0.87)
  for (let i = -10; i <= 10; i++) {
    const top = 12 - Math.abs(i) * 0.168
    for (const k of [-1, 1]) b.box(i * 0.43, (top + 4.05) / 2, k * 3.7, 0.046, top - 4.05, 0.052, m.beam)
  }
  b.group(0, 0, -3.74, Math.PI, () => {
    windows(0, 6.43, 0, 4, 1.48, 0.97, 1.86)
    b.box(0, 4.59, 0.34, 8.67, 0.29, 1.18, m.beam)
    b.box(0, 4.81, 0.34, 8.79, 0.19, 1.23, m.snow)
    b.box(0, 0.79, 0.08, 3.1, 6.42, 0.59, m.stone)
    windows(0, 1.48, 0.4, 2, 1.29, 0.64, 1.17)
  })
  for (const k of [-1, 1]) b.group(k * 4.54, 0, 0, k * Math.PI / 2, () => windows(1.13, 6.73, 0, 2, 1.57, 0.76, 1.66))
}

export function zipTower({ b, ground, post, board, rail }) {
  const y = 6.12
  for (const k of [-1, 1]) {
    const x = k * 2.93
    for (const z of [-2.57, 2.57]) {
      post(x, z, y + 3.67, 0.21, m.metal)
      b.rod([x, ground(x, z), z], [x, y - 0.12, -z], 0.089, m.iron, 0.089, 5)
    }
    b.box(0, y + 3.64, k * 2.57, 6.17, 0.24, 0.23, m.metal)
    b.box(x, y + 3.64, 0, 0.23, 0.24, 5.28, m.metal)
    b.group(x, y, 0, k * Math.PI / 2, () => rail(0, 0, 0, 5.18, 3, m.timber))
    b.box(x, y + 0.44, 0, 0.09, 0.64, 5.2, m.larch)
    b.rod([x, ground(x, 2.57), 2.57], [-x, y - 0.12, 2.57], 0.091, m.iron)
  }
  b.box(0, y - 0.19, 0, 6.27, 0.37, 5.72, m.iron)
  b.box(0, y + 0.03, 0, 6.2, 0.08, 5.65, m.timber)
  b.box(0, y + 3.47, 0, 0.32, 0.31, 6.34, m.iron)
  // Two flights and a mid landing, with the entrance on the uphill side.
  for (const k of [-1, 1]) {
    const z = -0.5 - k * 0.79
    for (let i = 0; i < 10; i++) {
      const h = y - 2.03 + k * (0.105 + i * 0.198)
      b.box(1.69 - i * 0.366, h, z, 0.39, 0.13, 1.39, m.metal)
    }
    for (const side of [-1, 1]) {
      const edge = z + side * 0.68
      b.rod([1.85, y - 2.12, edge], [-1.84, y - 2.12 + k * 2, edge], 0.073, m.iron)
      b.rod([1.85, y - 1.06, edge], [-1.84, y - 1.06 + k * 2, edge], 0.081, m.timber)
      for (const i of [0, 0.5, 1]) b.box(1.85 - i * 3.69, y - 1.6 + k * 2 * i, edge, 0.084, 1.11, 0.09, m.iron)
    }
  }
  b.box(2.41, y - 2.1, -0.51, 1.18, 0.22, 3, m.iron)
  b.box(-2.39, y - 4.1, 0.29, 1.19, 0.21, 1.6, m.iron)
  post(-2.57, 0.35, y - 4.12, 0.17, m.metal)
  b.group(0, 0, -2.72, Math.PI, () => board(0, y + 0.54, 0, 4.22))
}

// One static line between the two platforms, in the tile beneath midspan
// so it remains visible from both ends. No skier boarding or lift machinery.
export function zipCable({ b, ground }, { span }) {
  const start = ground(0, -span / 2) + 9.56
  const end = ground(0, span / 2) + 7.59
  const point = t => [0, start + t * (end - start) - 4 * 21 * t * (1 - t),
    2.57 - span / 2 + t * (span - 2.57 - 2.65)]
  for (let i = 0; i < 32; i++) b.rod(point(i / 32), point((i + 1) / 32), 0.041, m.iron, 0.041, 4)
}

export function zipLanding({ b, base, rail }) {
  base(5.83, 7.25, 1.08)
  b.box(0, 1.18, 0, 6.15, 0.28, 7.44, m.iron)
  for (const k of [-1, 1]) {
    b.box(k * 2.83, 4.49, 2.65, 0.33, 6.64, 0.39, m.plaster)
    b.box(k * 2.83, 2.53, 1.68, 0.2, 3.35, 0.21, m.metal, 0, [0.6, 0, 0])
    b.group(k * 2.96, 1.32, 0, k * Math.PI / 2, () => rail(0, 0, 0, 7.4, 4, m.larch))
  }
  b.box(0, 7.82, 2.65, 6.23, 0.39, 0.41, m.plaster)
  b.box(0, 7.59, 2.65, 1.76, 0.42, 0.8, m.iron)
  b.box(0, 1.39, 0, 4.46, 0.16, 6.79, m.slate)
  for (const x of [-3.04, -2.59]) b.box(x, 4.49, 2.99, 0.06, 6.66, 0.063, m.metal)
  for (let i = 0; i < 16; i++) b.box(-2.82, 1.76 + 0.36 * i, 3, 0.52, 0.048, 0.051, m.metal)
}

export function grandAlpe({ b, base, roof, windows, rail, post }) {
  base(26.65, 16.35, 3.83)
  b.box(0, 5.38, 0, 26.71, 3.18, 16.48, m.shingle)
  b.group(0, 0, 0, Math.PI / 2, () => roof(16.48, 26.71, 6.97, 3.76, m.shingle, 0.96))
  windows(1.9, 5.25, 8.28, 8, 2.61, 2.34, 1.98)
  for (const k of [-1, 1]) b.group(k * 13.41, 0, 0, k * Math.PI / 2, () => windows(0, 5.38, 0, 4, 3.3, 2.22, 1.69))
  b.box(-10.62, 5.46, 8.56, 3.87, 3.08, 1.74, m.beam)
  b.box(-10.72, 5.31, 9.47, 1.97, 2.84, 0.09, m.glass)
  b.box(0, 3.82, 10.61, 26.83, 0.33, 5.79, m.timber)
  rail(2.59, 3.98, 13.38, 21.52, 16, m.shingle)
  b.box(2.59, 5.04, 13.38, 21.68, 0.16, 0.29, m.snow)
  for (const x of [-6.74, -1.82, 3.2, 8.2, 13]) post(x, 13.12, 3.76, 0.27)
  windows(6.5, 2.05, 8.22, 3, 3.32, 2.33, 1.46, m.shingle)
  b.box(7.5, 9.79, 2.12, 1.04, 3.11, 1.1, m.stone)
}

export function belvedere({ b, ground, post, rail, board }) {
  const y = 3.81
  // Clipped corners, a wind screen and high piles on the downhill side.
  for (let i = -11; i <= 11; i++) {
    const length = 10.68 - Math.max(0, Math.abs(i) - 8) * 1.68
    b.box(i, y - 0.19, 0, 0.99, 0.38, length, i % 2 ? m.timber : m.larch)
  }
  for (const x of [-8, -4, 0, 4, 8]) {
    for (const z of [-4.83, 0, 4.83]) post(x, z, y - 0.29, 0.26, m.beam)
    if (x < 8) b.rod([x, ground(x, -4.83), -4.83], [x + 4, y - 0.32, -4.83], 0.13, m.timber, 0.13, 4)
  }
  rail(0, y, -5.23, 16.13, 9)
  b.box(0, y + 1.01, -5.22, 16, 0.2, 0.26, m.snow)
  for (const k of [-1, 1]) {
    b.group(k * 10.89, y, 0, k * Math.PI / 2, () => {
      for (let i = -1; i <= 1; i++) b.box(i * 2.7, 1.1, 0, 0.16, 2.25, 0.19, m.timber)
      b.box(0, 1.18, 0, 5.41, 1.87, 0.07, m.plaster)
    })
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * 1.78
    b.box(x, y + 0.4, -3.48, 0.89, 0.11, 1.08, m.larch)
    b.box(x, y + 0.91, -2.81, 0.89, 1.39, 0.14, m.larch, 0, [0.37, 0, 0])
    for (const k of [-1, 1]) b.box(x, y + 0.24, -3.48, 0.11, 0.86, 0.13, m.beam, 0, [k * 0.97, 0, 0])
  }
  // Polygon picnic tables with seats around all six sides.
  for (const x of [-7.34, -2.5, 2.5, 7.34]) {
    b.cyl(x, y + 0.77, 0.87, 1.1, 0.125, m.larch, 1.1, null, 6)
    b.cyl(x, y + 0.4, 0.87, 0.32, 0.81, m.beam, 0.27, null, 6)
    for (let i = 0; i < 6; i++) b.group(x, y, 0.87, (i + 0.5) * Math.PI / 3, () => {
      b.box(0, 0.44, 1.37, 1.31, 0.1, 0.36, m.timber)
      b.box(0, 0.25, 1.37, 0.29, 0.5, 0.23, m.beam)
    })
  }
  for (const x of [-1.68, 1.68]) post(x, 5.36, y + 1.59, 0.18)
  board(0, y + 1.29, 5.48, 4.42)
}

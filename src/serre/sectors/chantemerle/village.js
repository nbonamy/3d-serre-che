import { m, profile } from './alpine.js'

// The west wing steps down towards the Guisane. On the right the glazed
// arch and curved timber shell stand out from the last pitch of Luc Alphand.
export function arcade({ b, base, windows, lit, board, rail, table }) {
  base(33, 54, 9.3, m.cream, -4, -7)
  b.box(-4, 9.49, -7, 33.6, 0.39, 54.5, m.snow)
  base(16.8, 34, 8.6, m.plaster, -12.4, 15.6)
  b.box(-12.4, 8.76, 15.6, 17.2, 0.33, 34.6, m.snow)
  for (let i = 0; i < 3; i++) {
    windows(-12.3, 5.81 - 3.48 * i, 32.65, 4, 3.49, 1.53, 2.03, m.stone)
    b.box(-12.35, 4.55 - 3.48 * i, 33.2, 16.65, 0.27, 1.3, m.limestone)
  }
  b.group(-4, 0, 26.36, Math.PI / 2, () => {
    windows(0, 0.54, 0, 4, 2.51, 1.85, 2.84, m.stone)
    rail(0, 2.7, 0.98, 11.78, 6, m.iron)
    b.box(0, 2.52, 0.48, 12.21, 0.35, 1.39, m.cream)
  })
  b.box(0.7, 3.43, 20.16, 10.1, 11.83, 0.41, m.glass)
  for (let x = -4; x < 5; x += 1.42) b.box(x, 3.47, 20.43, 0.12, 12.26, 0.2, m.iron)
  for (const y of [0.6, 4.1, 7.64]) b.box(0.64, y, 20.45, 10.34, 0.14, 0.17, m.metal)

  const shell = [[5, -3.4], [27, -3.4], [27, 4.75]]
  for (let i = 1; i <= 12; i++) {
    const t = i * Math.PI / 24
    shell.push([15.3 + 11.7 * Math.cos(t), 4.75 + 7.42 * Math.sin(t)])
  }
  shell.push([5, 13.35])
  profile(b, shell, 22.2, 31, m.shingle)
  profile(b, shell, 22.45, 0.4, m.cream)
  for (let i = 2; i < shell.length - 1; i++) {
    const [x, y] = shell[i], [u, v] = shell[i + 1]
    b.box((x + u) / 2, (y + v) / 2 + 0.084, 6.7, Math.hypot(u - x, v - y) + 0.08,
      0.25, 30.98, i < 9 ? m.timber : m.snow, 0, [0, 0, -Math.atan2(v - y, x - u)])
  }
  // From Blétonet the longitudinal timber ribs and shop gallery are
  // visible in profile before the front of the arch comes into view.
  b.group(27, 0, 6.68, Math.PI / 2, () => {
    windows(0, 1.95, 0, 9, 3.25, 2.86, 2.41, m.iron)
    b.box(0, 0.41, 0.76, 30.82, 0.42, 1.79, m.limestone)
    rail(0, 0.65, 1.57, 30.78, 14, m.iron)
    for (let i = 0; i < 5; i++) b.box(0, 3.48 + i * 0.31, 0.12, 30.92, 0.18, 0.25, m.timber)
    for (let i = -4; i <= 4; i++) b.box(i * 3.53, 0.53, 0.45, 0.21, 7.72, 0.31, m.shingle)
  })
  const arch = []
  for (let i = 0; i <= 20; i++) {
    const t = Math.PI * i / 20
    arch.push([16.6 + 5.69 * Math.cos(t), 5 + 5.17 * Math.sin(t)])
  }
  profile(b, arch, 22.56, 0.2, m.glass)
  for (let i = -4; i <= 4; i++) {
    const h = 5.17 * Math.sqrt(1 - (i * 1.27 / 5.69) ** 2)
    b.box(16.6 + i * 1.27, 5 + h / 2, 22.64, 0.126, h, 0.16, m.beam)
  }
  b.box(16.6, 7.08, 22.64, 10.33, 0.15, 0.14, m.beam)
  b.box(16.6, 5, 22.63, 11.43, 0.15, 0.23, m.bark)
  b.cyl(4.5, 3.5, 22.19, 2.36, 14.3, m.cream, 2.36, null, 16)
  b.cyl(4.5, 10.77, 22.19, 2.41, 0.28, m.snow, 2.41, null, 16)
  for (const k of [7.6, 8.39]) {
    for (const y of [1.32, 8.94]) b.box(k, y, 22.53, 0.38, 6.12, 0.14, m.iron)
  }
  windows(16.6, 3.16, 22.47, 5, 2.23, 2.04, 1.9)
  b.box(22.8, 0.76, 23.17, 7.12, 0.35, 2.34, m.cream)
  rail(22.8, 0.93, 24.27, 7.1, 4, m.iron)
  board(22.8, 1.92, 24.5, 6.48)

  // Striped awning at snow level, below the cinema window.
  b.box(14.55, -0.75, 22.57, 11.2, 3.1, 0.17, lit)
  for (let i = 0; i < 23; i++) {
    b.box(8.92 + i * 0.51, 0.72, 24.47, 0.513, 0.15, 4.54, i % 2 ? m.red : m.plaster, 0, [0.32, 0, 0])
  }
  for (const x of [9.07, 14.58, 20.15]) b.box(x, -1.29, 26.4, 0.16, 2.92, 0.16, m.iron)
  for (const x of [11.6, 17.5]) table(x, -2.59, 24.96)
}

// The preserved wooden house beside the gondola. The open lift throat,
// cables, machinery and boarding signs are all rendered by the shared lift.
export function telepherique({ b, base, windows, board, lit, roof }) {
  base(13.2, 16, 4.54, m.plaster)
  b.box(0, 5.93, -0.88, 12.7, 2.85, 14.2, m.timber)
  b.group(0, 0, -0.88, 0, () => {
    roof(12.7, 14.2, 7.32, 5.46, m.shingle, 1.08)
    for (const k of [-1, 1]) {
      for (let i = 1; i < 8; i++) {
        const off = i * 0.91
        b.box(k * off, 12.82 - off * 0.86, 0, 0.14, 0.19, 16.53, m.bark)
      }
      b.group(k * 6.37, 0, 0, k * Math.PI / 2, () => windows(0, 5.82, 0, 6, 2.13, 1.6, 1.38))
    }
  })
  profile(b, [[-5.3, 7.08], [5.3, 7.08], [0, 11.64]], 6.34, 0.26, m.glass)
  for (let i = -4; i <= 4; i++) {
    const height = 4.55 - 0.86 * Math.abs(i * 1.07)
    b.box(i * 1.07, 7.08 + height / 2, 6.42, 0.11, height, 0.16, m.beam)
  }
  b.box(0, 5.86, 6.29, 11.3, 1.87, 0.21, lit)
  for (let i = -4; i <= 4; i++) b.box(i * 1.37, 5.83, 6.43, 0.14, 2.1, 0.21, m.beam)
  b.box(0, 4.62, 7.21, 13.44, 0.23, 2.32, m.snow)
  for (const k of [-1, 1]) {
    b.group(k * 6.62, 0, 0, k * Math.PI / 2, () => windows(0, 2.4, 0, 4, 3.46, 1.82, 1.57, m.shingle))
    for (const z of [-5, -1, 3, 6]) b.rod([k * 6.4, 5.24, z], [k * 7.38, 6.54, z], 0.124, m.beam, 0.124, 4)
  }
  for (const i of [-1, 1]) {
    windows(i * 4.36, 0.99, 8.01, 2, 1.57, 1.24, 1.73, m.stone)
    b.box(i * 1.07, 0.47, 8.02, 2, 3.35, 0.25, m.glass)
    b.box(i * 1.91, 0.48, 8.22, 0.18, 3.37, 0.21, m.beam)
  }
  board(0, 3.32, 8.15, 6.89)
}

// Low shop row between the place du Téléphérique and the restaurant.
export function shops({ b, base, windows, roof, rail, post, ground, skis }) {
  base(10.3, 21.3, 3.26, m.cream)
  b.box(0, 5.82, 0, 10.36, 5.21, 21.3, m.timber)
  roof(10.4, 21.3, 8.42, 2.61, m.timber)
  windows(0, 0.74, 10.67, 3, 3.15, 2.86, 2.71, m.iron)
  windows(0, 4.97, 10.67, 3, 3.15, 2.09, 2.26)
  windows(0, 7.69, 10.67, 2, 3.41, 1.52, 1.63)
  for (const y of [3.36, 6.54]) {
    b.box(0, y, 11.38, 10.51, 0.28, 1.54, m.beam)
    rail(0, y + 0.09, 12.08, 10.5, 6)
  }
  for (const k of [-1, 1]) {
    b.group(k * 5.22, 0, 0, k * Math.PI / 2, () => {
      windows(0, 4.96, 0, 5, 4.13, 1.61, 2.02)
      windows(0, 7.42, 0, 5, 4.13, 1.61, 1.23)
    })
    b.box(k * 4.97, 1.27, 11.58, 0.33, 4.21, 0.33, m.timber)
    b.box(k * 2.52, 2.64, 11.5, 4.96, 0.23, 1.96, k > 0 ? m.red : m.plaster, 0, [0.26, 0, 0])
    const x = k * 5.67, y = ground(x, 14.19)
    post(x, 14.19, y + 4.78, 0.086, m.iron)
    profile(b, [[x, y + 0.87], [x + 0.75, y + 1.11], [x + 0.83, y + 4.14],
      [x + 0.57, y + 4.66], [x, y + 4.81]], 14.22, 0.076, m.red)
  }
  skis(-2.33, ground(-2.33, 14.14), 14.14)
}

export function hotel({ b, base, windows, rail, board }) {
  base(44, 20, 2.77)
  b.box(0, 8.21, 0, 44.12, 10.9, 20.3, m.timber)
  b.box(0, 13.66, 0, 47.6, 0.54, 24.65, m.beam)
  b.box(0, 14.04, 0, 47.8, 0.26, 24.87, m.snow)
  for (let i = 0; i < 4; i++) {
    windows(0, 1.38 + 3.14 * i, 10.14, 12, 3.53, 1.62, 1.94, m.larch)
    if (i > 0) {
      b.box(0, i * 3.14, 10.88, 44.2, 0.24, 1.7, m.beam)
      rail(0, i * 3.14, 11.66, 44, 12)
    }
  }
  for (let i = -6; i <= 6; i++) {
    const x = i * 3.53
    b.box(x, 8.19, 11.79, 0.25, 10.97, 0.25, m.beam)
    b.rod([x, 11.39, 10.27], [x, 13.5, 12.1], 0.13, m.beam, 0.13, 4)
  }
  for (const k of [-1, 1]) b.group(k * 22.09, 0, 0, k * Math.PI / 2, () => {
    for (let i = 0; i < 3; i++) windows(0, 4.48 + 3.14 * i, 0, 4, 4.36, 1.47, 1.81)
  })
  b.box(0, 2.91, 12.73, 12.27, 0.36, 5.51, m.larch)
  b.box(0, 3.19, 12.73, 12.35, 0.22, 5.6, m.snow)
  for (const k of [-1, 1]) b.box(k * 5.5, 1.23, 14.79, 0.31, 4.65, 0.31, m.beam)
  board(0, 5.1, 12.07, 8.72)
}

// The curved apartment row behind the square is a series of splayed bays.
export function apartments({ b, windows, rail }) {
  for (let i = -2; i <= 2; i++) {
    b.group(i * 10, 0, 0.61 * i * i, -i * 0.12, () => {
      b.box(0, 3.49, 0, 10.65, 14, 15, m.limestone)
      b.box(0, 10.59, 0, 11.57, 0.38, 16.2, m.snow)
      for (const y of [2.4, 5.51, 8.62]) {
        windows(0, y, 7.51, 2, 4.25, 3.3, 1.94, m.cream)
        b.box(0, y - 1.13, 8, 10.4, 0.31, 1.86, m.stone)
        rail(0, y - 1, 8.87, 10.4, 3, m.iron)
      }
    })
  }
}

export function brasserie({ b, base, windows, roof, rail, table, board, post, lit }) {
  base(13.8, 22.9, 2.02, m.cream)
  b.box(0, 6.16, 0, 13.78, 8.32, 22.86, m.timber)
  roof(13.8, 22.9, 10.32, 3.98)
  for (const y of [3.84, 7.15, 10.46]) {
    windows(0, y, 11.47, 3, 3.33, 2.52, 1.78)
    const w = y > 9 ? 9.1 : 13.86
    b.box(0, y - 1.19, 12.23, w, 0.27, 1.66, m.beam)
    rail(0, y - 1.08, 13, w, 7)
  }
  windows(0, 0.53, 11.49, 4, 2.87, 2.56, 2.04)
  for (const k of [-1, 1]) b.group(k * 6.94, 0, 0, k * Math.PI / 2, () => {
    for (const y of [3.84, 7.15]) windows(0, y, 0, 4, 4.96, 1.95, 1.61)
  })
  board(0, 2.22, 13.25, 5.27)
  base(13.4, 8.48, -0.81, m.stone, 0, 15.63)
  b.box(0, -0.71, 15.64, 13.6, 0.22, 8.72, m.timber)
  for (const x of [-4.6, -1.56, 1.56, 4.6]) {
    table(x, -0.6, 14.43)
    table(x, -0.6, 17.39)
  }
  rail(0, -0.6, 19.9, 13.5, 8)
  for (const z of [14.5, 19.72]) {
    for (const k of [-1, 1]) {
      post(k * 6.4, z, 3.21, 0.12)
      b.rod([k * 6.4, 3.2, z], [0, 2.67, z], 0.024, m.iron, 0.024, 4)
    }
    for (let i = -5; i <= 5; i++) b.cyl(i * 1.08, 2.58 + 0.09 * Math.abs(i), z,
      0.106, 0.22, lit === m.lamp ? m.lamp : m.plaster, 0.08, null, 6)
  }
}

// Narrow riverside chalet beyond the right-hand corner of the finish.
export function riverside({ b, base, roof, windows, rail }) {
  base(6.6, 11.1, 2.71, m.limestone)
  b.box(0, 4.54, 0, 6.62, 3.74, 11.12, m.timber)
  roof(6.62, 11.12, 6.37, 2.35, m.shingle, 0.87)
  windows(0, 1.47, 5.57, 2, 2.56, 1.28, 1.14, m.shingle)
  windows(0, 4.32, 5.57, 3, 1.98, 1.34, 1.71)
  windows(0, 6.76, 5.57, 2, 1.48, 0.77, 1.04)
  b.box(0, 2.73, 6.24, 6.77, 0.24, 1.64, m.beam)
  rail(0, 2.84, 6.98, 6.78, 8, m.larch)
  for (const k of [-1, 1]) {
    b.rod([k * 2.84, 1.35, 5.49], [k * 2.84, 2.67, 6.91], 0.13, m.beam, 0.13, 4)
    b.group(k * 3.34, 0, 0, k * Math.PI / 2, () => {
      windows(0, 4.23, 0, 3, 3.19, 1.64, 1.38)
      windows(0, 1.46, 0, 2, 4.57, 1.09, 1.31, m.stone)
    })
  }
  b.box(1.47, 7.79, -2.91, 0.62, 2.93, 0.62, m.stone)
  b.box(1.47, 9.26, -2.91, 0.87, 0.21, 0.89, m.snow)
}

export function church({ b, base, roof, windows }) {
  base(13.4, 27.1, 9.58, m.plaster)
  roof(13.4, 27.1, 9.58, 4.68, m.plaster)
  for (const k of [-1, 1]) {
    b.group(k * 6.74, 0, 0, k * Math.PI / 2, () => windows(0, 6.31, 0, 5, 4.85, 0.85, 3.31, m.stone))
  }
  b.box(0, 1.8, 13.59, 2.94, 4.52, 0.36, m.beam)
  b.group(-5.71, 0, -6.57, 0, () => {
    b.box(0, 8.58, 0, 4.58, 22.43, 4.58, m.limestone)
    for (let i = 0; i < 4; i++) b.group(0, 0, 0, i * Math.PI / 2, () => {
      for (const y of [14.32, 17.94]) for (const k of [-1, 1]) {
        b.box(k * 0.79, y, 2.31, 0.9, 2.03, 0.12, m.bark)
        b.cyl(k * 0.79, y + 1, 2.31, 0.45, 0.13, m.bark, 0.45, [Math.PI / 2, 0, 0], 10)
      }
    })
    for (const y of [12.42, 16.24, 19.88]) b.box(0, y, 0, 4.96, 0.29, 4.96, m.stone)
    b.cyl(0, 25.85, 0, 2.58, 11.95, m.stone, 0.12, null, 8)
    b.box(0, 32.56, 0, 0.12, 1.82, 0.12, m.iron)
    b.box(0, 32.85, 0, 0.99, 0.11, 0.11, m.iron)
  })
}

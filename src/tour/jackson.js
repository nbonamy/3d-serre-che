const dark = [0.024, 0.029, 0.036, 8]
const red = [0.77, 0.025, 0.013, 8]
const steel = [0.28, 0.32, 0.36, 9]
const snow = [0.96, 0.99, 1.07, 23]
const wood = [0.24, 0.17, 0.115, 8]
const glass = [0.035, 0.083, 0.12, 9]

export function tramStation(b, panel, h, night) {
  const windows = night ? [1.32, 0.75, 0.32, 29] : glass
  // The bullwheel and two separate berths sit inside a steel shed.
  b.box(0, -1.3, 0, 15.9, 3.8, 17.1, steel)
  b.box(0, h + 0.85, 0, 16.4, 2.2, 17.5, dark)
  b.box(0, h + 2.1, 0, 16.8, 0.51, 17.9, snow)
  b.cyl(0, h, -2, 5.2, 0.39, steel, 5.2, null, 20)
  b.box(0, h / 2, -8, 15.7, h, 1.1, steel)
  b.box(0, h * 0.54, -8.67, 15.88, 3.6, 0.24, windows)
  for (let i = -5; i <= 5; i++) b.box(i * 1.52, h * 0.54, -8.85, 0.13, h, 0.15, dark)
  b.box(0, h * 0.81, -8.93, 16.25, 2.52, 0.23, red)
  b.group(0, h * 0.81, -9.07, Math.PI, () => panel(b, 'Jackson Hole', 0, 0, 0, 9.5, 2.33))
  b.box(0, 1.53, 0, 5.56, 2, 17.1, dark)
  for (const k of [-1, 1]) {
    for (let j = -2; j <= 2; j++) {
      const z = j * 4
      b.box(k * 7.82, h / 2, z, 0.49, h, 0.41, steel)
      if (j < 2) b.rod([k * 7.8, 1, z], [k * 7.8, h - 1, z + 4], 0.13, steel, 0.13, 5)
    }
    b.box(k * 7.81, h * 0.23, 0, 0.43, h * 0.46, 16.19, dark)
    b.box(k * 7.69, h * 0.67, 0, 0.21, h * 0.4, 16.12, windows)
    for (let i = -3; i <= 3; i++) b.box(k * 7.92, h * 0.67, i * 2, 0.24, h * 0.4, 0.16, dark)
    b.box(k * 8.01, h * 0.42, 0, 0.25, 0.32, 16.25, red)
    b.group(k * 8.23, h * 0.31, 0, (k * Math.PI) / 2, () => {
      b.box(0, 0, 0, 6.94, 1.93, 0.36, dark)
      panel(b, 'Aerial Tram', 0, 0, 0.19, 6.6, 1.62)
    })
    b.box(k * 5.2, h - 0.37, 1, 0.46, 0.54, 16.72, steel)
    for (let i = 0; i < 11; i++) b.box(k * 2.7, 3.11, i * 1.5 - 7.5, 0.07, 1.21, 0.07, steel)
    b.box(k * 2.7, 3.7, 0, 0.09, 0.08, 15.2, steel)
  }
}

// Big Red has a tall black glasshouse over a vermilion skirt and hangs
// under a four-wheel carriage on the twin track ropes.
export function bigRed(b, panel) {
  b.box(0, -6.56, 0, 4.29, 3.31, 7.36, red)
  b.box(0, -6.12, 0, 4.39, 2.16, 7.45, glass)
  b.box(0, -4.87, 0, 4.45, 0.42, 7.62, dark)
  b.box(0, -8.25, 0, 4.18, 0.18, 7.2, dark)
  b.box(0, -0.08, 0, 0.8, 0.41, 4.68, steel)
  for (const k of [-1, 1]) {
    b.rod([0, -4.83, 0], [0, -0.13, k * 1.74], 0.17, steel, 0.12, 6)
    b.group(0, -7.68, k * 3.71, k === 1 ? 0 : Math.PI, () => panel(b, 'Jackson Hole', 0, 0, 0, 3.25, 0.78))
    b.box(0, -5.56, k * 3.78, 4.39, 0.068, 0.07, dark)
    for (let i = -2; i <= 2; i++) b.box(i * 1.06, -6.1, k * 3.75, 0.066, 2.21, 0.078, dark)
    for (let i = -4; i <= 4; i++) b.box(k * 2.21, -6.1, i * 0.91, 0.06, 2.27, 0.086, dark)
    for (const z of [-1.8, -1.25, 1.25, 1.8])
      b.cyl(0.4 * k, 0.11, z, 0.27, 0.15, dark, 0.27, [0, 0, Math.PI / 2], 8)
  }
}

export function jackson(b, c, panel, night) {
  const windows = night ? [1.25, 0.61, 0.21, 29] : glass
  // Corbet's Cabin, on the south side of the tram unloading area.
  b.group(-172, c.ground(-172, 115), -115, Math.PI + 0.36, () => {
    b.box(0, 0.84, 0, 22.72, 6.49, 9.95, wood)
    for (const k of [-1, 1]) {
      b.box(0, 4.26, 2.73 * k, 23.69, 0.55, 5.92, snow, 0, [0.18 * k, 0, 0])
      b.box(k * 10.83, 1.81, 5.02, 0.37, 4.33, 0.24, dark)
    }
    b.box(0, 3.43, 5.1, 22.85, 0.32, 0.6, dark)
    b.box(-6.34, 1.2, 5.08, 1.56, 2.86, 0.19, dark)
    for (let i = -2; i <= 3; i++) {
      const x = 1.6 + i * 2.65
      b.box(x, 1.57, 5, 2.5, 1.96, 0.21, dark)
      b.box(x, 1.57, 5.15, 2.28, 1.72, 0.13, windows)
    }
    b.box(0, 3.01, 5.27, 22.58, 1.28, 0.38, dark)
    panel(b, 'WAFFLES', 4.4, 3.01, 5.49, 4.81, 1.12)
    panel(b, 'Corbet’s Cabin', -5, 3.01, 5.49, 5.31, 1.14)
    b.box(-8.86, 5.16, 1.2, 0.62, 3.17, 0.54, steel)
    b.box(-8.86, 6.87, 1.2, 0.96, 0.29, 0.88, dark)
    for (let i = -3; i <= 3; i++)
      b.box(i * 0.27, 0.88, 5.57, 0.14, 2.12, 0.08, i % 2 ? red : dark, 0, [-0.28, 0, 0.05])
  })
  // Crossed marker poles at the entry, leaving the chute itself clear.
  for (const k of [-1, 1]) {
    const s = 238
    const { e, n, bearing } = c.world(c.centre(s) + k * (c.width(s) + 0.2), s)
    b.group(e, c.ground(e, n), -n, -bearing, () => {
      for (const d of [-1, 1]) {
        b.rod([-0.64 * d, -0.47, 0], [0.47 * d, 2.13, 0], 0.047, [1.25, 0.56, 0.01, 8], 0.047, 6)
        b.rod([0.31 * d, 1.76, 0], [0.47 * d, 2.13, 0], 0.054, dark, 0.054, 6)
      }
      if (k === 1) {
        b.box(0, 1.46, 0, 3.45, 0.88, 0.14, dark)
        panel(b, 'Corbet’s Couloir', 0, 1.46, 0.079, 3.4, 0.84)
      }
    })
  }
}

const steel = [0.41, 0.47, 0.58, 9]
const cable = [0.034, 0.044, 0.06, 8]
const snow = [0.93, 0.98, 1.09, 23]
const timber = [0.22, 0.105, 0.042, 8]
const stone = [0.65, 0.63, 0.64, 31]
const red = [0.76, 0.011, 0.027, 8]
const glass = [0.028, 0.083, 0.133, 9]
const light = [1.32, 0.62, 0.21, 29]

function cloudraker(b, c) {
  const {
    bridge: [[e, n], [u, v]],
    lookout: [x, y],
  } = c.terrain.landmarks
  const dx = u - e,
    dn = v - n
  const length = Math.hypot(dx, dn)
  const h0 = c.ground(e, n) + 1.2,
    h1 = c.ground(u, v) + 1.2
  function section(t, w, h) {
    return [e + t * dx + (w * dn) / length, h0 + (h1 - h0) * t + h, -n - t * dn + (w * dx) / length]
  }
  for (const k of [-1, 1]) {
    for (const t of [0, 1]) {
      b.rod(section(t, k * 1.13, -2.8), section(t, k * 1.13, 7.26), 0.23, steel, 0.17, 6)
      b.rod(section(t, k * 1.13, 7), section(t === 0 ? -0.04 : 1.04, k * 1.4, -1.6), 0.061, cable, 0.061, 4)
      b.rod(section(t, k * 1.13, 7.12), section(t, 0, 7.12), 0.19, steel, 0.19, 5)
    }
    for (let i = 0; i < 42; i++) {
      const a = i / 42,
        d = (i + 1) / 42
      const deck = (t, h) => section(t, k * 0.9, h - 7.5 * t * (1 - t))
      const top = (t) => section(t, k * 1.13, 7 - 29 * t * (1 - t))
      b.rod(top(a), top(d), 0.082, cable, 0.082, 5)
      b.rod(deck(a, 0), top(a), 0.035, steel, 0.035, 4)
      b.rod(deck(a, 1.3), deck(d, 1.3), 0.076, cable, 0.076, 4)
      b.rod(deck(a, 0), deck(d, 0), 0.13, steel, 0.13, 5)
      if (k === 1) {
        const [px, h, pz] = section((a + d) / 2, 0, -7.5 * a * (1 - a))
        b.box(px, h, pz, 1.87, 0.21, length / 42 + 0.08, snow, 0, [
          Math.atan((h1 - h0 + 15 * a - 7.5) / length),
          -Math.atan2(dx, dn),
          0,
        ])
      }
    }
  }
  const level = c.ground(x, y)
  b.group(x, level, -y, 0.4, () => {
    b.cyl(0, -2.03, 0, 1.9, 6.17, stone, 2.1, null, 9)
    b.cyl(0, 1.06, 0, 5.63, 0.66, steel, 5.63, null, 22)
    b.cyl(0, 1.44, 0, 5.58, 0.19, snow, 5.58, null, 22)
    for (let i = 0; i < 22; i++) {
      const point = (k, h) => [5.46 * Math.cos((k * Math.PI) / 11), h, 5.46 * Math.sin((k * Math.PI) / 11)]
      b.rod(point(i, 1.45), point(i, 2.68), 0.054, steel, 0.054, 4)
      b.rod(point(i, 2.68), point(i + 1, 2.68), 0.061, cable, 0.061, 4)
    }
  })
  b.rod(section(1, 0, 0), [x, level + 1.19, -y], 0.83, steel, 0.83, 6)
}

function hotel(b, night, w, floors) {
  const h = floors * 3.23
  b.box(0, h / 2 - 2, 0, w, h + 4, 17.1, [0.52, 0.392, 0.241, 8])
  b.box(0, 1, 0, w + 0.52, 3.8, 17.6, stone)
  for (const k of [-1, 1]) {
    const pitch = [k * 0.32, 0, 0]
    b.box(0, h + 1.53, k * 4.68, w + 1.25, 1.11, 9.96, cable, 0, pitch)
    b.box(0, h + 2.03, k * 4.68, w + 1.6, 0.59, 10.06, snow, 0, pitch)
    for (let a = 0; a < floors; a++) {
      const y = 1.77 + a * 3.23
      for (let x = -w / 2 + 2.6; x < w / 2 - 1; x += 4.68) {
        b.box(x, y, k * 8.81, 3.26, 1.89, 0.16, night && b.random() < 0.54 ? light : glass)
        b.box(x, y, k * 8.91, 0.132, 1.85, 0.13, timber)
        if (a > 0) {
          b.box(x, y - 1.11, k * 9.02, 3.97, 0.23, 1.67, timber)
          b.box(x, y - 0.43, k * 9.79, 3.92, 0.1, 0.095, cable)
        }
      }
      b.box(k * (w / 2 + 0.24), y, 0, 0.14, 1.69, 9.6, glass)
    }
  }
  for (let x = -w / 2 + 0.5; x < w / 2; x += 4.68) b.box(x, h * 0.48, 8.98, 0.52, h * 1.06, 0.78, timber)
}

export function whistler(b, c, panel, night) {
  const { summitMarker, lodge, hotel: legends, firstTracks } = c.terrain.landmarks
  const at = ([e, n], angle, fn) => b.group(e, c.ground(e, n), -n, angle, fn)
  cloudraker(b, c)
  // Stacked slabs on the summit ridge, above the first switchback.
  at(summitMarker, -0.5, () => {
    for (const k of [-1, 1]) {
      b.box(k * 0.53, 0.68, 0, 0.78, 1.75, 0.95, stone, 0, [0, 0.12 * k, 0.08 * k])
      b.box(k * 0.51, 1.51, 0, 0.98, 0.46, 0.91, stone)
    }
    b.box(0, 1.96, 0, 2.31, 0.54, 1.04, stone)
    b.box(0, 2.51, 0, 1.65, 0.7, 0.87, stone, 0, [0, 0.08, -0.08])
    b.box(0, 3.07, 0, 4.14, 0.56, 0.94, stone, 0, [0, -0.04, 0.023])
    b.box(0, 3.37, 0, 4.18, 0.12, 0.96, snow, 0, [0, -0.04, 0.023])
    b.box(-0.07, 3.96, 0, 1.1, 1.19, 0.88, stone, 0, [0, -0.09, 0.12])
    b.box(-0.17, 4.53, 0, 1.13, 0.14, 0.93, snow, 0, [0, -0.09, 0.12])
  })
  at(legends, 0.53, () => hotel(b, night, 55, 5))
  at(firstTracks, 1.53, () => hotel(b, night, 48, 6))
  at(lodge, 1.05, () => {
    b.box(0, 1.55, 0, 21, 6.9, 14.4, timber)
    b.box(0, 2.69, 6.97, 19, 3, 1.1, night ? light : glass)
    for (let i = -5; i <= 5; i++) b.box(i * 1.83, 2.47, 7.57, 0.22, 4, 0.28, timber)
    b.box(0, 5.15, 0, 24, 1.41, 16.9, cable)
    b.box(0, 6.11, 0, 24.3, 0.62, 17.05, snow)
    panel(b, 'DUSTY’S', 0, 4.92, 8.6, 6.26, 1.56)
    b.box(0, 0.248, 10.2, 21, 0.58, 5.4, timber)
    for (let i = -3; i <= 3; i++) {
      b.cyl(i * 2.85, 1.36, 10.45, 0.052, 2.31, steel, 0.052, null, 5)
      b.cyl(i * 2.85, 2.43, 10.45, 1.39, 0.69, red, 0.2, null, 8)
      b.cyl(i * 2.85, 1.32, 10.45, 0.76, 0.14, timber, 0.76, null, 8)
    }
  })
}

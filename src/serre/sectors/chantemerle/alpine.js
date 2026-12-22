import { ExtrudeGeometry, Shape, Vector2 } from 'three'

export const m = {
  stone: [0.34, 0.305, 0.27, 8], limestone: [0.58, 0.53, 0.45, 8],
  cream: [0.86, 0.74, 0.54, 8], plaster: [0.83, 0.785, 0.675, 8],
  larch: [0.51, 0.255, 0.095, 8], timber: [0.295, 0.127, 0.05, 8],
  beam: [0.124, 0.063, 0.035, 8], bark: [0.074, 0.039, 0.024, 8],
  shingle: [0.196, 0.148, 0.115, 8], slate: [0.074, 0.083, 0.093, 8],
  metal: [0.395, 0.437, 0.455, 9], iron: [0.074, 0.089, 0.096, 9],
  glass: [0.039, 0.083, 0.116, 9], sky: [0.18, 0.29, 0.36, 9],
  red: [0.685, 0.044, 0.026, 8], orange: [1.22, 0.141, 0.011, 8],
  blue: [0.025, 0.214, 0.355, 8], gold: [1, 0.625, 0.035, 8],
  snow: [0.94, 0.99, 1.07, 23], lamp: [1.5, 0.784, 0.25, 29],
}

// Front elevation in local x/y. Extrude towards the back of the building.
export function profile(b, outline, front, depth, material) {
  const shape = new Shape(outline.map(([x, y]) => new Vector2(x, y)))
  const mesh = new ExtrudeGeometry(shape, { depth, bevelEnabled: false })
  b.emit(mesh.translate(0, 0, front - depth), material)
}

export function fittings(b, panel, night, ground) {
  const lit = night ? m.lamp : m.glass
  const panes = [lit, m.sky, m.glass, lit, m.glass, m.sky, lit, m.glass, lit, m.sky, m.glass]
  function board(x, y, z, width) {
    b.box(x, y, z, width + 0.22, width / 4 + 0.19, 0.16, m.bark)
    panel(x, y, z + 0.092, width, width / 4)
  }
  // Foundations follow the lowest corner. Deck posts use the ground at each foot.
  function base(w, d, top, mat = m.stone, x = 0, z = 0) {
    const low = Math.min(...[-1, 1].flatMap(i => [-1, 1].map(j =>
      ground(x + i * w / 2, z + j * d / 2)))) - 0.8
    b.box(x, (top + low) / 2, z, w, top - low, d, mat)
  }
  function post(x, z, top, width, mat = m.beam) {
    const low = ground(x, z) - 0.4
    b.box(x, (low + top) / 2, z, width, top - low, width, mat)
  }
  function roof(w, d, eave, rise, wall = m.timber, over = 0.65) {
    const pitch = Math.atan(2 * rise / w)
    const run = w / 2 + over
    const centre = eave + rise - rise * run / w
    profile(b, [[-w / 2, eave], [w / 2, eave], [0, eave + rise]], d / 2, d, wall)
    for (const k of [-1, 1]) {
      const rot = [0, 0, -k * pitch]
      const length = run / Math.cos(pitch) + 0.13
      b.box(k * run / 2, centre, 0, length, 0.32, d + 2 * over, m.beam, 0, rot)
      b.box(k * run / 2, centre + 0.245, 0, length + 0.08, 0.23, d + 2 * over + 0.09, m.snow, 0, rot)
    }
  }
  function windows(x, y, z, count, pitch, w, h, frame = m.beam) {
    // Break up vertical bands of light without consuming the tile's random stream.
    const first = Math.abs(Math.round(x * 3 + y * 5 + z * 7))
    for (let i = 0; i < count; i++) {
      const u = x + (i - (count - 1) / 2) * pitch
      b.box(u, y, z, w + 0.21, h + 0.21, 0.16, frame)
      b.box(u, y, z + 0.086, w, h, 0.06, panes[(first + i) % panes.length])
      b.box(u, y, z + 0.14, 0.09, h + 0.1, 0.1, frame)
    }
  }
  function rail(x, y, z, w, cols, material = m.beam) {
    for (const dy of [0.39, 0.96]) b.box(x, y + dy, z, w, 0.135, 0.14, material)
    for (let i = 0; i <= cols; i++) b.box(x + w * (i / cols - 0.5), y + 0.51, z, 0.15, 1.07, 0.15, material)
  }
  function table(x, y, z) {
    b.box(x, y + 0.81, z, 2.08, 0.11, 0.84, m.larch)
    for (const k of [-1, 1]) {
      b.box(x, y + 0.43, z + k * 0.73, 2.1, 0.115, 0.34, m.timber)
      b.box(x + k * 0.7, y + 0.39, z, 0.14, 0.78, 0.64, m.beam)
      b.box(x + k * 0.7, y + 0.32, z, 0.14, 0.13, 1.71, m.beam)
    }
  }
  function skis(x, y, z) {
    for (const k of [-1, 1]) b.box(x + k * 1.9, y + 0.59, z, 0.14, 1.25, 0.15, m.timber)
    b.box(x, y + 1.1, z, 4.1, 0.17, 0.19, m.larch)
    for (const [i, colour] of [m.red, m.blue, m.iron, m.gold, m.plaster].entries()) {
      const u = x + (i - 2) * 0.66
      const roll = i % 2 ? 0.17 : -0.07
      for (const k of [-1, 1]) b.box(u + k * 0.089, y + 0.9, z + 0.17, 0.127, 1.87 - 0.067 * i, 0.064, colour, 0, [-0.08, 0, roll])
    }
  }
  return { b, ground, lit, board, base, post, roof, windows, rail, table, skis }
}

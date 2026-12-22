import { faces, fir, footing, glass, larch, lit, metal, plaster, sides, slate, snow, wall } from './architecture.js'

// From Bergers, the two small turbines stand on the skyline to the left.
// The sector builder is static, so show the rotors at different angles.
export function turbine(b, { phase }) {
  const y = 11.24
  b.box(0, -0.18, 0, 1.71, 0.79, 1.71, slate)
  b.cyl(0, 2.71, 0, 0.31, 5.37, metal, 0.27, null, 8)
  b.cyl(0, 8.29, 0, 0.24, 5.91, metal, 0.18, null, 8)
  b.cyl(0, 5.38, 0, 0.32, 0.19, slate, 0.32, null, 8)
  b.box(0, y, -0.05, 0.82, 0.68, 1.67, plaster)
  b.cyl(0, y, 0.91, 0.39, 0.62, snow, 0.16, [Math.PI / 2, 0, 0], 8)
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + phase
    const point = (r, w, z) => [Math.cos(a) * r - Math.sin(a) * w, y + Math.sin(a) * r + Math.cos(a) * w, z]
    const root = point(0.18, -0.17, 0.95), edge = point(0.71, 0.27, 0.91)
    const tip = point(3.77, -0.01, 1.1), back = point(3.77, -0.13, 1.12)
    const ridge = point(0.77, 0.03, 1.06)
    faces(b, snow, [[root, back, ridge], [back, tip, ridge], [ridge, tip, edge], [ridge, edge, root]])
    faces(b, metal, [[root, edge, tip, back]])
  }
}

export function col(b, site, panel, night, ground) {
  // Timber frame with a small original relief in place of map artwork.
  const teal = [0.016, 0.18, 0.29, 8]
  for (const x of [-1.52, 1.52]) {
    const h = ground(x, 0)
    wall(b, x, 0, 0.22, 0.21, h - 0.4, 3.09, larch)
    b.box(x, h + 0.03, 0, 0.45, 0.22, 0.41, metal)
  }
  b.box(0, 1.95, 0, 2.94, 2.14, 0.14, larch)
  b.box(0, 1.65, 0.08, 2.73, 1.29, 0.08, teal)
  b.box(-1.48, 1.89, 0, 0.39, 2.61, 0.29, larch)
  b.box(0, 3.08, 0, 3.65, 0.13, 0.46, snow)
  panel(0, 2.66, 0.12, 2.62, 0.655)
  faces(b, snow, [
    [[-1.23, 1.16, 0.14], [0.49, 1.16, 0.14], [-0.31, 2.21, 0.14]],
    [[-0.21, 1.16, 0.15], [1.32, 1.16, 0.15], [0.53, 1.87, 0.15]],
  ])
  const foot = ground(-0.2, -4.8)
  wall(b, -0.2, -4.8, 0.2, 0.2, foot - 0.4, foot + 4, larch)
  b.box(-0.22, foot + 3.95, -4.58, 0.22, 0.15, 0.57, metal)
  b.cyl(-0.22, foot + 3.73, -4.37, 0.16, 0.33, glass, 0.18, null, 6)

  // Slatted windbreak, opening towards the shared junction.
  let previous
  for (let i = 0; i <= 8; i++) {
    const x = 2.45 + 1.56 * i, z = -0.24 - 2.41 * i
    const y = ground(x, z)
    b.box(x, y + 0.67, z, 0.15, 2.31, 0.16, metal)
    if (previous) {
      const [a, h, c] = previous
      for (let j = 0.39; j < 1.8; j += 0.32) {
        b.rod([a, h + j, c], [x, y + j, z], 0.106, plaster, 0.106, 4)
      }
    }
    previous = [x, y, z]
  }
}

export function rocherHut(b, site, panel, night, ground) {
  const floor = footing(ground, 0, 0, 6.32, 4.36)
  wall(b, 0, 0, 6.32, 4.36, floor, 1, plaster)
  wall(b, 0, 0, 6.32, 4.36, 1, 3.85, fir)
  const pane = night ? lit : glass
  for (const k of sides) {
    b.box(k * 3.18, 2.44, 0, 0.11, 1.35, 3.42, pane)
    b.box(k * 3.26, 2.43, 0, 0.12, 1.5, 0.12, larch)
    b.box(k * 3.21, 1.72, 0, 0.34, 0.14, 3.72, larch)
  }
  b.box(0, 2.44, 2.23, 5.38, 1.35, 0.13, pane)
  for (const k of sides) b.box(k * 0.89, 2.43, 2.33, 0.16, 1.55, 0.15, larch)
  b.box(1.7, 1.53, -2.25, 1.46, 3.32, 0.18, larch)
  b.box(0, 3.88, 0, 6.93, 0.37, 5.19, metal, 0, [0.068, 0, 0])
  b.box(0, 4.15, 0, 7.01, 0.26, 5.28, snow, 0, [0.068, 0, 0])
}

import { BufferGeometry, Float32BufferAttribute } from 'three'

export const slate = [0.061, 0.068, 0.075, 8]
export const iron = [0.095, 0.11, 0.135, 9]
export const zinc = [0.4, 0.45, 0.49, 9]
export const stone = [0.39, 0.33, 0.28, 8]
export const lime = [0.74, 0.65, 0.5, 8]
export const beam = [0.116, 0.045, 0.019, 8]
export const fir = [0.247, 0.104, 0.039, 8]
export const larch = [0.47, 0.228, 0.083, 8]
export const snow = [0.94, 0.99, 1.08, 23]
export const red = [0.59, 0.028, 0.025, 8]
export const glass = [0.036, 0.089, 0.139, 9]
export const light = [1.32, 0.64, 0.2, 29]
export const sides = [-1, 1]

// The ridge runs along z. Only the two gables need triangles. The snow
// and the exposed fascia follow the same pitch out past the wall.
export function roof(b, w, d, eave, rise, gable = fir, overhang = 0.55) {
  const half = w / 2, z = d / 2, apex = eave + rise
  if (gable) {
    const ends = new BufferGeometry()
    ends.setAttribute('position', new Float32BufferAttribute([
      -half, eave, z, half, eave, z, 0, apex, z,
      half, eave, -z, -half, eave, -z, 0, apex, -z,
    ], 3))
    b.emit(ends, gable)
  }
  const run = half + overhang
  const angle = Math.atan2(rise, half)
  const length = run / Math.cos(angle) + 0.09
  const y = apex - run * rise / w
  for (const k of sides) {
    const rot = [0, 0, -k * angle]
    b.box(k * run / 2, y + 0.04, 0, length, 0.23, d + 2 * overhang, beam, 0, rot)
    b.box(k * run / 2, y + 0.3, 0, length + 0.06, 0.26, d + 2 * overhang + 0.1, snow, 0, rot)
  }
}

export function flue(b, x, y, z, radius = 0.2) {
  b.cyl(x, y - 1.45, z, radius, 2.9, zinc, radius, null, 8)
  b.cyl(x, y, z, radius * 1.55, 0.26, iron, radius * 1.2, null, 8)
}

export function plaque(b, panel, x, y, z, w) {
  b.box(x, y, z, w + 0.22, w / 4 + 0.18, 0.16, beam)
  panel(x, y, z + 0.1, w, w / 4)
}

// Header, mullions and insulated glass. Alternate illuminated bays at night.
export function windows(b, x, bottom, z, w, h, count, night, frame = larch) {
  const step = w / count
  for (let i = 0; i < count; i++) {
    const pane = night && i % 3 !== 1 ? light : glass
    b.box(x - w / 2 + step * (i + 0.5), bottom + h / 2, z, step, h, 0.1, pane)
  }
  for (let i = 0; i <= count; i++)
    b.box(x - w / 2 + i * step, bottom + h / 2, z + 0.04, 0.15, h, 0.16, frame)
  for (const y of [bottom, bottom + h])
    b.box(x, y, z + 0.06, w + 0.18, 0.15, 0.22, frame)
}

export function rail(b, x, y, z, length, yaw = 0) {
  b.group(x, y, z, yaw, () => {
    const posts = Math.ceil(length / 2.3)
    for (let i = 0; i <= posts; i++)
      b.box(length * (i / posts - 0.5), 0.46, 0, 0.15, 1.19, 0.16, fir)
    for (const h of [0.39, 0.94]) b.box(0, h, 0, length, 0.14, 0.14, larch)
    b.box(0, 1.05, 0, length + 0.05, 0.11, 0.19, snow)
  })
}

export function table(b, x, y, z, seat, yaw = 0) {
  b.group(x, y, z, yaw, () => {
    b.box(0, 0.38, 0, 0.18, 0.76, 0.18, iron)
    b.box(0, 0.79, 0, 1.54, 0.08, 0.86, larch)
    for (const k of sides) {
      b.box(0, 0.21, k * 0.77, 0.29, 0.45, 0.28, iron)
      b.box(0, 0.46, k * 0.77, 0.52, 0.09, 0.5, seat)
      b.box(0, 0.66, k * 1.01, 0.52, 0.47, 0.08, seat, 0, [0.15 * k, 0, 0])
    }
  })
}

export function skis(b, x, y, z, yaw) {
  b.group(x, y, z, yaw, () => {
    for (const k of sides) b.box(k * 1.87, 0.46, 0, 0.14, 1.18, 0.16, beam)
    b.box(0, 0.96, 0, 4.12, 0.15, 0.22, fir)
    const paints = [red, slate, [0.035, 0.32, 0.56, 8], lime, [1.03, 0.29, 0.01, 8]]
    for (const [i, paint] of paints.entries()) {
      const height = 1.65 + 0.1 * (i % 3)
      for (const k of sides) {
        const u = (i - 2) * 0.72 + k * 0.095
        b.box(u, height / 2, 0.17, 0.118, height, 0.07, paint, 0, [-0.16, 0, 0.035 * k])
        b.box(u, 0.73, 0.24, 0.14, 0.19, 0.08, iron)
      }
    }
  })
}

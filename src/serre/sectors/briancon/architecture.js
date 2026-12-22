import { BufferGeometry, Float32BufferAttribute } from 'three'

export const snow = [0.94, 0.99, 1.08, 23]
export const slate = [0.073, 0.082, 0.106, 8]
export const fir = [0.14, 0.064, 0.03, 8]
export const larch = [0.38, 0.17, 0.066, 8]
export const plaster = [0.85, 0.78, 0.64, 8]
export const stone = [0.34, 0.29, 0.25, 8]
export const metal = [0.46, 0.52, 0.57, 9]
export const glass = [0.025, 0.063, 0.093, 9]
export const lit = [1.4, 0.72, 0.22, 29]
export const red = [0.88, 0.055, 0.019, 8]
export const sides = [-1, 1]

// Each polygon is convex and wound counterclockwise as seen from outside.
// Separate vertices at folds keep the eaves and stonework crisp.
export function faces(b, paint, polygons) {
  if (!polygons.length) return
  const positions = [], indices = []
  for (const polygon of polygons) {
    const start = positions.length / 3
    for (const p of polygon) positions.push(...p)
    for (let i = 2; i < polygon.length; i++) indices.push(start, start + i - 1, start + i)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  b.emit(geometry, paint)
}

// Level floors on a slope. Embed the downhill corner as well as the centre.
export function footing(ground, x, z, width, depth, extra = 1.5) {
  let low = ground(x, z)
  for (const i of sides) for (const j of sides) {
    low = Math.min(low, ground(x + i * width / 2, z + j * depth / 2))
  }
  return low - extra
}

export function wall(b, x, z, width, depth, bottom, top, paint) {
  b.box(x, (top + bottom) / 2, z, width, top - bottom, depth, paint)
}

// The ridge runs along z, or along x on the long valley apartment blocks.
export function roof(b, x, y, z, width, depth, rise, paint, across = false, over = 0.6, cover = snow) {
  const half = (across ? depth : width) / 2
  const length = across ? width : depth
  const angle = Math.atan2(rise, half)
  const span = (half + over) / Math.cos(angle)
  b.group(x, y, z, across ? Math.PI / 2 : 0, () => {
    faces(b, paint, sides.map(k => [
      [-k * half, 0, k * length / 2], [k * half, 0, k * length / 2], [0, rise, k * length / 2],
    ]))
    for (const k of sides) {
      const rot = [0, 0, -angle * k]
      const e = k * (half + over) / 2, h = rise - span * Math.sin(angle) / 2
      b.box(e, h, 0, span + 0.12, 0.24, length + 2 * over, slate, 0, rot)
      b.box(e, h + 0.25, 0, span + 0.17, 0.25, length + 2 * over + 0.08, cover, 0, rot)
    }
  })
}

// Broadside window grids cost four vertices per pane. Keep some flats dark.
export function windows(b, x, y, z, width, bays, floors, step, night, seed = 0) {
  const panes = [[], []]
  const pitch = width / bays
  const half = Math.min(pitch * 0.28, 1.05)
  for (let i = 0; i < bays; i++) for (let j = 0; j < floors; j++) {
    const c = x + (i + 0.5 - bays / 2) * pitch
    const h = y + step * j
    const on = night && (i * 13 + j * 7 + i * j + seed) % 11 < 4
    panes[on ? 1 : 0].push([
      [c - half, h - 0.79, z], [c + half, h - 0.79, z],
      [c + half, h + 0.79, z], [c - half, h + 0.79, z],
    ])
  }
  faces(b, glass, panes[0])
  faces(b, lit, panes[1])
}

export function rail(b, x, y, z, length, paint, spacing = 2.4, grade = 0) {
  const count = Math.ceil(length / spacing)
  for (let i = 0; i <= count; i++) {
    const u = length * (i / count - 0.5)
    b.box(x + u, y + 0.54 + grade * u, z, 0.11, 1.1, 0.11, paint)
  }
  const span = Math.hypot(length, grade * length)
  for (const h of [0.46, 1.02]) {
    b.box(x, y + h, z, span + 0.16, 0.12, 0.12, paint, 0, [0, 0, Math.atan(grade)])
  }
}

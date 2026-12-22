import { BufferGeometry, Float32BufferAttribute } from 'three'
import { clamp } from '../courses.js'
const { sin, cos, floor, hypot, min } = Math

// Fill overlapping neighbourhoods only once. The spacing depends on
// distance to the entire run, so trees don't move as the camera passes.
export function patches(c) {
  const tiles = new Map()
  for (let i = 0; i < c.terrain.stations.length; i += 7) {
    const [e, n, , , width] = c.terrain.stations[i]
    for (let x = floor(e / 64) - 6; x <= floor(e / 64) + 6; x++) {
      for (let y = floor(n / 64) - 6; y <= floor(n / 64) + 6; y++) {
        const d = hypot(e - x * 64 - 32, n - y * 64 - 32) - width
        const key = x * 65536 + y
        if (tiles.has(key) && tiles.get(key).d <= d) continue
        tiles.set(key, { x: x * 64, y: y * 64, d })
      }
    }
  }
  return tiles.values()
}

// Keep a clearing beneath lift lines, including both return ropes.
export function clearings(c) {
  const grid = new Set()
  const key = (e, n) => floor(e / 8) * 65536 + floor(n / 8)
  for (const l of c.lifts) {
    for (let i = 1; i < l.points.length; i++) {
      const a = l.points[i - 1],
        b = l.points[i],
        d = hypot(b.e - a.e, b.n - a.n)
      const width = l.type === 'cable_car' ? 8 : 5
      for (let t = 0; t < d; t += 4) {
        const e = a.e + (t * (b.e - a.e)) / d,
          n = a.n + (t * (b.n - a.n)) / d
        for (let j = -width; j <= width; j += 4)
          grid.add(key(e + ((b.n - a.n) * j) / d, n - ((b.e - a.e) * j) / d))
      }
    }
  }
  for (const { at: [e, n], clearance: r = 12 } of c.network?.sites ?? []) {
    for (let x = -r; x <= r; x += 6)
      for (let y = -r; y <= r; y += 6) if (x * x + y * y <= r * r) grid.add(key(e + x, n + y))
  }
  for (const { x, y, w, d, a } of c.terrain?.blocks ?? []) {
    const s = sin(a), t = cos(a)
    for (let u = -w-2; u <= w+4; u += 5)
      for (let v = -d-2; v <= d+4; v += 5) grid.add(key(x + t*u + s*v, y + s*u - t*v))
  }
  return (e, n) => grid.has(key(e, n))
}

export function forest(b, c, tiles = patches(c), clear = clearings(c)) {
  const positions = [],
    uv = [],
    colours = [],
    idx = []
  const { sample, treeline } = c.terrain
  const rand = b.random
  const size = c.settings.treeSize ?? 1
  function vertex(x, y, z, u, v, light) {
    positions.push(x, y, z)
    uv.push(u, v)
    colours.push(0.73 * light, 0.86 * light, light, 22)
  }
  function panel(x, y, z, yaw, w, h, top, base, left, right, light, drop = 0) {
    const dx = cos(yaw) * w * 0.5,
      dz = sin(yaw) * w * 0.5
    const i = positions.length / 3
    vertex(x - dx, y + h, z - dz, left, top, light)
    vertex(x + dx, y + h - drop, z + dz, right, top, light)
    vertex(x - dx, y, z - dz, left, base, light * 0.62)
    vertex(x + dx, y - drop, z + dz, right, base, light * 0.62)
    idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2)
  }
  function spruce(e, n, y, h, near) {
    const angle = rand() * Math.PI
    const tone = 0.31 + 0.41 * rand()
    const type = floor(3 * rand()),
      w = h * (0.38 + 0.19 * rand())
    const left = (512 * type + 3) / 2098,
      right = (512 * type + 509) / 2098
    for (let i = 0; i < 2; i++) {
      panel(e, y - 0.09 * h, -n, angle + i * 1.571, w, h, 1, 1 - 1024 / 3031, left, right, tone)
    }
    if (!near) return
    for (let i = 0; i < 17; i++) {
      const a = angle + i * 2.39,
        t = (i + rand()) / 18
      const length = w * (0.46 - 0.31 * t) * (0.8 + 0.33 * rand())
      const d = length * 0.44
      panel(
        e + d * cos(a),
        y + (0.09 + t * 0.72) * h,
        -n + d * sin(a),
        a,
        length,
        length * 0.48,
        0.245,
        0.002,
        0.003,
        0.994,
        tone * 0.94,
        length * 0.22,
      )
    }
  }
  function larch(e, n, y, h, near) {
    const angle = rand() * Math.PI
    const type = rand() < 0.22 ? 2 : floor(2 * rand())
    const width = h * (0.41 + 0.12 * rand())
    const light = 0.68 + 0.3 * rand()
    // Two bare larch silhouettes and a smaller share of evergreen spruce.
    for (let i = 0; i < 2; i++)
      panel(e, y - 0.066 * h, -n, angle + i * Math.PI / 2, width, h,
        1, 0, (type + 0.004) / 3, (type + 0.996) / 3, light)
    if (near) b.cyl(e, y + h * 0.31, -n, 0.011 * h, h * 0.71, [0.132, 0.076, 0.048, 8], 0.003 * h, null, 5)
  }
  const tree = c.network ? larch : spruce
  for (const tile of tiles) {
    const count = tile.d < 72 ? 11 : tile.d < 138 ? 7 : tile.d < 232 ? 5 : 3
    const step = 64 / count
    for (let j = 0; j < count; j++)
      for (let i = 0; i < count; i++) {
        const e = tile.x + (i + rand()) * step,
          n = tile.y + (j + rand()) * step
        const canopy = sample(e, n, true)
        if (canopy < 0.12 || rand() > min(1, canopy * 1.35) || clear(e, n)) continue
        const y = c.ground(e, n)
        const h = (0.68 + 0.54 * rand()) * size * min(21, 5 + 15 * canopy) * clamp((treeline + 42 - y) / 104)
        if (h < 2) continue
        const near =
          tile.d < 52 &&
          sample(e + 8, n, true) * sample(e - 8, n, true) * sample(e, n + 8, true) * sample(e, n - 8, true) <
            0
        tree(e, n, y, h, near)
      }
  }
  if (!idx.length) return
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  b.emit(g, [1, 1, 1, 22])
  g.attributes.pigment.array.set(colours)
  return true
}

import { BufferGeometry, Float32BufferAttribute } from 'three'

const { min, max, cos, sin, hypot, round } = Math

// The valley is a backdrop at every level of detail. Keep measured blocks
// out of the skiing area and leave space for the individual sector models.
export function settlements(network, ground, rows) {
  const reserved = network.sites.map((s) => [...s.at, max(s.clearance ?? 12, 9)])
  for (const lift of network.lifts.values())
    reserved.push([...lift.from.point, 28], [lift.points[0][0], lift.points[0][1], 22])
  const blocks = []
  for (const [x, y, degrees, length, width, height, altitude] of rows) {
    const w = length / 2,
      d = width / 2,
      a = (degrees * Math.PI) / 180
    const radius = hypot(w, d) + 1
    if (reserved.some(([e, n, r]) => Math.abs(x - e) < radius + r && hypot(x - e, y - n) < radius + r))
      continue
    const c = cos(a),
      s = sin(a)
    let low = Infinity,
      high = -Infinity,
      blocked = false
    const nx = Math.ceil(w / 5),
      ny = Math.ceil(d / 5)
    for (let i = -nx; i <= nx; i++)
      for (let j = -ny; j <= ny; j++) {
        const e = x + ((w * i) / nx) * c + ((d * j) / ny) * s,
          n = y + ((w * i) / nx) * s - ((d * j) / ny) * c
        const hit = network.locate(e, n)
        if (hit && hit.distance < hit.edge.width / 2 + 9) blocked = true
        const h = ground(e, n)
        low = min(low, h)
        high = max(high, h)
      }
    if (blocked || high - low > height + 4) continue
    // Altitude is the measured eave. Accommodate the smoother 4 m terrain
    // where a façade spans a hillside, with a buried plinth at the base.
    const z = max(high + 0.65, ground(x, y) + 2.5, min(altitude, low + height + 2))
    blocks.push({ x, y, w, d, a, z, base: low - 8, floors: max(1, min(6, round(height / 3))) })
  }
  return blocks
}

// Ten elevations fit in the last two rows of the existing sign texture.
// Each elevation has 12 bays and 6 floors. Map only the part a wall needs.
const paints = [
  '#d3b792',
  '#a56a45',
  '#d6c3a9',
  '#dfb68a',
  '#9d6841',
  '#e6c6a5',
  '#c38760',
  '#b69d89',
  '#d2a07f',
  '#e3d9bf',
]
export function facades(g, slots, night) {
  if (slots > 380) throw Error('Leave two rows in the sign atlas for the villages')
  for (let k = 0; k < paints.length; k++) {
    g.save()
    g.translate(k * 512, 38 * 128)
    const chalet = k % 3 === 1
    const paint = (x, y, w, h, colour) => {
      g.fillStyle = colour
      g.fillRect(x, y, w, h)
    }
    paint(0, 0, 512, 256, paints[k])
    if (chalet) for (let y = 0; y < 256; y += 4) paint(0, y, 512, 0.8, '#67402b')
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 6; j++) {
        const x = 16 + i * 40,
          y = 8 + j * 40
        const lit = night && (i * 11 + j * 7 + k * 13) % 17 > 8
        const glass = lit ? '#ffcd79' : night ? '#19202a' : (k + i + j) % 3 ? '#293847' : '#405469'
        paint(x + 8, y + 7, 25, 24, '#432e28')
        paint(x + 10, y + 9, 21, 20, glass)
        if (chalet || k % 4 === 0) {
          paint(x + 1, y + 7, 6, 24, '#613a26')
          paint(x + 34, y + 7, 6, 24, '#613a26')
        }
        paint(x + 19, y + 8, 1.8, 22, '#ac9583')
        paint(x + 7, y + 30, 27, 1.5, '#fff')
        if (k % 2) {
          paint(x, y + 33, 40, 5, '#5b3e31')
          for (let l = 0; l < 40; l += 5) paint(x + l, y + 24, 2.4, 10, '#4e3428')
          paint(x, y + 23, 40, 2, '#432620')
          paint(x, y + 22, 40, 1.5, '#ededff')
        }
      }
    g.restore()
  }
}

export function townscape(b, blocks) {
  const xyz = [],
    uv = [],
    pigment = [],
    indices = []
  const wall = [0.89, 0.87, 0.85, 30],
    plinth = [0.32, 0.25, 0.2, 8]
  function vertex(point, colour, u = 0, v = 0) {
    xyz.push(...point)
    uv.push(u, v)
    pigment.push(...colour)
    return xyz.length / 3 - 1
  }
  function quad(i) {
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  for (const { x, y, z, base, w, d, a, floors } of blocks) {
    const c = cos(a),
      s = sin(a)
    const corner = (u, h, v) => [x + u * c + v * s, h, -y - u * s + v * c]
    const ring = [
      [-w, d],
      [w, d],
      [w, -d],
      [-w, -d],
    ]
    const top = ring.map(([u, v]) => corner(u, z, v))
    const rise = min(4.2, d * (w > 16 ? 0.27 : 0.43))
    const ridge = [corner(-w, z + rise, 0), corner(w, z + rise, 0)]
    const floor = max(base + 1, z - floors * 3.1)
    const style = Math.abs(round(11 * x + 37 * y)) % 10
    const below = (p, h) => [p[0], h, p[2]]
    const bottom = top.map((p) => vertex(below(p, base), plinth))
    const sill = top.map((p) => vertex(below(p, floor), plinth))
    for (let i = 0; i < 4; i++) {
      const next = (i + 1) % 4
      const left = top[i],
        right = top[next]
      const bays = min(12, max(1, round((i % 2 ? d : w) * 0.63)))
      const u = (style * 512 + 16) / 5120,
        r = u + (bays * 40) / 5120,
        v = 248 / 5120
      const lower = v - (floors * 40) / 5120
      indices.push(bottom[i], bottom[next], sill[next], bottom[i], sill[next], sill[i])
      const j = vertex(below(left, floor), wall, u, lower)
      vertex(below(right, floor), wall, r, lower)
      vertex(right, wall, r, v)
      vertex(left, wall, u, v)
      quad(j)
      if (i % 2) {
        const apex = vertex(ridge[i === 1 ? 1 : 0], plinth)
        indices.push(vertex(right, plinth), apex, vertex(left, plinth))
      } else {
        const snow = style % 4 === 0 ? [0.48, 0.5, 0.53, 8] : [0.87, 0.9, 0.93, 8]
        const start = vertex(left, snow)
        vertex(right, snow)
        vertex(ridge[i === 0 ? 1 : 0], snow)
        vertex(ridge[i === 0 ? 0 : 1], snow)
        quad(start)
      }
    }
  }
  if (!indices.length) return
  const mesh = new BufferGeometry()
  mesh.setAttribute('position', new Float32BufferAttribute(xyz, 3))
  mesh.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  mesh.setIndex(indices)
  b.emit(mesh, plinth)
  mesh.attributes.pigment.array.set(pigment)
}

import { BufferGeometry, Float32BufferAttribute } from 'three'

// Loose blocks at the foot of the wall and larger interlocking buttresses
// above them. Radius and facet angles persist through each fracture.
export function outcrops(b, c) {
  const points = [],
    colours = [],
    idx = []
  const random = b.random
  const { max, min, sin, cos } = Math
  const ledges = c.id === 'remarkables'
  function rock(e, n, y, w, h, angle, depth, ice, dip = 0) {
    const small = w < 2.1
    const sides = small ? 7 : 11
    const steps = small
      ? [
          [-1, 1],
          [0.48, 1],
          [0.69, 0.75],
          [0.79, 0.8, 1],
          [0.96, 0.5, 1],
          [1, 0.03, 1],
        ]
      : [
          [-1.6, 1.2],
          [0.07, 1.04],
          [0.28, 0.97],
          [0.3, 0.83],
          [0.33, 0.96],
          [0.57, 0.82],
          [0.64, 0.77],
          [0.7, 0.64],
          [0.83, 0.68],
          [0.86, 0.57],
          [0.88, 0.63, 1],
          [0.965, 0.49, 1],
          [1, 0.19, 1],
          [1.007, 0.015, 1],
        ]
    const ridge = Array.from({ length: sides }, () => 0.64 + random() * 0.53)
    const lean = (random() - 0.5) * 0.51
    const tone = 0.29 + 0.35 * random()
    const phase = random() * Math.PI
    for (const [j, [level, radius, snow]] of steps.entries()) {
      const first = points.length / 3
      for (let i = 0; i < sides; i++) {
        const a = (i * Math.PI * 2) / sides + phase
        const reach = w * radius * ridge[i] * (0.97 + 0.1 * sin(4 * a + 5 * level) + 0.062 * random())
        const u = reach * cos(a) + lean * w * level,
          v = depth * reach * sin(a)
        const z = h * level + reach * (lean * 0.51 * cos(a) + 0.11 * sin(3 * a + phase) + 0.083 * random())
        points.push(e + cos(angle) * u + sin(angle) * v, y + z + dip * u, -n + sin(angle) * u - cos(angle) * v)
        const k = tone * (0.67 + 0.53 * random()) * (j === 3 || j === 7 ? 0.44 : 1)
        if (snow) colours.push(0.85, 0.89, 0.98, 23)
        else if (ice) colours.push(0.21 + k * 0.48, 0.49 + k * 0.3, 0.76 + k * 0.29, 24)
        else colours.push(k * 0.82, k * 0.89, k, 31)
        const p = first + i,
          q = first + ((i + 1) % sides)
        if (j) idx.push(p - sides, q - sides, p, q - sides, q, p)
      }
    }
  }
  for (const [a, end, side, scale, offset = 0, ice = false] of c.settings.crags ?? []) {
    for (let s = a; s < end;) {
      const size = scale * (0.48 + 0.65 * random())
      const d = c.width(s, side) + offset + size * 1.41 + 4
      const x = c.centre(s) + side * d
      const { e, n, bearing } = c.world(x, s)
      const y = c.ground(e, n)
      const near = c.height(x - side * size, s)
      const h = size * (0.46 + random() * 0.96) + max(0, y - near) * 0.39
      if (c.terrain.sample(e, n, true) > -0.01) {
        // The Otago outcrops break into long sloping ledges. Sink the
        // high side of each ledge into the bank and expose its broken toe.
        const dip = ledges ? side * (0.35 + min(0.39, max(0, y - near) / size)) : 0
        const depth = 0.88 + random() * 0.69
        rock(e, n, y - size * 0.19, size, ledges ? h * 0.52 : h, bearing, ledges ? depth * 1.36 : depth, ice, dip)
        for (let j = 0; j < (ledges ? 7 : 3); j++) {
          const r = size * (0.14 + (ledges ? 0.38 : 0.27) * random()),
            v = size * (random() * 2 - 1)
          const u = -side * size * (0.65 + random() * 0.5)
          const f = e + u * cos(bearing) + v * sin(bearing),
            g = n - u * sin(bearing) + v * cos(bearing)
          if (c.terrain.sample(f, g, true) < -0.01) continue
          rock(
            f,
            g,
            c.ground(f, g) - r * 0.21,
            r,
            r * (0.66 + random()),
            bearing + random() * 0.67,
            1.18,
            ice && j !== 0,
            dip,
          )
        }
      }
      s += size * (0.65 + random() * 0.87)
    }
  }
  for (const { type, x, s, radius, top } of c.hazards) {
    if (type !== 'rock') continue
    const { e, n, axis } = c.world(x, s)
    const y = c.ground(e, n)
    // A broad tilted slab, fractured along the same grain. Bed the
    // smaller fragments into the slope on both sides of the crown.
    const angle = axis + (random() - 0.5) * 1.4
    const dip = 0.7 * (random() - 0.5)
    rock(e, n, y, radius * 0.91, top, angle, 0.79 + 0.46 * random(), false, dip)
    for (let j = 0; j < 9; j++) {
      const az = j * 2.4 + angle
      const size = radius * (0.13 + 0.38 * random())
      const reach = radius - size * 0.64
      const east = e + reach * cos(az)
      const north = n + reach * sin(az)
      const base = c.ground(east, north) - size * 0.22
      const h = (0.66 + random()) * size * (top / radius)
      rock(east, north, base, size, h, angle + 0.26 * random(), 1.19, false, dip)
    }
  }
  if (!idx.length) return
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(points, 3))
  g.setIndex(idx)
  b.emit(g, [1, 1, 1, 31])
  g.attributes.pigment.array.set(colours)
}

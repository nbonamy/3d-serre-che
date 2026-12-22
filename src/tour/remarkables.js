import { BufferGeometry, Float32BufferAttribute } from 'three'

const black = [0.019, 0.027, 0.044, 8]
const steel = [0.38, 0.46, 0.55, 9]
const glass = [0.028, 0.095, 0.16, 9]
const snow = [0.93, 0.97, 1.07, 23]
const white = [0.89, 0.95, 1, 8]
const orange = [1, 0.16, 0.014, 8]
const lamp = [1.32, 0.82, 0.31, 29]

// Wind indicators on the two exposed shoulders above The Highway.
function windsock(b, c, s, offset) {
  const { e, n } = c.world(c.centre(s) + offset, s)
  b.group(e, c.ground(e, n), -n, -0.44, () => {
    b.cyl(0, 3.9, 0, 0.093, 10.2, steel, 0.048, null, 8)
    for (const sign of [-1, 1])
      b.rod([0, 9, 0], [0.61, 8.86 + 0.45 * sign, 0], 0.023, black, 0.023, 5)
    let prev = [0.61, 8.86, 0]
    for (let i = 1; i <= 5; i++) {
      const end = [0.61 + i * 0.68, 8.86 - 0.046 * i ** 2, 0.17 * Math.sin(i)]
      const radius = 0.45 - i * 0.048
      b.rod(prev, end, radius + 0.048, i % 2 ? orange : white, radius, 10)
      prev = end
    }
  })
}

// Slatted drift fences sit above the uphill bank. Follow the grade
// between posts so the timber stays just clear of the windblown snow.
function snowFence(b, c, start, end) {
  const wood = [0.21, 0.12, 0.069, 8]
  let prev
  for (let s = start; s <= end; s += 3.5) {
    const { e, n } = c.world(c.centre(s) - c.width(s) - 10, s)
    const y = c.ground(e, n)
    b.box(e, y + 0.61, -n, 0.16, 2.92, 0.16, wood)
    if (prev) {
      for (let i = 0; i < 7; i++) {
        const h = 0.38 + i * 0.24
        b.rod([prev.e, prev.y + h, -prev.n], [e, y + h, -n], 0.09, wood, 0.09, 4)
      }
    }
    prev = { e, n, y }
  }
}

// Follow the surveyed bends all the way from the lower switchback to the
// base. The verges roll into snow, with darker wheel paths on each lane.
function accessRoad(b, c, road) {
  const pos = [],
    colour = [],
    triangles = []
  const bands = [-6.4, -5.2, -4.3, -3.6, -3, -2.5, -1.2, -0.75, 0, 0.75, 1.2, 2.5, 3, 3.6, 4.3, 5.2, 6.4]
  const shade = [
    0.9, 0.78, 0.62, 0.29, 0.12, 0.17, 0.19, 0.1, 0.25, 0.1, 0.19, 0.17, 0.12, 0.29, 0.62, 0.78, 0.9,
  ]
  const strip = bands.length
  for (let k = 1; k < road.length; k++) {
    const [e, n] = road[k - 1],
      [x, y] = road[k]
    const len = Math.hypot(x - e, y - n)
    const steps = Math.ceil(len / 2.5)
    for (let j = 0; j < steps; j++) {
      const u = e + ((x - e) * j) / steps,
        v = n + ((y - n) * j) / steps
      const first = pos.length / 3
      for (const [i, d] of bands.entries()) {
        const a = u + (d * (y - n)) / len,
          h = v - (d * (x - e)) / len
        const rise = Math.min(0.52, 0.12 + Math.abs(v - 1507) * 0.001)
        const drift = Math.abs(d) > 6 ? -1.6 : Math.abs(d) > 4 ? 0.16 + 0.22 * b.random() : 0
        pos.push(a, c.ground(a, h) + rise + drift, -h)
        const tone = shade[i] * (0.82 + 0.31 * b.random())
        colour.push(tone, tone * 0.99, tone * 1.03, 8)
        const p = first + i
        if (first && i) triangles.push(p - strip - 1, p - strip, p - 1, p - 1, p - strip, p)
        if (!j && !(k % 2) && i === 1) {
          const z = c.ground(a, h)
          b.box(a, z + 0.62, -h, 0.092, 2.29, 0.092, white)
          b.box(a, z + 1.6, -h, 0.108, 0.41, 0.108, orange)
        }
      }
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setIndex(triangles)
  b.emit(g, white)
  g.attributes.pigment.array.set(colour)
}

function shuttle(b, c, panel, site, night) {
  const [e, n] = site
  const windows = night ? [0.89, 0.56, 0.27, 29] : glass
  b.group(e, c.ground(e, n) + 0.04, -n, -1.9, () => {
    b.round(0, 1.17, 0, 2.49, 1.63, 10.96, 0.14, white)
    b.round(0, 2.36, 0, 2.51, 1.27, 10.94, 0.13, glass)
    b.round(0, 3.01, 0, 2.48, 0.23, 10.96, 0.095, white)
    b.box(0, 3.21, -1.52, 1.62, 0.24, 2.78, white)
    b.box(0, 0.37, 0, 1.67, 0.33, 10.87, black)
    b.box(0, 2.14, -5.48, 2.25, 1.47, 0.06, glass)
    b.box(0, 0.87, -5.49, 1.12, 0.43, 0.09, black)
    b.box(0, 2.21, -5.53, 0.042, 1.61, 0.043, black)
    for (const k of [-1, 1]) {
      const x = k * 1.25
      for (const z of [-3.34, 3.12]) {
        b.cyl(k * 1.14, 0.55, z, 0.555, 0.33, black, 0.555, [0, 0, Math.PI / 2], 15)
        b.cyl(k * 1.31, 0.55, z, 0.34, 0.037, steel, 0.34, [0, 0, Math.PI / 2], 12)
        b.cyl(k * 1.35, 0.55, z, 0.17, 0.055, black, 0.17, [0, 0, Math.PI / 2], 10)
      }
      b.box(k * 0.91, 0.92, -5.52, 0.42, 0.18, 0.065, lamp)
      b.box(k * 0.99, 1.17, 5.47, 0.23, 0.42, 0.074, orange)
      b.box(k * 1.47, 2.34, -5.36, 0.26, 0.54, 0.17, black)
      for (let j = 0; j < 7; j++) {
        b.box(x, 2.37, 4.61 - 1.54 * j, 0.026, 0.97, 1.47, windows)
        b.box(x, 2.36, 3.86 - 1.54 * j, 0.03, 1.16, 0.057, black)
      }
      b.group(x, 1.46, 1.52, (k * Math.PI) / 2, () => {
        b.box(0, 0, 0, 5.12, 0.62, 0.061, [0.012, 0.35, 0.8, 8])
        panel(b, 'THE REMARKABLES', -0.79, 0, 0.047, 3.31, 0.61)
      })
    }
  })
  b.group(e + 9, c.ground(e + 9, n - 6), -n + 6, -0.35, () => {
    b.box(0, 1.39, 0, 0.107, 3.92, 0.107, steel)
    b.box(0, 2.72, 0, 3.66, 1.06, 0.144, black)
    panel(b, 'P4 Shuttle', 0, 2.72, 0.079, 3.47, 0.92)
  })
  for (let i = 0; i < 5; i++) {
    const x = e - 7 + i * 3,
      y = n - 3.54 - i * 1.1
    const z = c.ground(x, y) + 0.14
    b.box(x, z, -y, 0.52, 0.11, 0.52, black)
    b.cyl(x, z + 0.43, -y, 0.222, 0.8, orange, 0.047, null, 7)
    b.cyl(x, z + 0.535, -y, 0.145, 0.16, white, 0.107, null, 7)
  }
}

// The angular terrace overlooking the bus bays and two stepped car parks.
function base(b, c, night, lodge, lots) {
  const [x, y] = lodge
  b.group(x, c.ground(x, y), -y, -0.56, () => {
    b.box(0, -2.4, 0, 50, 12.42, 32, black)
    b.box(0, 3.8, 0, 57, 0.89, 41, steel)
    b.box(0, 7, 0, 51, 5.92, 32, night ? lamp : glass)
    b.box(0, 10, 0, 54, 0.96, 35, black)
    b.box(0, 10.67, 0, 54, 0.41, 35, snow)
    for (let i = -26; i < 26; i += 6.5) {
      const h = i % 13 === 0 ? 4 : -2
      b.rod([i, h, 20], [i + 6.5, 2 - h, 20], 0.44, black, 0.44, 5)
      b.box(i, 7, 16, 0.47, 6, 0.47, steel)
    }
  })
  const paint = [black, white, [0.1, 0.18, 0.29, 8], [0.59, 0.04, 0.05, 8], steel]
  for (const [i, [e, n]] of lots.entries()) {
    for (let row = -2; row <= 2; row++)
      for (let j = -12; j <= 12; j++) {
        if (b.random() < 0.14) continue
        const x = e + j * 2.83,
          y = n + row * 9 + j * (i ? 1.18 : 0.45)
        const h = c.ground(x, y)
        b.box(x, h + 0.24, -y, 1.92, 1.55, 4.34, paint[Math.floor(b.random() * paint.length)])
        b.box(x, h + 1.18, -y, 1.74, 0.61, 3.4, glass)
        b.box(x, h + 1.52, -y, 1.78, 0.23, 3.36, snow)
      }
  }
}

export function remarkables(b, c, panel, night) {
  const { road, shuttle: site, lodge, lots, hut, lookout } = c.terrain.landmarks
  accessRoad(b, c, road)
  shuttle(b, c, panel, site, night)
  base(b, c, night, lodge, lots)
  windsock(b, c, 379, -19)
  windsock(b, c, 931, -21)
  snowFence(b, c, 605, 632)
  snowFence(b, c, 662, 697)
  snowFence(b, c, 809, 856)
  // Set the hut just back from the graded edge at the Calypso junction.
  const e = hut[0] + 2,
    n = hut[1] + 6
  b.group(e, c.ground(e, n), -n, 0.5, () => {
    b.box(0, 0.92, 0, 4.26, 3.68, 3.83, [0.215, 0.125, 0.061, 8])
    b.box(0, 1.76, 0, 4.39, 0.86, 3.97, night ? lamp : glass)
    b.box(0, 2.73, 0, 4.85, 0.32, 4.45, black, 0, [0.1, 0, 0])
    b.box(0, 2.94, 0, 4.9, 0.26, 4.5, snow, 0, [0.1, 0, 0])
    b.box(-1.32, 1, 2.01, 1.05, 2.32, 0.19, black)
    panel(b, 'The Highway', 0.76, 1, 1.93, 2.28, 0.6)
    b.cyl(1.7, 3.19, -1.52, 0.065, 7, steel, 0.038, null, 6)
    b.box(1.7, 6.43, -1.52, 0.15, 0.48, 0.15, orange)
  })
  const [a, d] = lookout
  b.cyl(a, c.ground(a, d) + 1.85, -d, 0.083, 5.5, steel, 0.041, null, 6)
  b.box(a + 0.78, c.ground(a, d) + 3.97, -d, 1.57, 0.96, 0.08, orange)
}

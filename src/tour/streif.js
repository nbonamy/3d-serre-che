import { BufferGeometry, Float32BufferAttribute } from 'three'

const red = [0.87, 0.008, 0.024, 8]
const silver = [0.53, 0.61, 0.72, 9]
const ink = [0.016, 0.028, 0.051, 8]
const white = [1.01, 1.08, 1.17, 8]
const glass = [0.027, 0.075, 0.17, 9]
const jackets = [red, white, ink, [0.86, 0.24, 0.046, 8], [0.023, 0.28, 0.59, 8], [0.55, 0.026, 0.13, 8]]

// Dye follows both the crossfall and the changes in pitch, including the
// lips of the jumps. Broken edges make it look sprayed onto the snow.
function paint(b, c) {
  const pos = [],
    index = [],
    colour = []
  const edge = (s) => Math.min(c.width(s) * 0.66, 11.8)
  const vertex = (x, s, f) => {
    const { e, n } = c.world(x, s)
    pos.push(e, c.ground(e, n) + 0.04, -n)
    const v = 0.07 + 0.17 * b.random() + 0.52 * f
    colour.push(v * 0.53, 0.29 + v * 0.49, 0.88 + v * 0.12, 23)
  }
  function stripe(length, point) {
    const steps = Math.ceil(length / 0.74)
    for (let i = 0; i <= steps; i++) {
      const first = pos.length / 3
      const w = 0.176 + 0.064 * b.random()
      for (const d of [-1, -0.63, 0.65, 1]) {
        const [x, s] = point((i / steps) * length, d * w)
        vertex(x, s, Math.abs(d) === 1 ? 1 : 0)
      }
      if (i) for (let k = first; k < first + 3; k++) index.push(k - 4, k - 3, k, k, k - 3, k + 1)
    }
  }
  for (const k of [-1, 1])
    stripe(c.finish - 14, (t, d) => {
      const s = t + 6
      return [c.centre(s) + k * edge(s) + d, s]
    })
  for (let s = 33; s < c.finish - 6; s += 23) {
    for (const k of [-1, 1]) stripe(2.4, (t, d) => [c.centre(s) + k * (edge(s) - t), s + d * k])
  }
  for (const s of [
    135, 157, 179, 201, 496, 516, 536, 1610, 1630, 1650, 2515, 2535, 2555, 3025, 3045, 3065, 3085, 3105, 3125,
    3145,
  ]) {
    stripe(2 * edge(s), (t, d) => [c.centre(s) - edge(s) + t, s - d])
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setIndex(index)
  b.emit(g, white)
  g.attributes.pigment.array.set(colour)
}

function startHouse(b, panel, night) {
  const windows = night ? [1.21, 0.75, 0.41, 29] : glass
  // The starting lane is open at both ends for the follow camera.
  b.box(0, 5.75, 2, 18.3, 1.83, 10.6, red)
  b.box(0, 6.82, 2, 18.9, 0.45, 10.94, white)
  b.box(0, 4.67, 2, 18.19, 0.34, 10.4, silver)
  b.box(0, 4.46, 2, 7.3, 0.15, 9.73, ink)
  for (const k of [-1, 1]) {
    b.box(k * 6, 1.12, 2, 5.7, 7.23, 9.88, ink)
    b.box(k * 5.96, 2.77, 2, 5.8, 2.34, 9.91, windows)
    for (let i = 0; i < 5; i++) b.box(k * 3.03, 2.75, 6.66 - i * 2.35, 0.17, 2.5, 0.15, silver)
    b.box(k * 3.06, 1.37, -2.62, 0.35, 6.58, 0.81, red)
    b.box(k * 3, 1.17, -2.24, 0.39, 1.93, 0.11, white)
    b.box(k * 1.93, 0.48, -2.1, 0.11, 1.64, 0.11, silver)
    b.box(k * 1.93, 1.25, -2.1, 0.19, 0.41, 0.19, ink)
    b.box(k * 1.93, 1.29, -1.994, 0.081, 0.14, 0.04, [0.11, 1.72, 0.24, 29])
    b.box(k * 2.83, 0.14, 0.12, 0.37, 1.9, 5.96, red)
    b.group(k * 2.99, 1.5, -1.15, (-k * Math.PI) / 2, () => panel(b, 'KITZBÜHEL', 0, 0, 0.03, 2.87, 0.74))
  }
  panel(b, 'HAHNENKAMM', 0, 3.98, -2.54, 5.5, 1.17)
  b.box(0, 3.99, -2.76, 6.42, 1.32, 0.37, red)
}

function stand(b, k, panel) {
  const rand = b.random
  const side = (-k * Math.PI) / 2
  // Terraces are built in short bays so they step down with the hill.
  for (let i = 0; i < 6; i++) {
    b.box(k * i * 0.86, i * 0.51 - 1.6, 0, 0.98, 3.42 + i * 0.08, 10.05, ink)
    for (let j = 0; j < 14; j++) {
      if (rand() < 0.12) continue
      const x = k * i * 0.86
      const y = i * 0.55 + 0.12 + rand() * 0.16
      const z = j * 0.69 - 4.61 + rand() * 0.13
      const coat = jackets[Math.floor(rand() * jackets.length)]
      b.box(x, y + 0.66, z, 0.38, 1.01, 0.47, coat)
      b.box(x, y + 1.31, z, 0.29, 0.34, 0.31, rand() < 0.52 ? ink : [0.57, 0.31, 0.16, 8])
      b.box(x, y + 1.49, z, 0.33, 0.15, 0.35, rand() < 0.5 ? white : coat)
    }
  }
  b.box(-k * 0.36, 0.86, 0, 0.17, 1.31, 10.17, red)
  b.group(-k * 0.47, 0.88, 0, side, () => panel(b, 'KITZBÜHEL', 0, 0, 0.03, 4.92, 1.23))
  b.box(k * 4.68, 3.81, 0, 0.14, 1.42, 10.16, red)
}

function lights(b, night) {
  b.cyl(0, 6.46, 0, 0.21, 14.4, silver, 0.16, null, 7)
  b.box(0, 13.43, 0, 3.85, 1.28, 0.39, ink)
  for (let j = 0; j < 2; j++)
    for (let i = -3; i <= 3; i++)
      b.box(0.52 * i, 13.16 + j * 0.56, 0.23, 0.49, 0.5, 0.13, night ? [3.5, 3.7, 4.2, 29] : white)
}

export function streif(b, c, panel, night) {
  function place(s, dx, fn) {
    const { e, n, bearing } = c.world(c.centre(s) + dx, s)
    b.group(e, c.ground(e, n), -n, -bearing, fn)
  }
  paint(b, c)
  place(0, 0, () => startHouse(b, panel, night))
  for (const k of [-1, 1]) {
    for (let d = -5; d < 53; d += 10.4) {
      const s = c.finish + d
      place(s, k * (c.width(s, k) + 5.2), () => stand(b, k, panel))
    }
    for (const s of [105, 271, 491, 1291, 1640, 2537, 2788, 3030, 3160, c.finish + 5, c.finish + 53])
      place(s, k * (c.width(s, k) + 2.8), () => lights(b, night))
    for (const s of [
      95, 177, 260, 404, 513, 748, 1270, 1625, 1840, 2120, 2430, 2540, 2855, 2980, 3110, 3160, 3200,
    ]) {
      place(s, k * (c.width(s, k) + 0.52), () => {
        b.group(0, 1.08, 0, -k * 1.18, () => {
          b.box(0, 0, 0, 7.1, 1.5, 0.18, red)
          panel(b, s % 3 === 0 ? 'HAHNENKAMM' : 'KITZBÜHEL', 0, 0, 0.12, 5.8, 1.44)
        })
      })
    }
  }
}

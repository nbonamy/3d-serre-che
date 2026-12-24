import { CatmullRomCurve3, SphereGeometry, TubeGeometry, Vector3 } from 'three'

const ink = [0.015, 0.023, 0.045, 8]
const navy = [0.026, 0.055, 0.125, 26]
const plum = [0.12, 0.028, 0.12, 26]
const ivory = [0.97, 0.96, 0.86, 8]
const red = [1.32, 0.022, 0.043, 26]
const turquoise = [0.012, 0.67, 0.57, 26]
const orange = [1.55, 0.21, 0.013, 26]
const yellow = [1.45, 0.91, 0.012, 26]
const violet = [0.44, 0.075, 0.77, 26]
const blue = [0.013, 0.29, 0.97, 26]
const amber = [1.1, 0.27, 0.012, 3]
const ice = [0.038, 0.6, 0.94, 3]

// Jacket, trousers, helmet, goggles, head turn and hand resting on the knee.
const parties = [
  [[red, navy, ivory, ice, 0.24, -1]],
  [[turquoise, navy, yellow, amber, -0.39], [orange, plum, ink, ice, 0.3, 1]],
  [[violet, plum, turquoise, ice, -0.28]],
  [[yellow, navy, red, amber, -0.12, -1], [blue, navy, ivory, amber, 0.41]],
]
export const seatWidth = 0.565
export const partyCount = parties.length
const spacing = [1, 0, 0, 2, 0, 3, 0, 0, 4, 0, 0]

// Count chairs from the cable, independent of the skier's distance to them.
export function partyAt(serial) {
  return spacing[(serial % spacing.length + spacing.length) % spacing.length]
}

export function passengers(b, seats, party) {
  const people = parties[party - 1]
  const first = Math.floor((seats - people.length) / 2) + (party >= 3 && seats > people.length + 1 ? 1 : 0)
  for (const [i, kit] of people.entries()) {
    const x = (first + i - (seats - 1) / 2) * seatWidth
    b.group(x, -3.92, 0, 0, () => seated(b, ...kit))
  }
}

// Local origin on the cushion, looking along -Z. Everything, including
// the skis resting on the foot rail, belongs to the chair's rigid mesh.
function seated(b, coat, trousers, helmet, lens, glance, relaxed) {
  const oval = (x, y, z, w, h, d, colour, sides = 6) =>
    b.emit(new SphereGeometry(1, sides, 4).scale(w, h, d).translate(x, y, z), colour)
  function bend(material, radius, ...path) {
    const curve = new CatmullRomCurve3(path.map(p => new Vector3(...p)))
    b.emit(new TubeGeometry(curve, 6, radius, 5), material)
  }
  const lean = relaxed ? 0.05 : 0
  oval(0, 0.365 - lean / 2, -0.108 - lean, 0.23, 0.335, 0.175, coat, 8)
  oval(0, 0.566 - lean, -0.047 - lean, 0.193, 0.101, 0.154, coat)
  b.group(0, 0.76 - lean, -0.137 - lean, glance, () => {
    oval(0, -0.024, -0.003, 0.138, 0.159, 0.145, ink)
    oval(0, 0.061, 0, 0.164, 0.139, 0.173, helmet, 9)
    oval(0, 0.001, -0.119, 0.145, 0.052, 0.066, lens, 8)
  })
  for (const side of [-1, 1]) {
    const hand = side === relaxed ? [side * 0.113, 0.238, -0.418] : [side * 0.147, 0.474, -0.504]
    bend(coat, 0.077, [side * 0.098, 0.505 - lean, -0.108 - lean],
      [side * 0.184, 0.489 - lean, -0.126 - lean], [side * 0.206, 0.292, -0.216], hand)
    oval(...hand, 0.074, 0.071, 0.092, ink, 5)
    const x = side * 0.116
    bend(trousers, 0.098, [x, 0.091, 0.091], [x, 0.103, -0.425],
      [x, 0.034, -0.514], [x, -0.54, -0.47])
    b.box(x, -0.553, -0.554, 0.144, 0.168, 0.328, ink)
    b.box(x, -0.653, -0.577, 0.112, 0.034, 1.42, ink)
    b.box(x, -0.616, -1.382, 0.115, 0.036, 0.215, coat, 0, [0.35, 0, 0])
  }
}

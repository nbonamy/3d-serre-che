import { BufferGeometry, Float32BufferAttribute } from 'three'

const oak = [0.26, 0.102, 0.036, 8]
const pine = [0.44, 0.227, 0.086, 8]
const board = [0.41, 0.244, 0.137, 8]
const stain = [0.135, 0.052, 0.026, 8]
const slate = [0.049, 0.069, 0.078, 8]
const metal = [0.036, 0.046, 0.047, 9]
const silver = [0.61, 0.64, 0.66, 9]
const chimney = [0.68, 0.136, 0.027, 8]
const snow = [1.01, 1.03, 1.08, 23]
const stone = [0.32, 0.26, 0.22, 8]
const ivory = [0.92, 0.91, 0.83, 8]
const sides = [-1, 1]
const seat = { x: 8.82, z: 7.3, yaw: -1.33 }

function floor(ground) {
  return Math.max(ground(11, 10), ground(13, 3)) + 0.21
}

// View down the real terrace, with the service windows to the right.
export function tableView(course, camera) {
  const { at: [e, n], front } = course.network.restaurant
  const yaw = (180 - front) * Math.PI / 180
  const c = Math.cos(yaw), s = Math.sin(yaw)
  const east = (x, z) => e + c * x + s * z
  const north = (x, z) => n + s * x - c * z
  const deck = floor((x, z) => course.ground(east(x,z), north(x,z)))
  camera.position.set(east(seat.x, seat.z), deck + 1.28, -north(seat.x, seat.z))
  camera.rotation.set(-0.31, yaw + seat.yaw + Math.PI, 0, 'YXZ')
  camera.fov = camera.aspect < 0.9 ? 77 : 63
}

function window(b, x, y, z, width, height, night) {
  b.box(x, y, z, width + 0.19, height + 0.25, 0.16, stain)
  b.box(x, y, z + 0.09, width, height, 0.06, night ? [1.78, 0.73, 0.17, 29] : [0.054, 0.121, 0.147, 9])
  b.box(x, y, z + 0.18, 0.073, height, 0.07, oak)
  b.box(x, y + height * 0.26, z + 0.18, width, 0.065, 0.07, oak)
  b.box(x, y - height * 0.55, z + 0.19, width + 0.36, 0.11, 0.32, pine)
}

function chalet(b, w, d, h, night) {
  const z = d / 2
  b.box(0, -4.25, 0, w - 0.15, 8.48, d - 0.15, stone)
  b.box(0, h * 0.48, 0, w, h + 0.13, d, oak)
  const ridge = w * 0.258
  for (const k of sides) {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute([
      -w / 2, h - 0.1, z * k, w / 2, h - 0.1, z * k, 0, h + ridge, z * k,
    ], 3))
    g.setIndex(k > 0 ? [0,1,2] : [0,2,1])
    b.emit(g, oak)
    const rot = [0, 0, -k * 0.476]
    b.box(k * w / 4, h + ridge / 2, 0, w * 0.565 + 1.6, 0.27, d + 2.2, slate, 0, rot)
    b.box(k * w / 4, h + ridge / 2 + 0.26, 0, w * 0.565 + 1.58, 0.28, d + 2.25, snow, 0, rot)
    b.box(k * w / 4, h + ridge / 2 - 0.15, z + 1.07, w * 0.565 + 1.6, 0.25, 0.17, stain, 0, rot)
    b.box(k * (w / 2 - 0.25), h / 2, z + 0.12, 0.29, h + 0.18, 0.42, stain)
  }
  for (let i = 0; i < 13; i++) b.box(0, 0.23 * i + 0.11, z, w, 0.02, 0.1, stain)
  b.box(0, h, z + 0.09, w, 0.22, 0.24, stain)
  b.box(0, h + ridge * 0.46, z + 0.11, 0.26, ridge, 0.31, stain)
  if (ridge > 2.8) window(b, 0, h + 1.07, z + 0.25, 3.64, 1.33, night)
}

function furniture(b, x, z, number) {
  b.box(x, 0.75, z, 1.18, 0.083, 0.78, number % 2 ? pine : board)
  b.box(x, 0.37, z, 0.11, 0.74, 0.12, metal)
  b.box(x, 0.035, z, 0.59, 0.06, 0.49, metal)
  for (const k of sides) {
    b.box(x, 0.45, z + 0.65 * k, 0.49, 0.11, 0.51, metal)
    b.box(x, 0.67, z + 0.87 * k, 0.49, 0.53, 0.067, metal, 0, [0.14 * k, 0, 0])
    b.box(x, 0.46, z + 0.64 * k, 0.51, 0.13, 0.47, number % 4 ? slate : chimney)
    for (const i of sides) b.box(x + i * 0.21, 0.212, z + k * 0.65, 0.04, 0.43, 0.35, metal)
    b.box(x, 0.806, z + 0.22 * k, 0.44, 0.018, 0.29, number % 2 ? chimney : ivory)
  }
  b.cyl(x + 0.4, 0.93, z, 0.044, 0.29, slate, 0.038, null, 6)
  b.cyl(x + 0.4, 1.11, z, 0.022, 0.116, silver, 0.021, null, 6)
}

function lunchTable(b) {
  // Everything visible from this seat is built on the actual deck.
  b.group(seat.x, 0, seat.z, seat.yaw, () => {
    b.box(0, 0.684, 0.88, 1.83, 0.106, 0.89, stain)
    for (let i = 0; i < 9; i++) {
      const stain = [0.408 + 0.018 * (i % 3), 0.24 + 0.022 * (i % 2), 0.127, 8]
      b.box(0, 0.739, 0.472 + i * 0.105, 1.89, 0.042, 0.103, stain)
    }
    for (const k of sides) b.box(k * 0.68, 0.35, 0.87, 0.095, 0.7, 0.68, oak)
    // Chequered linen, cup with espresso and saucer, teaspoon, salt and pepper.
    b.box(0, 0.766, 0.866, 0.84, 0.009, 0.66, ivory)
    for (const k of sides) {
      for (let i = 0; i < 3; i++)
        b.box(k * (0.41 - 0.013 * i), 0.773, 0.865, 0.007, 0.003, 0.658, chimney)
      b.box(k * 0.33, 0.781, 0.81, 0.023, 0.016, 0.164, metal)
      b.box(k * 0.33, 0.781, 0.931, 0.014, 0.009, 0.11, silver)
    }
    for (let i = -1; i < 3; i++) b.box(0.328 + i * 0.008, 0.784, 1.005, 0.004, 0.009, 0.06, silver)
    b.box(-0.324, 0.781, 0.966, 0.021, 0.009, 0.148, silver)
    b.cyl(-0.491, 0.779, 1.04, 0.118, 0.023, ivory, 0.124)
    b.cyl(-0.491, 0.84, 1.04, 0.047, 0.107, ivory, 0.075)
    b.cyl(-0.491, 0.895, 1.04, 0.066, 0.003, [0.06, 0.025, 0.004, 8], 0.066)
    // Porcelain handle and a small pool of crema.
    for (let i = 0; i < 7; i++) {
      const a = i * Math.PI / 7
      const point = angle => [-0.551 - 0.044 * Math.sin(angle), 0.853 + 0.032 * Math.cos(angle), 1.04]
      b.rod(point(a), point(a + Math.PI / 7), 0.009, ivory, 0.009, 7)
    }
    b.cyl(-0.493, 0.897, 1.04, 0.055, 0.002, [0.026, 0.009, 0.002, 8], 0.054)
    b.box(-0.468, 0.799, 0.962, 0.122, 0.006, 0.012, silver)
    b.cyl(-0.538, 0.799, 0.962, 0.016, 0.005, silver, 0.018, null, 10)
    for (const k of sides) {
      const x = 0.53 + 0.045 * k
      b.cyl(x, 0.82, 1.19, 0.035, 0.12, k < 0 ? slate : ivory, 0.027, null, 10)
      b.cyl(x, 0.891, 1.19, 0.027, 0.024, silver, 0.027, null, 10)
    }
  })
}

export function echaillon(b, site, sign, night, ground) {
  const height = floor(ground)
  b.group(0, height, 0, 0, () => {
    b.group(2.4, 0, -4.68, 0, () => chalet(b, 20.45, 13.23, 3.58, night))
    b.group(-12.2, 0, -2.37, 0, () => chalet(b, 8.97, 13.8, 3.32, night))
    for (const x of [-14.45, -11.88, -9.34]) window(b, x, 1.61, 4.65, 2.2, 1.71, night)
    for (const x of [-6.37, -3.58, -0.76, 2.04, 8.31, 10.96]) window(b, x, 1.54, 2.04, 2.35, 1.58, night)
    b.box(5.17, 1.29, 2.18, 1.78, 2.6, 0.25, stain)
    window(b, 5.17, 1.49, 2.39, 1.15, 1.48, night)
    b.box(-1.85, 7.58, -4.3, 1.33, 3.91, 1.09, chimney)
    b.box(-1.85, 9.6, -4.3, 1.81, 0.27, 1.58, slate)
    b.box(-1.85, 9.81, -4.3, 1.84, 0.17, 1.59, snow)
    b.cyl(8.32, 6.63, -3.17, 0.36, 4.78, metal, 0.36, null, 9)
    b.cyl(8.32, 9.11, -3.17, 0.56, 0.24, slate, 0.24, null, 9)
    b.box(4.79, 3.06, 3.42, 4.25, 0.21, 2.95, oak, 0, [0.19, 0, 0])
    b.box(4.79, 3.27, 3.42, 4.29, 0.23, 2.99, snow, 0, [0.19, 0, 0])
    for (const x of [3.03, 6.53]) {
      b.box(x, 1.51, 4.5, 0.22, 3.01, 0.24, pine)
      b.rod([x, 2.09, 4.5], [x, 3.14, 3.23], 0.107, pine, 0.107, 5)
    }
    b.box(2.39, 4.59, 3.42, 8.58, 2.23, 0.22, slate)
    sign(2.39, 4.59, 3.56, 8.22, 2.02)
    b.box(-1.91, -0.32, 5.24, 29.8, 0.51, 10.91, stain)
    for (let i = 0; i < 41; i++) b.box(-1.91, -0.04, 0.13 + i * 0.261, 29.8, 0.08, 0.258, board)
    for (let x = -16.4; x < 12; x += 2.32) {
      b.box(x, -3.5, 10.45, 0.23, 9.1, 0.27, stain)
      b.box(x, 0.47, 10.45, 0.18, 1.05, 0.19, pine)
      b.box(x, 1.08, 10.45, 0.27, 0.09, 0.29, snow)
    }
    for (const y of [0.48, 0.94]) b.box(-3.17, y, 10.45, 26.77, 0.15, 0.15, oak)
    // Approach-side end wall with larch cladding, a pair of shutters and stone plinth.
    b.group(12.68, 0, -4.7, Math.PI / 2, () => {
      for (let i = 1; i < 16; i++) b.box(0, i * 0.22, 0, 13.23, 0.03, 0.16, stain)
      for (const x of [-4, 0, 4]) {
        window(b, x, 1.72, 0.11, 1.58, 1.53, night)
        for (const k of sides) b.box(x + k * 1.25, 1.71, 0.16, 0.62, 1.7, 0.16, stain)
      }
    })
    for (let i = 0; i < 10; i++) furniture(b, -14.53 + i * 2.15, 8.42, i)
    for (let i = 0; i < 4; i++) furniture(b, -6.21 + i * 2.18, 3.92, i + 10)
    lunchTable(b)
    // Tall black feather banners, ski racks, sun deck entrance and timber rails.
    for (const x of [-15.46, 11]) {
      b.cyl(x, 2.53, 10.25, 0.048, 5.14, metal, 0.04, null, 6)
      b.box(x - 0.45, 3.45, 10.23, 0.86, 3.3, 0.06, slate)
      for (const k of sides) b.box(x - 0.47 + k * 0.13, 4.58, 10.28, 0.064, 0.43, 0.044, ivory, 0, [0, 0, k * 0.6])
      b.box(x - 0.46, 3.19, 10.28, 0.06, 1.48, 0.039, ivory)
    }
    for (let i = 0; i < 12; i++) {
      const x = 4.47 + i * 0.35, z = 12.02
      const y = ground(x,z) - height
      for (const k of sides) b.box(x + k * 0.073, y + 0.84, z, 0.108, 1.82 - i % 4 * 0.062, 0.058,
        [chimney, slate, ivory, [0.039, 0.21, 0.45, 8]][i % 4], 0, [-0.12, 0, k * 0.046])
    }
    b.box(6.43, 0.28, 11.84, 4.77, 0.21, 0.24, stain)
    b.group(11.62, 0, 7.63, 1.07, () => {
      b.box(0, 1.14, 0, 3.5, 0.92, 0.19, stain)
      sign(0, 1.14, 0.11, 3.35, 0.81)
      for (const k of sides) b.box(k * 1.37, 0.24, 0, 0.17, 1.94, 0.18, oak)
    })
  })
}

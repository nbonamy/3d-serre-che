import { faces, glass, lit, metal, sides, slate, snow, wall } from './architecture.js'

const blue = [0.018, 0.13, 0.36, 9]
const pad = [1.12, 0.18, 0.019, 8]
const road = [0.19, 0.2, 0.22, 8]
const parked = [metal, [0.34, 0.036, 0.016, 9], slate, blue, snow]

// The actual stair and footbridge would cut across the queue. The blue
// mesh rails trace the same descent on the two shoulders of the snow.
function railing(b, ground, start, end, count) {
  let prev
  for (let i = 0; i <= count; i++) {
    const x = start[0] + (end[0] - start[0]) * i / count
    const z = start[1] + (end[1] - start[1]) * i / count
    const y = ground(x, z)
    b.box(x, y + 0.45, z, 0.13, 1.65, 0.13, blue)
    if (i === 0 || i === count) b.box(x, y + 0.66, z, 0.53, 1.64, 0.55, pad)
    if (prev) {
      const [a, h, c] = prev
      for (const height of [0.12, 0.63, 1.21]) {
        const r = height === 0.63 ? 0.038 : 0.091
        b.rod([a, h + height, c], [x, y + height, z], r, height === 0.63 ? metal : blue, r, 4)
      }
      for (let j = 1; j < 6; j++) {
        const t = j / 6
        b.box(a + (x - a) * t, h + (y - h) * t + 0.65, c + (z - c) * t, 0.028, 1.12, 0.04, metal)
      }
    }
    prev = [x, y, z]
  }
}

function lamp(b, ground, x, z, night) {
  const y = ground(x, z)
  b.cyl(x, y + 2.67, z, 0.16, 6.27, slate, 0.083, null, 6)
  b.rod([x, y + 5.37, z], [x - 1.48, y + 5.97, z], 0.084, slate, 0.084, 4)
  b.box(x - 1.42, y + 5.94, z, 1.13, 0.16, 0.46, slate)
  b.box(x - 1.42, y + 5.81, z, 1.04, 0.12, 0.41, night ? lit : snow)
}

// Taper the ploughed surface into snow at each end, following the hillside.
function ploughed(b, ground, x, z, dx, length, width, colour) {
  const bands = []
  const rows = Math.ceil(length / 3), columns = Math.ceil(width / 3)
  let prev
  for (let i = 0; i <= rows; i++) {
    const v = z + length * i / rows
    const row = []
    for (let j = 0; j <= columns; j++) {
      const u = x + dx * i / rows + width * (j / columns - 0.5)
      const h = ground(u, v) + (i === 0 || i === rows ? -0.32 : 0.16)
      row.push([u, h, v])
      if (prev && j) bands.push([prev[j - 1], row[j - 1], row[j], prev[j]])
    }
    prev = row
  }
  faces(b, colour, bands)
}

export function approach(b, site, panel, night, ground) {
  railing(b, ground, [-19, -10.6], [13.5, -14.95], 14)
  railing(b, ground, [-5.4, 14.5], [19, 13.41], 11)
}

export function accessRoad(b, { south }, panel, night, ground) {
  const length = south ? 74 : 94.2
  const dx = south ? 6 : 11.6
  ploughed(b, ground, -dx / 2, -length / 2, dx, length, 5.9, road)
  for (const z of south ? [-34.4, 6] : [-27.1, 9.9, 40.9]) lamp(b, ground, 3.25 + z * dx / length, z, night)
}

// Muted cars in the two small lots beside the station. Pitch each car
// along the cross-slope so that its tyres meet the ploughed surface.
function car(b, ground, x, z, k) {
  const y = ground(x, z) + 0.16
  const slope = (ground(x + 2, z) - ground(x - 2, z)) / 4
  const tilt = Math.atan(slope), rotation = [0, 0, tilt]
  const h = k % 3 === 0 ? 1.75 : 1.46
  const paint = parked[k % parked.length]
  const back = k % 2 ? 1 : -1
  b.box(x, y + 0.59, z, 4.23, 0.79, 1.82, paint, 0, rotation)
  const ring = (length, width, up, shift) => sides.flatMap(s => [s, -s].map(t => {
    const u = s * length + shift * back
    return [x + u, y + up + u * slope, z + t * width]
  }))
  const sill = ring(1.66, 0.87, 0.96, 0.26), top = ring(1.14, 0.76, h, 0.37)
  faces(b, glass, sill.map((p, i) => [p, sill[(i + 1) % 4], top[(i + 1) % 4], top[i]]))
  b.box(x + 0.37 * back, y + h + 0.37 * slope * back, z, 2.37, 0.14, 1.58, k % 4 ? snow : paint, 0, rotation)
  for (const s of sides) {
    b.cyl(x + 1.38 * s, y + 0.28 + 1.38 * slope * s, z, 0.34, 1.96, slate, 0.34, [Math.PI / 2, 0, 0], 7)
    b.box(x + 0.39 * back, y + h / 2 + 0.51, z + 0.8 * s, 0.1, h - 0.92, 0.15, paint, 0, rotation)
    b.box(x - 2.11, y + 0.67 - 2.11 * slope, z + 0.56 * s, 0.14, 0.2, 0.52, k % 2 ? snow : pad, 0, rotation)
  }
  b.box(x - 2.12, y + 0.36 - 2.12 * slope, z, 0.095, 0.14, 1.72, slate, 0, rotation)
  b.box(x - 2.13, y + 0.53 - 2.13 * slope, z, 0.083, 0.146, 0.51, snow, 0, rotation)
}

export function parking(b, { south }, panel, night, ground) {
  const width = south ? 15 : 30
  const length = south ? 32 : 45
  ploughed(b, ground, 0, -length / 2, 0, length, width, [0.36, 0.39, 0.41, 8])
  for (const k of sides) {
    const z = k * (length / 2 - 3.1)
    lamp(b, ground, width / 2 - 0.6, z, night)
    const x = 1.8 * k
    wall(b, x, z, 3.2, 1.2, ground(x, z) - 0.9, ground(x, z) + 0.76, snow)
  }
  for (let i = 0; i < (south ? 8 : 12); i++) {
    const z = (i - (south ? 3.5 : 5.5)) * 2.94
    if (i % 5 !== 3) car(b, ground, width / 2 - 3.6, z, i)
    if (!south && i % 4 !== 1) car(b, ground, -width / 2 + 3.9, z, 12 + i)
  }
}

import { fir, footing, glass, lit, plaster, roof, sides, slate, snow, stone, wall } from './architecture.js'

function cross(b, x, y, z, height, paint) {
  b.box(x, y + height / 2, z, height * 0.075, height, height * 0.075, paint)
  b.box(x, y + height * 0.71, z, height * 0.57, height * 0.077, height * 0.08, paint)
}

function bell(b, y, z, width) {
  for (const k of sides) {
    b.box(k * width * 0.39, y + 0.7, z, width * 0.22, 1.86, 0.48, plaster)
  }
  b.box(0, y + 1.58, z, width, 0.28, 0.49, plaster)
  b.cyl(0, y + 0.97, z, width * 0.26, 0.73, stone, width * 0.12, null, 8)
  b.cyl(0, y + 0.56, z, width * 0.3, 0.17, slate, width * 0.22, null, 8)
  b.cyl(0, y + 1.95, z, width * 0.88, 0.72, slate, 0.04, [0, Math.PI / 4, 0], 4)
  cross(b, 0, y + 2.21, z, 1.38, slate)
}

export function notreDame(b, site, panel, night, ground) {
  const lime = [0.87, 0.72, 0.46, 8]
  const low = footing(ground, 0, 0, 8.5, 13.1, 3)
  // Two offset roof heights and a narrower chancel on the uphill side.
  wall(b, 0, 3, 8.36, 7.24, low, 5.2, lime)
  roof(b, 0, 5.2, 3, 8.36, 7.24, 1.76, lime, false, 0.33)
  wall(b, 0, -3.09, 5.45, 5.28, low, 5.05, lime)
  roof(b, 0, 5.05, -3.09, 5.45, 5.28, 1.34, lime, false, 0.25)
  b.cyl(0, (low + 5.04) / 2, -5.68, 2.69, 5.04 - low, lime, 2.69, null, 10)
  b.cyl(0, 5.64, -5.68, 2.89, 1.31, slate, 0.17, null, 10)
  for (const k of sides) {
    b.box(k * 4.21, 4.13, 3.8, 0.11, 1.3, 0.82, fir)
    b.box(k * 4.21, 1.21, 3.8, 0.11, 1.22, 0.81, fir)
    b.box(k * 2.75, 4.24, -3.67, 0.11, 1.13, 0.9, fir)
    b.box(k * 2.78, 4.87, -3.67, 0.22, 0.12, 1.21, stone)
  }
  b.box(0, 0.76, 6.66, 1.92, 3.98, 0.2, fir)
  bell(b, 6.76, 6.03, 1.36)
  const base = ground(-3.41, 14.61)
  cross(b, -3.41, base - 0.52, 14.61, 4.58, fir)
}

// The cross itself is on the knoll above Grande Gargouille. The picnic
// deck that bears its name is a different place, beside Pelvoux.
export function noreCross(b) {
  b.box(0, -0.18, 0, 0.94, 1.03, 0.92, stone)
  cross(b, 0, 0.31, 0, 2.84, fir)
}

export function saintJean(b, site, panel, night, ground) {
  wall(b, 0, 0, 5.4, 9.5, footing(ground, 0, 0, 5.4, 9.5), 4.8, plaster)
  roof(b, 0, 4.8, 0, 5.4, 9.5, 1.71, plaster, false, 0.26)
  bell(b, 6.19, 4.45, 1.56)
  b.cyl(0, 2.27, 4.78, 1.06, 0.15, stone, 1.06, [Math.PI / 2, 0, 0], 12)
  b.box(0, 1.03, 4.81, 2.12, 2.51, 0.15, stone)
  b.box(0, 1.13, 4.86, 1.75, 3.17, 0.21, fir)
  b.cyl(0, 4.07, 4.84, 0.54, 0.18, stone, 0.54, [Math.PI / 2, 0, 0], 12)
  b.cyl(0, 4.07, 4.97, 0.39, 0.13, glass, 0.39, [Math.PI / 2, 0, 0], 12)
  b.box(2.74, 4.28, 0.8, 0.12, 0.85, 0.67, fir)
  const y = ground(1.87, 8.52)
  b.box(1.87, y, 8.52, 1.17, 1.16, 1.17, stone)
  cross(b, 1.87, y + 0.5, 8.52, 3.55, fir)
}

function lancets(b, radius, y, night) {
  for (let i = 0; i < 4; i++) b.group(0, 0, 0, i * Math.PI / 2, () => {
    for (const k of sides) {
      const x = k * radius * 0.39
      b.box(x, y, radius + 0.07, radius * 0.46, 2.4, 0.16, night ? lit : slate)
      b.cyl(x, y + 1.17, radius + 0.07, radius * 0.23, 0.16, night ? lit : slate, radius * 0.23, [Math.PI / 2, 0, 0], 8)
    }
  })
}

export function saintPierre(b, site, panel, night, ground) {
  const base = footing(ground, 0, 0, 14, 30, 4)
  const pane = night ? lit : glass
  wall(b, 0, 1.31, 10.1, 23.88, base, 8.41, plaster)
  roof(b, 0, 8.41, 1.31, 10.1, 23.88, 3.55, plaster)
  // Plain west porch below the tribune, projecting vestry to the north.
  const door = ground(0, 13.25)
  b.box(0, door + 1.24, 13.26, 2.33, 3.53, 0.27, fir)
  b.box(-1.92, door + 1.67, 13.31, 0.86, 0.59, 0.19, stone)
  b.box(0, 6.62, 13.31, 1.26, 1.64, 0.21, pane)
  wall(b, -5.13, 6, 5.18, 8.93, base, 6.9, plaster)
  roof(b, -5.13, 6.9, 6, 5.18, 8.93, 1.77, plaster)
  for (const k of sides) {
    wall(b, k * 5.39, 0, 3.32, 4.16, base, 6.07, plaster)
    roof(b, k * 5.39, 6.07, 0, 3.32, 4.16, 1.46, plaster)
    b.box(k * 7.08, 3.41, 0, 0.15, 1.37, 0.81, pane)
    b.box(k * 5.11, 5, -5.16, 0.15, 2.14, 1.18, pane)
  }
  for (const z of [3.97, 8.01]) b.box(-7.74, 4.55, z, 0.18, 1.54, 1.18, pane)
  b.box(5.11, 6.72, 5.47, 0.15, 1.55, 1.12, pane)
  b.group(2.75, 0, -13.27, 0.15, () => {
    wall(b, 0, 0, 5.8, 5.8, base, 17.4, plaster)
    b.box(2.94, 6.37, 0, 0.14, 2.54, 2.22, [0.98, 0.92, 0.78, 8])
    b.box(2.99, 3.3, 0, 0.14, 1.23, 1.06, glass)
    for (const y of [10.26, 13.9, 17.4]) b.box(0, y, 0, 6.27, 0.37, 6.27, plaster)
    for (const y of [11.8, 15.36]) lancets(b, 2.9, y, night)
    b.cyl(0, 22.09, 0, 3.18, 9.47, stone, 0.11, null, 8)
    for (const x of sides) for (const z of sides) {
      b.cyl(x * 2.45, 19.2, z * 2.45, 0.91, 3.48, stone, 0.06, [0, Math.PI / 4, 0], 4)
    }
    cross(b, 0, 26.65, 0, 1.93, slate)
  })
}

// The Collégiale faces the Place du Temple. Its apse is on the ramparts.
export function collegiale(b, night) {
  const tuff = [0.71, 0.57, 0.41, 8]
  const tower = night ? [0.82, 0.33, 0.088, 29] : plaster
  wall(b, 0, 0, 24.9, 35.6, -23, 17.4, tuff)
  roof(b, 0, 17.4, 0, 24.9, 35.6, 8.65, tuff, false, 0.65, slate)
  b.cyl(0, -2.94, -15.62, 9.1, 40.64, tuff, 9.1, null, 8)
  b.cyl(0, 21.08, -15.62, 9.69, 7.79, slate, 0.94, null, 8)
  for (const k of sides) {
    b.box(k * 13.03, 2, -3.5, 4, 30, 12.3, tuff)
    b.box(k * 15.09, 13.28, -3.5, 0.28, 5.82, 2, night ? lit : slate)
    for (const z of [-8.71, -0.02]) b.box(k * 15.09, 9.8, z, 0.68, 15, 0.74, plaster)
    for (const z of [4, 8.98, -13.39]) b.box(k * 12.52, 12.13, z, 0.27, 6.11, 1.49, night ? lit : slate)
    b.group(k * 9.37, 0, 14.35, 0, () => {
      wall(b, 0, 0, 8.65, 8.65, -17, 18.5, plaster)
      wall(b, 0, 0, 8.65, 8.65, 18.5, 30.25, tower)
      for (const y of [20.4, 25.3, 30.18]) b.box(0, y, 0, 9.42, 0.91, 9.42, tuff)
      for (const y of [22.38, 27.35]) lancets(b, 4.33, y, false)
      b.cyl(0, 31.32, 0, 5.04, 2.42, slate, 4.44, null, 8)
      b.cyl(0, 33.65, 0, 4.44, 2.28, slate, 1.48, null, 8)
      b.cyl(0, 35.81, 0, 1.41, 2.14, tuff, 1.41, null, 8)
      b.cyl(0, 37.93, 0, 1.61, 2.21, slate, 0.15, null, 8)
      cross(b, 0, 38.83, 0, 2.61, slate)
    })
  }
}

export function sainteCatherine(b, site, panel, night) {
  b.group(0, 0, 0, -1.12, () => {
    wall(b, 0, 0, 12.8, 37, -8, 9.5, stone)
    roof(b, 0, 9.5, 0, 12.8, 37, 3.2, stone)
    const pane = night ? lit : glass
    for (const k of sides) {
      b.box(k * 4.59, 5.45, 18.58, 1.6, 4.82, 0.19, pane)
      b.cyl(k * 4.59, 7.79, 18.58, 0.8, 0.2, pane, 0.8, [Math.PI / 2, 0, 0], 8)
      wall(b, k * 2.35, 21.33, 0.42, 0.46, -3, 4.43, plaster)
    }
    b.box(0, 5.12, 20.48, 6.16, 0.37, 3.48, slate, 0, [0.47, 0, 0])
    b.box(0, 5.33, 20.59, 6.21, 0.21, 3.54, snow, 0, [0.47, 0, 0])
    for (const k of sides) for (let i = -2; i <= 2; i++) {
      b.box(k * 6.46, 5.3, i * 6.14, 0.27, 4.7, 1.75, pane)
      b.cyl(k * 6.47, 7.61, i * 6.14, 0.89, 0.28, pane, 0.89, [0, 0, Math.PI / 2], 8)
      b.box(k * 6.64, 3, i * 6.14, 0.63, 0.24, 2.24, plaster)
      b.box(k * 6.64, 4.3, i * 6.14 + 2.71, 0.71, 9.64, 0.8, plaster)
    }
    b.group(0, 0, 17.12, 0, () => {
      wall(b, 0, 0, 5.63, 5.63, -6, 21, plaster)
      b.box(0, 2.13, 2.85, 3.31, 4.36, 0.16, fir)
      b.cyl(0, 8.19, 2.85, 1.32, 0.17, stone, 1.32, [Math.PI / 2, 0, 0], 14)
      b.cyl(0, 8.19, 2.96, 1.06, 0.12, pane, 1.06, [Math.PI / 2, 0, 0], 14)
      b.box(0, 15.58, 0, 6.24, 0.42, 6.24, stone)
      for (let i = 0; i < 4; i++) b.group(0, 0, 0, i * Math.PI / 2, () => {
        for (const k of sides) {
          b.box(k * 1.05, 17.99, 2.85, 1.5, 3.52, 0.21, slate)
          b.cyl(k * 1.05, 19.68, 2.85, 0.75, 0.22, slate, 0.75, [Math.PI / 2, 0, 0], 8)
        }
        b.cyl(0, 14.13, 2.87, 0.84, 0.19, snow, 0.84, [Math.PI / 2, 0, 0], 10)
        b.box(0, 14.41, 2.99, 0.095, 0.64, 0.08, slate)
        b.box(0.18, 14.24, 2.99, 0.49, 0.095, 0.08, slate, 0, [0, 0, 0.48])
      })
      b.cyl(0, 22.09, 0, 4.82, 2.3, slate, 0.11, [0, Math.PI / 4, 0], 4)
      b.box(0, 24.03, 0, 0.15, 2.12, 0.15, slate)
      b.box(0, 24.46, 0, 1.15, 0.15, 0.15, slate)
    })
  })
}

import { CylinderGeometry } from 'three'

const black = [0.026, 0.036, 0.047, 8]
const anthracite = [0.065, 0.077, 0.092, 9]
const steel = [0.29, 0.35, 0.42, 9]
const light = [0.65, 0.72, 0.76, 9]
const blue = [0.014, 0.14, 0.39, 8]
const red = [0.85, 0.023, 0.011, 8]
const orange = [1.32, 0.19, 0.012, 8]
const snow = [0.96, 1, 1.08, 23]
const wood = [0.23, 0.104, 0.047, 8]
const stone = [0.39, 0.34, 0.29, 8]
const glass = night => night ? [1.39, 0.72, 0.25, 29] : [0.032, 0.084, 0.14, 9]
const sides = [-1, 1]
const fixed = new Set(['Rocher Blanc', 'Croix la Nore', 'Aiguillette', 'Cucumelle', 'Yret', 'Cibouït', 'Lauzières', 'Aya'])
const cabins = { Ratier: 'red', Aravet: 'egg', Pontillas: 'graphite' }
const four = new Set(['Bachas', 'Casse du Bœuf', 'Orée du Bois'])

// Match the original Alphand pack as well as the resort catalog.
export function installation(lift) {
  const name = lift.name?.replace(/^(TSD|TCD)\d+ /, '')
  if (lift.type === 'chair_lift') {
    if (fixed.has(name)) return { type: 'fixed', seats: name === 'Yret' ? 3 : 4 }
    return { type: 'detachable', seats: four.has(name) ? 4 : 6 }
  }
  if (lift.type === 'gondola') {
    return { type: 'gondola', colour: cabins[name] ?? (name.startsWith('Prorel') ? 'white' : 'blue') }
  }
  if (lift.type === 'cable_car') return { type: 'tram' }
  if (lift.type === 'magic_carpet' || lift.type === 'rope_tow') return { type: lift.type }
  return { type: 'platter' }
}

// Return wheels with a visible rim, hub and crossed spokes.
function bullwheel(b, h, r, paint) {
  b.cyl(0, h, 0, 0.42, 0.51, steel, 0.42, null, 10)
  for (let i = 0; i < 4; i++) b.box(0, h, 0, r * 2, 0.17, 0.13, paint, 0, [0, Math.PI * i / 4, 0])
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8
    b.box(Math.sin(a) * r, h, Math.cos(a) * r, r * 0.405, 0.33, 0.17, paint, 0, [0, a, 0])
  }
}

function support(b, z, h, r) {
  b.cyl(0, h / 2 - 1, z, r, h + 2, steel, r * 0.76, null, 9)
  b.cyl(0, 0.87, z, r + 0.23, 2.45, orange, r + 0.23, null, 9)
  b.cyl(0, 1.71, z, r + 0.24, 0.12, light, r + 0.24, null, 9)
}

function starter(b, n, x, z) {
  for (let i = 0; i <= n; i++) {
    const p = x + (i - n / 2) * 0.67
    b.box(p, 0.5, z, 0.115, 1.55, 0.19, steel)
    b.box(p, 1.18, z, 0.145, 0.24, 0.24, red)
    if (i !== n) b.box(p + 0.3, 0.84, z, 0.54, 0.064, 0.085, orange)
  }
}

function chairStation(b, lift, panel, h, gauge, top, night, spec) {
  const { seats, type } = spec
  support(b, 0, h, 0.53)
  bullwheel(b, h, gauge, steel)
  if (type === 'fixed') {
    // Older fixed-grip lifts have a short motor housing above an exposed wheel.
    b.box(0, h + 0.46, 0, gauge * 2 + 0.64, 0.45, 1.15, steel)
    b.box(0, h + 1.32, 0, 3.35, 1.55, 4.52, blue)
    b.box(0, h + 2.19, 0, 3.64, 0.26, 4.8, snow)
    for (const k of sides) {
      b.box(k * 1.68, h + 1.37, 0, 0.2, 0.67, 3.67, anthracite)
      b.box(k * gauge, h - 0.3, top ? 2 : -2, 0.25, 0.38, 3.5, steel)
      b.group(0, h + 1.25, k * 2.29, k === 1 ? 0 : Math.PI, () => panel(b, lift.name, 0, 0, 0, 3.3, 0.8))
    }
  } else {
    // Long, open-bottomed detachable terminal with dark wraparound glazing.
    const short = seats === 4
    const width = short ? 3.78 : 4.26, depth = short ? 4.6 : 6.7
    const facing = top ? 1 : -1
    support(b, facing * depth * 0.85, h, 0.46)
    for (const [dy, size, offset, paint] of [[-0.18, 1.02, 0, black], [0.92, 1.19, -0.07, glass(night)],
      [1.72, 0.52, 0.17, anthracite], [2.05, 0.18, 0.28, snow]]) {
      const r = width + offset
      b.box(0, h + dy, 0, 2 * r, size, depth * 2, paint)
      // Rounded return end. The line side stays flat where chairs enter.
      b.emit(new CylinderGeometry(r, r, size, 10, 1, false, facing === -1 ? -Math.PI / 2 : Math.PI / 2, Math.PI)
        .translate(0, h + dy, -depth * facing), paint)
    }
    for (const k of sides) {
      for (let i = -3; i <= 3; i++) b.box(k * width, h + 0.91, i * depth / 3, 0.14, 1.25, 0.085, anthracite)
      b.box(k * width, h + 0.31, 0, 0.11, 0.074, depth * 2, light)
      b.group(k * (width + 0.08), h - 0.16, 0, k * Math.PI / 2, () => panel(b, lift.name, 0, 0, 0, 4, 0.94))
      b.box(k * gauge, h - 0.64, facing * depth, 0.24, 0.33, 3.1, steel)
    }
    b.group(0, h + 0.69, -facing * (depth + width), facing === 1 ? Math.PI : 0, () => {
      b.box(0, 0, 0, 4.71, 1.23, 0.17, black)
      panel(b, lift.name, 0, 0, 0.1, 4.52, 1.1)
    })
  }
  if (!top) starter(b, seats, gauge, type === 'fixed' ? 4.6 : 8.6)
}

function towStation(b, lift, panel, h, gauge, top) {
  support(b, 0, h, 0.28)
  bullwheel(b, h, gauge, red)
  if (!top) {
    // Hopper of perches on the loading side beside the return rail.
    b.box(0, h + 0.85, 0, 1.85, 1.14, 2.65, steel)
    b.box(0, h + 1.49, 0, 2.18, 0.23, 2.89, snow)
    b.box(gauge, h - 0.49, 0, 0.19, 0.25, 3.6, anthracite)
    for (let i = 0; i < 6; i++) {
      const z = i * 0.27 - 0.6
      b.rod([gauge, h - 0.43, z], [gauge + 0.6, 0.58, z + 0.56], 0.047, light, 0.047, 4)
      b.cyl(gauge + 0.6, 0.58, z + 0.56, 0.19, 0.1, red, 0.15, null, 8)
    }
    starter(b, 1, gauge, 3.5)
  } else {
    b.box(0, h + 0.42, 0, 0.65, 0.41, 5, steel)
    b.rod([0, h + 0.4, -2.4], [0, -0.6, -4.4], 0.066, steel)
  }
  b.group(0, h - 1.09, top ? -0.48 : 0.48, top ? Math.PI : 0, () => {
    b.box(0, 0, 0, 2.82, 0.81, 0.12, steel)
    panel(b, lift.name, 0, 0, 0.08, 2.7, 0.68)
  })
}

const aravetBlue = [0.062, 0.237, 0.475, 8]
const enamel = [0.82, 0.84, 0.84, 8]

// Aravet’s small four-place SP76 cabins have a round body, narrow dark
// window band, outside ski basket and a bent hanger.
export function aravetCabin(b, near) {
  function shell(y, top, base, height, paint) {
    b.emit(new CylinderGeometry(top, base, height, near ? 12 : 8)
      .scale(1.09, 1, 0.92).translate(0, y, 0), paint)
  }
  shell(-3.99, 0.93, 0.68, 0.46, enamel)
  shell(-3.64, 0.94, 0.93, 0.25, enamel)
  shell(-3.11, 0.78, 0.956, 0.81, glass(false))
  shell(-2.61, 0.65, 0.79, 0.21, enamel)
  b.rod([0.38, -2.52, 0], [0.72, -1.75, 0], 0.077, steel, 0.077, 5)
  b.rod([0.72, -1.75, 0], [0, -0.02, 0], 0.078, steel, 0.07, 5)
  b.box(0, -0.03, 0, 0.28, 0.2, 0.94, anthracite)
  if (!near) return
  shell(-3.52, 0.972, 0.972, 0.048, black)
  for (let j = 0; j < 8; j++) {
    const c = Math.cos(j * Math.PI / 4), s = Math.sin(j * Math.PI / 4)
    b.rod([1.04*c,-3.53,0.88*s], [0.855*c,-2.69,0.732*s], 0.038, enamel, 0.034, 4)
  }
  for (const side of sides) {
    b.box(side * 1.05, -3.72, 0, 0.16, 0.41, 0.39, anthracite)
    b.box(side * 1.07, -3.49, 0, 0.22, 0.07, 0.48, steel)
  }
}

export function aravetTower(b, h, gauge, near) {
  b.cyl(0, h/2 - 0.8, 0, 0.48, h + 1.6, aravetBlue, 0.32, null, 8)
  b.box(0, h - 0.33, 0, gauge*2 + 0.4, 0.32, 0.42, aravetBlue)
  b.box(0, h + 1.37, 0, 2.58, 0.19, 0.24, aravetBlue)
  for (const k of sides) {
    b.rod([0,h-0.38,0], [k*1.17,h+1.36,0], 0.091, aravetBlue, 0.085, 4)
    b.rod([k*1.17,h+1.36,0], [k*gauge,h-0.26,0], 0.082, aravetBlue, 0.087, 4)
    b.box(k*gauge,h-0.37,0,0.23,0.35,4.27,aravetBlue)
    if (near) for (let j = -3; j <= 3; j++) {
      b.cyl(k*gauge,h-0.22,j*0.61,0.22,0.34,anthracite,0.22,[0,0,Math.PI/2],7)
    }
  }
  if (near) b.cyl(0,0.8,0,0.68,2.52,orange,0.68,null,8)
}

function aravetBase(b, lift, panel, h, night) {
  // The old blue line enters a white, open shed at the foot of the piste.
  const back = 9.5, front = -4.7
  b.box(0, h/2 - 0.53, back, 13, h+4, 0.43, enamel)
  b.box(0, h+1.84, 2.36, 13.66, 0.56, 15.18, enamel)
  b.box(0, h+2.25, 2.36, 13.73, 0.32, 15.2, snow)
  b.box(0, h-8.73, 2.36, 12.6, 5.61, 14.76, stone)
  b.box(0, h-5.83, 2.36, 12.6, 0.58, 14.76, steel)
  b.box(0, h-2.56, back-0.32, 12.17, 5.98, 0.2, anthracite)
  b.box(0, h-5.11, 3.63, 2.8, 0.98, 9.91, anthracite)
  b.box(0, h-4.56, 3.63, 2.85, 0.19, 9.97, light)
  for (const z of [-3.6, 0, 3.6, 7.2]) {
    b.box(0, h+0.79, z, 12.57, 0.23, 0.21, light)
    for (const k of sides) {
      b.rod([k*5.7,h+0.79,z], [k*4.28,h+1.77,z], 0.077, steel, 0.077, 4)
      b.box(k*5.86,h-2.36,z,0.19,6.52,0.19,steel)
    }
  }
  b.box(0, h+1.06, front, 12.82, 0.82, 0.4, enamel)
  for (const k of sides) {
    b.box(6.39*k, h/2-0.42, 2.36, 0.31, h+4, 14.43, enamel)
    for (let i=0; i<6; i++) {
      b.box(k*6.58, h-2.51, -3.21+i*2.19, 0.11, 1.47, 1.66, glass(night))
      b.box(k*6.47, h/2, -4.21+i*2.19, 0.27, h+3, 0.14, light)
    }
    b.box(k*2.76, h+0.12, 0.34, 0.34, 0.6, 13.3, aravetBlue)
    b.rod([k*6.04,h-2.74,front], [k*3.86,h+0.76,front], 0.115, enamel, 0.115, 5)
  }
  b.group(0,h+1.28,front-0.27,Math.PI,() => panel(b,lift.name,0,0,0,5.25,1.31))
  b.group(6.61,h+0.17,2,Math.PI/2,() => panel(b,lift.name,0,0,0,5.25,1.31))
  aravetTower(b,h,2.76,true)
}

// A covered boarding gallery. The Méa end of Pontillas projects out from
// the timber gable on a slender pier, with sloped glass shoulders.
function gondolaStation(b, lift, panel, h, top, night, spec) {
  const prorel = spec.colour === 'white'
  const mea = top && spec.colour === 'graphite'
  const trim = prorel ? light : wood
  const depth = mea ? 16 : 9.5
  const z = mea ? 2 : 0
  b.box(0, h * 0.5 - 1.7, z, 12.63, h + 3.4, 10.1, stone)
  b.box(0, h + 0.78, z, 12.9, 2.45, 10.38, trim)
  b.box(0, h + 2.4, z, 8.79, 1.45, 10.38, trim)
  b.box(0, h + 3.3, z, 5.01, 1.03, 10.38, trim)
  b.box(0, h + 4.02, z, 1.59, 0.59, 10.38, trim)
  for (const k of sides) {
    b.box(k * 3.42, h + 3.06, z, 7.61, 0.35, 11.6, anthracite, 0, [0, 0, -0.398 * k])
    b.box(k * 3.42, h + 3.35, z, 7.66, 0.26, 11.65, snow, 0, [0, 0, -0.398 * k])
    b.box(6.39 * k, h - 2.38, z, 0.27, 2.84, 9.42, glass(night))
    for (let j = -4; j <= 4; j++) b.box(k * 6.56, h - 2.38, z + j * 1.15, 0.16, 3.37, 0.14, trim)
    b.box(6.89 * k, h - 4.06, z, 1.73, 0.49, 10.5, anthracite)
    b.group(k * 6.51, h + 0.73, z, k * Math.PI / 2, () => panel(b, lift.name, 0, 0, 0.04, 6.5, 1.62))
    b.box(0, h + 1.74, z + k * 5.25, 7.34, 1.15, 0.17, glass(night))
    for (let j = -2; j <= 2; j++) b.box(j * 1.71, h + 1.74, z + k * 5.37, 0.18, 1.26, 0.17, trim)
  }
  b.group(0, 0, 0, top ? 0 : Math.PI, () => {
    const d = depth + 2.4
    b.box(0, h - 2.74, 5.14 + z, 9.1, 5.43, 0.29, black)
    b.box(0, h + 0.51, d - depth / 2, 9, 1.87, depth, glass(night))
    b.box(0, h + 1.59, d - depth / 2, 7.56, 0.33, depth, anthracite)
    b.box(0, h + 1.84, d - depth / 2, 7.48, 0.18, depth, snow)
    for (const k of sides) {
      b.box(k * 4.42, h - 0.48, d - depth / 2, 0.47, 0.42, depth, prorel ? light : blue)
      b.box(k * 4.06, h + 1.45, d - depth / 2, 0.93, 0.24, depth, steel, 0, [0, 0, k * -0.59])
      for (let i = 0; i < depth - 3; i += 1.28) b.box(k * 4.5, h + 0.58, d - i, 0.1, 2, 0.084, steel)
    }
    support(b, d - 2.6, h, 0.43)
    panel(b, lift.name, 0, h + 0.53, d + 0.04, 6.3, 1.51)
  })
}

// Wide twin bays for the red reversible cabins. The two portals are
// separated by a high pier and spanned by a pitched truss and stone wings.
function tramStation(b, lift, panel, h, top, night) {
  b.group(0, 0, 0, top ? 0 : Math.PI, () => {
    const finish = top ? stone : wood
    b.box(0, h / 2 - 1.4, -6.2, 18, h + 6, 3.81, finish)
    b.box(0, h / 2 - 1, 0, 4.22, h + 5.7, 11.4, finish)
    b.box(0, h + 1.46, 0, 18.21, 2.37, 13.45, finish)
    b.box(0, h + 3.15, 0, 12.06, 1.31, 13.45, wood)
    b.box(0, h + 4.16, 0, 6.66, 1.1, 13.45, wood)
    b.box(0, h + 4.95, 0, 2.83, 0.64, 13.45, wood)
    for (const k of sides) {
      b.box(8.35 * k, h / 2 - 1, 0, 1.39, h + 5.7, 13.41, finish)
      b.box(8.37 * k, h / 2, 6.78, 1.61, h + 0.6, 0.27, red)
      b.box(9.1 * k, h - 2.52, -0.5, 0.22, 3.1, 10.87, glass(night))
      for (let i = -3; i <= 3; i++) b.box(9.28 * k, h - 2.52, i * 1.6 - 0.5, 0.16, 3.27, 0.14, finish)
      b.box(k * 4.78, h + 3.72, 0, 10.34, 0.46, 16.56, anthracite, 0, [0, 0, -k * 0.33])
      b.box(k * 4.78, h + 4.07, 0, 10.39, 0.26, 16.58, snow, 0, [0, 0, -k * 0.33])
      b.box(k * 5.16, h - 7.22, 0.42, 5.78, 0.56, 12.21, anthracite)
      b.box(k * 5.16, h - 7.16, 6.59, 5.78, 0.41, 0.2, red)
      b.box(k * 5.16, h - 0.21, 0.65, 0.49, 0.47, 12.22, steel)
      b.group(k * 9.28, h + 0.8, 0, k * Math.PI / 2, () => panel(b, lift.name, 0, 0, 0.03, 7.56, 1.8))
    }
    b.box(0, h + 1.34, 6.87, 18.5, 2.23, 0.36, anthracite)
    panel(b, lift.name, 0, h + 1.34, 7.07, 8.26, 2.02)
  })
}

export function terminal(b, lift, panel, height, gauge, top, night) {
  const spec = installation(lift)
  if (spec.type === 'tram') tramStation(b, lift, panel, height, top, night)
  else if (spec.colour === 'egg' && !top) aravetBase(b, lift, panel, height, night)
  else if (spec.type === 'gondola') gondolaStation(b, lift, panel, height, top, night, spec)
  else if (spec.type === 'platter') towStation(b, lift, panel, height, gauge, top)
  else chairStation(b, lift, panel, height, gauge, top, night, spec)
}

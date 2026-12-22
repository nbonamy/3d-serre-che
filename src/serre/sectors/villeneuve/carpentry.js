import { BufferGeometry, Float32BufferAttribute } from 'three'

export const timber = [0.19, 0.079, 0.035, 8]
export const larch = [0.52, 0.247, 0.095, 8]
export const pine = [0.76, 0.436, 0.175, 8]
export const stone = [0.39, 0.333, 0.27, 8]
export const lime = [0.74, 0.626, 0.471, 8]
export const chalk = [0.93, 0.89, 0.8, 8]
export const iron = [0.037, 0.046, 0.054, 9]
export const slate = [0.11, 0.126, 0.15, 8]
export const steel = [0.33, 0.38, 0.43, 9]
export const snow = [0.94, 1, 1.08, 23]
export const scarlet = [0.76, 0.027, 0.021, 8]
export const navy = [0.012, 0.042, 0.112, 8]
export const orange = [1.12, 0.148, 0.012, 8]
export const glass = [0.028, 0.072, 0.117, 9]
const glow = [1.32, 0.68, 0.23, 29]
export const pane = lit => lit ? glow : glass

// Extrude a triangular end wall along the ridge. Each triangle has its own normals.
function infill(b, x, y, z, w, d, rise, apex, color) {
  const end = side => [[x - w / 2, y], [x + w / 2, y], [x + apex, y + rise]]
    .map(([u, v]) => [u, v, z + side * d / 2])
  const [a, c, e] = end(1), [f, g, h] = end(-1)
  const faces = [a, c, e, f, h, g, a, e, f, f, e, h, c, g, e, g, h, e]
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(faces.flat(), 3))
  b.emit(geometry, color)
}

export function gable(b, x, y, z, w, d, rise, end = timber, trim = slate, cap = 0.24, overhang = 0.58) {
  infill(b, x, y, z, w, d, rise, 0, end)
  const pitch = Math.atan(2 * rise / w)
  const span = w / 2 + overhang
  for (const k of [-1, 1]) {
    const rot = [0, 0, -pitch * k]
    const u = x + k * span / 2, v = y + rise - span * rise / w
    const width = (span + 0.12) / Math.cos(pitch)
    b.box(u, v, z, width, 0.24, d + 2 * overhang, trim, 0, rot)
    if (cap) b.box(u, v + (cap + 0.21) / (2 * Math.cos(pitch)), z, width + 0.06, cap, d + 2 * overhang + 0.08, snow, 0, rot)
  }
}

// Single slope falling to the right, with a projecting eave over the terrace.
export function shed(b, x, y, z, w, d, rise, end, cap = 0.15) {
  infill(b, x, y, z, w, d, rise, -w / 2, end)
  const pitch = Math.atan(rise / w)
  const width = (w + 1.5) / Math.cos(pitch)
  const rot = [0, 0, -pitch]
  b.box(x, y + rise / 2, z, width, 0.29, d + 2, iron, 0, rot)
  b.box(x, y + rise / 2 + 0.14 + cap / 2, z, width + 0.06, cap, d + 2.06, snow, 0, rot)
  for (let u = -w / 2 + 0.4; u < w / 2; u += 1.3) {
    b.box(x + u, y + rise * (0.5 - u / w) - 0.23, z + d / 2 + 0.44, 0.18, 0.26, 1, timber)
  }
}

// Elevations are local, from snow zero. Sink walls past the lowest downhill corner.
export function wall(b, x, z, w, d, bottom, top, color) {
  b.box(x, (top + bottom) / 2, z, w, top - bottom, d, color)
}

export function windowBay(b, x, y, z, w, h, lit, count = 2, frame = timber) {
  b.box(x, y, z, w + 0.18, h + 0.18, 0.16, frame)
  b.box(x, y, z + 0.09, w, h, 0.08, pane(lit))
  for (let i = 1; i < count; i++) b.box(x + w * (i / count - 0.5), y, z + 0.14, 0.085, h, 0.1, frame)
}

export function sign(b, panel, x, y, z, w, color = timber) {
  b.box(x, y, z + 0.09, w + 0.25, w / 4 + 0.24, 0.22, color)
  panel(x, y, z + 0.22, w, w / 4)
}

export function flue(b, x, y, z, w = 0.7) {
  b.box(x, y - 1.35, z, w, 2.7, w, stone)
  b.box(x, y, z, w * 1.3, 0.14, w * 1.3, slate)
  b.cyl(x, y + 0.25, z, w * 0.32, 0.48, iron, w * 0.32, null, 8)
}

// The deck rests on individual piles driven down to the local ground.
export function deck(b, ground, x, y, z, w, d, bays, braces = false) {
  b.box(x, y - 0.16, z, w, 0.32, d, larch)
  for (const k of [-1, 1]) {
    const v = z + k * (d / 2 - 0.25)
    b.box(x, y - 0.41, v, w, 0.23, 0.28, timber)
    for (let i = 0; i <= bays; i++) {
      const u = x + (i / bays - 0.5) * (w - 0.56)
      const foot = ground(u, v) - 0.4
      if (foot >= y - 0.3) continue
      wall(b, u, v, 0.26, 0.26, foot, y - 0.3, pine)
      if (!braces || k < 0 || foot > y - 1.6) continue
      for (const side of [-1, 1]) {
        if (i + side < 0 || i + side > bays) continue
        b.box(u + side * 0.52, y - 1, v, 0.19, 1.49, 0.18, pine, 0, [0, 0, -side * 0.79])
      }
    }
  }
}

export function rail(b, x, y, z, w, posts, color = timber, cables = false) {
  for (let i = 0; i <= posts; i++) b.box(x + w * (i / posts - 0.5), y + 0.53, z, 0.12, 1.1, 0.12, color)
  b.box(x, y + 1.07, z, w + 0.15, 0.12, 0.16, color)
  for (const h of [0.32, 0.69]) b.box(x, y + h, z, w, cables ? 0.035 : 0.11, 0.06, cables ? steel : color)
}

export function rack(b, x, y, z) {
  b.box(x, y + 1.03, z, 3.8, 0.14, 0.18, timber)
  for (const k of [-1, 1]) {
    b.box(x + 1.69 * k, y + 0.27, z, 0.13, 1.79, 0.16, larch)
    b.box(x + 1.69 * k, y + 0.05, z, 0.2, 0.14, 1.05, timber)
  }
  for (const [i, color] of [navy, scarlet, chalk, orange, iron, navy].entries()) {
    const u = x - 1.25 + 0.48 * i, tilt = i % 2 ? -0.07 : 0.12
    for (const k of [-1, 1]) {
      b.box(u + k * 0.074, y + 0.82, z + 0.2, 0.111, 1.81, 0.062, color, 0, [-0.16, 0, tilt])
    }
    b.box(u, y + 0.7, z + 0.25, 0.27, 0.16, 0.11, iron)
  }
}

export function lounger(b, x, y, z, color) {
  const frame = color === larch ? timber : steel
  b.box(x, y + 0.67, z - 0.28, 0.7, 1.1, 0.1, color, 0, [-0.53, 0, 0])
  b.box(x, y + 0.26, z + 0.23, 0.7, 0.1, 0.63, color, 0, [-0.26, 0, 0])
  for (const k of [-1, 1]) {
    b.box(x + 0.32 * k, y + 0.13, z, 0.055, 0.06, 1.27, frame, 0, [-0.51, 0, 0])
    b.box(x + 0.32 * k, y + 0.13, z, 0.055, 0.06, 1.27, frame, 0, [0.51, 0, 0])
  }
}

export function steps(b, x, y, z, w, rise, length) {
  const count = Math.ceil(rise / 0.19)
  for (let i = 0; i < count; i++) {
    b.box(x, y - rise * (i + 0.5) / count, z + length * (i + 0.5) / count,
      w, 0.16, length / count + 0.08, timber)
  }
  for (const k of [-1, 1]) {
    const u = x + k * (w / 2 - 0.06)
    for (const h of [-0.12, 0.96]) {
      b.box(u, y + h - rise / 2, z + length / 2, 0.11, h > 0 ? 0.1 : 0.32,
        Math.hypot(rise, length), iron, 0, [Math.atan2(rise, length), 0, 0])
    }
    for (let i = 0; i <= 3; i++) b.box(u, y + 0.41 - rise * i / 3, z + length * i / 3, 0.08, 1.2, 0.08, steel)
  }
}

export function festoon(b, x, y, z, w, night) {
  const count = Math.round(w / 1.38)
  const point = i => [x + w * (i / count - 0.5), y - 0.56 * Math.sin(Math.PI * i / count), z]
  for (let i = 1; i <= count; i++) {
    const [u, v] = point(i)
    b.rod(point(i - 1), point(i), 0.026, iron, 0.026, 4)
    if (i !== count) b.cyl(u, v - 0.09, z, 0.093, 0.17, night ? glow : chalk, 0.063, null, 6)
  }
}

export function table(b, x, y, z, color) {
  b.box(x, y + 0.77, z, 1.45, 0.09, 0.78, timber)
  for (const k of [-1, 1]) {
    const u = x + 1.06 * k
    b.box(x + 0.5 * k, y + 0.36, z, 0.12, 0.76, 0.56, iron)
    b.box(u, y + 0.26, z, 0.22, 0.53, 0.43, iron)
    b.box(u, y + 0.5, z, 0.56, 0.11, 0.56, color)
    b.box(u + k * 0.27, y + 0.74, z, 0.075, 0.55, 0.56, color)
  }
}

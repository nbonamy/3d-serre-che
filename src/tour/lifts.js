import { groundLift } from '../serre/ground-lifts.js'
import { Matrix4 } from 'three'

const steel = [0.34, 0.4, 0.46, 9],
  dark = [0.035, 0.051, 0.07, 8],
  red = [0.95, 0.026, 0.008, 8]
const blue = [0.012, 0.11, 0.34, 8],
  glass = [0.027, 0.1, 0.18, 9],
  silver = [0.53, 0.61, 0.68, 9]
const pad = [1.28, 0.19, 0.012, 8],
  snow = [0.93, 0.98, 1.08, 23]
const { sin, cos, hypot, ceil, abs, min, max } = Math
const carrier = {
  chair_lift: 'chair',
  gondola: 'cabins',
  cable_car: 'tram',
  't-bar': 'bars',
  platter: 'platters',
  drag_lift: 'platters',
}

function station(b, name, panel, h, chair, night) {
  const size = chair ? 4.7 : 6.25
  const fascia = blue
  const windows = night ? [1.6, 0.84, 0.32, 29] : glass
  // The return bullwheel sits in the open throat of the terminal.
  for (const k of [-1, 1]) {
    b.box(k * (size - 0.5), h / 2 - 1, 0, 0.95, h + 2, 9, steel)
    b.box(k * (size - 0.5), 1.04, 3.98, 1.1, 2.4, 1.14, pad)
  }
  b.box(0, h, 0, 2 * size, 1.25, 10, fascia)
  b.box(0, h + 1.05, 0, 2 * size + 0.3, 1.41, 10.38, windows)
  for (const z of [-5.25, 5.25]) {
    for (let i = -2; i <= 2; i++) b.box(i * size * 0.43, h + 1, z, 0.16, 1.5, 0.18, silver)
    if (name) b.group(0, h + 0.84, z, z < 0 ? Math.PI : 0, () => panel(b, name, 0, 0, 0.15, 5.5, 1.32))
  }
  b.box(0, h + 2.03, 0, 2 * size + 0.86, 0.57, 11.1, snow)
  b.cyl(0, h - 0.84, 0, 2.68, 0.46, dark, 2.68, null, 14)
  b.box(0, h * 0.4, -3.3, 4.1, h * 0.85, 3.8, steel)
  b.box(0, 1.24, -3.3, 5.6, 2.73, 5.5, windows)
  b.box(0, 2.89, -3.3, 5.84, 0.5, 5.8, snow)
  // Stations seen broadside from the piste.
  if (name) {
    for (const k of [-1, 1]) {
      b.box(k * (size - 0.5), 1.14, 0, 1.2, 2.7, 9.23, fascia)
      b.box(k * size, h - 0.53, 0, 0.47, 0.46, 10.37, red)
      for (let i = -3; i <= 3; i++) {
        b.box(k * (size + 0.15), h + 1.07, i * 1.5, 0.14, 1.51, 0.12, steel)
        b.box(k * size, 1.49, i * 1.22, 0.22, 0.24, 0.92, silver)
      }
      b.group(k * (size + 0.26), h - 0.81, 0, (k * Math.PI) / 2, () => {
        b.box(0, 0, 0, 7.77, 1.91, 0.27, dark)
        panel(b, name, 0, 0, 0.151, 7.28, 1.78)
      })
    }
  }
}

function pylon(b, h, gauge, large, close) {
  const leg = large ? 1.58 : 0.58
  if (large) {
    for (const k of [-1, 1]) {
      for (const j of [-1, 1]) {
        const v = leg * k,
          w = leg * j
        b.rod([v, -2, w], [v * 0.53, h, w * 0.53], 0.18, steel, 0.143, 5)
      }
      const tiers = ceil(h / 5)
      for (let i = 0; i < tiers; i++) {
        const w = leg * (1 - (0.47 * i) / tiers),
          y = (h * i) / tiers,
          d = h / tiers
        b.rod([w * k, y, w], [w * k, y + d, -w], 0.09, dark, 0.09, 3)
        b.rod([w, y, w * k], [-w, y + d, w * k], 0.09, dark, 0.09, 3)
      }
    }
  } else b.cyl(0, h / 2 - 0.62, 0, 0.52, h + 1, steel, 0.34, null, 8)
  if (close) {
    if (large) b.box(0, 1.05, 0, 3.58, 2.7, 3.58, pad)
    else b.cyl(0, 0.96, 0, 0.86, 2.64, pad, 0.78, null, 9)
    b.box(0, 1.38, leg + 0.24, leg * 1.67, 0.27, 0.12, snow)
  }
  b.box(0, h - 0.46, 0, 2 * gauge + 0.78, 0.5, 0.72, dark)
  for (const k of [-1, 1]) {
    const x = gauge * k
    b.rod([0, h - 2.9, 0], [x, h - 0.4, 0], 0.122, steel, 0.122, 5)
    b.box(x, h - 0.41, 0, 0.29, 0.45, 3.69, steel)
    if (close)
      for (let i = -2; i <= 2; i++)
        b.cyl(x, h - 0.25, i * 0.77, 0.25, 0.43, dark, 0.25, [0, 0, Math.PI / 2], 7)
  }
}

function chair(b, near) {
  b.box(0, -1.36, 0, 0.118, 2.7, 0.15, steel)
  b.box(0, -2.61, 0, 3.35, 0.15, 0.15, dark)
  b.box(0, -3.75, 0.28, 3.22, 0.63, 0.24, blue, 0, [-0.17, 0, 0])
  b.box(0, -4, 0, 3.22, 0.16, 0.76, dark)
  for (const k of [-1, 1]) {
    b.box(k * 1.61, -3.32, 0, 0.085, 1.46, 0.13, steel)
    if (near) b.box(k * 1.61, -3.47, 0, 0.061, 0.071, 0.86, dark)
  }
  if (!near) return
  b.box(0, -3.5, -0.51, 3.31, 0.072, 0.076, steel)
  b.box(0, -0.1, 0, 0.32, 0.27, 0.63, dark)
  for (let i = -2; i <= 2; i++) {
    b.box(i * 0.57, -3.71, 0.13, 0.49, 0.5, 0.12, dark)
    if (i % 2) {
      b.box(i * 0.57, -4.06, -0.53, 0.049, 1.13, 0.052, steel)
      b.box(i * 0.57, -4.62, -0.54, 0.94, 0.06, 0.105, steel)
    }
  }
}

function tow(b, platter) {
  // Retracted tow with its spool clipped to the running cable.
  b.box(0, -0.22, 0, 0.18, 0.41, 0.42, red)
  if (platter) {
    b.rod([0, -0.29, 0], [0, -2.35, 0.44], 0.055, steel, 0.041, 6)
    b.rod([0, -2.29, 0.43], [0, -3.32, 0.65], 0.065, pad, 0.065, 6)
    b.cyl(0, -3.32, 0.65, 0.24, 0.115, dark, 0.18, [-0.21, 0, 0], 10)
    return
  }
  b.rod([0, -0.4, 0], [0, -2.63, 0.27], 0.041, dark, 0.041, 5)
  b.box(0, -2.68, 0.27, 1.24, 0.13, 0.14, pad)
}

function cabin(b, large, near, colour) {
  const w = large ? 3.7 : 2.08,
    d = large ? 5.4 : 2.22,
    h = large ? 3.08 : 2.15
  const y = large ? -5.34 : -3.38
  b.box(0, y, -0.04, w, h, d, colour)
  b.box(0, y + h * 0.08, 0, w + 0.09, h * 0.55, d + 0.17, glass)
  b.box(0, y + h * 0.5, 0, w + 0.08, 0.18, d + 0.18, silver)
  b.box(0, y - h * 0.51, 0, w * 0.96, 0.14, d * 0.92, dark)
  const arm = -y - h * 0.5
  b.box(0, -arm / 2, 0, 0.21, arm, 0.28, steel)
  b.box(0, 0, 0, 0.4, 0.34, d * 0.78, dark)
  if (!near) return
  for (let k of [-1, 1]) {
    b.box(0, y + 0.34 * h, k * (d / 2 + 0.11), w, 0.079, 0.062, silver)
    for (let i = -1; i <= 1; i++)
      b.box(k * (w / 2 + 0.064), y + 0.08 * h, i * d * 0.34, 0.081, h * 0.62, 0.082, steel)
    for (let i = -1; i <= 1; i++)
      b.box(i * w * 0.42, y + 0.08 * h, k * (d / 2 + 0.086), 0.082, h * 0.62, 0.072, dark)
    b.box(0, y - 0.33 * h, k * (d / 2 + 0.03), w * 0.66, 0.085, 0.15, snow)
    b.rod([0, -arm, 0], [0, -0.26, k * d * 0.29], 0.059, steel, 0.059, 5)
  }
}

// Each span is one parabolic sag between two real lift vertices. Sample the
// ground along both ropes to keep chairs clear of convex slope breaks.
export function spans(lift, ground) {
  const group = carrier[lift.type]
  const large = group === 'tram',
    surface = group === 'bars' || group === 'platters',
    chair = group === 'chair'
  const gauge = surface ? 1.65 : large ? 5.2 : chair ? 2.45 : 2.76
  const points = lift.points.map((p) => {
    const height = surface ? 6.1 : p.stop ? 8 : large ? 23 : 12.3
    return { ...p, h: p.z + (p.stop ? height : max(height, lift.clearance ?? 0)) }
  })
  const line = []
  let length = 0
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i]
    const du = b.e - a.e,
      dv = b.n - a.n,
      d = hypot(du, dv)
    if (d < 0.1) continue
    const u = du / d,
      v = dv / d,
      angle = -Math.atan2(u, v)
    const sag = min(large ? 18 : 8, d * d * 0.000117)
    function point(f, k) {
      return [
        a.e + f * du + k * gauge * v,
        a.h + (b.h - a.h) * f - sag * 4 * f * (1 - f),
        -a.n - f * dv + k * gauge * u,
      ]
    }
    let raise = 0
    const baseline = surface ? 5.1 : large ? 10 : 7.45
    const checks = ceil(d / 4)
    for (let j = 0; j <= checks; j++)
      for (const k of [-1, 1]) {
        const [x, y, z] = point(j / checks, k)
        // Lift the rope over a jump line, easing it down into the station.
        const margin = (lift.clearance ?? baseline) - baseline
        const rise = a.stop ? j / checks : b.stop ? 1 - j / checks : 1
        raise = max(raise, ground(x, -z) + baseline + margin * rise - y)
      }
    a.h += raise
    b.h += raise
    line.push({ point, d, angle, start: length })
    length += d
  }
  return { line, length, points, gauge, large, chair, surface, group }
}

export function lifts(b, course, panel, night) {
  const groups = () => ({ chair: [], cabins: [], tram: [], bars: [], platters: [] })
  const fleet = groups()
  const ropes = []
  for (const lift of course.lifts) {
    if (lift.type === 'rope_tow' || lift.type === 'magic_carpet') {
      groundLift(b, lift, course.ground, panel)
      continue
    }
    const { points, line, length, large, chair, gauge, surface, group } = spans(lift, course.ground)
    if (!line.length || !group) continue
    for (const [i, p] of points.entries()) {
      const near = p.edge < 95 && p.s > -100 && p.s < course.finish + 100
      const angle = line[min(i, line.length - 1)].angle
      b.group(p.e, p.z, -p.n, angle, () => {
        if (p.stop && surface) {
          const h = p.h - p.z
          b.cyl(0, h / 2 - 0.4, 0, 0.46, h + 1, steel, 0.34, null, 8)
          b.cyl(0, h, 0, gauge, 0.39, red, gauge, null, 16)
          b.box(0, h + 0.93, 0, 3.78, 1.15, 3.52, blue)
          panel(b, lift.name, 0, h + 0.93, 1.78, 3.6, 0.92)
          b.box(0, 0.89, 0, 1.44, 2.14, 1.4, pad)
        } else if (p.stop) station(b, lift.name, panel, p.h - p.z, chair, night)
        else pylon(b, p.h - p.z, gauge, large, near)
      })
    }
    for (const { point, d } of line) {
      const segments = ceil(d / 27)
      for (let i = 0; i < segments; i++)
        for (const k of [-1, 1]) {
          const radius = large ? 0.092 : 0.055
          b.rod(point(i / segments, k), point((i + 1) / segments, k), radius, dark, radius, 4)
        }
    }
    const count = large ? 1 : Math.max(1, Math.floor(length / (surface ? 24 : chair ? 39 : 73)))
    const east = points.map(p => p.e), north = points.map(p => p.n)
    const reach = large ? 2800 : 580
    ropes.push({
      length, count, line, group, large, speed: surface ? 3.1 : large ? 8.2 : chair ? 4.7 : 5.9,
      left: min(...east) - reach, right: max(...east) + reach,
      low: min(...north) - reach, high: max(...north) + reach,
    })
  }
  for (const [group, items] of Object.entries(fleet)) {
    const lines = ropes.filter((r) => r.group === group)
    const large = group === 'tram'
    const size = min(
      large ? 8 : group === 'chair' ? 64 : 32,
      lines.reduce((sum, r) => sum + 2 * r.count, 0),
    )
    for (let i = 0; i < size; i++) {
      const item = {}
      items.push(item)
      b.movable(item, () => {
        if (group === 'bars' || group === 'platters') tow(b, group === 'platters')
        else if (group === 'chair') chair(b, i < 13)
        else cabin(b, large, i < 9, large ? red : blue)
      })
    }
  }
  const matrix = new Matrix4()
  return (model, e, n, t) => {
    const nearby = groups()
    for (const rope of ropes) {
      if (e < rope.left || e > rope.right || n < rope.low || n > rope.high) continue
      const { line, length, count, group, large, speed } = rope
      for (const k of [-1, 1]) {
        let span = 0
        for (let i = 0; i < count; i++) {
          // Cable cars shuttle in opposition. Detachable carriers circulate.
          const phase = (0.18 + (t * speed) / length) % 2
          const d = large
            ? length * (k === 1 ? abs(1 - phase) : 1 - abs(1 - phase))
            : ((i + ((((0.22 + (k * t * speed * count) / length) % 1) + 1) % 1)) * length) / count
          while (span < line.length - 1 && line[span].start + line[span].d < d) span++
          const seg = line[span]
          const [x, y, z] = seg.point((d - seg.start) / seg.d, k)
          const distance = (x - e) ** 2 + (z + n) ** 2
          if (distance > (large ? 2800 : 580) ** 2) continue
          nearby[group].push({ x, y, z, distance, angle: seg.angle + (k === 1 ? 0 : Math.PI) })
        }
      }
    }
    for (const [group, items] of Object.entries(fleet)) {
      const poses = nearby[group].sort((a, b) => a.distance - b.distance)
      for (let i = 0; i < items.length; i++) {
        const item = items[i],
          p = poses[i]
        if (!p && item.hidden) continue
        item.hidden = !p
        if (p) matrix.makeRotationY(p.angle).setPosition(p.x, p.y, p.z)
        else matrix.makeTranslation(0, -500, 0)
        model.updateTransform(item, matrix)
      }
    }
  }
}

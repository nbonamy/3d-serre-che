import { aravetCabin, aravetTower, installation, terminal } from '../serre/terminals.js'
import { groundLift } from '../serre/ground-lifts.js'
import { partyAt, partyCount, passengers, seatWidth } from '../serre/lift-riders.js'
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

function chair(b, near, seats) {
  const width = seats * seatWidth
  b.box(0, -1.36, 0, 0.118, 2.7, 0.15, steel)
  b.box(0, -2.61, 0, width + 0.13, 0.15, 0.15, dark)
  b.box(0, -3.75, 0.28, width, 0.63, 0.24, blue, 0, [-0.17, 0, 0])
  b.box(0, -4, 0, width, 0.16, 0.76, dark)
  for (const k of [-1, 1]) {
    b.box(k * width / 2, -3.32, 0, 0.085, 1.46, 0.13, steel)
    if (near) b.box(k * width / 2, -3.47, 0, 0.061, 0.071, 0.86, dark)
  }
  if (!near) return
  b.box(0, -3.5, -0.51, width + 0.07, 0.072, 0.076, steel)
  b.box(0, -0.1, 0, 0.32, 0.27, 0.63, dark)
  for (let i = 0; i < seats; i++) {
    const x = (i - (seats - 1) / 2) * seatWidth
    b.box(x, -3.71, 0.13, 0.49, 0.5, 0.12, dark)
    if (i % 2 === 0) {
      const centre = i < seats - 1 ? x + seatWidth / 2 : x
      b.box(centre, -4.06, -0.53, 0.049, 1.13, 0.052, steel)
      b.box(centre, -4.62, -0.54, i < seats - 1 ? 0.94 : 0.42, 0.06, 0.105, steel)
    }
  }
}

function towSupport(b, h, gauge) {
  b.cyl(0, h / 2 - 0.5, 0, 0.24, h + 1, steel, 0.18, null, 7)
  b.cyl(0, 0.8, 0, 0.41, 2.22, pad, 0.41, null, 8)
  b.box(0, h - 0.42, 0, 2 * gauge + 0.53, 0.24, 0.27, steel)
  for (const k of [-1, 1]) {
    b.rod([0, h - 1.6, 0], [k * gauge, h - 0.44, 0], 0.067, steel, 0.067, 4)
    b.cyl(k * gauge, h - 0.31, 0, 0.32, 0.22, dark, 0.32, [0, 0, Math.PI / 2], 8)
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
      b.box(k * (w / 2 + 0.064), y + 0.08 * h, i * d * 0.34, 0.081, h * 0.62, 0.082, colour)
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
  // Some OpenSkiMap tows consist of just two endpoints. Interpolate
  // supports on that exact alignment rather than raising both stations.
  const path = []
  for (const p of lift.points) {
    const a = path.at(-1)
    if (surface && a && lift.id) {
      const count = ceil(hypot(p.e - a.e, p.n - a.n) / 85)
      for (let i = 1; i < count; i++) {
        const e = a.e + (p.e - a.e) * i / count, n = a.n + (p.n - a.n) * i / count
        path.push({ e, n, z: ground(e, n), stop: false })
      }
    }
    path.push(p)
  }
  const points = path.map((p) => {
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
  const nearby = {
    chair3: [], chair4: [], chair6: [], blue: [], red: [], egg: [], white: [], graphite: [], tram: [], bars: [], platters: [],
  }
  const fleet = []
  const paints = { tram:red, red, white:snow, graphite:dark, blue }
  const ropes = []
  for (const lift of course.lifts) {
    // Ratier, Méa and Eychauda each refer to two different installations.
    const sign = course.network ? (b, name, ...args) => panel(b, 'lift/' + lift.id, ...args) : panel
    if (lift.type === 'rope_tow' || lift.type === 'magic_carpet') {
      groundLift(b, lift, course.ground, sign)
      continue
    }
    const { points, line, length, large, chair, gauge, surface, group } = spans(lift, course.ground)
    if (!line.length || !group) continue
    const spec = installation(lift)
    for (const [i, p] of points.entries()) {
      // Both Prorel stages share one custom mid-station at Pra Long.
      if (p.stop && (lift.id === 'briancon/prorel-1' || lift.id === 'briancon/prorel-2')) continue
      const near = p.edge < 95 && p.s > -100 && p.s < course.finish + 100
      const angle = line[min(i, line.length - 1)].angle
      b.group(p.e, p.z, -p.n, angle, () => {
        if (p.stop) terminal(b, lift, sign, p.h - p.z, gauge, i > 0, night)
        else if (surface) towSupport(b, p.h - p.z, gauge)
        else if (spec.colour === 'egg') aravetTower(b, p.h - p.z, gauge, near)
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
    const pool = chair ? 'chair' + spec.seats : spec.colour ?? group
    ropes.push({
      length, count, line, group: pool, large,
      uphill: chair ? Math.sign(points.at(-1).z - points[0].z) : 0,
      offset: Math.round(length),
      speed: spec.colour === 'egg' ? 4 : surface ? 3.1 : large ? 8.2 : spec.type === 'fixed' ? 2.35 : chair ? 4.7 : 5.9,
      left: min(...east) - reach, right: max(...east) + reach,
      low: min(...north) - reach, high: max(...north) + reach,
    })
  }
  for (const group of Object.keys(nearby)) {
    const lines = ropes.filter((r) => r.group === group)
    if (!lines.length) continue
    const large = group === 'tram'
    const seats = group.startsWith('chair') ? Number(group.at(-1)) : 0
    const limit = large ? 8 : seats || group === 'platters' ? 42 : 22
    const size = min(limit, lines.reduce((sum, r) => sum + 2 * r.count, 0))
    const items = [], occupied = []
    function build(near, party) {
      const item = {}
      items.push(item)
      b.movable(item, () => {
        if (group === 'bars' || group === 'platters') tow(b, group === 'platters')
        else if (seats) {
          chair(b, near, seats)
          if (party) passengers(b, seats, party)
        } else if (group === 'egg') aravetCabin(b, near)
        else cabin(b, large, near, paints[group])
      })
      return item
    }
    for (let i = 0; i < size; i++) build(i < (seats ? 9 : 6))
    // Alternate benches replace empty ones in the same nearest-chair budget.
    // One copy per party covers a line, two cover adjacent lifts.
    if (seats) {
      for (let party = 1; party <= partyCount; party++) {
        occupied[party] = Array.from({ length: min(2, lines.length) }, () => build(true, party))
      }
    }
    fleet.push({ poses: nearby[group], items, occupied, size })
  }
  const matrix = new Matrix4()
  return (model, e, n, t) => {
    for (const rope of ropes) {
      if (e < rope.left || e > rope.right || n < rope.low || n > rope.high) continue
      const { line, length, count, group, large, speed } = rope
      // Cable cars shuttle in opposition. Detachable carriers circulate.
      const shuttle = large ? abs(1 - (0.18 + t * speed / length) % 2) : 0
      for (const k of [-1, 1]) {
        let span = 0
        const progress = 0.22 + k * t * speed * count / length
        const passed = Math.floor(progress)
        const fraction = progress - passed
        for (let i = 0; i < count; i++) {
          const d = large
            ? length * (k === 1 ? shuttle : 1 - shuttle)
            : (i + fraction) * length / count
          while (span < line.length - 1 && line[span].start + line[span].d < d) span++
          const seg = line[span]
          const [x, y, z] = seg.point((d - seg.start) / seg.d, k)
          const distance = (x - e) ** 2 + (z + n) ** 2
          if (distance > (large ? 2800 : 580) ** 2) continue
          // Each departure shifts the chair indices by one. Subtract the
          // shift to keep the passengers with their chair past the towers.
          const party = k === rope.uphill && distance < 210 ** 2 ? partyAt(i - passed + rope.offset) : 0
          nearby[group].push({ x, y, z, distance, angle: seg.angle + (k === 1 ? 0 : Math.PI), party })
        }
      }
    }
    for (const { poses, items, occupied, size } of fleet) {
      poses.sort((a, b) => a.distance - b.distance)
      let empty = 0
      for (let i = 0; i < size && i < poses.length; i++) {
        const p = poses[i]
        const item = occupied[p.party]?.find(candidate => !candidate.pose) ?? items[empty++]
        item.pose = p
      }
      poses.length = 0
      for (const item of items) {
        const p = item.pose
        if (!p && item.hidden) continue
        item.hidden = !p
        item.pose = null
        if (p) matrix.makeRotationY(p.angle).setPosition(p.x, p.y, p.z)
        else matrix.makeTranslation(0, -500, 0)
        model.updateTransform(item, matrix)
      }
    }
  }
}

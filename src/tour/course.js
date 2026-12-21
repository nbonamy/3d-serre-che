// North is world -Z, east is +X. The ride uses cross-track metres x and
// station s along the mapped line. A moving normal frame handles traverses
// and hairpins without straightening the mountain or steering the rider.
const { sin, cos, abs, max, min, floor, hypot } = Math
const sat = (x) => max(0, min(1, x))
const lerp = (a, b, f) => a + (b - a) * f
const key = (i, j) => i * 16384 + j

export function decode(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length)
  const length = view.getUint32(0, true)
  const meta = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + length)))
  let offset = 4 + length
  const side = meta.tile + 1
  const size = side * side
  const layers = meta.levels.map(({ step, count }) => {
    const tiles = new Map()
    for (let k = 0; k < count; k++) {
      const col = view.getInt16(offset, true),
        row = view.getInt16(offset + 2, true)
      const base = view.getInt16(offset + 4, true),
        units = view.getUint16(offset + 6, true)
      offset += 8
      const data = new Float32Array(size)
      for (let i = 0; i < size;) {
        let v = 0
        for (let j = 0; j < side; j++, i++, offset += 2) {
          v = (v + view.getUint16(offset, true)) & 65535
          data[i] = base + v / units
        }
      }
      const cover = new Int8Array(bytes.buffer, bytes.byteOffset + offset, size)
      offset += size
      tiles.set(key(col, row), { data, cover })
    }
    return { step, tiles, span: step * meta.tile }
  })
  if (offset !== bytes.length) throw Error('Invalid terrain file')
  function sample(e, n, land = false) {
    for (let i = 0; i < layers.length; i++) {
      const { step, span, tiles } = layers[i]
      const x = floor(e / span),
        y = floor(n / span)
      const tile = tiles.get(key(x, y))
      if (!tile) continue
      const u = (e - x * span) / step,
        v = (n - y * span) / step
      const j = floor(u) + side * floor(v),
        a = u - floor(u),
        b = v - floor(v)
      const h = land ? tile.cover : tile.data
      const value = lerp(lerp(h[j], h[j + 1], a), lerp(h[j + side], h[j + side + 1], a), b)
      return land ? value / 63 : value
    }
    // Outside the outer edge, well beyond the camera's far plane.
    return 0
  }
  return { ...meta, sample }
}

export function buildTour(data, mode, settings = {}) {
  const { id, stations, finish, sample } = data
  // Keep the surveyed snow beyond a timing arch for the braking run.
  const extent = finish + (data.runout ?? 0)
  const last = stations.length - 1,
    spacing = extent / last
  const park = mode === 'freestyle'
  const field = (s, k) => {
    const i = sat(s / extent) * last,
      j = min(last - 1, floor(i))
    return lerp(stations[j][k], stations[j + 1][k], i - j)
  }
  const centre = (s) => field(s, 3)
  // Keep the mapped piste for grooming, course markers, gates and kickers.
  // Look out across the snow on each side for a cliff, bank or tree line.
  function shoulder(side) {
    const room = stations.map(([e, n, bearing, x, w], i) => {
      const s = i * spacing
      const dx = side * cos(bearing),
        dn = -side * sin(bearing)
      e += (x + side * w) * cos(bearing)
      n -= (x + side * w) * sin(bearing)
      let previous = sample(e, n)
      let d = 0
      while (d < 36) {
        const a = e + dx * (d + 2),
          b = n + dn * (d + 2)
        const z = sample(a, b)
        if (abs(z - previous) > 2.25 || (d >= 4 && sample(a, b, true) > 0.1)) break
        previous = z
        d += 2
      }
      for (const [from, apex, end, metres] of settings.cuts ?? []) {
        if (s <= from || s >= end || side * metres <= 0) continue
        const t = s < apex ? (s - from) / (apex - from) : (end - s) / (end - apex)
        d = max(d, abs(metres) * t * t * (3 - 2 * t))
      }
      return min(d, max(0, (finish - s - 6) * 0.45))
    })
    // Inside a hairpin the station normals eventually cross. Stop short
    // of that radius and blend into the narrowest point from both sides.
    for (let i = 0; i < last; i++) {
      const a = stations[i],
        b = stations[i + 1]
      const angle = side * (b[2] - a[2])
      if (angle <= 0) continue
      for (const j of [i, i + 1]) {
        const [, , bearing, x, w] = stations[j]
        const along = (b[0] - a[0]) * sin(bearing) + (b[1] - a[1]) * cos(bearing)
        room[j] = min(room[j], max(0, (along - 0.25 * spacing) / angle - side * x - w))
      }
    }
    const taper = spacing * 0.52
    for (let i = 1; i <= last; i++) room[i] = min(room[i], room[i - 1] + taper)
    for (let i = last; i > 0; i--) room[i - 1] = min(room[i - 1], room[i] + taper)
    return room
  }
  const left = shoulder(-1),
    right = shoulder(1)
  function width(s, side = 0) {
    const groomed = field(s, 4)
    if (!side) return groomed
    const room = side > 0 ? right : left
    const i = sat(s / extent) * last,
      j = min(last - 1, floor(i))
    return groomed + lerp(room[j], room[j + 1], i - j)
  }
  const yaw = (s) => field(s, 2)
  function world(x, s) {
    const i = s / spacing,
      j = max(0, min(last - 1, floor(i)))
    const a = stations[j],
      b = stations[j + 1],
      f = i - j
    const bearing = lerp(a[2], b[2], sat(f))
    const dx = b[0] - a[0],
      dy = b[1] - a[1]
    const e = a[0] + f * dx + x * cos(bearing),
      n = a[1] + f * dy - x * sin(bearing)
    // Moving across a bend changes how much ground one station covers.
    const scale = (dx * sin(bearing) + dy * cos(bearing) - x * (b[2] - a[2])) / spacing
    return { e, n, bearing, scale: max(0.5, scale) }
  }
  // Clear vegetation only along the rideable shoulders.
  // Preserve the original elevation and leave the rest of the forest.
  const clearing = new Set()
  const cell = (e, n) => key(floor(e / 2), floor(n / 2))
  for (const side of [-1, 1]) {
    for (let s = 0; s <= finish; s++) {
      const edge = width(s, side) + 2
      for (let d = width(s) - 1; d <= edge; d++) {
        const { e, n } = world(centre(s) + d * side, s)
        clearing.add(cell(e, n))
      }
    }
  }
  const terrain = {
    ...data,
    sample(e, n, land) {
      const v = sample(e, n, land)
      return land && clearing.has(cell(e, n)) ? min(v, -0.02) : v
    },
  }
  function locate(e, n) {
    let best = Infinity,
      s = 0
    for (let i = 0; i <= last; i++) {
      const p = stations[i],
        d = (p[0] - e) ** 2 + (p[1] - n) ** 2
      if (d < best) {
        best = d
        s = i * spacing
      }
    }
    const p = world(0, s)
    s += ((e - p.e) * sin(p.bearing) + (n - p.n) * cos(p.bearing)) / p.scale
    const a = world(0, s)
    return { s, x: (e - a.e) * cos(a.bearing) - (n - a.n) * sin(a.bearing) }
  }
  const jumps = []
  const ramps = new Map()
  function ground(e, n) {
    let z = sample(e, n)
    if (!park) return z
    const nearby = ramps.get(key(floor(e / 32), floor(n / 32)))
    if (!nearby) return z
    for (const j of nearby) {
      const u = (e - j.e) * j.cos - (n - j.n) * j.sin
      const v = (e - j.e) * j.sin + (n - j.n) * j.cos
      if (abs(u) > j.radius || v <= -18 || v >= 9) continue
      const w = sat((j.radius - abs(u)) / (0.45 * j.radius))
      z += j.rise * (v <= 0 ? (1 + v / 18) ** 2 : (1 - v / 9) ** 2) * w * w * (3 - 2 * w)
    }
    return z
  }
  const height = (x, s) => {
    const { e, n } = world(x, s)
    return ground(e, n)
  }
  const depth = (x, s) => {
    const edge = sat((abs(x - centre(s)) / width(s) - 0.63) / 0.37)
    return (settings.powder ?? 0.08) + (0.85 - (settings.powder ?? 0.08)) * edge
  }
  // Race and Freestyle are removable layers. Freeride keeps all the real
  // changes in pitch, with optional pops where the hill rolls away.
  const gates = []
  if (mode === 'race') {
    for (let s = 77, i = 0; s < finish - 32; i++, s = Math.round(s + 52 + 11 * sin(i * 1.72))) {
      if (settings.unmarked && s >= settings.unmarked[0] && s < settings.unmarked[1]) continue
      const side = gates.length % 2 ? 1 : -1
      gates.push({
        s,
        x: centre(s) + side * min(max(0, width(s) - 4.5), width(s) * 0.48, 8.5 + 3 * cos(i * 1.12)),
      })
    }
  }
  let previous = -100
  for (let s = 65; s < finish - 65; s += 5) {
    const lip = (s) => height(centre(s), s)
    const roll = 2 * lip(s) - lip(s + 13) - lip(s - 13)
    if (roll < 0.75 || s - previous < 65) continue
    jumps.push({ x: centre(s), s, radius: width(s) * 0.85, roller: true })
    previous = s
  }
  if (park) {
    for (const [s, side = 0, rise = 3.8] of settings.park ?? []) {
      const x = centre(s) + side * width(s)
      const { e, n, bearing } = world(x, s)
      const j = { s, x, rise, radius: min(10, 0.62 * width(s)), e, n, sin: sin(bearing), cos: cos(bearing) }
      for (let i = floor((e - 22) / 32); i <= floor((e + 22) / 32); i++) {
        for (let k = floor((n - 22) / 32); k <= floor((n + 22) / 32); k++) {
          const cell = key(i, k)
          if (!ramps.has(cell)) ramps.set(cell, [])
          ramps.get(cell).push(j)
        }
      }
      jumps.push(j)
    }
    jumps.sort((a, b) => a.s - b.s)
  }
  // Mark the same padded lift supports in the scene and in the simulation.
  // Leave room for a building around each mapped terminal, just off the piste.
  const hazards = []
  const lifts = data.lifts.map((l) => {
    const points = l.points.map(([e, n], i) => {
      const stop = i === 0 || i === l.points.length - 1
      const { x, s } = locate(e, n)
      const dx = x - centre(s),
        reach = width(s, Math.sign(dx)),
        edge = abs(dx) - reach
      if (s > -16 && s < finish + 16 && edge < (stop ? 10 : 1)) {
        if (stop) {
          const p = world(centre(s) + (Math.sign(dx) || 1) * (reach + 10), s)
          e = p.e
          n = p.n
        } else if (s > 0 && s < finish) {
          hazards.push({ s, x, top: 15, radius: l.type === 'cable_car' ? 2.35 : 1.55, type: 'tower' })
        }
      }
      return { e, n, stop, z: ground(e, n), s, edge }
    })
    return { ...l, points }
  })
  hazards.sort((a, b) => a.s - b.s)
  for (const g of gates) {
    for (const h of hazards) if (abs(h.s - g.s) < 15 && abs(h.x - g.x) < 7) g.x = 2 * centre(g.s) - g.x
  }
  return {
    id,
    finish,
    centre,
    width,
    world,
    locate,
    yaw,
    ground,
    height,
    depth,
    park,
    gates,
    hazards,
    jumps,
    terrain,
    lifts,
    settings,
    icy: () => false,
    launch: 14,
    drag: settings.drag ?? 0.00335,
    limit: park ? 29 : (settings.limit ?? 36),
  }
}

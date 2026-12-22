import { clamp, mix, zone } from '../courses.js'

const { abs, sin, cos, hypot, floor, ceil, min, max } = Math
const cell = 144
const key = (i, j) => i * 65536 + j

// A downhill itinerary can cross sectors. Cover the named lines, keeping the
// number of streams bounded where many different descents share one finish.
export function descents(graph) {
  const routes = [], visits = new Map()
  function extend(path) {
    const used = new Set(path)
    for (const uphill of [true, false]) {
      while (true) {
        const last = uphill ? path[0] : path.at(-1)
        const node = uphill ? last.from : last.to
        if ((uphill ? node.arrivals : node.lifts).length) break
        const heading = last.at(uphill ? 0 : last.length).bearing
        let next, best = -Infinity
        for (const edge of uphill ? node.in : node.out) {
          const count = visits.get(edge) ?? 0
          if (!edge.sign || used.has(edge) || count >= 2) continue
          const turn = cos(edge.at(uphill ? edge.length : 0).bearing - heading)
          if (turn < -0.56) continue
          const score = turn * 3 + (edge.piste === last.piste ? 3 : 0) + edge.width * 0.01 - count * 1.25
          if (score > best) {
            best = score
            next = edge
          }
        }
        if (!next) break
        used.add(next)
        if (uphill) path.unshift(next)
        else path.push(next)
      }
    }
    for (const edge of path) visits.set(edge, (visits.get(edge) ?? 0) + 1)
    routes.push(path)
  }
  for (const branch of ['foret-high', 'draye-middle']) {
    extend(['depart', 'eftanis', 'draye-high', 'merge', 'approach', branch].map(id => graph.edges.get('hub/' + id)))
  }
  const edges = [...graph.edges.values()].filter(e => e.sign).sort((a, b) => b.length - a.length)
  for (const edge of edges) if (!visits.has(edge)) extend([edge])
  return routes
}

// Several short surface lifts have their own unlabelled learning slope.
// Only continue past the exit where the practice run spans two graph edges.
function practiceRuns(graph) {
  const continuation = {
    'briancon/pitchounets-exit': 'briancon/pitchounets-low',
    'villeneuve/aravet-1-exit': 'villeneuve/aravet-school-return',
    'monetier/pre-chabert': 'monetier/pre-chabert-west',
    'monetier/chanteloube': 'monetier/chanteloube-slope',
    'monetier/ecole': 'monetier/ecole-slope',
    'monetier/charmettes': 'monetier/charmettes-lap',
  }
  const paths = []
  for (const { exit, type, rise } of graph.lifts.values()) {
    if (exit.sign || rise > 60 || !['magic_carpet', 'rope_tow', 'platter', 'drag_lift'].includes(type)) continue
    const next = exit.to.out.find(edge => edge.id === continuation[exit.id])
    paths.push(next ? [exit, next] : [exit])
  }
  return paths
}

// A group keeps its identity, line and rhythm regardless of the order in
// which the player visits tiles. No background simulation for the whole valley.
function dice(n) {
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

function smooth(samples, property) {
  let prev = samples[0][property]
  for (let i = 1; i < samples.length - 1; i++) {
    const here = samples[i][property]
    samples[i][property] = (prev + 2 * here + samples[i + 1][property]) / 4
    prev = here
  }
}

// The clock is in equivalent metres at cruising speed. Ease through tight
// bends, carry speed through short flats and round off survey vertices.
function trace(path) {
  const samples = []
  for (const edge of path) {
    const steps = ceil(edge.length / 4)
    for (let i = 0; i < steps; i++) {
      const { e, n } = edge.at(edge.length * i / steps)
      samples.push({ x: e, s: n, edge, width: edge.width })
    }
  }
  const end = path.at(-1)
  const [x, s] = end.to.point
  samples.push({ x, s, edge: end, width: end.width })
  for (let i = 0; i < 3; i++) for (const k of ['x', 's', 'width']) smooth(samples, k)
  for (const [i, p] of samples.entries()) {
    const a = samples[i - 1] ?? p, b = samples[i + 1] ?? p
    const l = hypot(b.x - a.x, b.s - a.s)
    p.dx = (b.x - a.x) / l
    p.ds = (b.s - a.s) / l
    p.pace = clamp(0.65 + p.edge.drop / p.edge.length * 1.3, 0.57, p.edge.sign ? 1.14 : 0.84)
  }
  for (const [i, p] of samples.entries()) {
    const a = samples[i - 1] ?? p, b = samples[i + 1] ?? p
    const bend = hypot(b.dx - a.dx, b.ds - a.ds)
    p.room = p.width * clamp(0.31 - bend * 0.42, 0.045, 0.31)
    p.pace *= clamp(1.1 - bend, 0.37, 1) * clamp(p.width / 26, 0.68, 1)
  }
  for (let i = 0; i < 4; i++) for (const k of ['room', 'pace']) smooth(samples, k)
  let clock = 0
  for (const [i, p] of samples.entries()) {
    const prev = samples[i - 1] ?? p
    clock += hypot(p.x - prev.x, p.s - prev.s) / max(p.pace, 0.39)
    p.d = clock
  }
  return samples
}

function point(path, d, style) {
  let i = 0, j = path.length - 1
  while (j > i + 1) {
    const m = (i + j) >> 1
    if (path[m].d > d) j = m
    else i = m
  }
  const a = path[i], b = path[j]
  const u = clamp((d - a.d) / (b.d - a.d))
  const wave = sin(style.phase + d * style.frequency + 0.32 * sin(d * 0.037))
  let offset = mix(a.room, b.room, u) * (style.lane + style.arc * wave)
  if (style.stop) {
    const { d: at, offset: shoulder } = style.stop
    offset = mix(offset, shoulder, zone(d, at - 39, at + 39, 39))
  }
  const dx = mix(a.dx, b.dx, u), ds = mix(a.ds, b.ds, u)
  return {
    x: mix(a.x, b.x, u) + ds * offset, s: mix(a.s, b.s, u) - dx * offset,
    line: a.edge.id, wave,
  }
}

function clearShoulder(graph, edge, x, s) {
  const here = graph.locate(x, s)
  return here?.edge === edge && here.distance >= edge.width * 0.31 && !graph.boarding(x, s) &&
    !graph.sites.some(site => hypot(x - site.at[0], s - site.at[1]) < (site.clearance ?? 8) + 3)
}

// Pick a straight, wide shoulder well away from intersections. On the way
// to Forêt leave room for a group to regather before the Draye junction.
function pullOff(graph, samples, route) {
  for (let i = 12; i + 12 < samples.length; i++) {
    const { edge, width, room, x, s, dx, ds, d } = samples[i]
    if (route === 0 && edge.id !== 'hub/approach') continue
    if (width < 30 || room < width * 0.28 || samples[i - 12].edge !== edge || samples[i + 12].edge !== edge) continue
    const side = route % 2 ? 1 : -1
    const offset = width * 0.39 * side
    if (clearShoulder(graph, edge, x + ds * offset, s - dx * offset))
      return { d, side, offset, bearing: Math.atan2(dx, ds) }
  }
}

// On a short school slope the player can see the entire class arrive.
// Choose a meeting point for each pupil before the lift pen.
function lessonEnd(graph, samples) {
  const places = []
  for (let i = samples.length - 2; i > 1 && places.length < 4; i--) {
    const { x, s, dx, ds, edge, d } = samples[i]
    if (graph.boarding(x, s)) continue
    for (const side of [1, -1]) {
      const offset = edge.width * 0.39 * side
      if (!clearShoulder(graph, edge, x + ds * offset, s - dx * offset)) continue
      places.push({ d, side, offset, bearing: Math.atan2(dx, ds) })
      break
    }
  }
  return places
}

// Ease to zero, hold for a few seconds and ease back to cruising speed.
// The friend starts 38 clock metres behind and catches up during the stop.
function regroup(relative) {
  const delay = 28, ramp = 7
  const u = relative < delay / 2 ? -relative : relative - delay
  const fraction = clamp((u + ramp) / (2 * ramp))
  const distance = u > ramp ? u : ramp * fraction * fraction
  return { distance: relative < delay / 2 ? -distance : distance, fraction }
}

function stream(samples, route, fast, seed, rest, finish) {
  const salt = seed + route * 17539 + (fast ? 281 : 0)
  const primary = samples[floor(samples.length / 2)].edge
  const practice = !primary.sign
  const school = practice || (samples.some(p => p.edge.sign[2] === 'green') &&
    samples.every(p => ['green', 'blue'].includes(p.edge.sign[2])))
  const quiet = primary.sign?.[2] === 'black' || /cucumelle|yret/.test(primary.piste)
  const spacing = practice ? 84 : (quiet ? 184 : school ? 95 : 112) * clamp(35 / primary.width, 0.82, 1.55)
  const pace = practice ? 4.4 + dice(salt) : (fast ? 14.5 : 5.3) + (fast ? 6.8 : 4.8) * dice(salt)
  // Stagger the first two groups at the popular summit. The crest hides
  // people farther down Eftanis until the player reaches the first bend.
  const summit = route < 2
  const shift = practice ? 40 : summit && !fast ? 23 + route * 22 : dice(salt + 1) * spacing
  const end = samples.at(-1).d
  return (from, to, time, visit) => {
    const progress = time * pace + shift
    // Include the longest train and the timing variation of adjacent groups.
    const first = ceil((from - progress) / spacing - 0.35)
    const last = floor((to - progress + (practice ? 66 : 38)) / spacing + 0.35)
    for (let i = first; i <= last; i++) {
      const id = Math.imul(i, 443) + salt
      const starter = summit && !fast && i === 0
      const nominal = progress + i * spacing + (starter ? 0 : (dice(id + 2) - 0.5) * 0.55 * spacing)
      const rhythm = nominal / 23 + dice(id + 10) * 6.28
      const head = nominal + 3.8 * sin(rhythm)
      const lesson = practice ? i % 2 === 0 : !fast && school && dice(id + 3) < 0.24
      const board = starter ? route === 1 : !lesson && dice(id + 5) < 0.31
      const pair = rest && !lesson && !board && dice(id + 11) < 0.32
      const count = lesson ? 4 : pair || dice(id + 4) < 0.22 ? 2 : 1
      const lane = (dice(id + 6) - 0.5) * (fast ? 1.02 : 0.74)
      const style = {
        frequency: 6.28 / ((fast ? 55 : 35) + 25 * dice(id + 7)),
        arc: (fast ? 0.18 : 0.38) + dice(id + 8) * 0.24 + (board ? 0.07 : 0),
        phase: dice(id + 9) * 6.28,
      }
      for (let k = 0; k < count; k++) {
        const along = head - k * (lesson ? 9 : pair ? 38 : 10)
        const stop = pair && !k ? rest : finish?.[k]
        if (finish && stop && along - stop.d > 38) continue
        const pause = stop && regroup(finish ? min(14, along - stop.d) : along - stop.d)
        const d = stop ? stop.d + pause.distance : along
        if (d < from || d >= to) continue
        style.stop = stop
        style.lane = lesson || !k ? lane : -lane
        const p = point(samples, d, style)
        const ahead = point(samples, d + 2, style), back = point(samples, d - 2, style)
        const dx = ahead.x - back.x, ds = ahead.s - back.s
        const glide = pause?.fraction ?? 1
        const speed = pace * glide * (1 + 3.8 / 23 * cos(rhythm)) * hypot(dx, ds) / (min(d + 2, end) - max(d - 2, 0))
        const turn = -p.wave * (fast ? 0.91 : 0.63) * glide
        let heading = Math.atan2(dx, ds)
        if (glide < 1) {
          const angle = stop.bearing + stop.side * 1.53 - heading
          heading += Math.atan2(sin(angle), cos(angle)) * (1 - glide)
        }
        visit({
          ...p, id: route + '/' + Number(fast) + '/' + i + '/' + k, look: dice(id + 20 + k),
          ride: board ? 'board' : 'skis', speed, heading, turn, travelled: d,
          waiting: glide === 0, side: stop ? -stop.side : undefined,
          lesson: lesson ? (k ? 'pupil' : 'instructor') : null,
        })
      }
    }
  }
}

function friends(graph, seed, add) {
  let index = 0
  for (const edge of graph.edges.values()) {
    if (!edge.sign || edge.width < 23) continue
    const gap = ['red', 'black'].includes(edge.sign[2]) ? 440 : 305
    const summit = edge.id === 'hub/depart'
    const start = summit ? 19 : edge.id === 'hub/approach' ? 78 : 42 + dice(seed + index) * gap * 0.57
    for (let d = start; d < edge.length - (summit ? 5 : 34); d += gap) {
      const id = seed + (++index) * 319
      const side = summit || dice(id) < 0.5 ? -1 : 1
      const seated = summit || dice(id + 1) < 0.42
      const group = []
      for (let i = 0; i < 2; i++) {
        const { e, n, bearing } = edge.at(d + 2.5 * i)
        const offset = edge.width * side * (0.413 - 0.04 * i)
        const x = e + offset * cos(bearing), s = n - offset * sin(bearing)
        if (!clearShoulder(graph, edge, x, s)) break
        group.push({
          id: 'side/' + index + '/' + i, look: dice(id + i + 2), x, s, line: edge.id,
          ride: i === 0 && seated ? 'board' : 'skis', seated: i === 0 && seated, waiting: true,
          side, heading: bearing - (i === 0 && seated ? Math.PI / 2 : side * (i ? 1.89 : 1.29)), speed: 0, turn: 0,
        })
      }
      if (group.length === 2) add(group[0], (_, visit) => group.forEach(visit))
    }
  }
}

export function traffic(course, seed) {
  const grid = new Map()
  function add(p, sample) {
    const id = key(floor(p.x / cell), floor(p.s / cell))
    if (!grid.has(id)) grid.set(id, [])
    grid.get(id).push(sample)
  }
  const { network } = course
  const routes = [...descents(network), ...practiceRuns(network)]
  routes.forEach((path, i) => {
    const samples = trace(path)
    const practice = !path[0].sign
    const slow = practice ? stream(samples, i, false, seed, null, lessonEnd(network, samples))
      : stream(samples, i, false, seed, pullOff(network, samples, i))
    const fast = practice ? null : stream(samples, i, true, seed)
    for (let j = 0; j < samples.length - 1; j += 16) {
      const a = samples[j], b = samples[min(j + 16, samples.length - 1)]
      add(samples[(j + min(j + 16, samples.length - 1)) >> 1], (t, visit) => {
        slow(a.d, b.d, t, visit)
        fast?.(a.d, b.d, t, visit)
      })
    }
  })
  friends(network, seed, add)
  return (x, s, time) => {
    const riders = []
    function visit(r) {
      const distance = hypot(r.x - x, r.s - s)
      if (distance >= 102 || (!network.edges.get(r.line).sign && network.boarding(r.x, r.s))) return
      riders.push({ ...r, distance, y: course.height(r.x, r.s) })
    }
    const a = floor(x / cell), b = floor(s / cell)
    for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) {
      const entries = grid.get(key(i, j))
      if (entries) for (const sample of entries) sample(time, visit)
    }
    return riders.sort((a, b) => a.distance - b.distance)
  }
}

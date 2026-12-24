import { clamp } from '../courses.js'
import { sideHits } from './side-hits.js'

const { abs, floor, hypot, max, min } = Math
const blend = 12
const rounding = 0.24
const crossingSpeed = 45 / 3.6
const bumpSpeed = 32 / 3.6
const key = (i, j) => i * 65536 + j
const cell = x => floor(x / 32)
const smooth = t => t * t * (3 - 2 * t)

// Measure through the node, across several survey vertices. A piste's
// colour and its average drop say little about the local fall line.
function axis(node, edge, sample) {
  const exit = node.out.find(next => next.piste === edge.piste)
  if (!exit || edge.training || min(edge.length, exit.length) < 40) return
  const a = edge.at(edge.length - 20), b = exit.at(20)
  const length = hypot(b.e - a.e, b.n - a.n)
  // The chord must retain at least 39 m of the 40 m path through the bend.
  if (length < 39) return
  return {
    edge, exit, width: min(edge.width, exit.width),
    de: (b.e - a.e) / length, dn: (b.n - a.n) / length,
    grade: (sample(a.e, a.n) - sample(b.e, b.n)) / length,
  }
}

// Keep the entire patch clear of buildings, loading pens and supports.
function clear(network, { e, n, radius, de, dn, side, span, lip }) {
  const distance = ([x, y]) => hypot(e - x, n - y)
  // Towers can be close to the crossing but well uphill of the cut.
  // Keep four metres clear around the actual extent of the groomed snow.
  function nearSupport([x, y]) {
    const along = abs((x - e) * de + (y - n) * dn)
    const across = side * ((x - e) * dn - (y - n) * de)
    return along < span + 4 && across > -blend - 4 && across < lip + blend + 4
  }
  if (network.sites.some(site => distance(site.at) < radius + (site.clearance ?? 12))) return false
  for (const { from, to, points } of network.lifts.values()) {
    if (distance(from.point) < radius + 22 || distance(to.point) < radius + 22) return false
    if (points.some(nearSupport)) return false
  }
  return true
}

export function pisteCrossings(network, sample) {
  const result = []
  for (const node of network.nodes.values()) {
    // Both names must continue on the far side. Leave forks, merges,
    // lift approaches and extra branches at the surveyed elevation.
    if (node.in.length !== 2 || node.out.length !== 2 || node.lifts.length || node.arrivals.length) continue
    const [a, b] = node.in
    if (!a.piste || !b.piste || a.piste === b.piste) continue
    const first = axis(node, a, sample), second = axis(node, b, sample)
    if (!first || !second) continue
    const [steep, flat] = first.grade > second.grade ? [first, second] : [second, first]
    const cross = steep.de * flat.dn - steep.dn * flat.de
    // At least 39° between the axes, a distinct change in pitch and
    // enough straight snow for a fast rider to touch down and turn.
    if (abs(cross) < 0.63 || steep.grade < 0.23 || steep.grade - flat.grade < 0.11 || steep.exit.length < 55) continue
    const [e, n] = node.point
    const landing = steep.exit.at(50)
    if (abs((landing.e - e) * steep.dn - (landing.n - n) * steep.de) > steep.exit.width / 2 - 4) continue
    const lip = clamp(flat.width / 4, 4, 5)
    const span = clamp(steep.width / 2 + 10, 22, 30)
    const radius = hypot(span, lip + blend)
    // Remove most of the grade across the traverse. Keep the fall along
    // it and limit the change seen by the descending skier to 24%.
    const dot = steep.de * flat.de + steep.dn * flat.dn
    const slope = min(0.24, 0.8 * (steep.grade - dot * flat.grade)) / abs(cross)
    const patch = {
      node, steep: steep.edge, traverse: flat.edge, e, n, lip, span, radius,
      de: flat.de, dn: flat.dn, side: Math.sign(cross), slope,
      takeoff: lip - rounding / 2, takeoffSpan: span - blend / 2,
    }
    if (clear(network, patch)) result.push(patch)
  }
  return result
}

// Cut into the uphill bank, carry the flatter grade to a rounded lip
// and feather the fill back into the original downhill surface.
function shelf(d, lip) {
  if (d < 0) return d * (1 + d / blend) ** 2
  if (d < lip) return d - max(0, d - lip + rounding) ** 2 / (2 * rounding)
  return (lip - rounding / 2) * smooth(1 - (d - lip) / blend)
}

// A low, narrow bank just outside the poles. Angle it 12° out from the
// boundary so a return carve meets the rising face even at cruising speed.
function shoulderBump(edge, site) {
  const { at } = site
  const { e, n, bearing } = edge.at(at)
  const side = site.side === 'left' ? 1 : -1 // inward
  const offset = -side * (edge.width / 2 + 0.75)
  const axis = bearing - side * Math.PI / 15
  return {
    edge, e: e + offset * Math.cos(bearing), n: n - offset * Math.sin(bearing), bearing,
    de: Math.sin(axis), dn: Math.cos(axis), side,
    radius: 11, span: 11, run: 2.75, rise: 0.88,
    takeoff: -0.4, takeoffSpan: 7,
  }
}

export function groomedSnow(network, ground) {
  const bins = new Map()
  const bumps = []
  for (const site of Object.values(sideHits)) {
    const edge = network.edges.get(site.edge)
    if (edge) bumps.push(shoulderBump(edge, site))
  }
  for (const p of pisteCrossings(network, ground).concat(bumps)) {
    const { radius } = p
    for (let i = cell(p.e - radius); i <= cell(p.e + radius); i++)
      for (let j = cell(p.n - radius); j <= cell(p.n + radius); j++) {
        const k = key(i, j)
        if (!bins.has(k)) bins.set(k, [])
        bins.get(k).push(p)
      }
  }
  function sample(e, n) {
    let height = ground(e, n)
    const local = bins.get(key(cell(e), cell(n)))
    if (!local) return height
    for (let i = 0; i < local.length; i++) {
      const p = local[i]
      const x = e - p.e, y = n - p.n
      const along = abs(x * p.de + y * p.dn)
      const d = p.side * (x * p.dn - y * p.de)
      if (p.rise) {
        // Both the height and slope correction vanish at the perimeter.
        const weight = 1 - (along / p.span) ** 2 - (d / p.run) ** 2
        if (weight > 0) height += p.rise * weight ** 2
        continue
      }
      if (along >= p.span || d <= -blend || d >= p.lip + blend) continue
      height += p.slope * shelf(d, p.lip) * smooth(min(1, (p.span - along) / blend))
    }
    return height
  }

  // Intersect the actual downhill lip, not a circle around the junction.
  // Follow the same line a little farther ahead for a held jump release.
  function crossed(e, n, de, dn) {
    const local = bins.get(key(cell(e), cell(n)))
    if (!local) return
    const length = hypot(de, dn)
    for (const p of local) {
      const across = p.side * (de * p.dn - dn * p.de)
      if (across <= 0.4 * length) continue
      const x = e - p.e, y = n - p.n
      const ahead = p.takeoff - p.side * (x * p.dn - y * p.de)
      if (ahead <= 0 || ahead > across) continue
      const t = ahead / across
      const along = (x + t * de) * p.de + (y + t * dn) * p.dn
      if (abs(along) <= p.takeoffSpan) return p
    }
  }
  function crossesLip(r, x, s) {
    if (r.speed < bumpSpeed) return false
    const p = crossed(x, s, r.x - x, r.s - s)
    return !!p && r.speed >= (p.rise ? bumpSpeed : crossingSpeed)
  }
  function canPop(r) {
    const ahead = r.speed * 0.65
    return !!crossed(r.x, r.s, ahead * Math.sin(r.heading), ahead * Math.cos(r.heading))
  }
  return { sample, crossesLip, canPop, bumps, crossed }
}

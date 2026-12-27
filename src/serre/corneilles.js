import { SplineCurve, Vector2 } from 'three'
import peaks from './peaks.json' with { type: 'json' }

// The endpoints come from the summit and the piste network. The intervening
// line is fitted to the snow grid for play and stays outside the piste graph.
const bowl = [
  [-3223, 3082], [-3191, 3169], [-3133, 3241], [-3051, 3324], [-2956, 3397],
  [-2871, 3490], [-2893, 3563], [-2953, 3686], [-2950, 3793], [-2899, 3900],
  [-2904, 4010], [-2889, 4130], [-2882, 4195], [-2932, 4302], [-2985, 4406],
  [-3008, 4482], [-2996, 4565], [-2988, 4640], [-2960, 4714], [-2907, 4814],
  [-2886, 4909], [-2881, 4986], [-2878, 5058], [-2878, 5125], [-2883, 5208],
  [-2891, 5281], [-2888, 5397],
]

export function corneilles(nodes, edges, lifts, line) {
  const col = nodes.get('hub/cucumelle')
  const to = edges.get('monetier/rochamout-low')?.from
  const home = lifts.get('monetier/bachas')
  if (!col || !to || !home) return
  const summit = peaks.find(peak => peak.name === 'La Cucumelle')
  const id = 'monetier/corneilles'
  const controls = [summit.at, ...bowl, to.point].map(([x, y]) => new Vector2(x, y))
  const points = new SplineCurve(controls).getPoints(controls.length * 5).map(p => p.toArray())
  const path = line(id, points)
  const from = { point: summit.at, height: summit.altitude }

  // This valley runs north. Only project a skier onto the descent after
  // choosing the hike. Nearby groomed snow always gets its own directions.
  function position(r) {
    if (r.exit !== id || r.label || r.s > to.point[1] + 90) return
    let best = Infinity, at = 0
    for (const p of path.segments) {
      const x = r.x - p.e, y = r.s - p.n
      const t = Math.max(0, Math.min(p.size, x * p.de + y * p.dn))
      const sq = (x - t * p.de) ** 2 + (y - t * p.dn) ** 2
      if (sq < best) {
        best = sq
        at = p.s + t
      }
    }
    const distance = Math.sqrt(best)
    const forest = at > 1800
    const wide = distance > (forest ? 12 : 32)
    const ahead = path.at(at + Math.max(45, r.speed * 3, distance))
    const angle = Math.atan2(ahead.e - r.x, ahead.n - r.s) - r.heading
    const turn = Math.atan2(Math.sin(angle), Math.cos(angle))
    return { at, distance, wide, turn, lost: distance > (forest ? 35 : 85) }
  }
  function action(r, here = position(r)) {
    if (r.air || r.dining) return
    if (Math.hypot(r.x - col.point[0], r.s - col.point[1]) <= 48)
      return { label: 'Hike to La Cucumelle', climb: true, offset: 0 }
    // Return just uphill of the missed turn, only on the rider's request.
    if (here?.lost)
      return { label: 'Rejoin tracks', offset: Math.max(0, Math.floor(here.at - 40)) }
  }
  return { ...path, id, col, from, to, home, points, position, action, name: 'Vallon des Corneilles' }
}

// A previous skier's turns. Use short runs of samples for the shared
// snow-track renderer, baked as scenery only when the tile streams in.
export function powderTracks(path, region) {
  let marks
  function offset(s) {
    const width = 2.4 + 3.6 * Math.max(0, Math.min(1, (1900 - s) / 250))
    return width * Math.sin(s / 26) * Math.min(1, s / 35)
  }
  for (let d = 0; d < path.length - 26; d += 1.6) {
    const { e, n, bearing } = path.at(d)
    const side = offset(d)
    const x = e + side * Math.cos(bearing)
    const s = n - side * Math.sin(bearing)
    const heading = bearing + Math.atan2(offset(d + 1) - offset(d - 1), 2)
    if (!marks || marks.length === 52) {
      const tile = region(x, s)
      tile.cuts ??= []
      // The first sample primes the shared track renderer. Overlap one
      // more sample so adjacent strips meet at the same pair of grooves.
      marks = marks ? marks.slice(-2) : []
      tile.cuts.push(marks)
    }
    marks.push({ x, s, heading, board: heading, air: false, travelled: d + 1 })
  }
}

// A few metres of clearance for the tracks in the larches. The line
// doesn't contribute stations to the groomer or alter the powder.
export function glade(path) {
  const cells = new Set()
  const key = (x, y) => Math.floor(x / 4) * 65536 + Math.floor(y / 4)
  for (let d = 990; d < path.length; d += 3) {
    const p = path.at(d)
    const width = 8 + Math.cos(d / 24) * 2
    for (let side = -width; side <= width; side += 1.8)
      cells.add(key(p.e + side * Math.cos(p.bearing), p.n - side * Math.sin(p.bearing)))
  }
  return (e, n) => cells.has(key(e, n))
}

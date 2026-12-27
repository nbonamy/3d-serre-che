import { corneilles } from './corneilles.js'

// One horizontal coordinate system for all sectors. Metres east and north
// from the survey origin, bearings clockwise from north, widths edge to edge.
const { hypot, floor, min, max, cos, sin, atan2 } = Math
const cell = x => floor(x / 32)
const key = (i, j) => i * 65536 + j
const distance = (a, b) => hypot(a[0] - b[0], a[1] - b[1])
function check(ok, id, reason) {
  if (!ok) throw Error(id + ' · ' + reason)
}
function own(owner, id) {
  check(/^[a-z]+\/[a-z0-9][a-z0-9-]*$/.test(id) && id.split('/')[0] === owner, id, 'wrong owner ' + owner)
}
function line(id, points) {
  const segments = []
  let length = 0
  for (let i = 1; i < points.length; i++) {
    const [e, n] = points[i - 1]
    const de = points[i][0] - e
    const dn = points[i][1] - n
    const size = hypot(de, dn)
    if (!size) continue
    segments.push({ e, n, de: de / size, dn: dn / size, bearing: atan2(de, dn), s: length, size })
    length += size
  }
  check(length >= 1, id, 'empty line')
  function at(s) {
    const p = segments.find(seg => seg.s + seg.size >= s) ?? segments.at(-1)
    const d = min(p.size, max(0, s - p.s))
    return { e: p.e + p.de * d, n: p.n + p.dn * d, bearing: p.bearing }
  }
  return { segments, length, at }
}

// Index the actual lines, including the shoulders. Project onto a segment
// rather than snapping to a vertex, even on long, sparsely surveyed straights.
function spatialIndex(edges) {
  const bins = new Map()
  for (const edge of edges.values()) {
    const r = edge.width / 2 + 14
    for (const p of edge.segments) {
      p.edge = edge
      const x = p.e + p.de * p.size, y = p.n + p.dn * p.size
      for (let i = cell(min(p.e, x) - r); i <= cell(max(p.e, x) + r); i++)
        for (let j = cell(min(p.n, y) - r); j <= cell(max(p.n, y) + r); j++) {
          const k = key(i, j)
          if (!bins.has(k)) bins.set(k, [])
          bins.get(k).push(p)
        }
    }
  }
  // With no rider, return the nearest groomed surface, independent of travel.
  // With a rider, preserve a line through crossings until another fits better.
  return (e, n, previous, heading) => {
    const segments = bins.get(key(cell(e), cell(n)))
    if (!segments) return null
    const moving = heading != null
    const east = moving ? sin(heading) : 0, north = moving ? cos(heading) : 0
    let best = Infinity, hit, along, d, offset
    for (let i = 0; i < segments.length; i++) {
      const p = segments[i]
      const x = e - p.e, y = n - p.n
      const t = max(0, min(p.size, p.de * x + p.dn * y))
      const dx = x - t * p.de, dy = y - t * p.dn
      const metres = Math.sqrt(dx * dx + dy * dy)
      const outside = metres - p.edge.width / 2
      if (outside > 14) continue
      let score = metres + max(0, outside) * 4
      if (moving) {
        score += (1 - (p.de * east + p.dn * north)) * 14
        if (previous === p.edge.id) score -= 3
      }
      if (score >= best) continue
      best = score
      hit = p
      d = metres
      offset = x * p.dn - y * p.de
      along = p.s + t
    }
    return hit ? { edge: hit.edge, s: along, distance: d, offset, bearing: hit.bearing } : null
  }
}

export function buildNetwork(catalog, survey, sample, packs) {
  // The printed plan also names runs outside the operator's daily bulletin.
  const pistes = { ...catalog.pistes, ...catalog.mapPistes }
  const nodes = new Map(), edges = new Map(), lifts = new Map()
  const landmarks = [], features = [], villages = []
  function coordinate(id, point) {
    let [e, n] = point
    if (typeof e === 'string') {
      const p = survey.lines[e]?.points[n]
      check(p && Number.isInteger(n), id, 'bad survey point ' + point)
      return p
    }
    check(point.length === 2 && Number.isFinite(e) && Number.isFinite(n) && sample(e, n) > 500, id, 'invalid position ' + point)
    return point
  }
  function node(id, ref) {
    const result = nodes.get(ref)
    check(result, id, 'unknown node ' + ref)
    check(ref.startsWith('hub/') || ref.split('/')[0] === id.split('/')[0], id, 'crossings require a shared hub')
    return result
  }
  for (const [owner, pack] of Object.entries(packs)) {
    check(owner === 'hub' || Object.hasOwn(catalog.sectors, owner), owner, 'unknown sector')
    for (const [id, at] of Object.entries(pack.nodes)) {
      own(owner, id)
      const point = coordinate(id, at)
      nodes.set(id, { id, point, height: sample(...point), in: [], out: [], lifts: [], arrivals: [] })
    }
    function scenery(site) {
      check(site.model == null || typeof site.model === 'string' && site.model, owner, 'invalid scenery model')
      check(site.front == null || Number.isFinite(site.front), owner, 'invalid scenery bearing')
      check(site.distant == null || typeof site.distant === 'boolean', owner, 'invalid scenery distance')
      check(site.clearance == null || site.clearance >= 0 && site.clearance <= 500, owner, 'invalid scenery clearance')
      return { ...site, owner, at: coordinate(owner, site.at) }
    }
    for (const site of pack.features ?? []) {
      check(site.model && (site.name == null || typeof site.name === 'string'), owner, 'invalid feature')
      features.push(scenery(site))
    }
    for (const site of pack.landmarks ?? []) {
      check(site.name && ['hut', 'summit', 'village', 'picnic'].includes(site.type), owner, 'invalid landmark')
      landmarks.push(scenery(site))
    }
    for (const [e, n, radius] of pack.villages ?? []) {
      coordinate(owner, [e, n])
      check(radius > 0 && radius <= 350, owner, 'village radius')
      villages.push([e, n, radius])
    }
  }
  for (const [owner, pack] of Object.entries(packs)) {
    for (const item of pack.edges) {
      const { id, piste, width, path = [] } = item
      own(owner, id)
      check(!edges.has(id), id, 'duplicate edge')
      check(Number.isFinite(width) && width >= 4 && width <= 120, id, 'invalid width')
      const from = node(id, item.from), to = node(id, item.to)
      const label = pistes[piste]
      check(piste === null || label, id, 'unknown piste ' + piste)
      if (owner !== 'hub' && label) own(owner, piste)
      const points = [from.point]
      for (const p of path) {
        if (p.length === 2) points.push(coordinate(id, p))
        else {
          const [ref, a, b] = p
          const line = survey.lines[ref]?.points
          check(p.length === 3 && Number.isInteger(a) && Number.isInteger(b) && line?.[a] && line[b], id, 'bad survey slice ' + p)
          for (let i = a; ; i += b > a ? 1 : -1) {
            points.push(line[i])
            if (i === b) break
          }
        }
      }
      points.push(to.point)
      const edge = {
        id, from, to, width, piste, points, training: !!label?.training, ...line(id, points),
        top: from.height, drop: from.height - to.height,
        sector: (piste ?? id).split('/')[0],
        sign: label ? [0, label.name, label.colour] : null,
      }
      from.out.push(edge)
      to.in.push(edge)
      edges.set(id, edge)
    }
  }
  for (const [owner, pack] of Object.entries(packs)) {
    for (const item of pack.lifts) {
      const { id } = item
      if (owner !== 'hub') own(owner, id)
      const entry = catalog.lifts[id]
      check(entry && !lifts.has(id), id, 'unknown or duplicate lift')
      const { type, points } = survey.lifts[entry.source]
      const from = node(id, item.from), to = node(id, item.to)
      const exit = edges.get(item.exit)
      check(distance(from.point, points[0]) <= 26, id, 'boarding area too far from lower station')
      check(distance(to.point, points.at(-1)) <= 48, id, 'exit too far from upper station')
      check(exit && exit.from === to, id, 'exit must start at the upper node')
      const lift = { id, number: lifts.size + 1, name: entry.name, type, points, from, to, exit, rise: to.height - from.height }
      lifts.set(id, lift)
      from.lifts.push(lift)
      to.arrivals.push(lift)
    }
  }
  const exit = edges.get('villeneuve/restaurant-return')
  const restaurant = exit && {
    id: 'villeneuve/restaurant', name: 'L’Échaillon', type: 'restaurant', from: exit.from, exit,
    at: [-420, 1200], front: 209, clearance: 27, model: 'echaillon', owner: 'resort',
  }
  if (restaurant) features.push(restaurant)
  function boarding(e, n, preferred) {
    let nearest = null, best = Infinity
    for (const l of lifts.values()) {
      const [x, y] = l.from.point
      const d = hypot(x - e, y - n)
      if (d > 22 || hypot(e - l.points[0][0], n - l.points[0][1]) > 33) continue
      if (l.id === preferred) return l
      if (d < best) {
        nearest = l
        best = d
      }
    }
    return nearest
  }
  const hike = corneilles(nodes, edges, lifts, line)
  // Both chairs at the col are ways to find the same hike in the map.
  if (hike) for (const lift of hike.col.arrivals) lift.hike = hike.name
  const departure = id => id === hike?.id ? hike : edges.get(id)
  return {
    catalog, pistes, nodes, edges, lifts, hike, departure, restaurant, landmarks, features, villages, sites: [...landmarks, ...features],
    locate: spatialIndex(edges), boarding,
  }
}

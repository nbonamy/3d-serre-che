// Cost is used for directions only. Prefer a skiable line to an extra
// uplift or a black descent. Steering remains completely independent.
const effort = segment => segment.length
  ? segment.length * (segment.training ? 3 : segment.sign?.[2] === 'black' ? 1.8 : 1)
  : 4000
export function search(from, match, cost = effort) {
  const best = new Map([[from, 0]])
  const pending = new Set([from])
  const previous = new Map()
  while (pending.size) {
    let current
    for (const n of pending) if (!current || best.get(n) < best.get(current)) current = n
    if (match(current)) {
      const route = []
      for (let node = current; previous.has(node); node = previous.get(node).from) route.push(previous.get(node))
      return { destination: current, route: route.reverse() }
    }
    pending.delete(current)
    for (const segment of [...current.out, ...current.lifts]) {
      const next = best.get(current) + cost(segment)
      if (next >= (best.get(segment.to) ?? Infinity)) continue
      best.set(segment.to, next)
      previous.set(segment.to, segment)
      pending.add(segment.to)
    }
  }
}

export function itinerary(from, to) {
  return search(from, n => n === to)?.route ?? []
}

export function directions(edge, target, atExit = false) {
  if (!edge || !target) return []
  // Two chairlifts can unload on the same col, pointing in opposite directions.
  if (atExit) return itinerary(edge.from, target.from)
  return [edge, ...itinerary(edge.to, target.from)]
}

export function hint(graph, edge) {
  if (edge.id === 'hub/depart' || edge.id === 'hub/queue') return graph.lifts.get('villeneuve/foret')
  if (edge.id === 'hub/return') return graph.lifts.get('chantemerle/serre-chevalier')
  return search(edge.to, n => n.lifts.length > 0)?.destination.lifts[0]
}

export function pisteGoals(graph) {
  const starts = new Map()
  for (const e of graph.edges.values()) {
    if (!e.piste || starts.get(e.piste)?.height >= e.top) continue
    starts.set(e.piste, e.from)
  }
  return [...starts].map(([id, from]) => ({ id, from, ...graph.pistes[id] }))
}

// The order seen from the incoming piste matters more than a small bend.
// Measure the bearing across several survey vertices to suppress GPS noise.
export function branches(edge) {
  const a = edge.at(edge.length - 24)
  const [e, n] = edge.to.point
  const face = Math.atan2(e - a.e, n - a.n)
  const arms = edge.to.out.map(out => {
    const b = out.at(35)
    const angle = Math.atan2(b.e - e, b.n - n) - face
    return { out, face, angle: Math.atan2(Math.sin(angle), Math.cos(angle)) }
  }).sort((a, b) => a.angle - b.angle)
  return arms.map((arm, i) => {
    const left = i === 0 || (i < arms.length - 1 && arm.angle < -0.32)
    const right = i === arms.length - 1 || arm.angle > 0.32
    return { ...arm, arrow: left ? '↖' : right ? '↗' : '↑' }
  })
}

export function nextTurn(route, along, target) {
  let distance = -along
  for (let i = 0; i + 1 < route.length; i++) {
    const edge = route[i], next = route[i + 1]
    if (!edge.segments || !next.segments) return
    distance += edge.length
    if (edge.to.out.length < 2) continue
    const to = route.slice(i + 1).find(e => e.sign || !e.segments) ?? target
    const arm = branches(edge).find(a => a.out === next)
    return { distance: Math.max(0, distance), name: to?.sign?.[1] ?? to?.name ?? 'Liaison', arrow: arm.arrow }
  }
}

// Cost is used for directions only. Prefer a skiable line to an extra
// uplift or a black descent. Steering remains completely independent.
export function itinerary(from, to) {
  const best = new Map([[from, 0]])
  const pending = new Set([from])
  const previous = new Map()
  while (pending.size) {
    let current
    for (const n of pending) if (!current || best.get(n) < best.get(current)) current = n
    if (current === to) break
    pending.delete(current)
    for (const segment of [...current.out, ...current.lifts]) {
      const difficulty = segment.sign?.[2]
      const cost = segment.length ? segment.length * (difficulty === 'black' ? 1.8 : 1) : 1800
      const next = best.get(current) + cost
      if (next >= (best.get(segment.to) ?? Infinity)) continue
      best.set(segment.to, next)
      previous.set(segment.to, segment)
      pending.add(segment.to)
    }
  }
  const route = []
  for (let node = to; previous.has(node); node = previous.get(node).from) route.push(previous.get(node))
  return route.reverse()
}
export function nextTurn(route, along) {
  let distance = -along
  for (let i = 0; i + 1 < route.length; i++) {
    const edge = route[i], next = route[i + 1]
    if (!edge.segments || !next.segments) return
    distance += edge.length
    if (edge.to.out.length < 2) continue
    const a = edge.at(edge.length - 18)
    const b = next.at(22)
    const dir = Math.sin(Math.atan2(b.e - a.e, b.n - a.n) - a.bearing)
    return { distance: Math.max(0, distance), name: next.sign?.[1] ?? 'Lift', arrow: dir > 0.19 ? '↗' : dir < -0.19 ? '↖' : '↑' }
  }
}

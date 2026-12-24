// Pick a point ahead on the requested ski line and turn with the keyboard.
// The test has no position setter, route-selection input or steering assist.
export const outbound = ['depart', 'eftanis', 'draye-high', 'merge', 'approach', 'foret-high',
  'foret-middle', 'foret-low', 'marteau-high', 'marteau-middle', 'marteau-low', 'marteau-end', 'queue']
export const inbound = ['return', 'merge', 'approach', 'draye-middle', 'draye-east', 'draye-low',
  'draye-traverse', 'draye-finish', 'draye-end', 'vallons', 'ratier', 'cable']
export function driver(graph, route, startAt = 0) {
  const points = []
  const tightTurns = []
  for (const id of route) {
    const edge = graph.edges.get(id.includes('/') ? id : 'hub/' + id)
    // On a very short dogleg (e.g. Eftanis to Fangeas) a full-speed
    // sightline looks right past the second fork. Brake before the first.
    const approach = points.at(-1)
    if (approach && edge.length < 15 && Math.cos(approach.bearing - edge.at(0).bearing) < 0.25)
      tightTurns.push(points.length)
    for (let d = approach ? 0 : startAt; d < edge.length; d += 2) points.push(edge.at(d))
  }
  const last = graph.edges.get('hub/' + route.at(-1)) ?? graph.edges.get(route.at(-1))
  points.push(last.at(last.length))
  let cursor = 0
  return ({ x, s, heading, speed, turn, air }) => {
    let best = Infinity, at = cursor
    for (let i = cursor; i < Math.min(points.length, cursor + 32); i++) {
      const d = Math.hypot(points[i].e - x, points[i].n - s)
      if (d < best) {
        best = d
        at = i
      }
    }
    cursor = at
    const left = points.length - cursor - 1
    const tight = tightTurns.some(i => cursor > i - 23 && cursor < i + 4)
    const ahead = tight ? Math.max(2, Math.round(0.29 * speed)) : Math.max(6, Math.round(0.52 * speed))
    const target = points[cursor + Math.min(left, ahead)]
    const yaw = Math.atan2(target.e - x, target.n - s) - heading
    const angle = Math.atan2(Math.sin(yaw), Math.cos(yaw))
    const error = angle - turn * 0.155
    const steer = air || Math.abs(error) < 0.065 ? 0 : Math.sign(error)
    const brake = (tight && speed > 7) || (speed > 21 && Math.abs(angle) > 0.29) || (left < 22 && speed > 12)
    return { turn: steer, brake, left: left * 2, deviation: best }
  }
}

// Aim at the opening until just before each gate. A small lead gives the
// rider time to roll onto the other edge. Brake to keep a tight turning arc.
export function slalom(gates, limit, skip = -1) {
  let target = 0
  return ({ x, s, heading, turn, speed }) => {
    const g = gates[target]
    const ahead = (g.e - x) * Math.sin(g.bearing) + (g.n - s) * Math.cos(g.bearing)
    if (ahead < 4 && target + 1 < gates.length) target++
    const { e, n, posts, bearing, kind } = gates[target]
    const side = Math.sign(posts[0].offset)
    const shift = kind === 'finish' || skip === target ? 0 : posts[0].offset + side * 3.8
    const yaw = Math.atan2(e + shift * Math.cos(bearing) - x, n - shift * Math.sin(bearing) - s) - heading
    const angle = Math.atan2(Math.sin(yaw), Math.cos(yaw)) - 0.14 * turn
    return { turn: Math.abs(angle) > 0.05 ? Math.sign(angle) : 0, brake: speed > limit, target }
  }
}

// Pick a point ahead on the requested ski line and turn with the keyboard.
// The test has no position setter, route-selection input or steering assist.
export const outbound = ['depart', 'eftanis', 'draye-high', 'merge', 'approach', 'foret-high',
  'foret-middle', 'foret-low', 'marteau-high', 'marteau-middle', 'marteau-low', 'queue']
export const inbound = ['return', 'merge', 'approach', 'draye-middle', 'draye-east', 'draye-low',
  'draye-traverse', 'draye-finish', 'vallons', 'ratier', 'cable']
export function driver(graph, route) {
  const points = []
  for (const id of route) {
    const edge = graph.edges.get(id.includes('/') ? id : 'hub/' + id)
    for (let d = 0; d < edge.length; d += 2) points.push(edge.at(d))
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
    const ahead = Math.max(6, Math.round(0.52 * speed))
    const target = points[cursor + Math.min(left, ahead)]
    const yaw = Math.atan2(target.e - x, target.n - s) - heading
    const angle = Math.atan2(Math.sin(yaw), Math.cos(yaw))
    const error = angle - turn * 0.155
    const steer = air || Math.abs(error) < 0.065 ? 0 : Math.sign(error)
    return { turn: steer, brake: (speed > 21 && Math.abs(angle) > 0.29) || (left < 22 && speed > 12), left: left * 2, deviation: best }
  }
}

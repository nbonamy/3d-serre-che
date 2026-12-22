import { clamp, dt } from '../courses.js'

// Open skiing uses world coordinates directly. The graph supplies surface,
// navigation and names. It never writes the skier's velocity at a junction.
export function openCourse(network, grid, departure) {
  const { locate, edges, lifts } = network
  const { sample } = grid
  const start = edges.get(departure)
  if (!start) throw Error('Unknown start ' + departure)
  const stations = []
  const signs = []
  for (const edge of edges.values()) {
    if (edge.sign) signs.push(edge.sign)
    for (let d = 0; d < edge.length; d += 6) {
      const { e, n, bearing } = edge.at(d)
      stations.push([e, n, bearing, 0, edge.width / 2])
    }
  }
  const lines = [...lifts.values()]
  const terrain = {
    ...grid, stations, village: network.villages,
    sample(e, n, land) {
      if (!land) return sample(e, n)
      const at = locate(e, n)
      if (at) {
        const d = at.distance - at.edge.width / 2
        if (d < 7) return -clamp(0.55 - d / 12)
      }
      return sample(e, n, true)
    },
  }
  function place(r, edge = start, side = 0) {
    const [east, north] = edge.from.point
    const target = edge.at(22)
    const heading = Math.atan2(target.e - east, target.n - north)
    const x = east + side * Math.cos(heading), s = north - side * Math.sin(heading)
    const y = sample(x, s)
    const step = dt * r.speed
    const vy = (sample(x + step * Math.sin(heading), s + step * Math.cos(heading)) - y) / dt
    Object.assign(r, { x, s, y, vy, board: heading, heading, line: edge.id, label: edge.sign ? edge.id : '', exit: edge.id })
  }
  function follow(r) {
    const at = locate(r.x, r.s, r.line, r.heading)
    r.line = at?.edge.id ?? ''
    if (!at || at.distance > at.edge.width / 2 + 5) r.label = ''
    else if (at.edge.sign) r.label = r.line
  }
  function approachStation(r, input) {
    // Ease to a standstill inside a loading pen. Holding tuck or steering
    // through allows a skier to continue past without taking the lift.
    if (!r.air && !input.tuck && !input.turn) {
      const lift = network.boarding(r.x, r.s)
      if (lift) {
        const [e, n] = lift.from.point
        const d = Math.hypot(e - r.x, n - r.s)
        const toward = (e - r.x) * Math.sin(r.heading) + (n - r.s) * Math.cos(r.heading)
        if (toward > 0) r.speed = Math.min(r.speed, Math.max(0, d - 6) * 1.24)
      }
    }
  }
  function boarding(r, index) {
    const lift = lines[index - 1]
    if (lift && !r.air && network.boarding(r.x, r.s, lift.id) === lift) return lift.exit
  }
  function depth(x, s) {
    const at = locate(x, s)
    return at ? 0.08 + 0.83 * clamp((at.distance - at.edge.width * 0.41) / 10) : 1
  }
  return {
    id: 'serre', network, terrain, departure, place, follow, boarding, approachStation, depth,
    settings: { signs, resort: 'Serre Chevalier', country: 'France' },
    piste: r => edges.get(r.label)?.sign,
    ground: sample, height: sample, world: (e, n) => ({ e, n, bearing: 0, axis: 0 }),
    centre: () => 0, yaw: () => 0, width: () => Infinity, finish: Infinity,
    icy: () => false, drag: 0.00335, limit: 36, launch: 9,
    hazards: [], jumps: [], gates: [],
    lifts: lines.map(({ id, name, type, points }) => ({
      id, name, type,
      points: points.map(([e, n], i) => ({
        e, n, z: sample(e, n), s: 0, edge: locate(e, n)?.distance ?? 1000, stop: !i || i === points.length - 1,
      })),
    })),
  }
}

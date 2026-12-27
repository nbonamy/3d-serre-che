import { clamp, dt } from '../courses.js'
import { groomedSnow } from './crossings.js'
import { textureAxis } from './landscape.js'
import { skyline } from './peaks.js'
import { depart, recordSnow } from './ski-day.js'
import { footpath } from './hikers.js'
import { travelMap } from './teleport.js'

// Open skiing uses world coordinates directly. The graph supplies surface,
// navigation and names. It never writes the skier's velocity at a junction.
export function openCourse(network, grid, departure) {
  const { locate, edges, lifts } = network
  const { sample, crossesLip, canPop, bumps, crossed } = groomedSnow(network, grid.sample)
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
    ...grid, ...skyline(sample), stations, village: network.villages,
    textureAxis: textureAxis(grid.map),
    sample(e, n, land) {
      if (!land) return sample(e, n)
      const at = locate(e, n)
      if (at) {
        const d = at.distance - at.edge.width / 2
        if (d < 7) return -clamp(0.55 - d / 12)
      }
      return grid.sample(e, n, true)
    },
  }
  let travel, climb
  function place(r, edge = start, liftNumber = 0, offset = 0, hike = false) {
    const side = r.lane ?? 0
    const { e: east, n: north } = edge.at(offset)
    // A landing midway through a hairpin needs a shorter sight line
    // than a lift apron so the rider faces into the bend.
    const target = edge.at(offset + (offset ? 12 : 22))
    const heading = Math.atan2(target.e - east, target.n - north)
    const x = east + side * Math.cos(heading), s = north - side * Math.sin(heading)
    const y = sample(x, s)
    const step = dt * r.speed
    const vy = (sample(x + step * Math.sin(heading), s + step * Math.cos(heading)) - y) / dt
    Object.assign(r, {
      x, s, y, vy, board: heading, heading, line: edge === network.hike ? '' : edge.id,
      label: edge.sign ? edge.id : '', exit: edge.id, exitAt: offset,
    })
    depart(r, lines[liftNumber - 1], hike)
  }
  function follow(r, x, s) {
    const at = locate(r.x, r.s, r.line, r.heading)
    r.line = at?.edge.id ?? ''
    if (!at || at.distance > at.edge.width / 2 + 5) r.label = ''
    else if (at.edge.sign) r.label = r.line
    // Both an automatic hop and an early jump can clear the lip. Only a
    // landing between the poles on the same line completes the side hit.
    const bank = r.air && r.air < 0.25 && crossed(x, s, r.x - x, r.s - s)?.edge
    const inside = at && at.distance <= at.edge.width / 2
    recordSnow(r, r.label && r.label === r.line ? at.edge.piste : null, bank, inside && at.edge)
  }
  function canDine(r) {
    const door = network.restaurant?.from.point
    return !!door && !r.air && r.line !== network.restaurant.exit.id && Math.hypot(r.x - door[0], r.s - door[1]) <= 23
  }
  function lunch(r) {
    if (!r.dining) {
      if (!canDine(r)) return
      r.dining = true
      r.speed = 0
      return
    }
    const { exit, exitAt, label } = r
    Object.assign(r, { dining: false, speed: r.course.launch, turn: 0, lean: 0, yawRate: 0, slip: 0, backwards: false })
    place(r, network.restaurant.exit)
    // Keep recovery at the last start and the HUD on the last named piste.
    Object.assign(r, { exit, exitAt, label })
  }
  function approachStation(r, input) {
    // Ease to a standstill inside a loading pen. Holding tuck or steering
    // through allows a skier to continue past without taking the lift.
    if (!r.air && !input.tuck && !input.turn) {
      const lunch = canDine(r)
      const lift = lunch ? network.restaurant : network.boarding(r.x, r.s)
      if (lift) {
        const [e, n] = lift.from.point
        const d = Math.hypot(e - r.x, n - r.s)
        const toward = (e - r.x) * Math.sin(r.heading) + (n - r.s) * Math.cos(r.heading)
        if (lunch) r.speed = Math.min(r.speed, Math.max(0, toward - 4.5) * 1.34)
        else if (toward > 0) r.speed = Math.min(r.speed, Math.max(0, d - 6) * 1.24)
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
    id: 'serre', network, terrain, departure, place, follow, boarding, approachStation, canDine, lunch, depth,
    crossesLip, canPop, bumps,
    get footpath() { return network.hike && (climb ??= footpath(network.hike, sample)) },
    get travel() { return travel ??= travelMap(network, sample) },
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

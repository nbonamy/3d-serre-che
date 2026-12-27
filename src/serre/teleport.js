import { panorama } from './projection.js'
import { pisteGoals } from './routing.js'

// Both riders build this table in survey order. An input names a known
// departure, never an arbitrary world coordinate or a simulated boarding.
export function travelMap(network, sample) {
  const sites = [undefined]
  function add(edge, offset = 0) {
    sites.push({ edge, offset })
    return sites.length - 1
  }
  const lifts = [...network.lifts.values()].map(lift => ({
    ...lift, from: lift.to, teleport: add(lift.exit),
  }))
  const pistes = pisteGoals(network).map(item => ({
    ...item, teleport: add(item.from.out.find(edge => edge.piste === item.id)),
  }))
  let restaurant
  if (network.restaurant) {
    const approach = network.restaurant.from.in[0]
    restaurant = { ...network.restaurant, teleport: add(approach, Math.floor(approach.length - 14)) }
  }

  // Start inside each named branch, clear of the shared fork. Leave
  // enough snow ahead for a stable heading before the next junction.
  const snow = []
  for (const edge of network.edges.values()) {
    if (!edge.piste) continue
    for (let offset = 4; offset < edge.length - 8; offset += 8) {
      const { e, n } = edge.at(offset)
      const [u, v] = panorama(e, n, sample(e, n))
      snow.push({ u, v, teleport: add(edge, offset) })
    }
  }
  function nearest(u, v, width, height, allowed) {
    let best = 10 ** 2, hit
    for (const spot of snow) {
      const d = ((spot.u - u) * width) ** 2 + ((spot.v - v) * height) ** 2
      if (d >= best || (allowed && !allowed.has(sites[spot.teleport].edge.piste))) continue
      best = d
      hit = spot
    }
    if (!hit) return
    const { edge, offset } = sites[hit.teleport]
    const { e, n } = edge.at(offset)
    return { ...network.pistes[edge.piste], id: edge.piste, from: { point: [e, n] }, teleport: hit.teleport }
  }
  // Only E and its touch button can request this move. The room checks
  // the index on receipt. Both simulations resolve the actual location
  // from the rider's pose on the tick the action takes effect.
  const hike = network.hike && add(network.hike)
  function destination(n, rider) {
    const site = Number.isInteger(n) ? sites[n] : undefined
    if (!site || !rider || n !== hike) return site
    const step = network.hike.action(rider)
    if (step) return { edge: network.hike, offset: step.offset, climb: step.climb }
  }
  return { lifts, pistes, restaurant, nearest, destination, hike }
}

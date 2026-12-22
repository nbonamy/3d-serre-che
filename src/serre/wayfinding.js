import { branches } from './routing.js'
const { cos, sin, hypot, min, atan2 } = Math

function destination(edge, network) {
  // Follow a short unmarked link only if it has an unambiguous end.
  for (let hop = 0; hop < 4; hop++) {
    if (edge.sign) return [edge.piste, edge.sign[1], edge.sign[2]]
    if (edge.to === network.restaurant?.from) return ['lunch', 'L’Échaillon · Restaurant', null]
    if (edge.to.lifts.length === 1) {
      const lift = edge.to.lifts[0]
      return ['lift/' + lift.id, lift.name, null]
    }
    if (edge.to.out.length !== 1) break
    edge = edge.to.out[0]
  }
}

export function directionsFor(edge, network) {
  if (edge.length < 20 || edge.to.out.length < 2) return []
  const blades = []
  for (const {out, arrow} of branches(edge)) {
    const target = destination(out, network)
    if (!target) continue
    const [id, name, colour] = target
    const key = 'dir/' + id + '/' + arrow
    if (!blades.some(b => b.key === key)) blades.push({ id, name, colour, arrow, key })
  }
  return new Set(blades.map(b => b.id)).size >= 2 ? blades : []
}

function margin(network, e, n) {
  const here = network.locate(e, n)
  return here ? here.distance - here.edge.width / 2 : Infinity
}

function free(network, e, n) {
  for (const site of network.sites) {
    if (hypot(site.at[0]-e, site.at[1]-n) < (site.clearance ?? 12) + 2) return false
  }
  for (const lift of network.lifts.values()) {
    for (const [x,y] of [lift.points[0],lift.points.at(-1)]) if (hypot(x-e, y-n) < 14) return false
  }
  return true
}

export function boards(network, ground) {
  const result = []
  for (const edge of network.edges.values()) {
    const blades = directionsFor(edge, network)
    if (!blades.length) continue
    const sides = blades.some(b => b.id === 'lunch') ? [1,-1] : [-1,1]
    place: for (const ahead of [23, 35, 14, 47]) {
      const d = edge.length - ahead
      if (d < 5) continue
      const p = edge.at(d), from = edge.at(d - 35)
      for (const side of sides) {
        const offset = side * (edge.width / 2 + 3.5)
        const e = p.e + cos(p.bearing) * offset, n = p.n - sin(p.bearing) * offset
        if (margin(network,e,n) < 3 || !free(network,e,n)) continue
        if (result.some(q => hypot(e-q.e,n-q.n) <= 8)) continue
        const face = atan2(e-from.e,n-from.n)
        const h = ground(e,n)
        // Avoid burying the bottom blade in an uphill bank.
        const bases = [-1.88,1.88].map(w => ground(e + w*cos(face),n - w*sin(face)) - h)
        if (Math.max(...bases) - Math.min(...bases) > 3.2) continue
        result.push({ edge, e, n, h, face, bases, blades })
        break place
      }
    }
  }
  return result
}

// Short safety fences on exposed shoulders and slalom lanes. Split the mesh
// wherever a route crosses, the snow curves sharply or a lift intervenes.
export function nets(network, ground) {
  const result = []
  for (const edge of network.edges.values()) {
    if (!edge.sign || edge.length < 135 || edge.sign[2] === 'green') continue
    for (const sign of [-1, 1]) {
      const offset = (edge.width / 2 + 1.65) * sign
      let line = []
      const flush = () => {
        if (line.length >= 5) result.push(line)
        line = []
      }
      for (let d = 35; d < edge.length - 36; d += 4) {
        const p = edge.at(d)
        const de = cos(p.bearing), dn = -sin(p.bearing)
        const e = p.e + de * offset, n = p.n + dn * offset
        const h = ground(e,n)
        const drop = h - ground(e + 9 * sign * de, n + 9 * sign * dn)
        if ((!edge.training && drop < 3.75) || margin(network,e,n) < 1 || !free(network,e,n)) {
          flush()
          continue
        }
        const prev = line.at(-1)
        if (prev && (hypot(prev[0]-e, prev[2]-n) > 5.3 || margin(network,(prev[0]+e)/2,(prev[2]+n)/2) < 0.6)) flush()
        line.push([e,h,n])
        if (line.length === 12) {
          flush()
          d += 32
        }
      }
      flush()
    }
  }
  return result
}

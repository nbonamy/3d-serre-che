// These are practice lanes in Explore. Entering
// a stadium never starts a timer or interrupts the rider's current line.
const white = [1.01, 1.04, 1.09, 8]
const blue = [0.015, 0.175, 0.64, 8]
const red = [0.94, 0.027, 0.047, 8]
const navy = [0.008, 0.032, 0.113, 8]
const gold = [1.24, 0.65, 0.009, 8]
const canac = 'chantemerle/michel-canac'
const sides = [-1, 1]

// Metres downhill and signed offset to the turning pole. On Aravet the
// openings alternate entirely across the fall line, with two longer turns
// through the bends and a straighter exit into the runout.
const aravet = [
  [31,-2.5], [56,2.9], [80,-3.3], [109,3.7], [135,-3.2], [158,2.6],
  [182,-3.1], [209,3.9], [236,-3.4], [262,3.1], [285,-2.6], [310,2.8],
]
export const aravetGates = aravet.length
export const aravetTurns = aravet.map(([, offset]) => offset > 0 ? 'Right' : 'Left')

export function trainingLines(network, ground, edges = network.edges.values()) {
  const result = []
  for (const edge of edges) {
    if (!edge.training) continue
    const poles = edge.piste === canac
    const last = !edge.to.out.some((next) => next.piste === edge.piste)
    function mark(s, kind, right, offsets) {
      const centre = edge.at(s)
      const posts = offsets.map((offset) => {
        const e = centre.e + offset * Math.cos(centre.bearing)
        const n = centre.n - offset * Math.sin(centre.bearing)
        return { e, n, h: ground(e, n), offset }
      })
      // Leave space for neighbouring pistes and cut through at junctions.
      if (posts.some((p) => network.locate(p.e, p.n)?.edge !== edge)) return
      result.push({ ...centre, edge, s, kind, poles, right, posts })
    }
    const step = poles ? 14 : 25
    const finish = edge.length - (last ? 47 : 24)
    if (edge.id === 'villeneuve/stade-aravet') {
      for (const [d, inside] of aravet) {
        mark(d, 'gate', inside > 0, [inside, inside + Math.sign(inside) * 7])
      }
      mark(finish, 'finish', false, [-7, 7])
      continue
    }
    let right = false
    for (let d = 31; d < finish - (last ? 22 : 0); d += step) {
      const sign = right ? 1 : -1
      const inner = poles ? 2.8 : 3.3
      const outer = Math.min(edge.width / 2 - 2, 11)
      mark(d, 'gate', right, [sign * inner, -sign * outer])
      right = !right
    }
    if (last) mark(finish, 'finish', false, [-7, 7])
  }
  return result
}

// Use the very same gate planes as the flags. Interpolate the lateral
// crossing point so a slow frame near a pole counts the right side.
export function aravetRun(r) {
  const { network, ground } = r.course
  const lines = trainingLines(network, ground, [network.edges.get(r.line)])
  let x = r.x, s = r.s, next = 0
  const cleared = new Set()
  const run = {
    cleared, total: aravetGates, split: -Infinity, missed: '', update,
    get hits() { return cleared.size },
    get passed() { return next },
  }
  function update() {
    const gate = lines[next]
    if (!gate) return
    const { e, n, bearing, posts } = gate
    const sin = Math.sin(bearing), cos = Math.cos(bearing)
    const before = (e - x) * sin + (n - s) * cos
    const after = (e - r.x) * sin + (n - r.s) * cos
    let finish
    if (after <= 0) {
      next++
      if (before > 0) {
        const f = before / (before - after)
        const offset = (x - e + (r.x - x) * f) * cos - (s - n + (r.s - s) * f) * sin
        const through = (offset - posts[0].offset) * (offset - posts[1].offset) < 0
        run.split = r.time
        run.missed = through ? '' : gate.kind === 'finish' ? 'Missed finish' : 'Missed gate ' + next
        if (through && gate.kind === 'finish') finish = run.hits
        else if (through) cleared.add(next)
      }
    }
    x = r.x
    s = r.s
    return finish
  }
  return run
}

function gate(b, right, side, poles) {
  const paint = right ? blue : red
  const height = poles ? 1.89 : 2.17
  for (const x of poles ? [0] : [0, side * 0.93]) {
    b.box(x, height / 2 - 0.18, 0, 0.058, height + 0.36, 0.058, paint)
    b.box(x, 0.31, 0, 0.064, 0.12, 0.064, white)
    b.box(x, height - 0.12, 0, 0.063, 0.075, 0.063, white)
  }
  if (poles) return
  // A shallow fold in the fabric catches a different highlight on each side.
  for (const i of [-1, 1]) {
    const x = side * 0.465 + i * 0.2325
    b.box(x, 1.31, -0.064, 0.485, 0.59, 0.025, paint, 0, [0, -i * 0.27, 0.088 * i])
    b.box(x, 1.49, -0.043, 0.484, 0.034, 0.02, white, 0, [0, -i * 0.27, 0.088 * i])
  }
}

function finish(b, panel, side) {
  b.box(0, 0.87, 0, 1.45, 2.38, 0.44, navy)
  panel(b, 'ARRIVÉE', 0, 1.61, 0.23, 1.43, 0.36)
  b.box(0, 0.66, 0.23, 0.85, 0.93, 0.03, blue)
  for (const k of sides) b.box(k * 0.16, 0.67, 0.27, 0.063, 0.55, 0.036, white, 0, [0, 0, k * 0.57])
  b.rod([0, 1.33, -0.16], [side * 0.66, -0.24, -1.05], 0.056, navy)
}

// Yellow inflatable finish below the Michel Canac slalom at Serre Ratier.
function arch(b, mark, panel) {
  const high = Math.max(...mark.posts.map((p) => p.h))
  b.group(mark.e, high, -mark.n, -mark.bearing, () => {
    const r = 0.63
    for (const p of mark.posts) {
      const x = p.offset,
        side = Math.sign(x),
        base = p.h - high
      b.rod([x, base - 0.62, 0], [x, 3.8, 0], r, gold, r, 12)
      b.rod([x, 3.39, 0], [side * 5.22, 5.17, 0], r, gold, r, 12)
      for (const z of sides) b.rod([x, 3.41, 0], [x + side * 2.7, base - 1, z * 3.2], 0.019, navy, 0.019, 3)
      b.cyl(x, base + 0.44, 0, r + 0.018, 0.16, navy, r + 0.018, null, 12)
      b.cyl(x, base + 0.8, 0, r + 0.018, 0.065, navy, r + 0.018, null, 12)
    }
    b.rod([-5.61, 5, 0], [5.61, 5, 0], r, gold, r, 12)
    panel(b, 'SERRE CHEVALIER', 0, 5, 0.64, 4, 1)
  })
}

export function stadiums(b, course, panel) {
  for (const mark of trainingLines(course.network, course.ground)) {
    if (mark.kind === 'finish' && mark.poles) {
      arch(b, mark, panel)
      continue
    }
    for (const [i, p] of mark.posts.entries()) {
      b.group(p.e, p.h, -p.n, -mark.bearing, () => {
        if (mark.kind === 'finish') finish(b, panel, Math.sign(p.offset))
        else gate(b, mark.right, Math.sign(p.offset - mark.posts[1-i].offset), mark.poles)
      })
    }
  }
}

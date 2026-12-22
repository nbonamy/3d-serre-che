const dark = [0.035, 0.051, 0.07, 8]
const white = [1.05, 1.08, 1.18, 8]
const orange = [1.2, 0.17, 0.014, 8]
const grades = {
  blue: [0.016, 0.16, 0.87, 8], red: [1, 0.028, 0.018, 8], green: [0.014, 0.61, 0.2, 8], black: dark,
}

// Atlas keys are separate from the live label. Forêt is both a piste and a lift.
export function labels(network, label) {
  for (const [id, { name, colour }] of Object.entries(network.catalog.pistes)) label(name, colour, '↓', id)
  for (const { name } of network.sites) if (name) label(name, null, null, 'site/' + name)
}
export function markers(b, course, panel, night) {
  const { network, ground } = course
  const post = (x, h) => {
    b.box(x, h / 2 - 0.5, 0, 0.12, h + 1, 0.12, dark)
    b.box(x, 0.52, 0, 0.3, 1.3, 0.32, orange)
  }
  for (const edge of network.edges.values()) {
    if (!edge.sign) continue
    const paint = grades[edge.sign[2]]
    const w = edge.width / 2
    for (let d = 23; d < edge.length - 9; d += 32) {
      const { e, n, bearing } = edge.at(d)
      for (const side of [-1, 1]) {
        const x = e + side * w * Math.cos(bearing)
        const y = n - side * w * Math.sin(bearing)
        const here = network.locate(x, y)
        if (here && here.edge !== edge && here.distance < here.edge.width / 2 - 1) continue
        b.group(x, ground(x, y), -y, -bearing, () => {
          b.box(0, 0.7, 0, 0.076, 2.2, 0.076, paint)
          b.box(0, 1.66, 0, 0.092, 0.35, 0.092, side === 1 ? orange : white)
          if (night) b.box(0, 1.9, 0, 0.12, 0.1, 0.12, [1.2, 0.62, 0.18, 29])
          if (side > 0 || (d - 23) % 160 !== 0) return
          b.box(0, 1.34, 0, 3.68, 0.97, 0.12, dark)
          panel(b, edge.piste, 0, 1.34, 0.075, 3.61, 0.91)
        })
      }
    }
    const choices = edge.to.out.filter(out => out.sign)
    if (choices.length < 2) continue
    for (const out of choices) {
      const { e, n, bearing } = out.at(Math.min(24, out.length * 0.6))
      const face = edge.at(edge.length - 2).bearing
      const side = Math.sin(bearing - face) > 0 ? 1 : -1
      const offset = side * (out.width / 2 + 0.8)
      const x = e + offset * Math.cos(bearing), y = n - offset * Math.sin(bearing)
      b.group(x, ground(x, y), -y, -face, () => {
        post(-1.6, 3.2)
        post(1.6, 3.2)
        b.box(0, 2.88, 0, 6.35, 1.62, 0.19, dark)
        b.box(0, 3.74, 0, 6.5, 0.15, 0.47, white)
        panel(b, out.piste, 0, 2.88, 0.108, 6.21, 1.54)
      })
    }
  }
  for (const lift of network.lifts.values()) {
    const [e, n] = lift.from.point
    const approach = lift.from.in[0]
    const bearing = approach ? approach.at(approach.length - 14).bearing : 0
    const x = e + 8 * Math.cos(bearing), y = n - 8 * Math.sin(bearing)
    b.group(x, ground(x, y), -y, -bearing, () => {
      post(0, 2.8)
      b.box(0, 2.34, 0, 5.13, 1.38, 0.21, orange)
      panel(b, lift.name, 0, 2.34, 0.12, 5, 1.25)
    })
  }
}

// The same centre lines grade the snow and determine where tracks cut into it.
export function networkGrooming(network, surface) {
  function map(e, n, mask, uv, index) {
    const hit = network.locate(e, n)
    if (!hit) return false
    uv?.setXY(index, 0.5 + hit.offset / 15.36, Math.hypot(e, n) / 38.4)
    return hit.distance < hit.edge.width / 2
  }
  return { surface, map, contains: map }
}

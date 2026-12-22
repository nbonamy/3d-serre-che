// One set of 24-unit pictograms for the in-world signs and boarding button.
export const liftPaths = {
  chair_lift: 'M2 6 22 2M12 4v7m-6 2 1 4h11m-9 0-3 5m10-5-3 5M4 22h5m2 0h5M8 11h8v3H8z',
  cable_car: 'M2 6 22 2M12 4v6M4 10h16l2 9-2 2H4l-2-2zM3 16h18M8 10v6m8-6v6',
  gondola: 'M2 6 22 2M12 4v5M7 9h10q5 6 1 12H6Q2 15 7 9ZM5 16h14M12 9v7',
  platter: 'M2 6 22 2M10 5v6l4 8M9 21l10-3',
  drag_lift: 'M2 6 22 2M12 4v15M4 17q8 4 16 0',
  magic_carpet: 'M2 15 20 7l2 4-18 8zM6 19v2m13-9v5M5 10l9-4m-4-1 4 1-2 4',
  rope_tow: 'M4 21V10m16 6V5M2 11l20-6M2 16l20-6M2 21h4m12-5h4',
}
export const liftTypes = {
  chair_lift: 'Chair', cable_car: 'Cable car', gondola: 'Gondola', platter: 'Platter',
  drag_lift: 'Drag lift', magic_carpet: 'Carpet', rope_tow: 'Rope tow',
}

// Several stations have two or three ski-in routes. Check the whole pen
// before placing a post, then face the sign towards the incoming skiers.
export function loadingSigns(network, ground) {
  const signs = []
  for (const lift of network.lifts.values()) {
    const [x, y] = lift.from.point
    const entries = lift.from.in.map(edge => edge.at(edge.length - 24))
    // The lift's own gallery includes its queue. Use the terminal
    // clearance for it, not the larger clearing reserved for buildings.
    const sites = network.sites.filter(p => {
      if (p.at[0] === lift.points[0][0] && p.at[1] === lift.points[0][1]) return false
      return Math.hypot(x-p.at[0], y-p.at[1]) < (p.clearance ?? 12) + 17
    })
    let best
    for (const radius of [8, 11, 14]) {
      for (let i = 0; i < 24; i++) {
        const yaw = i * Math.PI / 12
        const e = x + radius * Math.cos(yaw), n = y + radius * Math.sin(yaw)
        const clear = network.locate(e, n)?.distance ?? radius
        if (clear < 5 || signs.some(p => Math.hypot(e-p.e, n-p.n) <= 6)) continue
        if (sites.some(p => Math.hypot(e-p.at[0], n-p.at[1]) < (p.clearance ?? 12) + 2.6)) continue
        let blocked = false
        for (const line of network.lifts.values()) {
          const margin = line.type === 'gondola' || line.type === 'cable_car' ? 13 : 7
          for (const [a,b] of [line.points[0], line.points.at(-1)]) {
            if (Math.hypot(e-a, n-b) < margin) blocked = true
          }
          if (blocked) break
        }
        if (blocked) continue
        const views = entries.map(p => Math.atan2(e-p.e, n-p.n))
        // A two-sided panel can be read from either direction. A broader
        // angle to the worst approach breaks ties between clear spots.
        for (let k = 0; k < 12; k++) {
          const face = k * Math.PI / 12
          const visible = Math.min(...views.map(v => Math.abs(Math.cos(v-face))))
          const score = Math.min(clear, 8) - radius * 0.3 + visible * 4
          if (!best || score > best.score) best = { lift, e, n, face, score }
        }
      }
    }
    if (best) signs.push({ ...best, h: ground(best.e, best.n) })
  }
  return signs
}

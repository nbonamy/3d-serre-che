
const roof = [0.092, 0.075, 0.069, 8],
  white = [0.92, 0.96, 1.08, 23],
  beam = [0.14, 0.073, 0.043, 8]
const glass = [0.023, 0.074, 0.119, 9],
  warm = [1.57, 0.79, 0.27, 29]

// Chalet clusters around the base and intermediate stations.
export function village(b, c, night) {
  const rand = b.random
  for (const [x, y, r] of c.terrain.village) {
    // A town across a valley only needs roof and window silhouettes.
    const distant = !c.network && c.locate(x, y)
    if (distant && (Math.abs(distant.x) > r + 500 || distant.s > c.finish + r + 500)) {
      for (let i = -r; i <= r; i += 53)
        for (let j = -r; j <= r; j += 46) {
          if (Math.hypot(i, j) > r || rand() < 0.16) continue
          const e = x + i + rand() * 18,
            n = y + j + rand() * 19,
            z = c.ground(e, n)
          const h = 13 + rand() * 19
          b.box(e, z + h * 0.5 - 5, -n, 42, h + 10, 29, beam)
          b.box(e, z + h, -n, 44, 2.6, 31, white)
          b.box(e, z + h * 0.66, -n, 38, 5.1, 29.3, night ? warm : glass)
        }
      continue
    }
    for (let i = -r; i <= r; i += 26)
      for (let j = -r; j <= r; j += 24) {
        const e = x + i + rand() * 5,
          n = y + j + rand() * 5
        if (Math.hypot(i, j) > r || rand() < 0.23) continue
        if (c.network) {
          if (c.network.locate(e, n)) continue
          if (c.network.sites.some(s => Math.hypot(s.at[0] - e, s.at[1] - n) < (s.clearance ?? 12) + 10)) continue
        } else {
          const p = c.locate(e, n)
          const offset = p.x - c.centre(p.s)
          if (p.s > -18 && p.s < c.finish + 72 && Math.abs(offset) < c.width(p.s, Math.sign(offset)) + 16)
            continue
        }
        if (c.lifts.some((l) => l.points.some((v) => Math.hypot(v.e - e, v.n - n) < 16))) continue
        const level = c.ground(e, n)
        const steep = Math.hypot(
          c.ground(e + 8, n) - c.ground(e - 8, n),
          c.ground(e, n + 8) - c.ground(e, n - 8),
        )
        if (steep > 7) continue
        const floors = 1 + Math.floor(rand() * 3)
        const w = 10 + rand() * 7,
          d = 8 + rand() * 6,
          h = 3.12 * floors
        const wall = rand() < 0.5 ? [0.68, 0.56, 0.4, 8] : [0.34, 0.19, 0.103, 8]
        const angle = (Math.PI / 2) * Math.floor(rand() * 2) + 0.18 * rand()
        b.group(e, level, -n, angle, () => {
          b.box(0, h / 2 - 3, 0, w, h + 6, d, wall)
          const rise = w * 0.135
          b.box(0, h + 0.23, 0, w * 0.9, 0.52, d, beam)
          b.box(0, h + rise * 0.45, 0, w * 0.65, rise * 0.52, d, beam)
          b.box(0, h + rise * 0.69, 0, w * 0.34, rise * 0.52, d, beam)
          for (const k of [-1, 1]) {
            const rot = [0, 0, k * 0.3]
            b.box(-k * w * 0.26, h + rise * 0.53, 0, w * 0.61, 0.37, d + 1.24, roof, 0, rot)
            b.box(-k * w * 0.26, h + rise * 0.53 + 0.36, 0, w * 0.62, 0.43, d + 1.35, white, 0, rot)
            for (let a = 0; a < floors; a++) {
              const light = night && rand() > 0.32 ? warm : glass
              b.box(0, a * 3.12 + 1.71, (k * d) / 2, w * 0.78, 1.38, 0.19, light)
              for (let u = -1; u <= 1; u++)
                b.box(w * 0.2 * u, a * 3.12 + 1.71, (k * d) / 2, 0.67, 1.48, 0.21, wall)
              b.box(0, a * 3.12 + 0.92, (k * d) / 2, w * 0.9, 0.19, 1.44, beam)
            }
            b.box((k * w) / 2, h * 0.67, 0, 0.24, 1.61, d * 0.53, night ? warm : glass)
          }
          b.box(w * 0.28, h + rise, 2, 0.75, 2, 0.76, roof)
        })
      }
  }
}

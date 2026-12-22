import points from './peaks.json' with { type: 'json' }

const { atan2, hypot, min, max, round } = Math

export function skyline(sample) {
  const peaks = points.map(p => ({ ...p, height: sample(...p.at) }))
  return { peaks, crests: (level, cells) => crestVertices(peaks, level, cells) }
}

// Anchor the coarser rings of Snow's terrain to measured crest samples.
// At an outer seam we share even vertices with the next ring and split
// its edge for each odd vertex. The skier's ground grid is unchanged.
export function crestVertices(peaks, { x, y, step }, cells) {
  if (step < 4) return
  const row = cells + 1
  const vertices = new Map()
  for (const { at: [e, n], height } of peaks) {
    const u = (e - x) / step, v = (n - y) / step
    if (u < -1 || v < -1 || u >= cells + 1 || v >= cells + 1) continue
    const a = round(u / 2) * 2, b = round(v / 2) * 2
    const rim = !a || !b || a === cells || b === cells
    if (!rim && step === 4) continue
    const i = rim ? a : round(u), j = rim ? b : round(v)
    // Keep triangles upright even when a peak sits right between cells.
    const limit = (rim ? 0.84 : 0.42) * step
    const east = x + i * step, north = y + j * step
    const pt = {
      e: max(east - limit, min(east + limit, e)),
      n: max(north - limit, min(north + limit, n)),
      height,
    }
    vertices.set(j * row + i, pt)
    if (!rim) continue
    function split(di, dj) {
      if (i + di < 0 || i + di > cells || j + dj < 0 || j + dj > cells) return
      vertices.set((j + dj) * row + i + di, {
        e: (pt.e + x + (i + 2 * di) * step) / 2,
        n: (pt.n + y + (j + 2 * dj) * step) / 2,
      })
    }
    for (const sign of [-1, 1]) {
      if (!a || a === cells) split(0, sign)
      if (!b || b === cells) split(sign, 0)
    }
  }
  return vertices.size ? vertices : undefined
}

// Trace the sightline through the same relief as the ski simulation.
// Ignore the final cap of a crest, where neighbouring samples can win
// by a few centimetres or the apparent summit is slightly foreshortened.
export function visiblePeaks({ sample, peaks, sight }, e, n, height) {
  const visible = []
  for (const peak of peaks) {
    const x = peak.at[0] - e, y = peak.at[1] - n, z = peak.height - height
    const distance = hypot(x, y)
    if (distance < 45 || hypot(distance, z) > sight) continue
    let blocked = false
    for (let d = 2; d < distance - min(24, distance * 0.04); d += d < 550 ? 3 : 12) {
      const t = d / distance
      const clearance = height + t * z - sample(e + t * x, n + t * y)
      if (clearance < -min(2, 0.12 + d * 0.002)) {
        blocked = true
        break
      }
    }
    if (!blocked) visible.push({ ...peak, distance, heading: atan2(x, y), tilt: atan2(z, distance) })
  }
  return visible.sort((a, b) => a.heading - b.heading)
}

import { Ray, Vector3 } from 'three'

// Only run on entering the lookout or moving the viewpoint. Cast once
// through the nearby villages, station roofs, and signs. Transparent tree
// cards are not solid walls. Relief is tested separately by visiblePeaks.
export function unobstructed(peaks, origin, tiles) {
  if (!peaks.length || !tiles) return peaks
  const rays = peaks.map(p => {
    const dir = new Vector3(p.at[0], p.height, -p.at[1]).sub(origin)
    return { peak:p, ray:new Ray(origin, dir.clone().normalize()), limit:dir.lengthSq(), hidden:false }
  })
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), hit = new Vector3()
  for (const tile of tiles.values()) {
    if (!tile) continue
    const { position, pigment } = tile.attributes
    const indices = tile.index.array
    for (let i = 0; i < indices.length; i += 3) {
      const first = indices[i]
      if (pigment.getW(first) === 22) continue
      a.fromBufferAttribute(position, first)
      if (a.distanceToSquared(origin) > 180 ** 2) continue
      b.fromBufferAttribute(position, indices[i+1])
      c.fromBufferAttribute(position, indices[i+2])
      for (const sight of rays) {
        if (sight.hidden || !sight.ray.intersectTriangle(a, b, c, false, hit)) continue
        const d = hit.distanceToSquared(origin)
        if (d > 0.04 && d < sight.limit) sight.hidden = true
      }
    }
  }
  return rays.filter(r => !r.hidden).map(r => r.peak)
}

// Subdivide a distant triangle only where the measured ridge rises above
// its edge. Both faces use the same vertex. Leave the two grid rims to
// Snow's regular 2:1 stitching. Called only when a coarse grid scrolls.
export function ridgeDetails(sample) {
  let edges
  function refine({ attributes, index }, project, cells, { base, first, step, extra }, u, v) {
    const { position, normal, pigment, uv } = attributes
    const row = cells + 1, start = base + row * row
    const half = cells / 2
    const ids = index.array
    const end = first + 6 * (cells * cells - half * half)
    let cursor = end, next = start
    // Each grid vertex can begin four undirected edges (E, NW, N, NE).
    edges ??= new Int32Array(4 * row * row)
    edges.fill(0)
    function midpoint(a, b) {
      const height = (position.getY(a) + position.getY(b)) / 2
      if (height < 2260) return 0
      const k = Math.min(a, b) - base, d = Math.abs(b - a)
      const key = 4 * k + (d === 1 ? 0 : d - row + 2)
      if (edges[key]) return Math.max(0, edges[key])
      edges[key] = -1
      if (next === start + extra) return 0
      const i = k % row, j = Math.floor(k / row)
      if (d === 1 && (!j || j === cells || ((j === v || j === v + half) && i >= u && i < u + half))) return 0
      if (d === row && (!i || i === cells || ((i === u || i === u + half) && j >= v && j < v + half))) return 0
      const e = (position.getX(a) + position.getX(b)) / 2
      const n = -(position.getZ(a) + position.getZ(b)) / 2
      const h = sample(e, n)
      if (h - height < 0.1 * step) return 0
      position.setXYZ(next, e, h, -n)
      for (let i = 0; i < 3; i++) {
        normal.array[3 * next + i] = (normal.array[3 * a + i] + normal.array[3 * b + i]) / 2
        pigment.array[4 * next + i] = (pigment.array[4 * a + i] + pigment.array[4 * b + i]) / 2
      }
      pigment.setW(next, 28)
      project(uv, next, e, n)
      edges[key] = next
      return next++
    }
    function append(a, b, c) {
      ids[cursor++] = a
      ids[cursor++] = b
      ids[cursor++] = c
    }
    // Rotate ABC so P always splits AB. Q and R are optional midpoints
    // on BC and CA. Reuse the original triangle's slot for the first face.
    function split(i, a, b, c, p, q, r) {
      ids[i] = p
      ids[i + 1] = b
      ids[i + 2] = q || c
      if (q) append(p, q, c)
      if (r) append(r, p, c)
      append(a, p, r || c)
    }
    for (let i = first; i < end; i += 3) {
      const a = ids[i], b = ids[i + 1], c = ids[i + 2]
      const p = midpoint(a, b), q = midpoint(b, c), r = midpoint(c, a)
      if (p) split(i, a, b, c, p, q, r)
      else if (q) split(i, b, c, a, q, r, p)
      else if (r) split(i, c, a, b, r, p, q)
    }
    return next - start
  }
  return { capacity: step => step >= 64 ? 3840 : 0, refine }
}

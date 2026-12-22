// The valley uses a linear texture scale. Outside it, invert the quadratic
// spacing in tools/serre/landscape.py, so a single sampler covers the Alps.
export function textureAxis([, , size, limit, curve]) {
  const half = curve / 2
  return (distance) => {
    const far = Math.abs(distance) - limit
    const u = far > 0 ? Math.sign(distance) * (limit + Math.sqrt(far * curve + half * half) - half) : distance
    return 0.5 + u / size
  }
}

// Signed coverage, positive for a street and negative for a stream. Only
// occupied 128 m tiles are present. The height field is completely separate.
export function valleyFloor(bytes) {
  const stride = 4 + 64 * 64
  if (bytes.length % stride) throw Error('Invalid valley tile length')
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const tiles = new Map()
  for (let i = 0; i < bytes.length; i += stride) {
    const key = view.getInt16(i, true) * 65536 + view.getInt16(i + 2, true)
    tiles.set(key, bytes.subarray(i + 4, i + stride))
  }
  function pixel(i, j) {
    const tile = tiles.get((i >> 6) * 65536 + (j >> 6))
    if (!tile) return 0
    const value = tile[(i & 63) + (j & 63) * 64]
    return value < 128 ? value : 128 - value
  }
  return (e, n) => {
    const u = e * 0.5 - 0.5,
      v = n * 0.5 - 0.5
    const i = Math.floor(u),
      j = Math.floor(v)
    const a = u - i,
      b = v - j
    const left = pixel(i, j),
      right = pixel(i + 1, j)
    const up = pixel(i, j + 1),
      top = pixel(i + 1, j + 1)
    return ((1 - b) * ((1 - a) * left + a * right) + b * ((1 - a) * up + a * top)) / 127
  }
}

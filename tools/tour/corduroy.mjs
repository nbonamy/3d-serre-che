// Bake three adjacent groomer passes. The engine uses the same luminance
// for the snow colour and the relief under the moving sun and shadows.
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const { abs, sin, cos, min, max, round, PI } = Math
// The sharpest detail is across the ribs. Use twice as many samples
// across a pass as along it.
const width = 2048,
  height = 1024
const pixels = Buffer.alloc(width * height * 3)
let seed = 3917
const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const distance = (x) => abs(x - round(x))
const falloff = (d, radius) => max(0, 1 - (d / radius) ** 2) ** 2
for (let y = 0, i = 0; y < height; y++) {
  const v = (y + 0.5) / height
  const t = v * 2 * PI
  // Two older pairs of ski cuts and a wider board carve cross the ribs.
  const tracks = [
    0.22 + 0.18 * cos(t + 0.34) + 0.031 * sin(2 * t),
    0.74 - v + 0.12 * sin(t + 1.4),
    0.71 + 0.126 * sin(2 * t + 0.47) - 0.08 * cos(t),
  ]
  for (let x = 0; x < width; x++) {
    const u = (x + 0.5) / width
    const a = u * 2 * PI
    const noise = random() + random() + random() - 1.5
    const sweep = u + 0.005 * sin(t + a) + 0.0016 * cos(2 * t - a) + 0.00024 * sin(7 * t + 3 * a)
    const seam = distance(3 * sweep + 0.07) * 5.12
    const tooth = cos(256 * 2 * PI * sweep + 0.08 * noise)
    const grain = 7 * noise + 1.7 * sin(7 * a + 8 * t) + 1.6 * cos(11 * a - 5 * t)
    const wear = 0.81 + 0.15 * sin(3 * a - t) + 0.11 * cos(2 * a + 3 * t)
    let ribs = (tooth * 21 - 3.8 * (2 * tooth * tooth - 1)) * wear
    ribs *= 1 - 0.93 * falloff(seam, 0.18)
    let pile = 14 * falloff(seam, 0.126) - 23 * falloff(seam, 0.049)
    for (let j = 0; j < tracks.length; j++) {
      const d = distance(u - tracks[j]) * 15.36
      const board = j === 2
      const cut = board ? d : abs(d - 0.157 - 0.018 * sin(3 * t))
      const w = board ? 0.111 : 0.049
      const depth = 0.76 + 0.23 * cos(3 * t + j)
      ribs *= 1 - depth * falloff(cut, w * 2.4)
      pile += depth * (17 * falloff(cut - w, w * 0.65) - 27 * falloff(cut, w))
    }
    const value = min(247, round(216 + grain + ribs + pile))
    pixels[i++] = value
    pixels[i++] = value + 4
    pixels[i++] = min(255, value + 10)
  }
}

const output = fileURLToPath(new URL('../../public/corduroy.webp', import.meta.url))
execFileSync('cwebp', ['-quiet', '-q', '90', '-m', '5', '-o', output, '--', '-'], {
  input: Buffer.concat([Buffer.from(`P6\n${width} ${height}\n255\n`), pixels]),
})

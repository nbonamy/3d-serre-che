// Bake four winter crowns for the cutout material. Each tree grows from
// forked tapered stems. Snow settles on the upper side of lateral branches.
import { writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  const data = await page.evaluate(() => {
    let seed = 21798
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    const { sin, cos, min, max, abs } = Math
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 2048
    const g = canvas.getContext('2d')
    g.lineCap = 'round'
    function stroke(x, y, u, v, w, c) {
      g.strokeStyle = c
      g.lineWidth = w
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(u, v)
      g.stroke()
    }
    for (let tree = 0; tree < 4; tree++) {
      g.save()
      g.translate((tree % 2) * 1024, Math.floor(tree / 2) * 1024)
      const frost = [0.48, 0.21, 0.65, 0.36][tree]
      const branches = []
      function branch(x, y, a, d, w, depth) {
        const n = depth === 0 ? 16 : depth <= 2 ? 9 : 5
        const len = d / n
        const base = a
        let side = rand() < 0.5 ? 1 : -1
        for (let j = 0; j < n; j++) {
          const t = j / n
          const radius = w * (1 - 0.93 * t)
          const elbow = depth === 0 ? 0.16 : 0.28
          a += (rand() * 2 - 1) * elbow
          a += (base - a) * 0.22
          if (depth > 0) a -= 0.086 * a
          const u = x + len * sin(a),
            v = y - len * cos(a)
          if (u < 20 || u > 1004 || v < 22) break
          branches.push([x, y, u, v, radius, depth, rand()])
          if (depth < 5 && (depth ? j > 0 : j > 2) && j < n - 1 && rand() < (depth === 0 ? 0.93 : 0.62)) {
            const len = d * (0.36 + rand() * 0.24) * (1 - t * 0.64)
            const b = depth === 0 ? 0.58 + rand() * 0.96 : 0.42 + rand() * 0.63
            const fork = depth === 0 ? side * b : a * 0.82 + side * b
            branch(u, v, fork, len, radius * (0.42 + 0.26 * rand()), depth + 1)
            side *= -1
          }
          x = u
          y = v
        }
        if (depth < 3 && y > 55 && x > 55 && x < 969) {
          branch(x, y, a + 0.64, d * 0.16, w * 0.13, depth + 1)
          branch(x, y, a - 0.52, d * 0.19, w * 0.11, depth + 1)
        }
      }
      branch(512, 1025, (rand() - 0.5) * 0.24, 835, 32, 0)
      branch(512, 1001, (tree % 2 ? 1 : -1) * 0.49, 694, 22, 0)
      if (tree !== 1) branch(513, 968, (tree % 2 ? -1 : 1) * 0.38, 514, 17, 0)
      for (const [x, y, u, v, w, depth, s] of branches) {
        const size = max(w, 1.29 + s * 0.5)
        const l = depth > 2 ? 43 + s * 14 : 58 + 33 * s
        stroke(x, y, u, v, size, 'rgb(' + l + ',' + (l + 1) + ',' + (l + 2) + ')')
        if (w > 5) {
          const shade = depth === 0 ? 130 + 65 * s : l + 34
          stroke(
            x + w * 0.11,
            y,
            u + w * 0.11,
            v,
            w * 0.67,
            'rgb(' + shade + ',' + shade * 0.96 + ',' + shade * 0.91 + ')',
          )
          for (let i = 0; i < w * 0.3; i++) {
            const q = rand()
            const cx = x + (u - x) * q + w * (rand() - 0.48) * 0.4,
              cy = y + (v - y) * q
            stroke(cx - w * 0.17, cy, cx + w * rand() * 0.3, cy + rand() * 1.8, rand() * w * 0.095, '#45403e')
          }
        }
        const mantle = frost * ((abs(x - u) / Math.hypot(x - u, y - v)) * 0.77 + 0.22)
        if (s > mantle + 0.17) continue
        const r = mantle * min(w * 0.53 + 3, 14)
        const off = w * 0.38
        stroke(x + off, y - off * 0.51, u + off, v - off * 0.51, r + 1.21, '#b3c2ce')
        stroke(x + off, y - off * 0.51 - r * 0.3, u + off, v - off * 0.51 - r * 0.3, r + 0.53, '#f2f6f9')
        if (w > 3 && s < 0.5) {
          g.fillStyle = '#fbfcff'
          g.beginPath()
          g.ellipse(u + off, v - off * 0.51, r * 0.87 + 1, r * 0.97 + 1, 0, 0, 2 * Math.PI)
          g.fill()
        }
      }
      g.restore()
    }
    return canvas.toDataURL('image/webp', 0.94).split(',')[1]
  })
  writeFileSync(new URL('../../src/tour/data/birches.webp', import.meta.url), Buffer.from(data, 'base64'))
} finally {
  await browser.close()
}

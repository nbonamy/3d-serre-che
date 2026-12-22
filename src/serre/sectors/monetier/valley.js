import {
  beam, fir, glass, iron, larch, light, lime, slate, snow, stone, zinc,
  plaque, rail, roof, windows,
} from './timber.js'

// Long, closely spaced rendered houses on the village streets. Width,
// depth and eaves follow the individual footprints in the scenery pack.
export function maisons(b, { width, depth, eave, balcony }, panel, night) {
  const floors = Math.round(eave / 3.13)
  const bays = Math.round(width / 3.5)
  const pitch = depth * 0.235
  const z = depth / 2
  b.box(0, eave / 2 - 2.4, 0, width, eave + 4.8, depth, lime)
  b.box(0, -0.85, 0, width + 0.11, 3.4, depth + 0.11, stone)
  b.group(0, 0, 0, Math.PI / 2, () => roof(b, depth, width, eave, pitch, balcony ? fir : lime))
  for (const k of [-1, 1]) {
    b.box(k * width * 0.33, eave + pitch - 0.19, -1.6, 0.88, 3.11, 0.91, stone)
    b.box(k * width * 0.33, eave + pitch + 1.41, -1.6, 1.13, 0.17, 1.14, snow)
    b.box(k * width / 2, eave - 1.43, 0, 0.13, 1.76, 1.49, glass)
  }
  for (let j = 0; j < floors; j++) {
    const level = eave * j / floors
    for (let i = 0; i < bays; i++) {
      const x = width * ((i + 0.5) / bays - 0.5)
      const pane = night && (i + 2 * j) % 4 === 1 ? light : glass
      b.box(x, level + 1.65, z + 0.021, 1.13, 1.56, 0.15, pane)
      if (!balcony) b.box(x - 0.89, level + 1.65, z, 0.55, 1.57, 0.2, fir)
    }
    if (balcony && j > 0) {
      b.box(0, level, z + 0.65, width - 0.89, 0.26, 1.44, fir)
      b.box(0, level + 0.63, z + 1.31, width - 0.92, 1.06, 0.15, beam)
      b.box(0, level + 1.19, z + 1.31, width - 0.84, 0.16, 0.29, snow)
    }
  }
}

// Two distinct silhouettes above the Guisane. The parish church has
// paired belfry stages and a tall stone needle. Saint-Pierre has one
// open stage and a short four-sided roof.
function belfry(b, w, top, parish) {
  const stages = parish ? 2 : 1
  const aperture = w * 0.21
  b.box(0, top / 2 - 2, 0, w, top + 4, w, lime)
  for (let i = 0; i <= stages; i++) {
    const level = top - i * 3.68
    b.box(0, level, 0, w + 0.48, 0.29, w + 0.48, stone)
    b.box(0, level + 0.18, 0, w + 0.49, 0.1, w + 0.49, snow)
  }
  for (let i = 0; i < 4; i++) {
    b.group(0, 0, 0, Math.PI * i / 2, () => {
      for (let j = 0; j < stages; j++) {
        for (const x of [-aperture * 0.64, aperture * 0.64]) {
          const y = top - 3.68 * j - 1.53
          b.box(x, y - 0.86, w / 2, aperture, 1.88, 0.12, slate)
          b.cyl(x, y, w / 2, aperture / 2, 0.12, slate, aperture / 2, [Math.PI / 2, 0, 0], 10)
        }
      }
      if (!parish) return
      b.cyl(0, top - 9.5, w / 2 + 0.03, 1, 0.14, stone, 1, [Math.PI / 2, 0, 0], 12)
      b.box(0, top - 9.13, w / 2 + 0.13, 0.11, 0.83, 0.1, slate)
      b.box(0.27, top - 9.46, w / 2 + 0.12, 0.62, 0.12, 0.1, slate)
      b.cyl(w * 0.44, top + 1.14, w * 0.44, 0.61, 2.45, stone, 0.03, null, 4)
    })
  }
  const height = parish ? 15.5 : 5.1
  b.cyl(0, top + height / 2, 0, w * (parish ? 0.55 : 0.78), height,
    parish ? stone : slate, 0.12, [0, Math.PI / (parish ? 8 : 4), 0], parish ? 8 : 4)
  b.box(0, top + height + 0.6, 0, 0.15, 1.6, 0.15, iron)
  b.box(0, top + height + 0.81, 0, 0.85, 0.13, 0.14, iron)
}

export function assomption(b) {
  b.group(-3.3, 0, 0, Math.PI / 2, () => {
    b.box(0, 4.24, 0, 13.8, 17.5, 26.7, stone)
    roof(b, 13.8, 26.7, 12.98, 4.65, lime)
    for (let i = -2; i <= 2; i++) {
      b.box(-7.17, 4.61, i * 5.4 - 1.78, 0.91, 13.31, 0.81, stone)
      b.box(-6.93, 7.64, i * 5.4 + 0.9, 0.17, 5.48, 2.12, glass)
    }
  })
  b.cyl(12.1, 3.74, 0, 5.68, 13.46, lime, 5.68, null, 10)
  b.cyl(12.1, 11.34, 0, 6.3, 1.92, snow, 0.6, null, 10)
  b.group(13, 0, -7.5, 0, () => belfry(b, 6, 29.3, true))
}

export function pierre(b) {
  b.group(-0.4, 0, 0.66, Math.PI / 2, () => {
    b.box(0, 3.3, 0, 10.7, 14.67, 19.58, lime)
    roof(b, 10.7, 19.58, 10.62, 3.5, stone)
    for (const z of [-6.4, -2.13, 2.13, 6.4]) b.box(-5.4, 6.1, z, 0.13, 3.33, 1.4, glass)
  })
  b.group(3.08, 0, -7.72, 0, () => belfry(b, 4.63, 22.7, false))
}

export function chapel(b, site, panel, night, ground) {
  const meadow = site.model === 'michel'
  const w = meadow ? 4.45 : 6.4, d = meadow ? 6.75 : 12.5
  const h = meadow ? 2.7 : 4.31, rise = meadow ? 1.93 : 1.85
  b.box(0, (h - 2) / 2, 0, w, h + 2, d, lime)
  b.box(0, -0.75, 0, w + 0.08, 2.6, d + 0.08, stone)
  roof(b, w, d, h, rise, lime, 0.34)
  const z = d / 2 + 0.08
  const radius = w * (meadow ? 0.13 : 0.17)
  b.box(0, 0.86, z, radius * 2, 2.58, 0.14, beam)
  b.cyl(0, 2.14, z, radius, 0.14, beam, radius, [Math.PI / 2, 0, 0], 12)
  b.box(0, 2, z + 0.1, radius * 2.17, 0.23, 0.21, stone)
  for (let i = 0; i < 5; i++) b.box(0, 0.33 + i * 0.32, z + 0.091, radius * 1.77, 0.271, 0.08, fir)
  const y = h + rise
  for (const k of [-1, 1]) {
    b.box(k * 0.57, y + 0.94, z - 0.3, 0.32, 2.3, 0.55, stone)
    if (meadow) {
      b.box(k * 1.4, 1.38, z, 0.54, 0.81, 0.12, glass)
      b.cyl(k * 1.4, 1.76, z, 0.27, 0.12, glass, 0.27, [Math.PI / 2, 0, 0], 8)
    }
  }
  b.box(0, y + 2, z - 0.3, 1.49, 0.31, 0.6, stone)
  b.box(0, y + 2.22, z - 0.3, 1.7, 0.18, 0.72, snow)
  b.cyl(0, y + 1.31, z - 0.3, 0.36, 0.88, iron, 0.14, null, 8)
  if (!meadow) return
  for (const x of [-2.7, -1.32, 2.72]) {
    const base = ground(x, 6.77)
    b.box(x, base + 1.12, 6.77, 0.12, 2.87, 0.13, beam)
    b.box(x, base + 1.9, 6.77, 1.44, 0.13, 0.15, beam)
  }
  for (const k of [-1, 1]) {
    const level = ground(k * 1.8, 7.5)
    for (let i = 0; i < 9; i++) {
      const x = k * (0.65 + 0.3 * i)
      b.box(x, ground(x, 7) + 0.35, 7, 0.12, 1.11, 0.15, fir)
    }
    for (const x of [1.12, 2.48]) b.box(k * x, level, 7.65, 0.14, 0.89, 0.44, beam)
    b.box(k * 1.8, level + 0.45, 7.65, 2, 0.09, 0.49, fir)
    b.box(k * 1.8, level + 0.77, 7.34, 2, 0.26, 0.09, fir)
    b.box(k * 1.8, level + 0.54, 7.65, 2, 0.1, 0.52, snow)
  }
}

// The Grands Bains have a radial roof and a separate western wing.
// The gabled glass bays fan out above the outdoor pool.
export function bains(b, site, panel, night) {
  b.cyl(0, 2.93, 0, 17.28, 12.2, fir, 17.28, null, 24)
  b.cyl(0, 10.54, 0, 18.08, 3.27, snow, 4.9, null, 24)
  b.cyl(0, 12.48, 0, 5.15, 1.11, glass, 5.15, null, 16)
  b.cyl(0, 13.95, 0, 5.49, 1.97, snow, 0.1, null, 16)
  for (let i = -4; i <= 4; i++) {
    b.group(0, 0, 0, i * Math.PI / 7, () => {
      const height = i % 2 ? 10.73 : 9.33
      b.box(0, 1, 17, 7.77, 9.5, 3.68, stone)
      b.group(0, 0, 12, 0, () => {
        b.box(0, height - 3, 0, 5.1, 6, 13.4, larch)
        roof(b, 5.1, 13.4, height, 1.45, glass, 0.26)
      })
      const pane = night && i % 2 ? light : glass
      b.box(0, height / 2 + 0.7, 18.88, 4.97, height - 1.4, 0.09, pane)
      for (const x of [-2.51, 0, 2.51]) b.box(x, height / 2 + 0.7, 18.99, 0.17, height - 1.4, 0.18, larch)
      for (const y of [2.91, 5.93, height]) b.box(0, y, 18.99, 5.1, 0.19, 0.21, zinc)
    })
  }
  b.box(-22.5, 1.45, -1.1, 21, 12, 10.5, stone)
  b.box(-22.5, 7.55, -1.1, 21.3, 0.47, 11, snow)
  windows(b, -23.8, 1.04, 4.22, 12, 5.59, 5, night)
  b.group(-39.6, 0, -0.2, 0.32, () => {
    b.box(0, 1.81, 0, 17.18, 12.01, 30, fir)
    for (const dx of [-5.7, 0, 5.7]) {
      b.group(dx, 0, 0, 0, () => {
        const top = dx === 0 ? 10.36 : 8.86
        b.box(0, top - 1.64, 0, 5.69, 3.28, 29.99, fir)
        roof(b, 5.69, 30, top, 1.77, glass, 0.19)
        windows(b, 0, 0.79, 15.08, 5.33, top - 0.79, 2, night)
      })
    }
    b.box(0, 4.53, 17, 18.8, 0.51, 4.23, fir)
    rail(b, 0, 4.79, 19.07, 18.59)
    for (const x of [-7, -3, 3, 7]) b.rod([x, 0, 15], [x, 4.41, 18.94], 0.16, larch)
    b.group(-6.19, 0, 19.6, 0, () => {
      b.box(0, 0.76, 0, 5.11, 5.23, 5.96, stone)
      roof(b, 5.11, 5.96, 3.36, 1.44)
      windows(b, 0, 0.23, 3.01, 4.6, 2.89, 3, night)
    })
  })
  for (const [x, z, r, y] of [[28, 8, 8.82, 0], [25.8, 17.31, 7.32, 0.025]]) {
    b.cyl(x, y - 1.45, z, r + 1.31, 3, stone, r + 1.31, null, 20)
    b.cyl(x, y + 0.15, z, r + 1.44, 0.28, snow, r + 1.44, null, 20)
    b.cyl(x, y + 0.33, z, r, 0.12, [0.09, 0.53, 0.64, 9], r, null, 20)
  }
}

export function bridge(b, site, panel, night, ground) {
  const floor = Math.max(ground(0, -10), ground(0, 10)) + 0.09
  b.box(0, floor - 0.46, 0, 3.5, 0.71, 22.44, beam)
  b.box(0, floor - 0.02, 0, 3.36, 0.18, 22.44, snow)
  for (const k of [-1, 1]) {
    rail(b, k * 1.58, floor, 0, 22, Math.PI / 2)
    for (let i = -13; i <= 13; i++) b.box(k * 1.58, floor + 0.5, i * 0.82, 0.087, 0.91, 0.15, fir)
    for (const z of [7.28, 9.58]) b.box(k * 1.56, floor + 1.44, z, 0.33, 3.3, 0.34, larch)
    b.box(k * 1.56, floor + 1.77, 8.43, 0.22, 2.57, 2.31, fir)
    b.box(k * 1.42, floor + 1.88, 8.43, 0.09, 1.23, 1.51, lime)
    b.rod([k * 1.56, floor + 2.12, 9.58], [k * 0.61, floor + 3.12, 9.58], 0.14, fir)
  }
  b.group(0, floor, 8.43, 0, () => {
    roof(b, 3.53, 2.59, 3.09, 1.04)
    plaque(b, panel, 0, 2.97, 1.44, 3.05)
    for (let i = -7; i <= 7; i++)
      b.box(i * 0.28, 4.01 - Math.abs(i) * 0.164, 1.77, 0.09, 0.19, 0.09, night ? light : snow)
  })
}

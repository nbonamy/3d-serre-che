const steel = [0.32, 0.36, 0.41, 9]
const dark = [0.026, 0.038, 0.045, 8]
const snow = [0.94, 0.99, 1.08, 23]
const wood = [0.275, 0.157, 0.088, 8]
const windows = [0.044, 0.122, 0.18, 9]
const warm = [2.4, 1.26, 0.47, 29]
const yellow = [1.32, 0.42, 0.023, 8]

// Masts are fixed to the slope. Reuse engine lamps as the rider passes
// each mast. Fade the most distant pools before swapping their slots.
export function nightRun(c) {
  const lamps = []
  const world = c.world ?? ((e, n) => ({ e, n }))
  const ground = c.ground ?? c.height
  for (let s = c.stadium ? 8 : 1518, i = 0; s < c.finish; s += c.stadium ? 37 : 53, i++) {
    let side = s > 2980 || i % 2 ? -1 : 1
    if (c.width(s, side) > 37 && c.width(s, -side) < c.width(s, side)) side = -side
    const { e, n } = world(c.centre(s) + side * (c.width(s, side) + 0.8), s)
    const y = ground(e, n)
    const q = s + 12,
      aim = world(c.centre(q), q)
    const pos = [e, y + 19, -n]
    const direction = [aim.e - e, ground(aim.e, aim.n) - pos[1], n - aim.n]
    const power = 1.38 * (direction[0] ** 2 + direction[1] ** 2 + direction[2] ** 2)
    lamps.push({ s, pos, direction, power, angle: Math.atan2(direction[0], direction[2]) })
  }
  const slots = Math.min(6, lamps.length)
  return {
    build(b, night) {
      for (const {
        pos: [e, y, z],
        angle,
      } of lamps)
        b.group(e, y - 19, z, angle, () => {
          b.cyl(0, 8.85, 0, 0.24, 20.8, steel, 0.14, null, 6)
          b.cyl(0, 1.01, 0, 0.63, 2.7, yellow, 0.52, null, 8)
          b.box(0, 18.86, 0, 3.8, 0.22, 0.29, dark)
          b.box(0, 17.89, -0.58, 2.85, 0.14, 1.2, steel)
          for (const k of [-1, 1]) b.rod([0, 16.3, 0], [1.41 * k, 18.86, 0], 0.075, steel, 0.075, 4)
          for (let j = -1; j <= 1; j++) {
            b.group(j * 1.14, 19, 0.26, j * 0.3, () => {
              b.box(0, 0, 0, 1.11, 1.21, 0.47, dark, 0, [0.61, 0, 0])
              b.box(0, -0.17, 0.23, 0.96, 1.06, 0.14, night ? [12, 6.1, 2.3, 29] : snow, 0, [0.61, 0, 0])
            })
          }
        })
    },
    configure(world) {
      if (!c.stadium) world.rendering.haze.density = 0.000068
      for (let i = 0; i < slots; i++) {
        world.lighting.lamps.push([0, -500, 0])
        world.rendering.lighting.fixtures.lights.push({
          color: [1, 1, 1],
          spot: { direction: [0, -1, 0], inner: 28, outer: 55, range: [47, 68] },
        })
      }
    },
    follow({ lamps: positions, fixtureColor, fixtureDirection }, s) {
      const beam = 1 - 0.86 * Math.max(0, Math.min(1, (s - lamps[0].s + 44) / 52))
      fixtureColor.value[0].set(260 * beam, 240 * beam, 208 * beam, 0)
      let first = lamps.findIndex((l) => l.s > s)
      first = first < 0 ? lamps.length - slots : Math.max(0, Math.min(lamps.length - slots, first - 2))
      for (let i = 0; i < slots; i++) {
        const { pos, direction, power: full, s: at } = lamps[first + i]
        const power = full * Math.min(1, Math.max(0, (at - s + 106) / 48), Math.max(0, (212 - at + s) / 53))
        positions.value[i + 1].set(...pos)
        fixtureDirection.value[i + 1].set(...direction).normalize()
        fixtureColor.value[i + 1].set(power, power * 0.63, power * 0.31, 0)
      }
    },
  }
}

export function hirafu(b, c, panel, night) {
  const glass = night ? warm : windows
  const {
    ace: [east, north],
    hotels,
  } = c.terrain.landmarks
  b.group(east, c.ground(east, north), -north, -1.62, () => {
    b.box(0, 2.1, 0, 28, 12, 23, wood)
    b.box(0, 5.63, 0, 28.44, 3.54, 23.54, glass)
    for (const k of [-1, 1]) {
      b.box(k * 7.84, 9.82, 0, 16.74, 0.47, 25, dark, 0, [0, 0, -0.22 * k])
      b.box(k * 7.84, 10.19, 0, 16.74, 0.56, 25.3, snow, 0, [0, 0, -0.22 * k])
      for (let j = -5; j <= 5; j++) b.box(k * 14.25, 4.35, j * 2.2, 0.26, 7.88, 0.28, wood)
      for (let j = -6; j <= 6; j++) b.box(j * 2.16, 4.35, k * 11.83, 0.24, 7.88, 0.29, wood)
    }
    b.box(0, 3.67, 0, 29, 0.46, 24, dark)
    b.box(0, 3.88, 12.76, 28.7, 0.3, 2.09, snow)
    b.box(0, 7.84, 12, 7.67, 1.87, 0.26, dark)
    panel(b, 'Ace Hill', 0, 7.84, 12.15, 7.49, 1.78)
  })
  // Terraced, flat-roofed hotels below the gondola and around Family.
  for (const [e, n, w, floors, angle] of hotels) {
    const h = floors * 3.47
    b.group(e, c.ground(e, n), -n, angle, () => {
      b.box(0, h / 2 - 4, 0, w, h + 8, 19.5, dark)
      b.box(0, h + 0.25, 0, w + 1.4, 0.63, 20.8, snow)
      const cols = Math.floor(w / 5.8)
      for (let f = 0; f < floors; f++) {
        const y = f * 3.47 + 1.6
        const pane = () => (night && b.random() > 0.43 ? warm : windows)
        for (let j = 0; j < cols; j++) {
          const x = w * ((j + 0.5) / cols - 0.5)
          b.box(x, y, 9.8, w / cols - 0.53, 2.58, 0.26, pane())
        }
        for (const k of [-1, 1]) b.box((k * w) / 2, y, 0, 0.46, 2.35, 16.7, pane())
        b.box(0, y - 1.42, 10.68, w + 0.46, 0.41, 2.44, steel)
        b.box(0, y - 0.84, 11.76, w, 0.81, 0.11, windows)
        b.box(0, y - 0.36, 11.76, w, 0.12, 0.19, snow)
      }
      for (let j = 0; j <= cols; j++) b.box(w * (j / cols - 0.5), h * 0.5 - 2, 11.25, 0.4, h + 4, 1.65, wood)
      if (e === hotels.at(-1)[0]) {
        b.box(0, h - 2, 11.95, 14, 3.38, 0.33, dark)
        panel(b, 'AYA NISEKO', 0, h - 2, 12.14, 13.3, 3.12)
      }
    })
  }
}

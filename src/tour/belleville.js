import { CylinderGeometry } from 'three'

const snow = [0.94, 0.99, 1.08, 23]
const slate = [0.05, 0.059, 0.073, 8]
const stone = [0.42, 0.37, 0.31, 8]
const plaster = [0.89, 0.79, 0.64, 8]
const concrete = [0.73, 0.75, 0.79, 8]
const wood = [0.36, 0.17, 0.075, 8]
const beam = [0.15, 0.073, 0.045, 8]
const bronze = [0.72, 0.43, 0.1, 9]
const glass = [0.035, 0.093, 0.16, 9]
const light = [1.48, 0.72, 0.25, 29]
const walls = [plaster, [0.68, 0.34, 0.2, 8], [0.72, 0.53, 0.31, 8], wood]
const sides = [-1, 1]

function gable(b, w, d, h, rise, colour) {
  // A triangular prism closes both ends under the overhanging slate roof.
  const g = new CylinderGeometry(1, 1, 1, 3).rotateX(-Math.PI / 2)
  b.emit(g.scale(w / Math.sqrt(3), (2 * rise) / 3, d).translate(0, h + rise / 3, 0), colour)
  const span = Math.hypot(w / 2, rise) + 1.4
  for (const k of sides) {
    const rot = [0, 0, -k * Math.atan2(2 * rise, w)]
    b.box(k * w * 0.25, h + rise / 2, 0, span, 0.38, d + 1.5, slate, 0, rot)
    b.box(k * w * 0.25, h + rise / 2 + 0.4, 0, span, 0.48, d + 1.6, snow, 0, rot)
  }
}

// A pair of quads per storey, except where individual apartments are lit
// beside the piste. Keep the pattern stable when a run is restarted.
function windows(b, y, width, height, depth, colour, ends = false, rooms = 1) {
  for (const k of sides) {
    for (let i = 0; i < rooms; i++) {
      const lit = rooms === 1 || Math.sin(y * 31 + depth + k * i * i) > -0.22
      b.patch(
        1,
        1,
        (u, v) => {
          const x = k * ((i + u) / rooms - 0.5) * width
          const z = (k * depth) / 2
          const level = y + (v - 0.5) * height
          return ends ? [z, level, -x] : [x, level, z]
        },
        lit ? colour : glass,
      )
    }
  }
}

function chalet(b, w, d, h, i, night, near) {
  const wall = walls[i % walls.length]
  const rise = d * 0.19
  b.box(0, h * 0.3 - 4, 0, w, h * 0.6 + 8, d, i % 2 ? stone : plaster)
  b.box(0, h * 0.8, 0, w, h * 0.4, d, wall)
  b.group(0, 0, 0, Math.PI / 2, () => gable(b, d, w, h, rise, wall))
  b.box(w * 0.26, h + rise, d * 0.21, 0.84, 2.8, 0.94, stone)
  const panes = night && i % 3 ? light : glass
  for (let y = h - 1.66; y > 0.75; y -= 3.18) {
    windows(b, y, w * 0.8, 1.5, d + 0.27, panes)
    windows(b, y, d * 0.55, 1.5, w + 0.27, panes, true)
    if (!near) return
  }
  for (const u of [-0.2, 0, 0.2]) b.box(w * u, h / 2, 0, 0.66, h, d + 0.45, beam)
  b.box(0, h / 2, 0, w + 0.49, h, 0.81, beam)
  b.box(0, h - 2.54, 0, w + 1.46, 0.24, d + 2.1, beam)
  for (const k of sides) {
    b.box(0, h - 2, k * (d / 2 + 1), w + 1.46, 0.65, 0.11, wood)
    b.box(k * (w / 2 + 0.64), h - 2, 0, 0.14, 0.65, d + 2, wood)
    b.box(k * w * 0.38, 1, 0, 1.12, 2.83, d + 0.47, beam)
  }
}

// Stepped residences above the Péclet snow front. Tall blocks at La
// Croisette have flat roofs and the terraces of Brelin follow the contour.
function residence(b, w, d, h, i, night, district, near) {
  const peaked = district === 'valThorens'
  const brelin = district === 'brelin'
  const wall = peaked ? walls[i % 3] : brelin || i % 3 ? concrete : plaster
  const trim = peaked ? beam : slate
  const levels = Math.max(2, Math.round(h / 3.2))
  const bays = Math.ceil(w / (near ? 4.1 : 6))
  const rooms = night && near
  const step = h / levels
  b.box(0, h / 2 - 3, 0, w, h + 6, d, wall)
  for (let j = 0; j < levels; j++) {
    const panes = rooms || (night && (i + j) % 3) ? light : glass
    const y = j * step
    windows(b, y + step * 0.56, w * 0.95, step * 0.61, d + 0.34, panes, false, rooms ? bays : 1)
    b.box(0, y + 0.21, 0, w + 0.6, brelin ? 0.87 : 0.39, d + 2.1, brelin ? concrete : trim)
    if (!brelin) windows(b, y + step * 0.56, d * 0.69, step * 0.57, w + 0.34, panes, true, rooms ? 6 : 1)
    if (peaked && near) {
      // Recessed windows and timber balconies wrap around the gable end.
      b.box(0, y + 0.35, 0, w + 2.1, 0.36, d + 2.14, wood)
      b.box(0, y + 0.57, 0, w + 2.15, 0.14, d + 2.2, snow)
      for (const k of sides) {
        b.box(k * (w / 2 + 0.97), y + 1.06, 0, 0.13, 0.23, d + 2, trim)
        b.box(0, y + 1.06, k * (d / 2 + 0.97), w + 2, 0.23, 0.13, trim)
      }
    }
  }
  if (!brelin) {
    for (let j = 1; j < bays; j++)
      b.box(w * (j / bays - 0.5), h / 2, 0, peaked ? 0.52 : 0.81, h, d + 0.61, peaked ? beam : wall)
    if (near) {
      for (let j = -2; j <= 2; j++) b.box(0, h / 2, j * d * 0.141, w + 0.66, h, 0.68, peaked ? wood : wall)
      b.box(0, 1.4, 0, w + 0.71, 3.4, 2.12, trim)
      b.box(0, 3.57, 0, w + 3.25, 0.44, d + 3.25, trim)
      b.box(0, 3.89, 0, w + 3.34, 0.31, d + 3.34, snow)
    }
  }
  if (peaked) {
    const count = Math.ceil(w / 23)
    for (let j = 0; j < count; j++) {
      const x = w * ((j + 0.5) / count - 0.5)
      const tier = (j + i) % 3
      b.group(x, h, 0, 0, () => {
        if (tier) b.box(0, tier * 0.73, 0, w / count, tier * 1.46, d, wall)
        gable(b, w / count, d, tier * 1.46, w / count / 5, wall)
      })
    }
  } else {
    b.box(0, h, 0, w + 1.1, 1.21, d + 2.5, trim)
    b.box(0, h + 0.78, 0, w + 1.32, 0.58, d + 2.64, snow)
    if (!brelin) b.box(w * 0.2, h + 1.78, 0, 5.2, 1.6, 6, stone)
  }
}

// Espace Maurice Romanet. Four open legs, a stair core and two wire crowns.
function clocher(b, night) {
  const brass = night ? light : bronze
  b.box(0, -0.5, 0, 20, 15, 15, plaster)
  b.box(0, 5.2, 0, 20.25, 2.9, 15.3, night ? light : glass)
  gable(b, 20, 15, 7, 2.4, wood)
  for (const k of sides) {
    for (const j of sides) {
      b.box(k * 3.2, 18.5, j * 3.2, 0.79, 20.5, 0.79, wood)
      b.rod([k * 3.2, 28.7, j * 3.2], [k * 1.72, 31.7, j * 1.72], 0.21, slate)
      b.rod([k * 1.72, 31.7, j * 1.72], [k * 0.63, 42, j * 0.63], 0.15, brass)
    }
  }
  for (let j = 0; j < 5; j++) b.box(0, 9.1 + 4.9 * j, 0, 6.6, 0.34, 6.6, slate)
  for (let i = 0; i < 36; i++)
    b.box(Math.sin(i * 0.7), 9 + 0.55 * i, Math.cos(i * 0.7), 0.85, 0.17, 1.8, slate, 0, [0, 0.7 * i, 0])
  for (const [y, r] of [[35.8, 2.95], [40.6, 1.91]]) {
    b.cyl(0, y - 2, 0, r, 0.47, slate, r, null, 8)
    for (let i = 0; i < 8; i++) {
      const t = (i * Math.PI) / 4
      const point = (f, dy) => [r * f * Math.sin(t), y + dy, r * f * Math.cos(t)]
      b.rod(point(0.7, -1.9), point(1.16, 0), 0.11, brass, 0.11, 4)
      b.rod(point(1.16, 0), point(0.32, 2), 0.11, brass, 0.11, 4)
    }
  }
  b.cyl(0, 36, 0, 0.71, 13, slate, 0.39, null, 6)
  b.cyl(0, 48, 0, 0.64, 12, brass, 0.06, null, 6)
  b.oval(0, 53.8, 0, 0.37, 0.4, 0.37, brass, null, 8)
}

// The sanctuary on the knoll above Loy has a lantern over its crossing.
// The village church below Saint Martin 1 has a much taller slate spire.
function church(b, sanctuary, night) {
  b.box(0, 0, 0, 31, 19, 13, plaster)
  b.group(0, 0, 0, Math.PI / 2, () => gable(b, 13, 31, 9.5, 5, stone))
  if (sanctuary) {
    b.box(0, 0, 0, 13, 19, 26, plaster)
    gable(b, 13, 26, 9.5, 5, stone)
    b.cyl(0, 15, 0, 2.3, 5.7, plaster, 2.3, null, 8)
    b.cyl(0, 19, 0, 2.8, 2.6, slate, 0.3, null, 8)
    b.cyl(0, 21, 0, 0.12, 3.7, bronze)
    b.box(0, 21.8, 0, 1.88, 0.21, 0.21, bronze)
  }
  const h = sanctuary ? 18 : 23
  b.group(sanctuary ? -13 : 10, 0, 6.1, 0, () => {
    b.box(0, h / 2 - 4, 0, 6.4, h + 8, 6.4, stone)
    for (let i = 0; i < 4; i++) {
      b.group(0, h, 0, (i * Math.PI) / 2, () => {
        for (const k of sides) b.box(k * 0.86, -4.75, 3.21, 1.09, 2.73, 0.15, slate)
        if (!sanctuary) {
          b.cyl(0, -1.76, 3.26, 1.16, 0.21, night ? light : snow, 1.16, [Math.PI / 2, 0, 0], 16)
          b.box(0, -1.39, 3.39, 0.17, 0.93, 0.15, slate)
          b.box(0.28, -1.76, 3.39, 0.65, 0.17, 0.16, slate)
        }
      })
    }
    const peak = sanctuary ? 6 : 13
    b.box(0, h, 0, 7.3, 0.64, 7.3, plaster)
    b.cyl(0, h + 1.7, 0, 5.6, 3.1, slate, 1.79, [0, Math.PI / 4, 0], 4)
    b.cyl(0, h + 3 + peak / 2, 0, 1.9, peak, slate, 0.06, null, 8)
    b.cyl(0, h + peak + 3, 0, 0.11, 3, bronze)
  })
}

export function belleville(b, c, night) {
  const sites = c.terrain.landmarks
  for (const district of ['valThorens', 'menuires', 'brelin', 'chalets']) {
    sites[district].forEach(([e, n, w, d, h, angle], i) => {
      const { s, x } = c.locate(e, n)
      const near = Math.abs(x - c.centre(s)) < 105
      // Start the facade at the downhill corner, retaining the surveyed
      // roof height even when the lower storeys disappear into the hill.
      const level = c.ground(e, n)
      let base = level
      const u = Math.cos(angle),
        v = Math.sin(angle)
      for (const a of [-w / 2, w / 2])
        for (const z of [-d / 2, d / 2])
          base = Math.min(base, c.ground(e + u * a + v * z, n + v * a - u * z))
      b.group(e, base, -n, angle, () => {
        if (district === 'chalets') chalet(b, w, d, h + level - base, i, night, near)
        else residence(b, w, d, h + level - base, i, night, district, near)
      })
    })
  }
  for (const name of ['clocher', 'chapel', 'church']) {
    const [e, n, angle] = sites[name]
    b.group(e, c.ground(e, n), -n, angle, () => {
      if (name === 'clocher') clocher(b, night)
      else church(b, name === 'chapel', night)
    })
  }
}

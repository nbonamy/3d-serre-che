import { sandstone } from './canyon.js'
import { parkFeatures } from './park-art.js'
import { scenery, birchTree, lampSnow, footbridge } from './scenery.js'
import { BufferGeometry, Float32BufferAttribute, DynamicDrawUsage } from 'three'
import { iceCentre, iceWidth, glade, chute, glacier, zone, clamp, gateRadius } from './run.js'

const { sin, cos, abs } = Math
const groomed = [0.99, 0.99, 1, 21],
  snow = [0.87, 0.87, 0.862, 23],
  ice = [0.94, 0.62, 0.64, 24]
const tint = ([r, g, b, m], v) => [r * v, g * v, b * v, m]
const step = 20

function landscape(x, s, course) {
  const { centre, width, height, id } = course
  const u = x - centre(s),
    side = Math.sign(u),
    w = width(s, side)
  if (abs(u) <= w) return height(x, s)
  const d = abs(u) - w
  const edge = height(centre(s) + side * w, s)
  if (course.stadium) {
    const bank = 0.14 + 0.14 * sin(0.034 * s + 1.5 * side) + 0.08 * cos(0.27 * s + d * 0.44)
    return edge + d * bank * clamp((course.stadium.s - s + 45) / 80)
  }
  if (id === 'cape') return edge - d * (0.95 + 0.3 * sin(s * 0.07 + side))
  if (id === 'gorge') return edge + Math.min(d, 14) * (0.26 + 0.23 * sin(s * 0.095 + side))
  if (id === 'bell') return edge + 0.12 * d + 0.5 * sin(d * 0.57)
  if (id === 'birch') return edge + (1 - zone(s, 1540, 2000, 90)) * (0.12 * d + sin(d * 0.36) * 0.6)
  const ridge = 0.65 + 0.4 * sin(s * 0.041 + side * 2) + 0.32 * sin(s * 0.094)
  const skirt = Math.min(d, 20)
  return (
    edge +
    -0.55 * Math.min(d, 40) * (1 - zone(s, 95, 690, 54)) +
    skirt *
      (ridge * 0.54 + 0.13 * cos(d * 0.28 + s * 0.23) + 0.08 * sin(d * 1.25 - s * 0.42)) *
      clamp((s - 68) / 100) -
    d * 0.21
  )
}

// Assemble the terrain and scenery in downhill order. Only the stretch
// around the rider needs to be drawn in the main and shadow passes.
export function mountain(b, stripIndices, course, piste, panel, night) {
  const { id, centre, width, finish, height, hazards } = course
  const alpine = id === 'ambre'
  const random = b.random
  const cuts = []
  const obstacles = []
  let total = stripIndices
  for (let base = -step; base < finish + 180; base += step) {
    const points = [],
      uv = [],
      colors = [],
      idx = []
    function vertex(x, y, z, m, u = 0, v = 0) {
      const i = points.length / 3
      points.push(x, y, z)
      uv.push(u, v)
      colors.push(...m)
      return i
    }
    function quad(a, c, d, e) {
      idx.push(a, c, d, d, c, e)
    }
    // Put vertices along both edges of the ice. Each pair of triangles
    // shares its last index so the whole cell gets the same surface.
    const cols = [-86, -63, -48, -36, -28]
    if (course.stadium) {
      for (let i = -50; i <= 50; i++) cols.push(i * 0.5)
    } else {
      cols.push(-23)
      for (let i = -32; i <= 32; i++) cols.push(i * 0.625)
      cols.push(23)
    }
    cols.push(28, 36, 48, 63, 86)
    for (let j = 0; j <= step * 2; j++) {
      const s = base + j * 0.5
      const icy = alpine && iceWidth(s) > 0
      const span = Math.max(0.7, iceWidth(s))
      const left = iceCentre(s) - span + 0.092 * sin(1.7 * s) + 0.046 * cos(11 * s),
        right = iceCentre(s) + span + 0.093 * cos(1.4 * s) + 0.041 * sin(8 * s)
      const nearby = hazards.filter((h) => abs(s - h.s) < 3)
      for (let k = 0; k < cols.length; k++) {
        let u = cols[k]
        const i = k - 6
        if (alpine && s >= 540 && s <= 667 && i >= 0 && i <= 64) {
          const aligned =
            i < 24
              ? -20 + ((left + 20) * i) / 24
              : i < 48
                ? left + ((right - left) * (i - 24)) / 24
                : right + ((20 - right) * (i - 48)) / 16
          u += (aligned - u) * zone(s, 540, 667, 2)
        }
        const x = centre(s) + u
        const shade =
          0.976 -
          0.23 * clamp((abs(u) - 8) / 9) +
          0.053 * sin(x * 0.92 + s * 0.7) +
          0.029 * sin(x * 0.2 - s * 3.7 + sin(x + s * 0.6))
        // Short wind ripples give way to deeper drifts on the shoulders.
        const margin = alpine ? abs(u - iceCentre(s)) - iceWidth(s) : 2
        const wind = 0.63 * x - 3.62 * s + 1.44 * sin(0.64 * s + 0.56 * x)
        const drift =
          clamp(margin) *
          (0.021 * sin(wind) +
            0.009 * sin(2.6 * wind + x) +
            clamp((abs(u) - width(s, Math.sign(u))) / 5) * (0.32 + 0.24 * cos(x * 0.76 + s * 1.14)))
        let ambient = 1
        for (const h of nearby) {
          const d2 = (x - h.x) ** 2 + (s - h.s) ** 2
          ambient *= 1 - 0.63 * clamp(1 - d2 / 7) ** 2
        }
        const surface = (icy && i > 24 && i <= 48) || (id === 'birch' && course.icy(x, s)) ? ice : snow
        const ribbed = piste?.contains(x, s)
        const lit = ribbed ? groomed : id === 'bell' ? lampSnow(u, s) : surface
        const v = vertex(
          x,
          landscape(x, s, course) + (course.stadium && abs(u) < width(s) ? 0 : drift),
          -s,
          tint(lit, ribbed ? 0.78 + 0.22 * shade : ambient * shade * (1 - 0.16 * clamp(1 - abs(margin)))),
          0.5 + x / 15.36,
          s / 38.4,
        )
        if (j && k) idx.push(v - cols.length - 1, v - cols.length, v, v - 1, v - cols.length - 1, v)
      }
    }

    // Wind packs rounded, overhanging pillows on a shelf, with a cooler
    // undercut where the snow meets stone. Rotate the ripples per ledge.
    function pillow(x, y, s, w, h, depth, phase) {
      const sides = 8
      const rings = [
        [0.78, -0.6],
        [1, 0.06],
        [0.75, 0.72],
      ]
      for (const [j, [radius, rise]] of rings.entries()) {
        for (let k = 0; k < sides; k++) {
          const a = (k * Math.PI * 2) / sides
          const lobes = sin(3 * a + phase) + 0.64 * cos(5 * a - phase)
          const r = radius * (1 + lobes * 0.12)
          const v = vertex(
            x + w * cos(a) * r,
            y + h * (rise + r * (0.25 * sin(a + phase) - 0.19 * lobes)),
            -s + depth * sin(a) * r,
            tint(snow, 0.73 + 0.32 * rise),
          )
          const prev = k ? v - 1 : v + sides - 1
          if (j) quad(prev - sides, prev, v - sides, v)
        }
      }
      // Close the underside as the rider can pass below the overhang.
      const bottom = points.length / 3 - rings.length * sides
      for (let k = 1; k < sides - 1; k++) idx.push(bottom, bottom + k, bottom + k + 1)
      const top = vertex(x, y + h, -s, snow)
      for (let k = 0; k < sides; k++) idx.push(top - sides + k, top, top - sides + ((k + 1) % sides))
    }

    // Wind-blown snow collects along the margins of the exposed blue ice.
    // Keep these little patches below the height of the board's nose.
    if (alpine && base >= 540 && base < 680) {
      for (let i = 0; i < 80; i++) {
        const s = base + i * 0.25
        const span = iceWidth(s)
        if (span < 0.7) continue
        for (const sign of [-1, 1]) {
          const phase = sin(5.3 * s + sign) + cos(s * 2.7)
          if (phase < -0.5) continue
          const x = centre(s) + iceCentre(s) + sign * (span + 0.13 + 0.13 * sin(s * 8))
          if (abs(x - centre(s)) > width(s)) continue
          pillow(x, height(x, s) - 0.054, s, 0.27 + 0.12 * phase, 0.083, 0.21, s)
        }
      }
    }

    // Frozen runoff clings to the east wall in overlapping lobes. Sample
    // both ends of each chunk at the same stations to keep the sheet sealed.
    if (alpine && base >= 540 && base < 660) {
      const rows = 40
      const grid = points.length / 3
      const columns = step * 8
      for (let i = 0; i <= columns; i++) {
        const s = base + i / 8
        const edge = centre(s) + width(s, 1)
        const foot = landscape(edge + 2, s, course)
        const fall = zone(s, 540, 660, 13)
        const h = fall * (9 + 3.4 * sin(s * 0.27) + 2.8 * cos(s * 0.52) + sin(s * 2.2)) - 1
        const setback = 3.1 + 1.35 * cos(0.35 * s) + 0.54 * sin(s * 1.07)
        for (let j = 0; j <= rows; j++) {
          const t = j / rows
          const run = s + 0.27 * sin(t * 4 + s * 0.72) + 0.21 * cos(s * 1.9) * t
          const rib = sin(4.6 * run + sin(1.7 * s)) + 0.46 * cos(12 * run + t) + 0.26 * sin(21 * run)
          const shelf = sin(13 * t + sin(run * 0.8)) + 0.37 * cos(t * 42 + run)
          const back = 0.23 * t + 0.32 * t ** 5 + 0.33 * (1 - t) ** 6
          const x = edge + setback + h * back - 0.21 * rib - 0.4 * shelf
          const y = foot - 3 + (h + 3) * t
          const light = 0.79 + 0.15 * rib + 0.18 * shelf + 0.16 * t
          const m = t > 0.94 ? snow : [0.91, 0.75, 0.69, 27]
          const v = vertex(x, y, -s, tint(m, light), run / 1.45, y / 10)
          if (i && j) quad(v - rows - 2, v - rows - 1, v - 1, v)
        }
      }
      // Append smaller geometry after the grid to keep row offsets valid.
      for (let i = 0; i < columns; i++) {
        const s = base + i / 8
        const stream = sin(s * 1.5) + cos(s * 4.12)
        if (stream < 0 || s < 548 || s > 652) continue
        const drip = 26 + Math.round(5 * sin(s * 0.88) + 3 * cos(s * 2.7))
        const p = 3 * (grid + i * (rows + 1) + drip)
        const length = 0.35 + 0.58 * stream + 0.28 * sin(s * 20)
        icicle(points[p] - 0.042, points[p + 1], s, 0.1 + 0.03 * sin(s * 10), length)
      }
    }

    // Frozen drips hang from the undercuts of the cascade.
    function icicle(x, y, s, r, length) {
      const first = points.length / 3
      for (let k = 0; k < 5; k++) {
        const a = k * Math.PI * 0.4
        const u = x + r * cos(a)
        vertex(u, y, -s + r * sin(a), [0.87, 0.88, 0.97, 27], s + r * sin(a), y / 6)
      }
      const tip = vertex(x - 0.08, y - length, -s, [1.32, 1.21, 1.08, 27], s, (y - length) / 6)
      for (let k = 0; k < 5; k++) idx.push(first + k, first + ((k + 1) % 5), tip)
    }

    // Radial boughs droop out from a dark centre. Different pitch and
    // sweep angles put real gaps between the tiers seen at riding height.
    function boughs(x, y, z, h, angle, scale) {
      for (let j = 0; j < 52; j++) {
        const a = angle + j * 2.4 + 0.22 * random()
        const t = 0.135 + 0.0157 * j + 0.031 * random()
        const reach = h * (0.24 - 0.19 * t) * (0.57 + 0.57 * random()) * scale
        const rise = (random() - 0.62) * 0.39
        const yaw = cos(a),
          depth = sin(a)
        const light = 0.51 + 0.46 * t
        const m = tint([0.87, 0.93, 1, 22], light * (0.67 + random() * 0.32))
        for (let l = 0; l <= 2; l++) {
          const u = l / 2,
            d = reach * u
          const bend = l === 1 ? 0.107 * reach : 0
          const y0 = y + h * t + rise * d
          const i = vertex(
            x + yaw * d - depth * bend,
            y0 - reach * 0.235,
            z + depth * d + yaw * bend,
            m,
            u * 0.992 + 0.004,
            0.002,
          )
          vertex(
            x + yaw * d - depth * (bend + 0.073 * reach),
            y0 + reach * 0.206,
            z + depth * d + yaw * (bend + 0.073 * reach),
            m,
            u * 0.992 + 0.004,
            0.245,
          )
          if (l) quad(i - 2, i - 1, i, i + 1)
        }
      }
    }

    // The top strip of the atlas holds three firs, the lower one three
    // heavier spruces. Follow the bent treetops without sampling a neighbour.
    function fir(x, s, h, close = false) {
      const y = landscape(x, s, course) - h * 0.066
      const a = random() * 1.34 - 0.67,
        flip = random() < 0.5 ? -1 : 1
      const type = random() < 0.27 ? Math.floor(random() * 3) : random() < 0.48 ? 4 : random() < 0.58 ? 5 : 3
      const fir = type < 3,
        trunk = fir ? type * 512 + 256 : [161, 595, 1058][type - 3]
      const w = (0.87 + 0.34 * random()) * flip * (close ? 0.7 : 1)
      const m = tint([0.83, 0.92, 1, 22], 0.49 + 0.32 * random())
      const sides = 2
      for (let j = 0; j < sides; j++) {
        const yaw = a + (j * Math.PI) / sides
        const rows = fir ? [0, 1024] : [0, 220, 570, 820, 1100, 1242]
        const steps = close ? 4 : 1
        for (const [k, py] of rows.entries()) {
          const t = py / rows.at(-1),
            cut = [427, 375, 318, 277, 246, 246][k]
          const left = fir ? type * 512 + 3 : [2, cut + 2, 887][type - 3]
          const right = fir ? type * 512 + 509 : [cut - 2, 882, 1264][type - 3]
          for (let l = 0; l <= steps; l++) {
            const px = left + ((right - left) * l) / steps
            const centreline = type === 3 ? trunk + 165 * (1 - t) ** 3 : trunk
            const d =
              (h * w * (px - centreline)) / rows.at(-1) + (((centreline - trunk) * h) / 1242) * cos(yaw)
            const bend = close ? sin((Math.PI * l) / steps) * 0.038 * h * sin(t * Math.PI) : 0
            const v = vertex(
              x + d * cos(yaw) + bend * sin(yaw),
              y + h * (1 - t),
              -s - d * sin(yaw) + bend * cos(yaw),
              tint(m, 1 - 0.33 * t),
              px / 2098,
              1 - ((fir ? 0 : 1024) + py) / 3031,
            )
            if (k && l) quad(v - steps - 2, v - steps - 1, v - 1, v)
          }
        }
      }
      if (close) {
        const foot = y + h * 0.066
        for (let k = 0; k < 3; k++) {
          const angle = k * 2.094 + a
          pillow(x + cos(angle) * 0.36, foot - 0.03, s + sin(angle) * 0.36, 0.56, 0.23, 0.53, angle)
        }
        boughs(x, y, -s, h, a, 0.81 + 0.32 * random())
        const bark = [0.085, 0.057, 0.042, 7]
        let prev
        for (let i = 0; i <= 7; i++) {
          const a = (i * 6.283) / 7
          const v = vertex(x + cos(a) * h * 0.016, y - 0.25, -s + sin(a) * h * 0.016, bark)
          vertex(x + cos(a) * h * 0.011, y + h * 0.54, -s + sin(a) * h * 0.011, bark)
          if (i) quad(prev, prev + 1, v, v + 1)
          prev = v
        }
      }
    }

    // Correlated fractures run through several layers. Recessed seams,
    // snow-filled steps and a rounded cornice break up the silhouette.
    function crag(x, s, w, h, frozen) {
      const y = landscape(x, s, course),
        az = random() * 6.28
      const tone = 0.74 + random() * 0.42
      const rock =
        id === 'cape' ? [0.19, 0.2, 0.234, 31] : frozen ? [0.54, 0.63, 0.66, 27] : [0.73, 0.74, 0.74, 31]
      const sides = w > 2 ? 17 : 12
      const ridges = Array.from({ length: sides }, () => 0.68 + 0.46 * random())
      const tilt = (random() - 0.5) * 0.62
      const rings =
        w > 2
          ? [
              [-0.86, 1.15],
              [0.08, 1.07],
              [0.28, 1],
              [0.31, 0.91],
              [0.36, 0.98],
              [0.4, 0.86],
              [0.61, 0.91],
              [0.65, 0.83],
              [0.67, 0.76],
              [0.71, 0.78],
              [0.87, 0.71],
              [0.89, 0.68],
              [0.921, 0.695, 1],
              [0.973, 0.57, 1],
              [1, 0.27, 1],
              [1.016, 0, 1],
            ]
          : [
              [-1, 1],
              [0.24, 1.04],
              [0.7, 0.88],
              [0.78, 0.74],
              [0.82, 0.81, 1],
              [0.94, 0.62, 1],
              [1, 0, 1],
            ]
      let prev
      for (const [j, [level, radius, cap]] of rings.entries()) {
        const row = []
        const seam = j === 3 || j === 7
        for (let i = 0; i < sides; i++) {
          const a = az + (6.283 * i) / sides
          const facet = 0.93 + 0.13 * sin(3 * a + 5 * level) + 0.06 * cos(8 * a + j)
          const r = w * radius * ridges[i] * facet * (0.94 + 0.12 * random())
          const top = level * h + r * (tilt * cos(a) + 0.11 * sin(a * 3 + az) + 0.065 * random())
          const brightness = cap ? 0.91 : tone * (seam ? 0.3 : 0.54 + 0.56 * random())
          row.push(
            vertex(
              x + r * cos(a) + w * tilt * level,
              y + top,
              -s + r * sin(a) * 1.25,
              tint(cap ? snow : rock, brightness),
              (s - r * sin(a) + x + r * cos(a)) / 3.4,
              (y + top) / 8,
            ),
          )
        }
        if (prev)
          for (let i = 0; i < sides; i++) {
            const k = (i + 1) % sides
            idx.push(prev[k], prev[i], row[i], prev[k], row[i], row[k])
          }
        // Seat each overhang in the actual fracture instead of scattering
        // detached caps around the average radius of the rock.
        if (seam || j === 11) {
          for (let k = 0; k < sides; k += 3) {
            const a = az + j + k
            const f = sin(7 * a + s)
            if (f < 0.21 || w < 1) continue
            // Leave the backs of cliffs bare. They face out of the valley.
            if (cos(az + (6.283 * k) / sides) * Math.sign(x - centre(s)) > 0.18) continue
            const p = row[k] * 3
            const size = w * (0.17 + 0.14 * f)
            pillow(
              points[p],
              points[p + 1],
              -points[p + 2],
              size,
              size * (0.25 + 0.09 * cos(a)),
              size * 1.24,
              a,
            )
          }
        }
        prev = row
      }
    }

    if (!alpine) {
      scenery(course, base, {
        random,
        vertex,
        quad,
        fir,
        crag,
        pillow,
        ground: (x, s) => landscape(x, s, course),
      })
    } else
      for (const sign of [-1, 1]) {
        const mid = base + 10
        const wall = chute(mid) * (0.72 + sign * 0.28 * sin(mid * 0.047)) + (sign > 0 ? glacier(mid) : 0)
        const forest = glade(mid) + 0.29 * zone(mid, 387, 714, 85)
        for (let i = 0; i < 43 * forest; i++) {
          const s = base + random() * step
          const u = width(s, sign) + 1.4 + random() ** 1.4 * 46
          if (wall > 0.28 && u < 30) continue
          fir(centre(s) + sign * u, s, 3.8 + random() ** 1.2 * 12, u < width(s, sign) + 3.6)
        }
        // Broken spurs on the far side of the saddle give the panorama
        // a moving middle distance as the rider drops over the ridge.
        if (mid > 80 && mid < 200) {
          for (let i = 0; i < 6; i++) {
            const s = base + random() * step
            const d = Math.max(29, width(s, sign) + 10) + random() * 27
            const w = 3 + random() * 6
            crag(centre(s) + d * sign, s, w, w * (0.5 + 1.4 * random()), false)
          }
        }
        const talus = mid < 125 ? 8 : 3
        for (let i = 0; i < talus + wall * 18; i++) {
          const s = base + random() * step
          const w = i < talus ? 0.48 + random() * 2.2 : 2.4 + random() * 5.6
          const d =
            width(s, sign) +
            w * 1.18 +
            (sign > 0 ? 2 * glacier(s) : 0) +
            1.25 +
            random() ** 1.8 * (i < talus ? 5 : 12)
          const h = w * (0.46 + random() * 0.75 + wall * (0.73 + random() * 1.55))
          const x = centre(s) + sign * d
          const frozen = s > 536 && s < 658 && sign > 0 && w < 2
          crag(x, s, w, h, frozen)
          if (w > 3 && !glacier(s)) {
            for (let k = 0; k < 3; k++) {
              const size = w * (0.22 + 0.24 * random())
              crag(
                x - sign * w * 0.62,
                s + w * (random() - 0.5) * 1.8,
                size,
                h * (0.18 + random() * 0.57),
                frozen,
              )
            }
          }
        }
      }
    for (const { x, s, type, top, radius } of hazards) {
      if (s < base || s >= base + step) continue
      const from = total + idx.length
      if (type === 'tree') {
        if (id === 'birch') birchTree(x, height(x, s), s, top, { random, vertex, quad, pillow })
        else fir(x, s, top, true)
      } else if (type === 'pier') {
        footbridge(course, { vertex, quad }, x, s)
      } else if (id === 'gorge') {
        sandstone({ vertex, quad, ground: height }, x, s, radius, top, 0.74)
      } else if (type === 'fin') {
        crag(x, s, radius * 0.89, top, false)
      } else if (type !== 'log') {
        crag(x, s, 1.3, top, type === 'ice')
        crag(x - 0.83, s - 0.28, 0.59, 0.56, type === 'ice')
        crag(x + 1, s + 0.26, 0.47, 0.42, type === 'ice')
      }
      if (type !== 'log')
        obstacles.push({ x, s, from, to: total + idx.length, radius: type === 'tree' ? 2.1 : radius + 0.25 })
    }
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(points, 3))
    geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    geometry.setIndex(idx)
    b.emit(geometry, snow)
    geometry.attributes.pigment.array.set(colors)
    cuts.push(total)
    total += idx.length
  }
  cuts.push(total)
  if (course.stadium) parkFeatures(b, course, panel, night)
  else markers(b, course)
  return ({ geometry }) => {
    const index = geometry.index
    const source = index.array.slice()
    const permanent = source.length - total + stripIndices
    index.setUsage(DynamicDrawUsage)
    index.array.set(source.subarray(total), stripIndices)
    let previous = -1,
      lastS = -Infinity
    return (s, x, eyeX, eyeS) => {
      const chunk = Math.floor(s / step)
      const a = cuts[Math.max(0, chunk - 1)],
        end = cuts[Math.min(cuts.length - 1, chunk + 11)]
      const refresh = chunk !== previous || s < lastS
      if (refresh) {
        index.array.set(source.subarray(a, end), permanent)
        geometry.setDrawRange(0, permanent + end - a)
        index.addUpdateRange(previous === -1 ? 0 : permanent, previous === -1 ? permanent + end - a : end - a)
        index.needsUpdate = true
      }
      // A passed obstacle can still sit between the board and the low
      // chase camera. Collapse just its triangles once it crosses our view.
      for (const h of obstacles) {
        if (s < lastS) h.hidden = false
        if (h.from < a || h.to > end) continue
        if (h.hidden && !refresh) continue
        if (!h.hidden && s > h.s + 0.45 && h.s > eyeS - 1.8) {
          const line = x + (eyeX - x) * clamp((s - h.s) / (s - eyeS))
          if (abs(h.x - line) < h.radius) {
            h.hidden = true
            if (!refresh) index.addUpdateRange(permanent + h.from - a, h.to - h.from)
            index.needsUpdate = true
          }
        }
        if (h.hidden) index.array.fill(0, permanent + h.from - a, permanent + h.to - a)
      }
      previous = chunk
      lastS = s
    }
  }
}

function markers(b, course) {
  const { height, centre, width, finish, hazards, gates, jumps, park } = course
  const carbon = [0.018, 0.032, 0.048, 8],
    red = [1, 0.065, 0.012, 8],
    white = [1, 1, 1, 8]
  for (const { s, x: mid, radius } of park ? jumps : []) {
    const half = Math.min(radius * 0.65, 5)
    // Blue dye on the takeoff edge, with paired wind flags at each lip.
    b.patch(
      42,
      1,
      (u, v) => {
        const d = s - v * 0.28,
          x = mid + (u - 0.5) * half * 2.4
        return [x, height(x, d) + 0.04, -d]
      },
      [0.023, 0.35, 0.62, 8],
    )
    for (const k of [-1, 1]) {
      const x = mid + k * half,
        y = height(x, s)
      b.cyl(x, y + 0.27, -s, 0.042, 3.8, carbon, 0.033, null, 8)
      b.patch(
        6,
        5,
        (u, v) => [x + k * u * 0.84, y + 0.22 + v * 1.94 - u * 0.17, -s - 0.28 * u + 0.07 * sin(8 * u + v)],
        red,
      )
      for (const h of [0.9, 1.31])
        b.patch(
          2,
          1,
          (u, v) => [
            x + k * (0.08 + u * 0.68),
            y + h + 0.23 * (1 - Math.abs(2 * u - 1)) + v * 0.13,
            -s + 0.04,
          ],
          white,
        )
    }
  }
  for (const { x, s, type, radius } of hazards) {
    if (type !== 'log') continue
    const a = x - radius,
      bx = x + radius,
      lo = height(a, s),
      hi = height(bx, s)
    b.rod([a, lo + 0.21, -s], [bx, hi + 0.21, -s], 0.225, [0.134, 0.064, 0.03, 7], 0.16, 12)
    b.rod([a, lo + 0.363, -s], [bx, hi + 0.32, -s], 0.14, snow, 0.13, 12)
    for (const t of [0.18, 0.27, 0.68, 0.75]) {
      const p = a + (bx - a) * t,
        y = lo + (hi - lo) * t
      b.rod([p, y + 0.24, -s], [p + 0.24, y + 0.61, -s + 0.12], 0.069, [0.12, 0.065, 0.03, 7], 0.034)
    }
  }
  for (const { x, s } of gates) {
    for (const sign of [-1, 1]) {
      const px = x + gateRadius * sign,
        y = height(px, s)
      b.cyl(px, y + 0.92, -s, 0.035, 2.2, carbon, 0.023, null, 7)
      b.cyl(px, y + 0.48, -s, 0.041, 0.65, red, 0.04, null, 7)
      b.patch(
        6,
        2,
        (u, v) => [
          px + u * 0.58 * sign,
          y + 1.23 + v * 0.78 - 0.13 * u,
          -s - u * 0.31 + 0.06 * sin(u * 8 + v),
        ],
        red,
      )
      for (let j = 0; j < 2; j++)
        b.patch(
          1,
          1,
          (u, v) => [px + (0.1 + 0.25 * u) * sign, y + 1.54 + (j ? 1 : -1) * 0.18 * u + 0.065 * v, -s + 0.08],
          white,
        )
    }
  }
  const x = centre(finish),
    y = height(x, finish),
    span = Math.max(16, width(finish) + 1)
  for (const sign of [-1, 1]) {
    const bottom = Math.min(y - 1.5, landscape(x + sign * span, finish, course) - 0.8)
    b.box(x + sign * span, (bottom + y + 7.5) / 2, -finish, 0.55, y + 7.5 - bottom, 0.55, carbon)
    b.box(x + sign * span, y + 2, -finish, 0.78, 5, 0.78, red)
  }
  b.box(x, y + 6.8, -finish, 2 * span, 1.2, 0.35, carbon)
  for (let i = 1; i < 80; i += 2)
    b.box(x - span + ((i + 0.5) * span) / 40, y + 6.8, -finish + 0.19, span / 40, 0.4, 0.02, white)
  for (let i = 0; i < 80; i += 2)
    for (const j of [-1, 1])
      b.box(x - span + ((i + 0.5) * span) / 40, y + 6.8 + j * 0.4, -finish + 0.2, span / 40, 0.4, 0.02, white)
}

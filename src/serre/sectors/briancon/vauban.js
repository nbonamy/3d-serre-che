import { PlaneGeometry } from 'three'
import { faces, glass, lit, plaster, roof, sides, slate, snow, stone, wall, windows } from './architecture.js'
import { collegiale } from './churches.js'

const limestone = [0.55, 0.46, 0.36, 8]
const masonry = [0.39, 0.34, 0.29, 8]
const plasterwork = [
  plaster, [0.72, 0.46, 0.33, 8], [0.68, 0.62, 0.52, 8], [0.81, 0.57, 0.27, 8],
  [0.52, 0.53, 0.53, 8], [0.8, 0.55, 0.44, 8], [0.69, 0.61, 0.46, 8],
  [0.85, 0.79, 0.7, 8], [0.72, 0.35, 0.24, 8], [0.51, 0.58, 0.68, 8],
  [0.61, 0.48, 0.33, 8],
]

// Plan offsets are east/north metres from the western rampart. Looking
// uphill from Prorel the north end of the town is on the left.
const local = ([east, north]) => [-north, -east]

// From the upper pistes the 64–128 m terrain grid can miss the crest by
// over 30 m. Give the walls a footing from the same finer ground sampler.
// The whole patch sits below the close-up terrain, including its rim.
function rockFoot(b, ground) {
  const hill = new PlaneGeometry(480, 448, 30, 28).rotateX(-Math.PI / 2).translate(-64, 0, -184)
  const p = hill.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i)
    const rim = Math.max(0, Math.abs(x + 64) - 200, Math.abs(z + 184) - 184)
    p.setY(i, ground(x, z) - 2.5 - 0.03 * rim * rim)
  }
  hill.computeVertexNormals()
  b.emit(hill, [0.34, 0.32, 0.31, 8])
}

function rampart(b, ground, plan, height, width) {
  // Drape a battered wall, projecting stone cordon and snow cap over
  // the hill. Sink the foot well past the coarsest visible terrain mesh.
  const path = plan.map(local)
  const sections = path.map(([x, z], i) => {
    const [xa, za] = path[Math.max(0, i - 1)], [xc, zc] = path[Math.min(i + 1, path.length - 1)]
    const length = Math.hypot(xc - xa, zc - za)
    const top = ground(x, z) + height
    const base = Math.min(ground(x - width, z), ground(x + width, z), ground(x, z + width), ground(x, z - width)) - 18
    const point = (r, y) => [x - r * (zc - za) / length, y, z + r * (xc - xa) / length]
    return [
      point(width + 4, base), point(width, top - 2.2), point(width + 0.56, top - 1.65),
      point(width + 0.56, top - 1.11), point(width, top - 1), point(width, top),
      point(-width, top), point(-width - 1, base),
    ]
  })
  const paint = [limestone, masonry, plaster, stone, limestone, snow, masonry]
  for (const [j, shade] of paint.entries()) {
    faces(b, shade, sections.slice(1).map((next, i) => [sections[i][j], next[j], next[j + 1], sections[i][j + 1]]))
  }
  const end = row => [row[0], row[5], row[6], row[7]]
  faces(b, masonry, [end(sections[0]), end(sections.at(-1)).reverse()])
}

function turret(b, ground, point, height) {
  const [x, z] = local(point), top = ground(x, z) + height
  b.cyl(x, top - 4.77, z, 0.2, 6.84, limestone, 2.34, null, 8)
  b.cyl(x, top + 0.81, z, 2.11, 4.37, plaster, 2.11, null, 8)
  b.cyl(x, top + 4, z, 2.33, 2.11, limestone, 0.5, null, 8)
  b.cyl(x, top + 5.41, z, 0.44, 0.9, masonry, 0.32, null, 6)
  b.box(x, top + 1.74, z + 2.09, 0.35, 1.42, 0.21, slate)
}

// The bare rock under the château is a distinct dark wedge behind the
// second row of roofs. Follow the actual crest instead of capping the hill.
function escarpment(b, ground) {
  const crest = [[286, 145], [275, 119], [271, 104], [262, 87], [257, 73],
    [253, 62], [250, 48], [255, 35], [257, 24], [277, 17], [282, 11], [297, -1], [327, -12]]
  const bands = [[], [], []]
  let prev
  for (const [i, p] of crest.entries()) {
    const [x, z] = local(p)
    const top = ground(x, z)
    const row = [
      [x, ground(x, z + 39) - 13, z + 39],
      [x + 4 * Math.sin(i), ground(x, z + 23) + 1, z + 24],
      [x + 4 * Math.cos(i * 3), top - 4.5 - i % 4, z + 13 + 2 * (i % 3)],
      [x, top + 1, z + 2],
    ]
    if (prev) for (let j = 0; j < 3; j++) {
      bands[(i + j) % 3].push([prev[j], row[j], row[j + 1]])
      bands[(i * 2 + j) % 3].push([prev[j], row[j + 1], prev[j + 1]])
    }
    prev = row
  }
  faces(b, [0.19, 0.18, 0.17, 8], bands[0])
  faces(b, [0.28, 0.26, 0.24, 8], bands[1])
  faces(b, [0.23, 0.22, 0.21, 8], bands[2])
}

// A pair of small lucarnes breaks up the long rows facing the valley.
function dormers(b, w, d, h, k, night) {
  const y = h + 1.04
  for (const i of sides) {
    const x = i * w * 0.46
    const z = d - 1.67
    const a = [x - 1.12, y, z], c = [x + 1.12, y, z], tip = [x, y + 1.52, z]
    const ridge = [x, y + 1.52, z - 3.7]
    faces(b, k % 3 === 1 ? slate : snow, [[a, tip, ridge], [tip, c, ridge]])
    faces(b, masonry, [[a, c, tip]])
    faces(b, night && k % 3 ? lit : glass, [[
      [x - 0.59, y, z + 0.11], [x + 0.59, y, z + 0.11],
      [x + 0.59, y + 0.68, z + 0.11], [x - 0.59, y + 0.68, z + 0.11],
    ]])
  }
}

// Narrow attached houses on the sloping streets, with a single silhouette
// per roof. Only the approaching skier's side needs individual windows.
function street(b, ground, night, start, end, count, floors, seed) {
  const [x, z] = local(start), [ex, ez] = local(end)
  const angle = Math.atan2(z - ez, ex - x)
  const w = Math.hypot(ex - x, ez - z) / count * 0.5
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count
    const a = x + (ex - x) * t, c = z + (ez - z) * t
    const k = i * 5 + seed
    const d = 7.4 + (k % 4) * 0.86
    const levels = floors - (k % 7 === 0 ? 1 : 0)
    const h = 3.14 * levels + (k % 6) * 0.42 + Math.sin(k) * 0.78
    const peak = h + d * (0.44 + (k % 4) * 0.04)
    b.group(a, ground(a, c), c, angle, () => {
      const facade = [
        [[-w, -15, d], [w, -15, d], [w, h, d], [-w, h, d]],
        [[w, -15, -d], [-w, -15, -d], [-w, h, -d], [w, h, -d]],
      ]
      for (const s of sides) facade.push([
        [s * w, -15, s * d], [s * w, -15, -s * d], [s * w, h, -s * d],
        [s * w, peak, 0], [s * w, h, s * d],
      ])
      faces(b, plasterwork[k % plasterwork.length], facade)
      faces(b, k % 3 === 1 ? slate : k % 3 === 2 ? snow : [0.26, 0.24, 0.23, 9], [
        [[-w, h, d], [w, h, d], [w, peak, 0], [-w, peak, 0]],
        [[-w, peak, 0], [w, peak, 0], [w, h, -d], [-w, h, -d]],
      ])
      if (k % 3 !== 2) dormers(b, w, d, h, k, night)
      if (k % 3) b.box(w * 0.64, peak - 0.18, 1, 1.15, 3.32, 1.37, masonry)
      faces(b, stone, [[[-w, h - 0.52, d + 0.17], [w, h - 0.52, d + 0.17], [w, h, d + 0.17], [-w, h, d + 0.17]]])
      const bays = k % 4 === 1 ? 3 : 4
      windows(b, 0, h - 1.94 - (levels - 1) * 3.14, d + 0.19, w * 1.78, bays, levels, 3.14, night, k)
      if (k % 2 === 0) {
        const shutters = []
        const step = w * 1.78 / bays
        for (let i = 0; i < bays; i++) for (let j = 0; j < levels; j++) {
          const x = step * (i + 0.5 - bays / 2), y = h - 1.94 - j * 3.14
          const a = Math.min(1.05, step * 0.28)
          for (const side of sides) {
            const u = x + side * (a + 0.24)
            shutters.push([[u - 0.21, y - 0.8, d + 0.17], [u + 0.21, y - 0.8, d + 0.17],
              [u + 0.21, y + 0.8, d + 0.17], [u - 0.21, y + 0.8, d + 0.17]])
          }
        }
        faces(b, k % 4 ? [0.21, 0.26, 0.27, 8] : [0.35, 0.18, 0.12, 8], shutters)
      }
    })
  }
}

// Two long adjoining roofs at the southern end of the Cité. The pale
// former hospital is visible below the irregular skyline of the houses.
function cordeliers(b, ground, night) {
  // Salmon-coloured corner house and the two long roofs behind it.
  b.group(71, ground(71, -156), -156, -0.91, () => {
    wall(b, 0, 0, 25.2, 12.9, -18, 17.6, [0.83, 0.44, 0.32, 8])
    roof(b, 0, 17.6, 0, 25.2, 12.9, 3.2, masonry, true, 0.34, slate)
    windows(b, 0, 2.81, 6.56, 23.8, 7, 4, 3.85, night)
    b.group(12.74, 0, 0, Math.PI / 2, () => windows(b, 0, 2.81, 0, 11.6, 3, 4, 3.85, night))
  })
  b.group(77, ground(77, -183), -183, 0.633, () => {
    wall(b, 0, 0, 56, 10.1, -18, 17.6, plaster)
    b.box(0, 17.41, 0, 56.9, 0.61, 10.9, limestone)
    roof(b, 0, 17.6, 0, 56, 10.1, 2.68, plaster, true, 0.5, stone)
    windows(b, 0, 3.88, 5.23, 53.8, 15, 4, 3.91, night, 3)
    b.box(0, 3.62, 5.49, 3.79, 7.24, 0.39, limestone)
    b.box(0, 2.96, 5.74, 2.61, 5.92, 0.36, slate)
  })
  b.group(70, ground(70, -196), -196, 0.606, () => {
    wall(b, 0, 0, 48, 14.7, -18, 16.4, limestone)
    roof(b, 0, 16.4, 0, 48, 14.7, 4.65, limestone, true, 0.4, slate)
  })
  // Paired arches and the domed lantern of the Pénitents noirs.
  b.group(38, ground(38, -194), -194, 1.03, () => {
    wall(b, 0, 0, 4.94, 4.16, -14, 21, plaster)
    for (const y of [16.4, 20.86]) b.box(0, y, 0, 5.34, 0.37, 4.58, limestone)
    for (const k of sides) {
      b.box(k * 0.62, 17.53, 2.09, 1, 2.26, 0.18, slate)
      b.cyl(k * 0.62, 18.59, 2.09, 0.5, 0.19, slate, 0.5, [Math.PI / 2, 0, 0], 8)
    }
    b.cyl(0, 22.14, 0, 3.54, 2.4, slate, 1.86, [0, Math.PI / 4, 0], 4)
    b.cyl(0, 24.34, 0, 0.74, 2.24, stone, 0.69, null, 6)
    b.cyl(0, 26.06, 0, 0.95, 1.34, slate, 0.09, null, 6)
  })
  // Small alarm bell on the upper chemin de ronde.
  b.group(-66, ground(-66, -216), -216, 0.17, () => {
    wall(b, 0, 0, 2.9, 2, -9, 2.8, limestone)
    for (const k of sides) wall(b, 1.19 * k, 0, 0.52, 2, 2.8, 5.06, limestone)
    b.cyl(0, 4.11, 0, 0.58, 1.42, stone, 0.26, null, 7)
    roof(b, 0, 5, 0, 2.9, 2, 1.36, limestone, true, 0.34)
  })
}

function radioMast(b, ground) {
  // IGN CONSPONC0000000075651049. The slim mast is visible against
  // the trees of the far slope above the Fort du Château.
  const y = ground(-46, -279)
  b.group(-46, y, -279, 0, () => {
    b.cyl(0, 15, 0, 0.58, 34, slate, 0.29, null, 5)
    b.cyl(0, 33.3, 0, 0.18, 3.4, stone, 0.08, null, 5)
    for (let j = 0; j < 5; j++) {
      b.box(0, 18.1 + j * 2.84, 0, 1.42, 0.32, 0.91, limestone)
      b.box(j % 2 ? 0.72 : -0.72, 18.64 + j * 2.84, 0, 0.33, 1.48, 0.36, plaster)
    }
  })
}

export function vauban(b, site, panel, night, ground) {
  rockFoot(b, ground)
  // Staggered lines of defence from the Pignerol end down to Embrun.
  rampart(b, ground, [[37, 201], [8, 194], [14, 141], [-7, 119], [14, 96], [9, 63], [19, 17], [0, 0], [7, -30], [18, -30], [9, -84], [22, -80]], 6.7, 2.3)
  rampart(b, ground, [[162, 222], [144, 209], [149, 198], [95, 177], [91, 185], [56, 176], [59, 143], [66, 143], [58, 106], [54, 67], [54, 43], [60, 28], [71, 27], [71, -35], [60, -69], [80, -86], [80, -107], [128, -105], [169, -104], [174, -116], [229, -130]], 11.6, 3.6)
  rampart(b, ground, [[144, 209], [137, 235], [154, 230], [213, 266], [242, 226], [263, 229], [290, 159], [292, 143]], 8.6, 3)
  rampart(b, ground, [[8, 194], [43, 201], [45, 237], [67, 210], [100, 198], [91, 185]], 6.7, 2.3)
  rampart(b, ground, [[229, -130], [229, -139], [245, -132], [302, -133], [334, -100], [309, -80]], 11, 3)
  for (const point of [[53, 179], [50, 43], [56, -69], [77, -110]]) turret(b, ground, point, 11.6)
  // The Porte d'Embrun cuts the south-west curtain.
  b.group(37, ground(37, -66), -66, -0.24, () => {
    wall(b, 0, 0, 12.5, 9.2, -15, 13.3, limestone)
    wall(b, 0, 4.78, 4.35, 0.42, -4, 5.44, slate)
    b.cyl(0, 5.44, 4.78, 2.18, 0.43, slate, 2.18, [Math.PI / 2, 0, 0], 10)
    b.box(0, 12.79, 0, 13.23, 0.64, 10.1, plaster)
    b.box(0, 13.61, 0, 13.3, 0.67, 10.12, snow)
  })

  b.group(-150, ground(-150, -85), -85, 2.07, () => collegiale(b, night))
  street(b, ground, night, [86, 118], [85, 18], 7, 4, 2)
  street(b, ground, night, [87, 16], [88, -71], 6, 4, 6)
  street(b, ground, night, [85, -81], [136, -79], 4, 4, 3)
  street(b, ground, night, [153, 170], [120, 110], 4, 3, 5)
  street(b, ground, night, [120, 108], [110, -60], 11, 4, 4)
  street(b, ground, night, [182, 180], [150, 100], 6, 4, 2)
  street(b, ground, night, [150, 100], [137, -55], 10, 4, 8)
  street(b, ground, night, [238, 180], [200, 124], 5, 4, 3)
  street(b, ground, night, [197, 120], [194, 31], 6, 4, 6)
  street(b, ground, night, [194, 27], [241, -47], 6, 5, 2)
  street(b, ground, night, [249, -51], [293, -91], 4, 5, 7)
  street(b, ground, night, [226, -57], [280, -104], 4, 5, 8)
  street(b, ground, night, [194, -110], [232, -111], 2, 4, 7)
  cordeliers(b, ground, night)

  // Fort du Château crowns the rock above the roofs.
  escarpment(b, ground)
  rampart(b, ground, [[212, -40], [217, -67], [257, -108], [274, -122], [300, -111]], 6.1, 2.2)
  rampart(b, ground, [[292, 143], [271, 104], [257, 73], [250, 48], [257, 24], [277, 17], [297, -1], [327, -12]], 7.4, 4.3)
  rampart(b, ground, [[292, 143], [313, 137], [298, 104], [297, 66], [289, 49], [292, 21], [277, 17]], 6.3, 3.1)
  b.group(-13, ground(-13, -326), -326, 0.68, () => {
    wall(b, 0, 0, 44, 22, -26, 12, limestone)
    b.box(0, 12, 0, 46, 0.81, 23.5, snow)
    windows(b, 0, 4.3, 11.18, 39, 9, 2, 4.46, night)
  })
  radioMast(b, ground)
  const summit = ground(-30, -275)
  wall(b, -30, -275, 4.6, 4.6, summit - 14, summit + 3.35, plaster)
  b.cyl(-30, summit + 5.94, -275, 1.19, 5.28, glass, 0.63, null, 6)
  b.cyl(-30, summit + 9.05, -275, 0.66, 1.16, glass, 0.52, null, 6)
  b.box(-31.23, summit + 7.88, -275, 0.22, 6.93, 0.22, night ? lit : slate)
}

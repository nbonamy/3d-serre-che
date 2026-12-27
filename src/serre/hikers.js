import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute } from 'three'
import { forearm, hinge, legSegment, pose, segment, upperArm, v } from '@nbonamy/3d-engine-snow/rig.js'
import { clamp, mix } from '../courses.js'

const { sin, cos, PI } = Math
const stepLength = 0.48
const range = 102
const interval = 414 // Steps between repeats of the walking groups.

// Metres east and north of the pass. Each chair has its own approach to
// the same narrow crest, to the west of the patrol hut.
const west = [[-17, -32], [-10, -30], [-7.3, -26], [-6.1, -22], [-7.1, -17.5], [-9.7, -13.2], [-10, -6], [-10, 7]]
const east = [[25, 2], [20, -6.5], [16, -9.5], [13.5, -10], [10, -7.5], [5.1, -1.1], [3, 3], [-2, 8], [-8, 13]]
const crest = [
  [-10, 20], [-11, 42], [-14, 78], [-18, 110], [-14, 151], [-6, 201], [-3, 245],
  [-7, 285], [-16, 330], [-27, 375], [-43, 434], [-56, 493], [-70, 542],
  [-83, 582], [-90, 603], [-93, 622],
]

// Use the same alternating footholds for the moving boots and the marks
// baked into the snow. Shorten the stride where the grade steepens.
export function footpath(hike, height) {
  const [e, n] = hike.col.point
  const [summitE, summitN] = hike.from.point
  const top = [[-4.5, -4], [-4, 4], [-3, 7], [-0.8, 11]].map(([x, s]) => [summitE - e + x, summitN - n + s])
  function steps(points) {
    const curve = new CatmullRomCurve3(points.map(([x, s]) => v(e + x, height(e + x, n + s), n + s)))
    curve.arcLengthDivisions = 1024
    // Both approaches need the same leading foot at the join.
    const count = 2 * Math.round(curve.getLength() / (2 * stepLength))
    return curve.getSpacedPoints(count).map((p, i, all) => {
      const a = all[i - 1] ?? p, b = all[i + 1] ?? p
      const heading = Math.atan2(b.x - a.x, b.z - a.z)
      const side = i % 2 ? 1 : -1
      const x = p.x + side * 0.105 * cos(heading)
      const s = p.z - side * 0.105 * sin(heading)
      const along = d => height(x + d * sin(heading), s + d * cos(heading))
      const pitch = Math.atan((along(0.17) - along(-0.17)) / 0.34)
      return { x, s, y: height(x, s), heading, pitch, side }
    })
  }
  const ridge = steps(crest.concat(top))
  const approaches = [west, east].map(points => steps([...points, crest[0]]).slice(0, -1))
  const paths = approaches.map(points => points.concat(ridge))
  const prints = approaches.flat().concat(ridge)
  const xs = prints.map(p => p.x), ns = prints.map(p => p.s)
  const left = Math.min(...xs) - range, right = Math.max(...xs) + range
  const bottom = Math.min(...ns) - range, topEdge = Math.max(...ns) + range
  const near = ({ x, s }) => x >= left && x <= right && s >= bottom && s <= topEdge
  return { paths, ridge, prints, near }
}

export function hikers({ paths, ridge, near }, player, elapsed, nearby) {
  if (!near(player)) return
  // Offset each pair by its steps from the merge. Leave space between
  // groups on the ridge, even when both chairs have just emptied.
  const stride = elapsed * 1.48
  function party(i, head, gap, carry = 1) {
    const path = paths[i]
    const first = stride + path.length - ridge.length + head
    for (let group = Math.ceil(-first / interval); group * interval + first < path.length + gap; group++) {
      for (let j = 0; j < 2; j++) {
        const walk = first + interval * group - j * gap
        const k = Math.floor(walk)
        if (k < 1 || k >= path.length - 1) continue
        const p = path[k]
        if (Math.abs(p.s - player.s) > range + 1) continue
        const a = path[k - 1], b = path[k + 1], t = walk - k
        const x = (p.x + mix(a.x, b.x, t)) / 2
        const s = (p.s + mix(a.s, b.s, t)) / 2
        const distance = Math.hypot(x - player.x, s - player.s)
        if (distance > range) continue
        nearby.push({
          id: 'walk/' + head + '/' + group + '/' + j, walk, path, carry, x, s, distance,
          ride: j ? 'board' : 'skis', look: j ? 0.48 : i ? 0.73 : 0.36, heading: p.heading,
          speed: 0, travelled: walk * stepLength,
        })
      }
    }
  }
  party(0, -73, 7.3)
  party(1, -90.5, 9)
  party(0, -12, 8)
  party(1, 52, 9.5, -1)
  party(0, ridge.length - 5, 7.5)
  nearby.sort((a, b) => a.distance - b.distance)
}

// Bake the blue print and the little rim of displaced snow into two
// batches per scenery tile, with no textures or updates during play.
export function bootPrints(b, steps, height) {
  function strip(rows, colour) {
    const positions = [], indices = []
    for (const p of steps) {
      const dx = sin(p.heading), dn = cos(p.heading)
      for (const [j, [d, w, rise]] of rows.entries()) {
        const i = positions.length / 3
        if (j) indices.push(i - 2, i - 1, i, i, i - 1, i + 1)
        for (const side of [-w, w]) {
          const x = p.x + d * dx + side * dn
          const s = p.s + d * dn - side * dx
          positions.push(x, height(x, s) + rise, -s)
        }
      }
    }
    const mesh = new BufferGeometry()
    mesh.setAttribute('position', new Float32BufferAttribute(positions, 3))
    mesh.setIndex(indices)
    b.emit(mesh, colour)
  }
  strip([[-0.13, 0.053, 0.012], [-0.08, 0.083, 0.022], [0.14, 0.086, 0.012], [0.2, 0.051, 0.017]], [0.56, 0.64, 0.77, 23])
  strip([[-0.205, 0.066, 0.005], [-0.154, 0.096, 0.037], [-0.101, 0.06, 0.01]], [1.01, 1.05, 1.15, 23])
}

// One boot stays on a footprint while the other swings past. All gear is
// carried in the same model slots used for riding down the pistes.
export function walking(r) {
  const { path, walk, carry } = r
  const i = Math.floor(walk), phase = walk - i
  const a = path[i - 1], p = path[i], b = path[i + 1]
  const u = clamp((phase - 0.06) / 0.88)
  const reach = u * u * (3 - 2 * u)
  const sway = p.side * sin(PI * phase)
  const swing = p.side * cos(PI * phase)
  const yaw = -mix(p.heading, b.heading, phase)
  const grade = mix(p.pitch, b.pitch, phase)
  const sideStep = 0.036 * sway
  const x = r.x + sideStep * cos(yaw), z = -r.s - sideStep * sin(yaw)
  const limbs = [-1, 1].map(side => {
    const planted = side === p.side
    const ankle = planted
      ? v(p.x, p.y + 0.11, -p.s)
      : v(mix(a.x, b.x, reach), mix(a.y, b.y, reach) + 0.11 + 0.14 * sin(PI * u), -mix(a.s, b.s, reach))
    const pitch = planted ? p.pitch : mix(a.pitch, b.pitch, reach) - 0.31 * sin(2 * PI * u)
    const facing = planted ? p.heading : mix(a.heading, b.heading, reach)
    return { side, ankle, boot: pose(ankle, pitch, -facing) }
  })
  // Respect the length of the trailing leg on the steep upper ridge.
  let height = r.y + 0.78 + 0.048 * sin(PI * phase)
  for (const l of limbs) {
    l.hip = v(x + l.side * 0.1 * cos(yaw), 0, z - l.side * 0.1 * sin(yaw))
    const d = (l.hip.x - l.ankle.x) ** 2 + (l.hip.z - l.ankle.z) ** 2
    height = Math.min(height, l.ankle.y + Math.sqrt(Math.max(0, (2 * legSegment - 0.01) ** 2 - d)))
  }
  const waist = v(x, height, z)
  const pelvis = pose(waist, 0, yaw - 0.07 * swing)
  const torso = pose(waist, -0.15 - 0.42 * grade, yaw + 0.09 * swing, 0.046 * sway)
  const head = pose(v(0, 0.6, -0.04).applyMatrix4(torso), grade * 0.4 - 0.12, yaw + 0.12 * sin(walk * 0.42))
  const skis = r.ride === 'skis'
  const shoulder = v(carry * 0.245, 0.485, 0).applyMatrix4(torso)
  const load = skis
    ? pose(shoulder, -0.42 + 0.035 * sway, yaw + 0.18 * carry).multiply(pose(v(0, 0.04, 0.19)))
    : pose(v(carry * 0.29, 0.16, -0.024).applyMatrix4(torso), 0.38 + 0.08 * sway, yaw, -carry * PI / 2)
  const ahead = v(-sin(yaw), 0, -cos(yaw))
  for (const l of limbs) {
    const { side } = l
    l.hip.y = height
    l.knee = hinge(l.hip, l.ankle, ahead.clone(), legSegment, legSegment)
    l.shoulder = v(side * 0.21, 0.38, 0).applyMatrix4(torso)
    if (side === carry) {
      l.hand = (skis ? v(0, 0, -0.68) : v(carry * 0.144, 0.034, -0.11)).applyMatrix4(load)
    } else {
      l.hand = v(side * 0.31, skis ? 0.137 : -0.126, -0.11 + side * 0.19 * swing).applyMatrix4(torso)
    }
    const bend = v(side * 0.72, -0.68, 0.86).transformDirection(torso)
    l.elbow = hinge(l.shoulder, l.hand, bend, upperArm, forearm)
  }
  if (skis) {
    const grip = limbs.find(l => l.side !== carry).hand
    const reach = 1 + 0.1 * carry * swing - 0.75 * grade
    for (const l of limbs) {
      const { side } = l
      l.ski = load.clone().multiply(pose(v(side * 0.006, 0, 0), 0, 0, -side * PI / 2))
      const hand = v(side, 0, 0).transformDirection(torso).multiplyScalar(0.022).add(grip)
      const tip = v(side * 0.054, -1, reach).applyAxisAngle(v(0, 1, 0), yaw).add(hand)
      l.pole = segment(hand, tip, -1)
    }
  }
  return { pelvis, torso, head, limbs, base: load }
}

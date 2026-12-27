import { Matrix4 } from 'three'
import { skier } from '@nbonamy/3d-engine-snow/skier.js'
import { snowboarder } from '@nbonamy/3d-engine-snow/snowboard.js'
import { forearm, hinge, legSegment, pose, segment, upperArm, v } from '@nbonamy/3d-engine-snow/rig.js'
import { walking } from './hikers.js'
import { guests } from './adventure/passport.js'
import { costume } from './adventure/costumes.js'

const { sin, cos, PI } = Math
const ink = [0.012, 0.02, 0.037, 8], slate = [0.047, 0.074, 0.105, 26], cream = [0.96, 0.93, 0.83, 9]
const wine = [0.24, 0.022, 0.074, 26], pine = [0.013, 0.109, 0.097, 26], navy = [0.013, 0.043, 0.14, 26]
const cherry = [1.32, 0.016, 0.043, 26], lemon = [1.68, 0.96, 0.013, 26], mint = [0.017, 0.9, 0.64, 26]
const coral = [1.83, 0.053, 0.26, 26], iris = [0.4, 0.13, 0.84, 26], teal = [0.004, 0.42, 0.51, 26]
const kits = [
  [cherry, cherry, cherry], [mint, pine, cream], [lemon, iris, mint], [teal, navy, lemon],
  [iris, wine, cream], [cream, cherry, cherry], [pine, slate, mint], [coral, wine, ink],
  [navy, teal, cream], [wine, slate, coral], [cream, cream, cream, teal], [mint, pine, mint, coral],
  [teal, slate, cream, lemon], [coral, navy, cream, mint], [iris, ink, mint, coral], [cherry, wine, cream, iris],
]
const buried = new Matrix4().makeTranslation(0, -400, 0)

// Use the player's leg, pole and edge motion with low resolution clothing.
// Rings share vertices, including around the elbows and knees.
function shell(b, color, rings, sides = 8) {
  b.patch(sides, rings.length - 1, (u, t) => {
    const [y, rx, rz = rx, z = 0] = rings[Math.round(t * (rings.length - 1))]
    return [sin(2 * PI * u) * rx, y, z + cos(2 * PI * u) * rz]
  }, color)
}

function deck(b, skis, color) {
  const width = skis ? 0.056 : 0.148
  b.box(0, 0.013, 0, width * 2, 0.024, 1.37, color)
  for (const end of [-1, 1]) {
    // Round, upturned ends read clearly when the deck is carried on edge.
    const tip = skis && end === 1 ? 0.1 : 0.21
    b.patch(4, 4, (u, t) => {
      const w = width * Math.sqrt(1 - t ** 4)
      const x = u < 0.5 || u === 1 ? w : -w
      const y = (u === 0 || u === 1 || u === 0.75 ? 0 : 0.026) + 0.067 * t * t
      return [end * x, y, end * (0.68 + tip * t)]
    }, end < 0 ? cream : color)
    if (skis && end === 1) continue
    const z = skis ? 0 : end * 0.286
    b.box(0, 0.091, z, skis ? 0.132 : 0.31, 0.135, skis ? 0.32 : 0.14, ink)
    b.box(0, 0.18, z + (skis ? 0.035 : 0), 0.136, 0.097, 0.142, slate)
  }
}

function kit(b, part, index, skis, lesson) {
  const [coat, pants, helmet, boardColour = coat] = kits[index % kits.length]
  const bib = lesson === 'pupil' ? [1.01, 1.46, 0.018, 26] : lesson ? cherry : coat
  const pelvis = part(() => b.oval(0, 0, 0, 0.203, 0.148, 0.133, pants, null, 8))
  const torso = part(() => {
    shell(b, bib, [[-0.085, 0.18, 0.13], [0, 0.218, 0.148], [0.17, 0.187, 0.134],
      [0.31, 0.221, 0.15], [0.4, 0.21, 0.124], [0.47, 0.104], [0.535, 0.11]])
    b.oval(0, 0.439, 0.056, 0.183, 0.085, 0.137, coat, null, 8)
    if (lesson || index % 3 === 1) {
      shell(b, lesson === 'pupil' ? ink : cream, [[0.223, 0.209, 0.15], [0.287, 0.224, 0.158]])
    } else if (index % 3 === 0) {
      b.oval(0, 0.207, 0.151, 0.159, 0.218, 0.093, slate, null, 8)
      b.box(0, 0.187, 0.24, 0.042, 0.193, 0.012, helmet)
    }
  })
  const head = part(() => {
    b.oval(0, 0, 0, 0.142, 0.158, 0.153, ink, null, 9)
    b.oval(0, 0.073, 0, 0.157, 0.132, 0.171, helmet, null, 9)
    b.oval(0, 0.027, -0.109, 0.151, 0.068, 0.071, ink, null, 8)
    b.oval(0, 0.03, -0.126, 0.138, 0.051, 0.067, index % 2 ? [0.024, 0.66, 0.98, 3] : [1, 0.32, 0.023, 3], null, 8)
  })
  const board = !skis && part(() => deck(b, false, boardColour))
  const limbs = [-1, 1].map(() => ({
    thigh: part(() => shell(b, pants, [[-0.045, 0.093], [0.11, 0.102], [legSegment, 0.092], [0.46, 0.052]])),
    calf: part(() => shell(b, pants, [[-0.061, 0.048], [0.02, 0.094], [0.25, 0.083], [legSegment + 0.02, 0.093]])),
    sleeve: part(() => shell(b, coat, [[-0.083, 0.04], [-0.025, 0.096], [0.115, 0.093], [upperArm + 0.043, 0.063]])),
    cuff: part(() => {
      shell(b, coat, [[-0.056, 0.04], [0, 0.079], [forearm - 0.03, 0.07]])
      b.oval(0, forearm, 0, 0.068, 0.105, 0.072, ink, null, 7)
    }),
    boot: !lesson && part(() => shell(b, ink, [
      [-0.115, 0.082, 0.167, -0.05], [-0.036, 0.087, 0.169, -0.05],
      [0.049, 0.077, 0.106], [0.126, 0.071, 0.09],
    ], 7)),
    ski: skis && part(() => deck(b, true, index % 2 ? cherry : coat)),
    pole: skis && part(() => {
      b.cyl(0, -0.52, 0, 0.012, 1.21, slate, 0.012, null, 5)
      b.cyl(0, -1.02, 0, 0.052, 0.022, ink, 0.052, null, 6)
    }),
  }))
  return { pelvis, torso, head, board, limbs }
}

// Board across the hill, hips uphill, hands reaching down to the bindings.
function sitting(r, body, t) {
  const yaw = -r.heading - PI / 2
  const x = r.x + 0.59 * sin(yaw), s = r.s - 0.59 * cos(yaw)
  const seat = v(x, r.course.height(x, s) + 0.117, -s)
  const pelvis = pose(seat, 0, yaw)
  const torso = pose(seat, -0.42 + 0.055 * sin(t * 1.8), yaw)
  const head = pose(v(0, 0.592, -0.041).applyMatrix4(torso), -0.4, yaw + 0.32 * sin(t * 0.86))
  for (const l of body.limbs) {
    l.hip = v(l.side * 0.1, 0, 0).applyMatrix4(pelvis)
    l.knee = hinge(l.hip, l.ankle, v(0, 1, 0), legSegment, legSegment)
    l.shoulder = v(l.side * 0.21, 0.38, 0).applyMatrix4(torso)
    l.hand = l.ankle.clone().add(v(0, 0.07, 0))
    l.elbow = hinge(l.shoulder, l.hand, v(l.side, 0.34, 0).transformDirection(torso), upperArm, forearm)
  }
  return { ...body, pelvis, torso, head }
}

export function visitor(b, index, ride, lesson) {
  const parts = []
  function part(draw) {
    const item = {}
    parts.push(item)
    b.movable(item, draw)
    return item
  }
  const skis = ride === 'skis'
  const suit = kit(b, part, index, skis, lesson)
  const special = guests.find(g => g.slot === index)
  const extras = special && costume(b, part, special.id)
  let dressed = !!extras
  const size = new Matrix4(), scaled = new Matrix4()
  let draw, last, hidden = false, boots = true
  return (scene, r) => {
    const put = scene.model.updateTransform
    if (!r) {
      if (!hidden) for (const item of parts) put(item, buried)
      dressed = false
      hidden = true
      last = null
      return
    }
    hidden = false
    if (!r.walk && last !== r.id) draw = skis ? skier() : snowboarder()
    last = r.id
    const t = r.walk ? 0 : r.time + r.look * 7
    let body = r.walk ? walking(r) : draw(r, t)
    if (r.seated) body = sitting(r, body, t)
    else if (r.waiting) {
      body.head.multiply(new Matrix4().makeRotationY((r.side ?? 1) * (0.85 + 0.33 * sin(1.37 * t))))
      for (const l of body.limbs) {
        const tip = l.hand.clone().add(v(l.side * 0.26, -1.1, 0.2).applyAxisAngle(v(0, 1, 0), -r.heading))
        tip.y = r.course.height(tip.x, -tip.z) - 0.04
        l.pole = segment(l.hand, tip, -1)
      }
    }
    const scale = r.walk ? 1 : r.guest === 'yeti' ? 1.36 : r.guest ? 1.11
      : r.lesson === 'pupil' ? 0.72 + r.look * 0.1 : 0.91 + r.look * 0.17
    size.makeScale(scale, scale, scale).setPosition((1 - scale) * r.x, (1 - scale) * r.y, (scale - 1) * r.s)
    const place = (part, matrix) => put(part, scaled.multiplyMatrices(size, matrix))
    place(suit.pelvis, body.pelvis)
    place(suit.torso, body.torso)
    place(suit.head, body.head)
    if (extras && r.guest) {
      place(extras.head, body.head)
      place(extras.torso, body.torso)
      dressed = true
    } else if (dressed) {
      put(extras.head, buried)
      put(extras.torso, buried)
      dressed = false
    }
    if (!skis) place(suit.board, body.base)
    for (const [i, l] of body.limbs.entries()) {
      const part = suit.limbs[i]
      if (l.boot) place(part.boot, l.boot)
      else if (boots && part.boot) put(part.boot, buried)
      if (skis) {
        place(part.ski, l.ski)
        place(part.pole, l.pole)
      }
      place(part.thigh, segment(l.hip, l.knee))
      place(part.calf, segment(l.knee, l.ankle))
      place(part.sleeve, segment(l.shoulder, l.elbow))
      place(part.cuff, segment(l.elbow, l.hand))
    }
    boots = !!r.walk
    if (skis && !r.walk) return body.spread * scale
  }
}

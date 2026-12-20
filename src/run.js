// Metres, seconds. Distance s increases down the mountain along world -Z.
export const finish = 1020,
  dt = 1 / 120
export const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n))
export const mix = (a, b, t) => a + (b - a) * t
export const approach = (a, b, rate, seconds) => mix(a, b, 1 - Math.exp(-rate * seconds))
const { sin, cos, abs } = Math
export const centre = (s) => 7 * sin(s * 0.022) + 4 * sin(s * 0.043) - 3 * sin(s * 0.013)
// Smooth transitions keep the bank normals continuous as the run opens up.
export function zone(s, from, to, ramp) {
  const t = clamp(Math.min(s - from, to - s) / ramp)
  return t * t * (3 - 2 * t)
}
export const chute = (s) => zone(s, 115, 352, 72)
export const glacier = (s) => zone(s, 503, 698, 55)
export const glade = (s) => zone(s, 307, 548, 49) + zone(s, 711, 1030, 60)
export const width = (s) =>
  14 +
  1.4 * cos(s * 0.046) -
  6 * chute(s) +
  3.6 * glade(s) -
  3 * glacier(s) +
  3 * zone(s, 40, 129, 35) -
  4.8 * zone(s, 677, 765, 38)
export const iceCentre = (s) => 3.5 - 2 * sin(s * 0.105)
export const iceWidth = (s) => Math.min(7.7 + 1.5 * sin(s * 0.081), (s - 542) * 0.43, (665 - s) * 0.4)
export const icy = (x, s) => abs(x - centre(s) - iceCentre(s)) < iceWidth(s)
export const lips = [108, 245, 423, 515, 716, 849, 951]

const kickers = [55, 151, 257, 371, 479, 582, 681, 795, 910]
export function height(x, s, park = false) {
  const u = x - centre(s),
    side = abs(u)
  const bank = Math.max(0, side - width(s) * 0.61)
  let y = -s * 0.302 + 1.65 * sin(s * 0.043) - 1.1 * sin(s * 0.072) + 0.32 * sin(s * 0.126)
  y += 0.15 * sin(x * 0.45 + s * 0.057) + 0.08 * cos(x * 0.74 - s * 0.2) + u * 0.042 * sin(s * 0.043)
  y += 0.039 * bank * bank
  // Exposed spine, steep headwall, rolling runout and a banked ice channel.
  y += zone(s, 47, 150, 48) * (2.9 - 0.012 * u * u)
  y -= 4.4 * zone(s, 154, 354, 84)
  y += glacier(s) * (0.014 * u * u - u * 0.077)
  y += glade(s) * (0.54 * cos(u * 0.38 + s * 0.087) + 0.61 * sin(s * 0.114))
  y += zone(s, 620, 808, 77) * (4.4 - 0.007 * u * u)
  for (const lip of park ? kickers : lips) {
    const t = s - lip
    if (park && t > -15 && t < 5) {
      // A long upward transition and a steep drop to the landing.
      const rise = t < 0 ? (1 + t / 15) ** 2 : (1 - t / 5) ** 2
      y += rise * (3.45 + 0.32 * sin(lip)) * (1 - clamp((side - 5) / 4))
    } else if (!park && t > -11 && t < 6) {
      const shape = t < 0 ? (1 + t / 11) ** 2 : (1 - t / 6) ** 2
      y += shape * (1.35 + 0.28 * sin(lip)) * (1 - clamp((side - 4) / 9))
    }
  }
  return y
}

export const gateRadius = 3.6
export const gates = [55, 128, 190, 268, 331, 395, 462, 527, 590, 650, 738, 807, 883, 970].map((s, i) => ({
  s,
  x: centre(s) + (i % 2 ? -1 : 1) * (3.5 + 1.6 * sin(s)),
}))

// Short obstacles can be ollied. A spruce calls for a line around it.
export const hazards = [
  [33, 0, 'rock'],
  [77, 7, 'tree'],
  [155, -6, 'rock'],
  [204, 0, 'tree'],
  [229, -4, 'log'],
  [298, 4, 'tree'],
  [352, 8, 'log'],
  [381, 1, 'tree'],
  [475, 0, 'rock'],
  [498, -8, 'tree'],
  [558, -3, 'ice'],
  [615, 5, 'ice'],
  [680, 1, 'tree'],
  [701, 2, 'log'],
  [782, -5, 'tree'],
  [822, 1, 'log'],
  [908, 6, 'tree'],
  [932, 0, 'rock'],
  [994, -2, 'tree'],
].map(([s, x, type]) => ({
  s,
  x,
  type,
  radius: type === 'tree' ? 0.9 : type === 'log' ? 3 : 1.55,
  top: type === 'tree' ? 7 : type === 'log' ? 0.52 : 1.04,
}))

// Pocket glades. The narrow inside lines reward precision. Out wide there
// is room to bank around the entire stand or pop off its windward drift.
const stands = [
  [66, -9, 'rock'],
  [88, 5, 'rock'],
  [153, -4, 'rock'],
  [199, 3, 'rock'],
  [235, -3, 'rock'],
  [290, 4, 'rock'],
  [324, -6],
  [341, 9],
  [360, -9],
  [364, -5],
  [369, -6],
  [385, 3],
  [389, 7],
  [398, 11],
  [419, -3],
  [423, -7],
  [431, -12],
  [451, 8],
  [465, 5],
  [477, -8],
  [492, -4],
  [495, -8],
  [501, -10],
  [515, 8],
  [556, 6, 'ice'],
  [604, 4, 'ice'],
  [643, -5, 'ice'],
  [683, 6, 'rock'],
  [713, -4, 'rock'],
  [751, -6],
  [775, 7],
  [780, 4],
  [787, 9],
  [807, -5],
  [810, -9],
  [822, -11],
  [845, 5],
  [853, 9],
  [861, -10],
  [875, -4],
  [880, -7],
  [884, -10],
  [906, 3],
  [911, 7],
  [915, 11],
  [938, -4],
  [948, -7],
  [972, 6],
  [990, -9],
].map(([s, u, type = 'tree']) => ({
  s,
  x: centre(s) + u,
  type,
  radius: type === 'tree' ? 1 : 1.55,
  top: type === 'tree' ? 8.8 + 3.4 * sin(s) : 1.24,
}))
export const courses = {
  freeride: {
    height,
    launch: 18,
    gates: [],
    hazards: stands,
  },
  freestyle: { height: (x, s) => height(x, s, true), launch: 19, gates: [], hazards: [], kickers },
  race: { height, launch: 11, gates, hazards },
}
export function start(mode = 'race') {
  const course = courses[mode]
  const { launch, height } = course
  return {
    x: 0,
    s: 0,
    y: height(0, 0),
    mode,
    course,
    points: 0,
    award: null,
    lastTrick: '',
    bestTrick: null,
    landings: 0,
    nextSpin: 0,
    nextFlip: 0,
    flips: 0,
    flip: 0,
    flipDir: 0,
    spins: 0,
    grab: 0,
    grabbing: false,
    grabTime: 0,
    peak: 0,
    speed: launch,
    edge: 0,
    edgeTime: -10,
    boost: 0,
    chain: 0,
    bestChain: 0,
    move: '',
    eventTime: -10,
    hazard: 0,
    spin: 0,
    direction: 0,
    stumble: 0,
    collisions: 0,
    braking: 0,
    heading: 0, // velocity direction
    board: 0,
    yawRate: 0,
    slip: 0,
    pressure: 0,
    snow: 0,
    tuck: 0,
    lean: 0,
    turn: 0,
    vy: (height(0, dt * launch) - height(0, 0)) / dt,
    air: 0,
    impact: 0,
    time: 0,
    next: 0,
    hits: 0,
    passed: false,
    split: -1,
    finished: false,
    ice: false,
  }
}

export const score = (r) => (r.mode === 'freestyle' ? r.points : r.time + 2 * (r.next - r.hits))

function reward(r, name, gain) {
  if (r.mode === 'freestyle' && name === 'Carve') return
  if (r.finished || r.stumble > 0.2) return
  r.chain++
  r.bestChain = Math.max(r.chain, r.bestChain)
  r.speed = Math.min(r.mode === 'freestyle' ? 26 : 31, r.speed + gain + 0.22 * Math.min(6, r.chain - 1))
  r.boost = 1
  r.move = name
  r.eventTime = r.time
}

function stumble(r, name) {
  const retention = name === 'Rough landing' ? 0.86 : r.mode === 'freeride' ? 0.75 : 0.64
  r.speed = Math.max(4, r.speed * retention)
  r.award = null
  r.lastTrick = ''
  r.stumble = 1
  r.impact = 1
  r.chain = r.boost = 0
  r.move = name
  r.eventTime = r.time
}

function dodge(r) {
  const h = r.course.hazards[r.hazard]
  if (!h || r.s < h.s - (h.type === 'tree' ? 2 : 1)) return
  const dx = r.x - h.x
  const clearance = abs(dx) - h.radius
  const over = r.y - r.course.height(r.x, r.s) > h.top - 0.15
  if (clearance < 0 && !over) {
    // Deflect the board toward the nearer exit instead of stopping the run.
    r.heading = (Math.sign(dx) || 1) * 0.84
    stumble(r, 'Clipped')
    r.collisions++
  } else if (r.s < h.s) return
  else if (clearance < 0) reward(r, 'Cleared', 3)
  else if (clearance < 1.6) reward(r, 'Close call', 2.4)
  r.hazard++
}

// Use local clearance so a bump or the last few centimetres of a landing
// cannot turn a steering input into a new rotation.
export const canTrick = (r) => r.air > 0 && r.y - r.course.height(r.x, r.s) >= 0.5

// Project the current line onto the lip. Use time to the crest so that
// a faster run-in gives the player the same opportunity to extend.
function lipTiming(r) {
  const lip = (r.course.kickers ?? lips).find((s) => s >= r.s)
  if (lip == null) return 0
  const time = (lip - r.s) / (r.speed * cos(r.heading))
  const offset = abs(r.x + time * r.speed * sin(r.heading) - centre(lip))
  const radius = r.course.kickers ? 9 : 13
  return zone(time, -1, 0.38, 0.24) * clamp(radius - offset)
}

// Long holds can be released to stand up. Keep ollies available when
// the rider is lined up to clear a rock, log or block of ice.
export function canPop(r) {
  if (r.air) return false
  if (lipTiming(r) > 0) return true
  const h = r.course.hazards[r.hazard]
  if (!h || h.type === 'tree') return false
  const time = (h.s - r.s) / (r.speed * cos(r.heading))
  return time > 0 && time < 0.65 && abs(r.x + time * r.speed * sin(r.heading) - h.x) < h.radius + 0.5
}

export function trickName(r) {
  const moves = []
  if (r.spins) moves.push(String(360 * r.spins))
  if (r.flips) moves.push((r.flips > 1 ? r.flips + '× ' : '') + (r.flipDir > 0 ? 'Backflip' : 'Frontflip'))
  if (r.grabTime > 0.12) moves.push('Grab')
  return moves.join(' + ')
}

// One calculation for the pending trick and the amount banked at contact.
export const multiplier = (r) => 1 + Math.min(4, r.chain) * 0.25
export function trickScore(r) {
  const name = trickName(r)
  if (!name) return null
  const rotation = 450 * r.spins ** 2 + 600 * r.flips ** 2 + 200 * r.spins * r.flips
  const grab = r.grabTime > 0.12 ? 250 + 10 * Math.round(r.grabTime * 20) : 0
  const base = rotation + grab + 10 * Math.round(r.air * 10)
  const factor = name === r.lastTrick ? 0.5 : multiplier(r)
  return { name, base, multiplier: factor, points: Math.round(base * factor) }
}

function landed(r, brake, bank) {
  if (!r.finished) {
    if ((r.direction && r.spin < 0.91) || (r.flipDir && r.flip < 0.91) || r.grab > 0.42) {
      stumble(r, 'Rough landing')
    } else if (r.mode === 'freestyle') {
      const award = trickScore(r)
      if (award) {
        if (award.multiplier < 1) r.chain = 0
        reward(r, award.name, 1)
        r.lastTrick = award.name
        r.award = award
        r.points += award.points
        r.landings++
        if (!r.bestTrick || award.points > r.bestTrick.points) r.bestTrick = award
      } else if (r.air > 0.6) {
        r.chain = 0
        r.lastTrick = ''
      }
    } else if (r.direction || r.flipDir) reward(r, trickName(r), 4.2)
    else if (!brake && r.air > 0.63 && abs(r.turn) < 0.47 && !bank) reward(r, 'Smooth landing', 1.4)
  }
  r.grabbing = false
  r.spins = r.flips = r.grabTime = 0
  r.nextSpin = r.nextFlip = 0
}

// Board yaw and travel direction are independent. Pressure bends the
// trajectory, bounded by the lateral force the edge can support.
function carve(r, bank, brake) {
  const { height } = r.course
  const dx = height(r.x + 0.5, r.s) - height(r.x - 0.5, r.s)
  const ds = height(r.x, r.s + 0.5) - height(r.x, r.s - 0.5)
  const g = 9.81 / (1 + dx * dx + ds * ds)
  const along = -g * (ds * cos(r.heading) + dx * sin(r.heading))
  const across = g * (ds * sin(r.heading) - dx * cos(r.heading))
  // Twist meets resistance from snow against the tail. As the edge
  // digs in, more of the turn comes from bending the path under load.
  const powder = r.ice ? 0 : clamp(r.speed / 19)
  // A low tuck restricts weight transfer. Banks still redirect the board.
  const steer = r.turn * (1 - 0.56 * r.tuck)
  const target = clamp((0.81 - 0.12 * powder) * steer - bank * 1.04, -0.96, 0.96)
  // Damped torsion from the rider twisting the bindings.
  r.yawRate += dt * ((265 - 87 * powder) * (target - r.board) - (23 + powder * r.pressure * 3) * r.yawRate)
  r.board += r.yawRate * dt
  const angle = r.board - r.heading
  r.slip = r.speed * sin(angle)
  const grip = (r.ice ? 0.4 : 1) * (1 - 0.9 * r.stumble)
  const limit = (14 + Math.min(20, r.speed * 0.72)) * grip * (1 - 0.19 * powder)
  const side = limit * Math.tanh((r.slip * (6.8 - 1.65 * powder) * grip) / Math.max(0.5, limit))
  r.heading = clamp(r.heading + (dt * (side + across)) / r.speed, -1.05, 1.05)
  const load = clamp(abs(side) / 22 + 0.34 * abs(steer) + 0.48 * r.braking)
  r.pressure = approach(r.pressure, load, load > r.pressure ? 16 : 6, dt)
  // Thrown snow builds up on the rider. Hard landings shake some loose.
  const spray = r.ice ? 0 : r.speed * (0.0007 + 0.005 * r.pressure + 0.00038 * abs(r.slip))
  r.snow = clamp(r.snow + dt * (spray * (1 - r.snow) - r.snow * (0.014 + r.impact * 0.79)))
  r.lean = approach(r.lean, clamp(0.69 * steer + (0.42 * side) / 22, -1, 1), 10, dt)

  // A loaded edge can be pumped into the next turn. Skidding, deep
  // banks, drag and a transverse braking slide all dissipate energy.
  if (
    !brake &&
    r.stumble < 0.1 &&
    abs(bank) < 0.18 &&
    abs(r.board) > 0.46 &&
    abs(r.lean) > 0.49 &&
    Math.sign(r.board) !== r.edge
  ) {
    if (r.edge && r.time - r.edgeTime < 1.8 && r.time - r.edgeTime > 0.32) reward(r, 'Carve', 3.65)
    r.edgeTime = r.time
    r.edge = Math.sign(r.board)
  }
  const plough = (0.128 * abs(side * r.slip)) / r.speed + 0.39 * abs(steer) + 1.65 * abs(bank)
  const drag = (1 - 0.15 * r.tuck) * (r.ice ? 0.0032 : r.mode === 'freeride' ? 0.0034 : 0.0043) * r.speed ** 2
  const stop = r.finished ? 17 : brake ? 11 : 0
  r.speed = clamp(
    r.speed + dt * (along - drag - plough - stop),
    r.finished ? 0 : 4,
    r.mode === 'freestyle' ? 26 : 31,
  )
}

function move(r, { turn = 0, tuck = false, jump = false, spin = 0, flip = 0, brake = false, grab = false }) {
  const { height } = r.course
  const park = r.mode === 'freestyle'
  const clear = canTrick(r)
  // Crossing back below the threshold doesn't release an existing grab.
  r.grabbing = park && grab && (clear || r.grabbing)
  r.grab = approach(r.grab, r.grabbing ? 1 : 0, 15, dt)
  if (r.grabbing) r.grabTime += dt
  r.boost *= Math.exp(-3.3 * dt)
  r.stumble *= Math.exp(-4.2 * dt)
  r.braking = approach(r.braking, brake ? 1 : 0, 9, dt)
  const edge = (r.x - centre(r.s)) / width(r.s)
  r.ice = icy(r.x, r.s) && !r.air
  const bank = Math.sign(edge) * clamp((abs(edge) - 0.66) / 0.34)
  // Let the sidecut run out under its own momentum. A deliberate edge
  // change still loads the opposite edge as quickly as the initial turn.
  r.turn = approach(r.turn, turn, turn === 0 ? 3.25 : 10, dt)
  const preload = r.tuck
  r.tuck = approach(r.tuck, tuck && !brake ? 1 : 0, tuck ? 5 : 12, dt)
  // Spin and somersault are independent. Buffer one follow-up input
  // per axis in the latter half of a rotation in the trick park.
  if (clear) {
    const twist = spin || (jump ? Math.sign(r.turn) || 1 : 0)
    if (twist && (!r.direction || (park && r.spin > 0.56))) r.nextSpin = -twist
    if (flip && (!r.flipDir || (park && r.flip > 0.56))) r.nextFlip = -flip
    if (r.nextSpin && (!r.direction || r.spin === 1)) {
      r.direction = r.nextSpin
      r.nextSpin = r.spin = 0
      r.spins++
    }
    if (r.nextFlip && (!r.flipDir || r.flip === 1)) {
      r.flipDir = r.nextFlip
      r.nextFlip = r.flip = 0
      r.flips++
    }
  }
  if (r.direction) {
    r.spin = clamp(r.spin + dt / (r.air ? (park ? 0.88 : 0.78) : 0.21))
    if (!r.air && r.spin === 1) r.spin = r.direction = 0
  }
  if (r.flipDir) {
    r.flip = clamp(r.flip + dt / (r.air ? (park ? 0.97 : 0.84) : 0.23))
    if (!r.air && r.flip === 1) r.flip = r.flipDir = 0
  }
  if (!r.air) {
    carve(r, bank, brake)
    if (jump) {
      // Already on a rising face, the legs add to the ramp impulse.
      // Limit the combined launch speed to keep the landing in reach.
      const hop = r.vy + 4.93 + 1.65 * preload
      const launch = clamp(hop, r.speed * 0.21 + preload * 4.1, 9.6)
      r.vy = mix(Math.min(6.4, hop), launch, park ? lipTiming(r) : 0)
      r.air = dt
    }
  }
  const prev = r.s,
    prevX = r.x
  r.s = Math.min(r.finished ? Infinity : finish, r.s + r.speed * cos(r.heading) * dt)
  const mid = centre(r.s),
    bound = width(r.s)
  const travel = r.x + r.speed * sin(r.heading) * dt
  r.x = clamp(travel, mid - bound, mid + bound)
  const contact = r.x !== travel
  if (contact) {
    // Project velocity onto the actual moving edge of the run. Retain
    // tangential speed and return a small part of the normal impulse.
    const side = Math.sign(travel - mid)
    const tangent = Math.atan((mid - centre(prev) + side * (bound - width(prev))) / (r.s - prev || dt))
    const angle = r.heading - tangent
    r.speed *= Math.max(0.9, cos(angle))
    r.heading = tangent - side * (0.09 + 0.24 * abs(sin(angle)))
    r.impact = Math.max(r.impact, 0.3 * abs(sin(angle)))
  }
  const ground = height(r.x, r.s),
    down = (ground - r.y) / dt
  r.impact *= Math.exp(-7 * dt)
  // Carry the velocity of the takeoff face over crests. Ignore tiny chatter.
  let takeoff = !r.air && !contact && r.vy - down > 1.65
  if (takeoff) {
    if (park && r.course.kickers.some((s) => abs(r.s - s) < 0.4))
      r.vy = clamp(r.vy, Math.min(4.35, r.speed * 0.218), 5.2)
    // Let the legs fold over the lip. Measure lift relative to the runout
    // so a downhill crest can be absorbed even when vy is already negative.
    if (r.tuck > 0) {
      const ahead = height(r.x + 8 * sin(r.heading), r.s + 8 * cos(r.heading))
      const lift = r.vy - ((ahead - ground) / 8) * r.speed
      r.vy -= r.tuck * clamp(0.62 * lift, 0, 7)
      takeoff = r.vy - down > 1.65
    }
  }
  if (r.air || takeoff) {
    r.air += dt
    r.board = approach(r.board, r.heading + 0.38 * r.turn, 5, dt)
    r.yawRate = r.pressure = r.slip = 0
    r.lean = approach(r.lean, r.turn * 0.5, 6, dt)
    r.vy -= 15.8 * dt
    r.y += r.vy * dt
    if (r.y <= ground) {
      r.impact = clamp(r.air * 1.1) * (1 - 0.55 * r.tuck)
      landed(r, brake, bank)
      r.air = 0
      r.vy = (ground - height(prevX, prev)) / dt
    }
  } else r.vy = down
  if (!r.air) r.y = ground
}

// Keep moving after the line without advancing the race clock.
export function coast(r) {
  if (r.finished && (r.speed || r.air || r.direction || r.flipDir)) move(r, { brake: true })
}

export function advance(r, input) {
  if (r.finished) return
  move(r, input)
  r.time += dt
  dodge(r)
  const g = r.course.gates[r.next]
  if (g && r.s >= g.s) {
    r.next++
    r.passed = abs(r.x - g.x) <= gateRadius
    if (r.passed) {
      r.hits++
      reward(r, 'Gate', 2)
    } else r.chain = 0
    r.split = r.time
  }
  r.peak = Math.max(r.peak, r.speed)
  r.finished = r.s === finish
}

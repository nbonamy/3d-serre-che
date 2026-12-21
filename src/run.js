import { slopes, dt, clamp, mix, approach, zone, gateRadius } from './courses.js'
export * from './courses.js'

const { sin, cos, abs } = Math

export function start(mode = 'race', slope = 'ambre', ride = 'board') {
  const course = typeof slope === 'string' ? slopes[slope].modes[mode] : slope
  const { launch, height } = course
  return {
    x: 0,
    s: 0,
    y: height(0, 0),
    mode,
    ride,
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
    trackTravel: 0,
    edge: 0,
    edgeTime: -10,
    boost: 0,
    chain: 0,
    bestChain: 0,
    move: '',
    eventTime: -10,
    hazard: 0,
    backwards: false,
    spin: 0,
    spinTarget: 0,
    settle: 0,
    direction: 0,
    stumble: 0,
    collisions: 0,
    blocked: 0,
    braking: 0,
    drift: 0,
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
  r.speed = Math.min(r.course.limit, r.speed + gain + 0.22 * Math.min(6, r.chain - 1))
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
  const clearance = abs(dx) - h.radius - (r.ride === 'sled' ? 0.4 : 0)
  const over = r.y - r.course.height(r.x, r.s) > h.top - 0.15
  if (clearance < 0 && !over) {
    stumble(r, 'Clipped')
    r.collisions++
  } else if (r.s < h.s) return
  else if (clearance < 0) reward(r, 'Cleared', 3)
  else if (clearance < 1.6) reward(r, 'Close call', 2.4)
  r.hazard++
}

const gravity = 15.8

// Check against the runout, including the drop of the hillside. A fast
// descent can be well above the minimum height just before touchdown.
function aboveSnow(r, seconds) {
  return r.y + seconds * (r.vy - 0.5 * gravity * (seconds + dt)) > groundAhead(r, r.speed * seconds)
}

function groundAhead(r, distance) {
  if (r.course.world) {
    const { e, n, bearing } = r.course.world(r.x, r.s)
    const angle = bearing + r.heading
    return r.course.ground(e + distance * sin(angle), n + distance * cos(angle))
  }
  return r.course.height(r.x + distance * sin(r.heading), r.s + distance * cos(r.heading))
}

export const canTrick = (r) => r.air > 0 && r.y - r.course.height(r.x, r.s) >= 1.75 && aboveSnow(r, 0.32)

// Project the current line onto the lip. Use time to the crest so that
// a faster run-in gives the player the same opportunity to extend.
function lipTiming(r, kickerOnly = false) {
  const speed = r.speed * cos(r.heading)
  if (speed <= 0) return 0
  // Project along the chosen line. A nearer roller or a jump on a
  // different line must not mask a park takeoff.
  const frame = r.course.world?.(r.x, r.s)
  let timing = 0
  for (const j of r.course.jumps) {
    if (j.s < r.s || (kickerOnly && j.roller)) continue
    if (j.s - r.s > r.speed * 0.8) break
    let time = (j.s - r.s) / speed
    let offset = r.x + time * r.speed * sin(r.heading) - j.x
    if (frame && !j.roller) {
      const along = (j.e - frame.e) * j.sin + (j.n - frame.n) * j.cos
      const angle = frame.bearing + r.heading - r.course.yaw(j.s)
      if (cos(angle) <= 0) continue
      time = along / (r.speed * cos(angle))
      offset = (frame.e - j.e) * j.cos - (frame.n - j.n) * j.sin + time * r.speed * sin(angle)
    }
    timing = Math.max(timing, zone(time, -1, 0.38, 0.24) * clamp(j.radius - abs(offset)))
  }
  return timing
}

// Long holds can be released to stand up. Keep ollies available when
// the rider is lined up to clear a rock, log or block of ice.
export function canPop(r) {
  if (r.air || r.speed <= 0) return false
  if (lipTiming(r) > 0) return true
  const h = r.course.hazards[r.hazard]
  if (!h || h.top >= 5) return false
  const time = (h.s - r.s) / (r.speed * cos(r.heading))
  return time > 0 && time < 0.65 && abs(r.x + time * r.speed * sin(r.heading) - h.x) < h.radius + 0.5
}

export function trickName(r) {
  const moves = []
  if (r.spins) moves.push(String(360 * r.spins))
  if (r.flips) moves.push((r.flips > 1 ? r.flips + '× ' : '') + (r.flipDir > 0 ? 'Backflip' : 'Frontflip'))
  if (r.grabTime > 0.12)
    moves.push(r.ride === 'sled' ? 'No-hander' : r.ride === 'skis' ? 'Mute grab' : 'Grab')
  return (r.backwards && moves.length ? 'Switch ' : '') + moves.join(' + ')
}

// One calculation for the pending trick and the amount banked at contact.
export const multiplier = (r) => 1 + Math.min(4, r.chain) * 0.25
export function trickScore(r) {
  const name = trickName(r)
  if (!name) return null
  const rotation = Math.round(450 * r.spins ** 2) + 600 * r.flips ** 2 + 200 * r.spins * r.flips
  const grab = r.grabTime > 0.12 ? 250 + 10 * Math.round(r.grabTime * 20) : 0
  const base = rotation + grab + 10 * Math.round(r.air * 10)
  const factor = name === r.lastTrick ? 0.5 : multiplier(r)
  return { name, base, multiplier: factor, points: Math.round(base * factor) }
}

// Orientation is independent of the velocity heading. The sign of a completed
// half turn no longer matters once the next part of a combo begins.
const tau = 2 * Math.PI
function spinAngle(r) {
  const phase = r.spin / r.spinTarget
  return r.direction * tau * r.spinTarget * (phase - 0.052 * sin(tau * phase))
}

export function ridingYaw(r) {
  const stance = r.backwards ? Math.PI : 0
  return stance + r.settle + (r.direction ? tau * (r.spins - r.spinTarget) + spinAngle(r) : 0)
}

function landed(r, brake, bank) {
  // Judge contact against the closest 180, including a half-finished 360.
  // Keep the remaining angle for a short slide into alignment on the snow.
  const turns = Math.round(2 * r.spin) / 2
  const sideways = r.direction && (!turns || abs(r.spin - turns) > 0.09)
  if (r.direction) {
    r.settle += spinAngle(r) - r.direction * turns * tau
    r.spins += turns - r.spinTarget
  }
  if (!r.finished) {
    if (sideways || (r.flipDir && r.flip < 0.91) || r.grab > 0.42) {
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
  if (r.spins % 1) {
    r.backwards = !r.backwards
    if (r.ride === 'sled') r.tuck = 0
  }
  r.spin = r.spinTarget = r.direction = 0
  r.grabbing = false
  r.spins = r.flips = r.grabTime = 0
  r.nextSpin = r.nextFlip = 0
}

// Board yaw and travel direction are independent. Pressure bends the
// trajectory, bounded by the lateral force the edge can support.
function carve(r, bank, brake, scale) {
  const { height } = r.course
  const dx = height(r.x + 0.5, r.s) - height(r.x - 0.5, r.s)
  const ds = (height(r.x, r.s + 0.5) - height(r.x, r.s - 0.5)) / scale
  const g = 9.81 / (1 + dx * dx + ds * ds)
  const along = -g * (ds * cos(r.heading) + dx * sin(r.heading))
  // The piste is a moving coordinate frame, never a steering target.
  // Twist the equipment relative to the rider's velocity. Unweighting
  // releases the twist without erasing the turn we've already made.
  const powder = r.ice ? 0 : clamp(r.speed / 19)
  const depth = r.course.depth(r.x, r.s)
  const skis = r.ride === 'skis',
    sled = r.ride === 'sled'
  const steer = r.turn * (1 - (sled ? 0.31 : 0.56) * r.tuck) * (1 - 0.17 * depth)
  const pivot = (skis ? 0.39 : sled ? 0.32 : 0.37) - 0.058 * powder + r.drift * (sled ? 0.48 : 0.6)
  const stiffness = (skis ? 21 : sled ? 13 : 17) - 3 * powder + 8 * r.drift
  const angle = approach(r.board - r.heading, pivot * steer, stiffness, dt)
  r.slip = r.speed * sin(angle)
  const grip = (r.ice ? 0.4 : 1) * (1 - 0.9 * r.stumble)
  const limit =
    (skis ? 1.23 : sled ? 0.78 : 1) *
    (14 + Math.min(20, r.speed * 0.72)) *
    grip *
    (1 - 0.19 * powder + 0.32 * r.drift)
  const side =
    limit *
    Math.tanh(
      (r.slip * (skis ? 1.22 : sled ? 0.88 : 1) * (6.8 - 1.65 * powder) * grip) / Math.max(0.5, limit),
    )
  // At walking speed the rider can step the tail around, including
  // when stopped against a bank. Limit input, never a change of map bearing.
  const pivotRate = (skis ? 2.45 : sled ? 1.9 : 2.2) * r.turn
  const rate = mix(pivotRate, side / Math.max(4, r.speed), clamp((r.speed - 4) / 5))
  r.heading += clamp(rate * dt, Math.min(0, -1.38 - r.heading), Math.max(0, 1.38 - r.heading))
  r.yawRate = (r.heading + angle - r.board) / dt
  r.board = r.heading + angle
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
    abs(steer) > 0.66 &&
    abs(r.lean) > 0.49 &&
    Math.sign(steer) !== r.edge
  ) {
    if (r.drift < 0.08 && r.edge && r.time - r.edgeTime < 1.8 && r.time - r.edgeTime > 0.32)
      reward(r, 'Carve', 3.65)
    r.edgeTime = r.time
    r.edge = Math.sign(steer)
  }
  // Crossing a deep shoulder costs speed. Aim back into the turn early
  // to ride out cleanly instead of letting the course boundary steer.
  const scrub = bank ** 2 * Math.max(0, r.speed - 11) * 0.5
  const skid = r.drift * abs(r.slip) * (r.ice ? 0.13 : 0.38)
  const plough =
    skid + scrub + (0.128 * abs(side * r.slip)) / Math.max(r.speed, 1) + 0.39 * abs(steer) + 1.65 * abs(bank)
  const drag = (1 - 0.15 * r.tuck) * (r.ice ? 0.0032 : r.course.drag + 0.0016 * depth) * r.speed ** 2
  const stop = r.finished ? 17 : brake ? 11 : 0
  // Track thrust falls as the engine reaches top speed. Brake cuts
  // drive immediately, even before the rider lifts off the throttle.
  const ceiling = r.course.limit + (sled ? 4 : 0)
  const motor =
    sled && !r.backwards && !brake && !r.finished
      ? r.tuck * 8.4 * clamp((ceiling - r.speed) / 12) * (r.ice ? 0.62 : 1) * (1 - r.stumble)
      : 0
  r.speed = clamp(r.speed + dt * (along + motor - drag - plough - stop), r.finished ? 0 : 4, ceiling)
}

function move(r, input) {
  const { turn = 0, tuck, jump, spin, flip, brake, grab = false, heldSpin, heldFlip } = input
  const { height, width, centre, finish, icy } = r.course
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
  // Crossing the groomed edge adds powder drag.
  const bank = Math.sign(edge) * clamp((abs(edge) - 0.66) / 0.34)
  // Let the sidecut run out under its own momentum. A deliberate edge
  // change still loads the opposite edge as quickly as the initial turn.
  r.turn = approach(r.turn, clamp(turn, -1, 1), r.ride === 'skis' ? 16 : 12, dt)
  const sliding = input.drift && turn && !brake && !r.air && !jump
  r.drift = approach(r.drift, sliding ? 1 : 0, sliding ? 15 : 9, dt)
  const preload = r.tuck
  const load = tuck && !(r.ride === 'sled' && r.backwards)
  // Pull the knees up quickly for landing. Keep the slower buildup on snow.
  const tuckRate = r.air && r.ride !== 'sled' ? 11 : 5
  r.tuck = approach(r.tuck, load && !brake ? 1 : 0, load ? tuckRate : 12, dt)
  const inertia = r.ride === 'sled' ? 1.26 : 1
  const spinTime = inertia * (park ? 0.88 : 0.78)
  const flipTime = inertia * (park ? 0.97 : 0.84)
  // Spin and somersault are independent. Buffer one follow-up input
  // per axis in the latter half of a rotation in the trick park.
  if (clear) {
    // Carry a held key into one rotation only when there's room to land it.
    // Fresh taps still allow deliberate late tricks and freestyle combos.
    let twist = spin || (jump ? Math.sign(r.turn) || 1 : 0)
    let pitch = flip
    if (!twist && heldSpin && !r.spins && aboveSnow(r, spinTime)) twist = heldSpin
    if (!pitch && heldFlip && !r.flips && aboveSnow(r, flipTime)) pitch = heldFlip
    // A held steering key may already have started a full turn. Let the
    // half-turn control stop it at 180 without jumping to a new pose.
    if (abs(twist) === 0.5 && r.spinTarget === 1 && r.spin <= 0.5) {
      const angle = spinAngle(r)
      r.spinTarget = 0.5
      r.spins -= 0.5
      r.settle += angle - spinAngle(r)
    } else if (twist && (!r.direction || (park && r.spin > 0.56 * r.spinTarget))) r.nextSpin = -twist
    if (pitch && (!r.flipDir || (park && r.flip > 0.56))) r.nextFlip = -pitch
    if (r.nextSpin && (!r.direction || r.spin === r.spinTarget)) {
      r.direction = Math.sign(r.nextSpin)
      r.spinTarget = abs(r.nextSpin)
      r.nextSpin = r.spin = 0
      r.spins += r.spinTarget
    }
    if (r.nextFlip && (!r.flipDir || r.flip === 1)) {
      r.flipDir = r.nextFlip
      r.nextFlip = r.flip = 0
      r.flips++
    }
  }
  r.settle = approach(r.settle, 0, 15, dt)
  if (r.direction) r.spin = Math.min(r.spinTarget, r.spin + dt / spinTime)
  if (r.flipDir) {
    r.flip = clamp(r.flip + dt / (r.air ? flipTime : 0.23))
    if (!r.air && r.flip === 1) r.flip = r.flipDir = 0
  }
  const frame = r.course.world?.(r.x, r.s)
  const scale = frame?.scale ?? 1
  const before = r.speed
  if (!r.air) {
    carve(r, bank, brake, scale)
    if (jump && before > 0) {
      // Already on a rising face, the legs add to the ramp impulse.
      // Limit the combined launch speed to keep the landing in reach.
      const hop = r.vy + (r.ride === 'sled' ? 3.35 : 4.93) + 1.65 * preload
      const launch = clamp(hop, r.speed * 0.21 + preload * 4.1, 9.6)
      r.vy = mix(Math.min(6.4, hop), launch, park ? lipTiming(r, true) : 0)
      r.air = dt
    }
  }
  const prev = r.s,
    prevX = r.x
  // Only the fraction of this step before the line contributes to
  // displacement. Dividing the clipped drop by a full tick would produce
  // a false takeoff on the first frame of the braking run.
  const ds = (r.speed * Math.max(0, cos(r.heading)) * dt) / scale
  const crossing = !r.finished && prev + ds >= finish
  const step = crossing && finish > prev ? (dt * (finish - prev)) / ds : dt
  r.s = crossing ? finish : prev + ds
  const mid = centre(r.s)
  const bend = frame ? r.course.yaw(r.s) - frame.bearing : 0
  const travel = r.x + r.speed * sin(r.heading - 0.5 * bend) * step
  const bound = width(r.s, Math.sign(travel - mid))
  r.x = clamp(travel, mid - bound, mid + bound)
  const contact = r.x !== travel
  if (contact && !r.air && !r.finished) {
    // Deep snow stops a rider pushing out of bounds. Never reflect the
    // board or rotate it onto the tangent. Let the player turn out.
    const side = Math.sign(travel - mid)
    const hit = clamp(abs(travel - r.x) / (r.speed * dt || 1))
    r.speed = Math.max(0, Math.min(before, r.speed) - dt * (13 + r.speed * (1.7 + 7 * hit)))
    if (before) r.impact = Math.max(r.impact, 0.55 * hit)
    r.blocked = side
    if (!before) {
      r.x = prevX
      r.s = prev
    }
  } else r.blocked = 0
  if (frame && r.s !== prev) {
    r.heading -= bend
    r.board -= bend
  }
  if (r.ride === 'sled') r.trackTravel += (r.backwards ? -1 : 1) * r.speed * step
  const ground = height(r.x, r.s),
    down = (ground - r.y) / step
  r.impact *= Math.exp(-7 * dt)
  // Carry the velocity of the takeoff face over crests. Ignore tiny chatter.
  let takeoff = !r.air && !contact && before > 0 && r.vy - down > 1.65
  if (takeoff) {
    if (park && r.course.jumps.some((j) => !j.roller && abs(r.s - j.s) < 0.4 && abs(r.x - j.x) < j.radius))
      r.vy = clamp(r.vy, Math.min(4.35, r.speed * 0.218), 5.2)
    // Let the legs fold over the lip. Measure lift relative to the runout
    // so a downhill crest can be absorbed even when vy is already negative.
    if (r.tuck > 0) {
      const ahead = groundAhead(r, 8)
      const lift = r.vy - ((ahead - ground) / 8) * r.speed
      r.vy -= r.tuck * clamp(0.62 * lift, 0, 7)
      takeoff = r.vy - down > 1.65
    }
  }
  if (r.air || takeoff) {
    r.air += step
    r.board = approach(r.board, r.heading, 8, dt)
    r.yawRate = r.pressure = r.slip = 0
    r.lean = approach(r.lean, r.turn * 0.5, 6, dt)
    r.vy -= gravity * step
    r.y += r.vy * step
    if (r.y <= ground) {
      r.impact = clamp(r.air * 1.1) * (1 - 0.55 * r.tuck)
      landed(r, brake, bank)
      r.air = 0
      r.vy = (ground - height(prevX, prev)) / step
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
  r.finished = r.s === r.course.finish
}

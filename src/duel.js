import { advance, coast, dt, gatePenalty, start } from './run.js'
import { resultFor } from './arcade.js'
import { destinations } from './tour/index.js'

export function validSetup(s) {
  return (
    !!s &&
    typeof s.slope === 'string' &&
    Object.hasOwn(destinations, s.slope) &&
    ['board', 'skis', 'sled'].includes(s.ride) &&
    (destinations[s.slope].departure ? s.run === 'explore' : ['freeride', 'race', 'freestyle'].includes(s.run)) &&
    ['sunny', 'fog', 'snow'].includes(s.weather) &&
    typeof s.night === 'boolean'
  )
}

export const latePointsPerSecond = 100

// Each run clock freezes at the line. Their difference excludes pauses,
// countdowns and network delay, and leaves earned trick points intact.
function freestyleScore(r, rival) {
  if (!rival.finished || r.time <= rival.time) return r.points
  const lateMs = Math.round((r.time - rival.time) * 1000)
  return r.points - Math.round((lateMs * latePointsPerSecond) / 1000)
}

function freestyleStandings(me, other) {
  const you = freestyleScore(me, other)
  const rival = freestyleScore(other, me)
  return { you, rival, gap: you - rival }
}

export function winner(me, other) {
  if (!me.finished || !other.finished) return null
  const lead = me.mode === 'freestyle' ? freestyleStandings(me, other).gap : resultFor(other) - resultFor(me)
  return lead === 0 ? 'Tie' : lead > 0 ? 'You win' : 'Rival wins'
}

// One integer for every physics tick. Eight bits of analog steering,
// two per rotation axis and six buttons. The high byte holds a one-based
// lift number and two one-shot actions in Explore. A map move uses
// its own range since it replaces all other controls for that tick.
const travelKey = 2 ** 26
function pack({ turn = 0, spin = 0, flip = 0, brake, jump, tuck, drift, grab, switchStance, lift, recover, dine, teleport }) {
  if (teleport) return travelKey + teleport
  return (
    (127 + Math.round(127 * turn)) |
    ((1 + spin) << 8) |
    ((1 + flip) << 10) |
    (brake << 12) |
    (jump << 13) |
    (tuck << 14) |
    (drift << 15) |
    (grab << 16) |
    (switchStance << 17) |
    (lift << 18) |
    (recover << 24) |
    (dine << 25)
  )
}
function validKey(n, course) {
  if (!Number.isInteger(n) || n < 0) return false
  if (n >= travelKey) return !!course.network && !!course.travel.destination(n - travelKey)
  return (
    (course.network || n < 2 ** 18) &&
    ((n >> 18) & 63) <= (course.network?.lifts.size ?? 0) &&
    (n & 255) < 255 &&
    ((n >> 8) & 3) < 3 &&
    ((n >> 10) & 3) < 3
  )
}
function unpack(n) {
  if (n >= travelKey) return { teleport: n - travelKey }
  return {
    turn: ((n & 255) - 127) / 127,
    spin: ((n >> 8) & 3) - 1,
    flip: ((n >> 10) & 3) - 1,
    brake: !!(n & 4096),
    jump: !!(n & 8192),
    tuck: !!(n & 16384),
    drift: !!(n & 32768),
    grab: !!(n & 65536),
    switchStance: !!(n & 131072),
    lift: (n >> 18) & 63,
    recover: !!(n & (1 << 24)),
    dine: !!(n & (1 << 25)),
  }
}

function lane(r, left) {
  const side = (left ? -1 : 1) * (r.ride === 'sled' ? 1.17 : 0.94)
  if (r.course.network) {
    r.lane = side
    r.course.place(r)
    return r
  }
  r.x = side
  r.y = r.course.height(r.x, 0)
  r.vy = (r.course.height(r.x, dt * r.speed) - r.y) / dt
  return r
}

function simulate(r, key) {
  if (r.finished) coast(r)
  else advance(r, unpack(key))
}

// Course functions and text chosen in the lobby never travel in a pose.
function pose({ course, mode, ride, ...data }) {
  return data
}
const schema = pose(start('freeride', { height: () => 0, launch: 0 }))
const fields = Object.keys(schema)
const openFields = ['leg','travelled','line','label','exit','exitAt','dining']
function validLine(data, { edges, departure }) {
  return Math.abs(data.s) <= 20000 && !data.finished &&
    Number.isSafeInteger(data.leg) && data.leg >= 0 &&
    Number.isFinite(data.travelled) && data.travelled >= 0 &&
    typeof data.dining === 'boolean' &&
    (data.line === '' || edges.has(data.line)) &&
    (data.label === '' || !!edges.get(data.label)?.sign) &&
    Number.isInteger(data.exitAt) && data.exitAt >= 0 && data.exitAt < departure(data.exit)?.length
}
// Fill in fields absent from older hosts' checkpoints.
function compatiblePose(data) {
  if (!data) return data
  return {
    glide: 0,
    pendingBoost: 0,
    pendingGates: 0,
    splitPenalty: 0,
    pivot: 0,
    atRisk: 0,
    loss: null,
    spinStops: [],
    flipStops: [],
    grabHold: data.grabbing ? data.grabTime : 0,
    grabCount: data.grabTime > 0 ? 1 : 0,
    exitAt: 0,
    ...data,
  }
}
function validPose(data, course) {
  if (
    !data ||
    (course.network ? !validLine(data, course.network) : data.s < 0) ||
    data.s > course.finish + 500 ||
    Math.abs(data.x) > 20000 ||
    data.glide < 0 ||
    data.glide > 1 ||
    data.pivot < 0 ||
    data.pivot > 1 ||
    data.next < 0 ||
    data.next > course.gates.length ||
    !Number.isInteger(data.next) ||
    !Number.isInteger(data.hits) ||
    data.hits < 0 ||
    !Number.isInteger(data.pendingGates) ||
    data.pendingGates < 0 ||
    data.hits + data.pendingGates > data.next
  )
    return false
  return fields.every((k) => {
    const v = data[k]
    if (k === 'spinStops' || k === 'flipStops') {
      const units = k === 'spinStops' ? 2 : 1
      return (
        Array.isArray(v) &&
        v.length <= 32 &&
        v.every((n) => Number.isFinite(n) && Math.abs(n) <= 32 && Number.isInteger(n * units))
      )
    }
    if (schema[k] === null)
      return (
        v === null ||
        (typeof v?.name === 'string' && Number.isFinite(v.points) && Number.isFinite(v.multiplier))
      )
    if (typeof schema[k] === 'number') return Number.isFinite(v) && Math.abs(v) < 1e9
    return typeof v === typeof schema[k]
  })
}
function restore(r, data) {
  for (const k of fields) r[k] = data[k]
  if (r.course.network) for (const k of openFields) r[k] = data[k]
}

// Record when each rider first crossed each metre. Interpolating between
// confirmed positions keeps packet delay out of the split, including on
// the guest where the host only sends about 20 positions per second.
class Splits {
  times = [0]
  distance = 0
  time = 0
  at(r, mark) {
    const s = Math.min(r.s, r.course.finish)
    if (s < this.distance) this.times.length = Math.floor(s) + 1
    for (let m = this.times.length; m <= s; m++) {
      this.times[m] = this.time + ((m - this.distance) / (s - this.distance)) * (r.time - this.time)
    }
    this.distance = s
    this.time = r.time
    // Count time spent stuck, even if the trailing rider hasn't moved.
    if (s === mark) return r.time
    const m = Math.floor(mark)
    const end = Math.min(m + 1, s)
    const next = this.times[m + 1] ?? r.time
    return this.times[m] + ((mark - m) / (end - m)) * (next - this.times[m])
  }
}

// Riders do not collide. The host can run the guest a few ticks behind,
// using the exact inputs sampled on their device, never their score or position.
export class Heat {
  tick = 0
  peerTick = 0
  ack = 0
  pending = []
  key = pack({})
  peerKey = pack({})
  constructor(host, rider) {
    this.host = host
    // Both lanes use the shortcut. Keep the loop only for its closure
    // sign and safety net, leaving the solo course available for replay.
    const { course } = rider
    if (course.fork) rider.course = { ...course, closedLoop: course.fork, fork: null }
    this.me = lane(rider, host)
    this.other = lane(start(rider.mode, rider.course, rider.ride), !host)
    this.mine = new Splits()
    this.theirs = new Splits()
  }
  // Positive means you're ahead. Compare at the last shared position,
  // then include the penalties already on each rider's clock.
  standings() {
    const { me, other } = this
    if (me.course.network) {
      return { you: me.travelled, rival: other.travelled, gap: Math.hypot(me.x-other.x, me.s-other.s) }
    }
    if (me.mode === 'freestyle') return freestyleStandings(me, other)
    const mark = Math.min(me.s, other.s, me.course.finish)
    // Subtract the displayed times so rounding cannot change the margin.
    // At the finish use the same millisecond precision as the official result.
    const done = me.finished && other.finished
    const scale = done ? 1000 : 100
    const split = (r, times) =>
      done ? resultFor(r) : Math.round((times.at(r, mark) + gatePenalty(r)) * scale)
    const you = split(me, this.mine)
    const rival = split(other, this.theirs)
    return { you: you / scale, rival: rival / scale, gap: (rival - you) / scale, mark }
  }
  step(target, read, after) {
    const until = Math.min(target, this.tick + 120)
    while (this.tick < until) {
      this.key = pack(this.me.finished ? {} : read())
      if (!this.host) this.pending.push(this.key)
      simulate(this.me, this.key)
      this.tick++
      after?.()
    }
  }
  inputs() {
    return { from: this.ack, keys: this.pending.slice(0, 240) }
  }
  accept({ from, keys }) {
    if (
      !this.host ||
      !Number.isSafeInteger(from) ||
      from < 0 ||
      from > this.peerTick ||
      !Array.isArray(keys) ||
      keys.length > 240 ||
      !keys.every(n => validKey(n, this.me.course))
    )
      return
    const end = Math.min(this.tick, from + keys.length)
    while (this.peerTick < end) {
      this.peerKey = keys[this.peerTick++ - from]
      simulate(this.other, this.peerKey)
    }
  }
  snapshot(checkpoint) {
    return {
      tick: this.tick,
      key: this.key,
      leader: pose(this.me),
      ack: this.peerTick,
      guest: checkpoint ? pose(this.other) : undefined,
    }
  }
  sync({ tick, key, leader, ack, guest }) {
    leader = compatiblePose(leader)
    guest = compatiblePose(guest)
    if (
      this.host ||
      !Number.isSafeInteger(tick) ||
      tick < this.peerTick ||
      !validKey(key, this.me.course) ||
      !Number.isSafeInteger(ack) ||
      ack < this.ack ||
      ack > this.tick ||
      ack > tick ||
      !validPose(leader, this.me.course) ||
      (guest !== undefined && !validPose(guest, this.me.course))
    )
      return false
    restore(this.other, leader)
    this.peerKey = key
    this.peerTick = tick
    this.pending.splice(0, ack - this.ack)
    this.ack = ack
    if (guest) {
      restore(this.me, guest)
      // Reapply only inputs still in flight after a host checkpoint.
      for (const n of this.pending) simulate(this.me, n)
    }
    return true
  }
  opponent() {
    // Only repeat the held inputs. A lift or lunch tap lasts one tick.
    const preview = { ...this.other }
    const held = this.peerKey >= travelKey ? pack({}) : this.peerKey & ((1 << 17) - 1) & ~8192
    for (let i = 0; i < Math.min(this.tick - this.peerTick, 30); i++) simulate(preview, held)
    return preview
  }
}

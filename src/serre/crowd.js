import { powder, track } from '@nbonamy/3d-engine-snow/spray.js'
import { clamp } from '../courses.js'
import { traffic } from './traffic.js'
import { guests } from './adventure/passport.js'
import { hikers } from './hikers.js'
import { visitor } from './visitors.js'

const { sin, cos, abs, hypot, min, max } = Math
export const crowdTracks = 4
const outfits = Array.from({ length: 20 }, (_, i) => ({
  ride: i >= 10 && i < 16 ? 'board' : 'skis',
  lesson: i === 16 ? 'instructor' : i > 16 ? 'pupil' : null,
}))

// Look slightly ahead when passing. Keep the chosen side until clear, and
// limit how fast the visitor moves across their normal line. No player forces.
function pass(r, others, previous, dt) {
  if (!r.speed) return
  const dx = sin(r.heading), ds = cos(r.heading)
  let target = 0
  r.sides = new Map()
  for (const [i, other] of others.entries()) {
    const x = r.x - other.x, s = r.s - other.s
    if (abs(x) > 20 || abs(s) > 20) continue
    const ahead = x * dx + s * ds, aside = x * ds - s * dx
    const key = other.id ?? i
    const gap = other.id ? 1.95 : 3.65
    const velocity = r.speed - other.speed * cos(r.heading - other.heading)
    const future = clamp(-ahead * velocity / (velocity ** 2 + 1), 0, 0.62)
    const crossing = aside + other.speed * sin(r.heading - other.heading) * future
    const side = previous?.sides?.get(key) ?? (crossing > 0 ? 1 : -1)
    if (abs(ahead) > 17 || abs(aside) > 8) continue
    r.sides.set(key, side)
    const reach = clamp((12 - abs(ahead + future * velocity)) / 9)
    const room = min(abs(aside), abs(crossing))
    const offset = side * max(0, gap - room) * reach * reach * (3 - 2 * reach)
    if (abs(offset) > abs(target)) target = offset
  }
  const lastX = previous?.ox ?? 0, lastS = previous?.os ?? 0
  const mx = target * ds - lastX, ms = -target * dx - lastS
  const fraction = previous ? min(1 - Math.exp(-10 * dt), 6 * dt / max(hypot(mx, ms), 0.001)) : 1
  r.ox = lastX + mx * fraction
  r.os = lastS + ms * fraction
  r.x += r.ox
  r.s += r.os
}

// Keep the same articulated model and colours until a rider leaves the view.
// Matching bibs have their own slots so a class can enter as a group.
export function cast(course, seed) {
  const local = traffic(course, seed)
  const trail = course.footpath
  let prior = new Map(), last = -1, leg, nextGuest = 0, arrived = 0
  return (player, other, basic, lookout, time, sceneryTime = time) => {
    const { x, s, heading } = player
    const east = sin(heading), north = cos(heading)
    const nearby = local(x, s, time)
    const dt = time - last
    // Both chair arrivals should reveal walkers, even hours into a ski day.
    if (leg !== player.leg || dt < 0) arrived = sceneryTime
    if (trail) hikers(trail, player, sceneryTime - arrived, nearby)
    const reset = dt < 0 || dt > 0.5 || leg !== player.leg
    if (reset) {
      prior.clear()
      nextGuest = time
    }
    last = time
    leg = player.leg
    const others = other ? [player, other] : [player]
    let guestSlot
    for (const r of nearby.slice().sort((a, b) => a.speed - b.speed)) {
      const previous = prior.get(r.id)
      // Some side pistes begin midway down a visible run. Skip a new
      // arrival at that junction if it would appear right in front of us.
      if (previous?.skip || (!reset && !previous && r.travelled < 6 && r.distance < 48 &&
        (r.x - x) * east + (r.s - s) * north > 1)) {
        r.skip = true
        continue
      }
      // The chase camera culls riders behind us. Keep the costume while
      // its owner is still nearby, in case we turn or take a selfie.
      if (previous?.guest) {
        r.guest = previous.guest
        guestSlot = r.slot = previous.slot
      }
      pass(r, others, previous, dt)
      others.push(r)
    }
    const people = []
    const used = new Set()
    if (guestSlot != null) used.add(guestSlot)
    for (const r of nearby) {
      if (r.skip) continue
      const dx = r.x - x, ds = r.s - s
      const ahead = east * dx + north * ds, aside = north * dx - east * ds
      if (basic && r.distance > 76) continue
      if (!lookout && (ahead < -4 || abs(aside) > ahead * 1.3 + 14)) continue
      if (hypot(dx, ds) < 1.28 || (ahead >= -4 && ahead < 1 && abs(aside) < 1.53)) continue
      r.slot = prior.get(r.id)?.slot
      if (r.slot != null) used.add(r.slot)
      r.y = course.height(r.x, r.s)
      people.push(r)
      if (people.length === (basic ? 9 : 15)) break
    }
    // Give a newly arriving skier or boarder a costume before their first
    // visible frame. Never displace a visitor or add another articulated rig.
    if (time >= nextGuest && guestSlot == null) {
      for (const r of people) {
        if (r.slot != null || r.lesson || !r.speed) continue
        const favourite = r.id === '0/0/0/0' || r.id === '1/0/0/0'
        const odds = favourite ? 0.26 : 0.043
        if (r.look >= odds) continue
        const guest = guests[(r.ride === 'board' ? 1 : 0) + (r.look < odds / 2 ? 0 : 2)]
        if (used.has(guest.slot)) continue
        r.slot = guest.slot
        r.guest = guest.id
        used.add(r.slot)
        nextGuest = time + 35
        break
      }
    }
    for (const r of people) {
      if (r.slot != null) continue
      const matches = (outfit, i) => !used.has(i) && outfit.ride === r.ride && outfit.lesson === (r.lesson ?? null)
      const choices = outfits.map((outfit, i) => matches(outfit, i) ? i : -1).filter(i => i >= 0)
      r.slot = choices[Math.floor(r.look * choices.length)]
      if (r.slot != null) used.add(r.slot)
    }
    prior = new Map(nearby.map(r => [r.id, r]))
    return people.filter(r => r.slot != null)
  }
}

export function crowd(b, course, weather, night, piste, start, seed) {
  const local = cast(course, seed)
  const tracks = Array.from({ length: crowdTracks }, (_, i) => ({
    stroke: track(b, start + i, piste),
    spray: powder(Math.random, weather, night, 0.13, piste),
  }))
  const pool = outfits.map(({ ride, lesson }, i) => visitor(b, i, ride, lesson))
  return function drawCrowd(scene, player, other, delta, extra = [], lookout, time = player.time, sceneryTime) {
    const basic = scene.mode === 'basic'
    const people = local(player, other, basic, lookout, time, sceneryTime)
    drawCrowd.guest = null
    const active = []
    for (const r of people) {
      active[r.slot] = r
      if (r.walk) continue
      const strength = abs(r.turn)
      Object.assign(r, {
        course, time, leg: r.id, vy: 0,
        lean: r.turn, pressure: strength, drift: 0.23 * strength, slip: r.turn * 1.7,
        board: r.heading + r.turn * (r.ride === 'board' ? 0.18 : 0.07),
        tuck: clamp((r.speed - 12) / 10) * (1 - 0.83 * strength),
        air: 0, braking: 0, settle: 0, spin: 0, spinRate: 0, flipRate: 0,
        impact: 0, stumble: 0, grab: 0,
      })
      if (r.guest) drawCrowd.guest = r
    }
    for (const [i, draw] of pool.entries()) {
      const r = active[i]
      const spread = draw(scene, r)
      if (r) r.spread = spread
    }
    const moving = people.filter(r => r.speed && r.distance < 44).slice(0, basic ? 2 : crowdTracks)
    for (const wake of tracks) if (!moving.some(r => r.id === wake.id)) wake.id = null
    for (const r of moving) {
      const wake = tracks.find(w => w.id === r.id) ?? tracks.find(w => !w.id)
      wake.id = r.id
      wake.stroke(scene, r, r.spread)
      extra.push(...wake.spray(null, r, time, delta, false, r.spread).slice(-84))
    }
    for (const wake of tracks) if (!wake.id) wake.stroke(scene, { course, time: 0, leg: '', s: 0 })
    return extra
  }
}

import { rides } from '../../rides.js'
import { aravetGates, aravetRun } from '../stadium.js'
import { logFor, pisteMetres } from '../ski-day.js'
import { sideHits } from '../side-hits.js'
import { places, stars, treasures } from './trail.js'

export const rideGoal = 5000

export const guests = [
  { id: 'santa', name: 'Santa', ride: 'skis', slot: 0, hint: 'Look for a red coat and a sack of presents on skis.' },
  { id: 'yeti', name: 'The Yeti', ride: 'board', slot: 10, hint: 'White fur, blue horns and one very large snowboard.' },
  { id: 'disco', name: 'Disco 86', ride: 'skis', slot: 2, hint: 'Follow the neon stripes and the purple mohawk.' },
  { id: 'rex', name: 'T-Rex', ride: 'board', slot: 11, hint: 'A green tail cuts wide turns across the piste.' },
]

const air = stars.filter(p => p.point[3])
const banks = Object.keys(sideHits)
const stamp = id => d => Number(d.stamps.has(id))
function badge(id, name, clue, icon, goal = 1, value = stamp(id), unit = '') {
  return { id, name, clue, icon, goal, value, unit }
}
export const badges = [
  badge('first', 'Lucky star', 'Collect your first star.', 'star', 1, d => d.stars.size),
  badge('portrait', 'Wish you were here', 'Take a selfie on the mountain.', 'camera'),
  badge('lunch', 'À table !', 'Order lunch at L’Échaillon in Villeneuve.', 'lunch'),
  badge('tour', 'Grand tour', 'Ride 30 m in each sector in one outing. Lifts and hikes keep the tour going. Teleporting, rejoining or restarting ends it.', 'peaks', 4, d => d.tour),
  badge('sprint', 'Last lift home', 'Board Forêt, then catch the Serre Chevalier cable car within 4 minutes. No shortcuts.', 'clock'),
  badge('rides', 'Double threat', `Ride ${rideGoal / 1000} km each on skis and snowboard.`, 'snow', rides.length,
    d => rides.filter(ride => d.rides.has(ride)).length),
  badge('powder', 'Powder hound', 'Ride 5 km beyond the marked pistes.', 'pine', 5000, d => d.powder, 'm'),
  badge('corneilles', 'Vallon des Corneilles', 'Hike up La Cucumelle and ride down to Rochamout. You can rejoin the tracks.', 'boots'),
  badge('bumps', 'Side hits', 'Follow the tracks into powder. Carve back over each bump and land on the piste.', 'bank', banks.length, d => d.bumps.size),
  badge('vertical', 'Vertical madness', 'Descend 10,000 m in one outing.', 'drop', 10000, d => d.vertical, 'm'),
  badge('aravet', 'Aravet ace', 'Clear all 12 gates and cross the finish at Stade Aravet in one descent.', 'gates', aravetGates, d => d.aravet),
  badge('blacks', 'Black diamond', `Ride ${pisteMetres} m in one stretch on each black piste.`, 'diamond', 13, d => d.blacks.size),
  badge('pistes', 'Trail master', `Ride ${pisteMetres} m in one stretch on each of the 82 official pistes.`, 'pistes', 82, d => d.pistes.size),
  badge('lifts', 'Lift collector', 'Board all 58 lifts at their stations.', 'lift', 58, d => d.lifts.size),
  badge('postcards', 'Four postcards', 'Take a photo in each sector.', 'postcard', 4, d => d.photos.size),
  ...guests.map(g => badge(g.id, g.name, 'Get within 25 m. ' + g.hint, g.id, 1, d => Number(d.guests.has(g.id)))),
  badge('friends', 'Full house', 'Meet all four special riders.', 'people', 4, d => d.guests.size),
  badge('snap', 'Paparazzi', 'Photograph a special rider from within 35 m.', 'focus'),
  ...places.map(p => badge(p.sector, p.spot, p.clue, p.sector, 1, d => Number(d.secrets.has(p.sector)))),
  badge('hideouts', 'Secret society', 'Find the four hidden places.', 'compass', 4, d => d.secrets.size),
  badge('air', 'Shooting stars', 'Jump through all eight blue stars.', 'jump', air.length,
    d => air.filter(p => d.stars.has(p.id)).length),
  badge('quarter', 'Stargazer', 'Collect 25 stars across the valley.', 'moon', 25, d => d.stars.size),
  badge('constellation', 'Constellation', 'Find all 100 stars.', 'sky', stars.length, d => d.stars.size),
]

const lists = ['stars', 'secrets', 'guests', 'photos', 'rides', 'pistes', 'blacks', 'lifts', 'stamps', 'bumps']
const highScores = { aravet: aravetGates, tour: 4, powder: 5000, vertical: 10000 }
const known = {
  stars: stars.map(p => p.id), secrets: places.map(p => p.sector), photos: places.map(p => p.sector),
  // Keep old mileage and stamps readable in v1 backups. Only the two playable rides count.
  rides: [...rides, 'sled'],
  guests: guests.map(g => g.id), stamps: badges.map(b => b.id), bumps: banks,
}

// Only persist a bounded set of discoveries and personal bests. No rider,
// simulation clock, position or multiplayer checkpoint goes into storage.
export function passport({ saved, changed = () => {}, notify = () => {} } = {}) {
  const data = { aravet: 0, tour: 0, powder: 0, vertical: 0 }
  data.rideMetres = Object.fromEntries(rides.map(ride => [ride, 0]))
  for (const key of lists) data[key] = new Set()
  const earned = new Set()
  let session, countdown
  function jumpCue(metres) {
    if (metres === countdown) return
    countdown = metres
    notify({ type: 'jump', metres })
  }
  function merge(raw) {
    let source
    try { source = JSON.parse(raw) } catch { return }
    if (!source || typeof source !== 'object') return
    for (const key of lists) if (Array.isArray(source[key])) {
      for (const id of source[key].slice(0, 100)) {
        if (typeof id === 'string' && (known[key]?.includes(id) ?? /^[a-z]+\/[a-z0-9-]+$/.test(id))) data[key].add(id)
      }
    }
    for (const [key, limit] of Object.entries(highScores)) {
      if (Number.isFinite(source[key])) data[key] = Math.max(data[key], Math.min(source[key], limit))
    }
    // Older passports only stored completed ride IDs. Keep those stamps
    // without assigning a distance to rides we never measured.
    for (const ride of known.rides) {
      const metres = source.rideMetres?.[ride]
      if (!Number.isFinite(metres)) continue
      data.rideMetres[ride] = Math.max(data.rideMetres[ride] ?? 0, Math.min(metres, rideGoal))
      if (data.rideMetres[ride] === rideGoal) data.rides.add(ride)
    }
    evaluate(false)
  }
  merge(saved)
  function save() {
    return JSON.stringify(data, (_, v) => v instanceof Set ? [...v] : v)
  }
  function evaluate(announce = true) {
    for (const b of badges) if (!earned.has(b.id) && b.value(data) >= b.goal) {
      earned.add(b.id)
      if (announce) notify({ type: 'badge', ...b })
    }
    if (announce) changed()
  }
  function add(key, id) {
    const set = data[key]
    if (set.has(id)) return
    set.add(id)
    evaluate()
  }
  function sector(r) {
    const { network } = r.course
    if (network.hike?.position(r)) return 'monetier'
    const here = network.edges.get(r.line)?.sector
    if (network.catalog.sectors[here]) return here
    if (r.line === 'hub/queue') return 'villeneuve'
    if (here === 'hub') return 'chantemerle'
    if (session?.r === r && session.sector) return session.sector
    const exit = network.edges.get(r.exit)
    return exit?.sign ? exit.sector : exit?.id.split('/')[0]
  }
  function shoot(area, selfie, guest) {
    if (known.photos.includes(area)) add('photos', area)
    if (selfie) add('stamps', 'portrait')
    if (guest) add('stamps', 'snap')
  }

  function track(r) {
    if (!r.course.network || r.dining) return
    const { network } = r.course, log = logFor(r)
    if (session?.r !== r) {
      jumpCue()
      session = {
        r, leg: 0, boardings: 0, distance: 0, pistes: 0, bumps: 0, tour: new Set(),
        trail: treasures(network), deadline: 0, sector: sector(r),
      }
    }
    const day = session
    // Replayed inputs must never count twice. A lift or hike keeps the tour alive.
    // A recovery or a map jump starts a new tour at the destination.
    if (r.leg < day.leg || r.travelled < day.distance) return
    const moved = r.travelled - day.distance
    day.distance = r.travelled
    const warp = r.leg !== day.leg
    if (warp) {
      jumpCue()
      if (log.boardings - day.boardings === r.leg - day.leg) {
        const id = log.lastLift
        add('lifts', id)
        if (id === 'villeneuve/foret') day.deadline = r.time + 240
        if (id === 'chantemerle/serre-chevalier' && day.deadline >= r.time) {
          add('stamps', 'sprint')
          day.deadline = 0
        }
      } else if (log.lastHike !== r.leg || r.leg !== day.leg + 1) {
        day.tour.clear()
        day.deadline = 0
      }
      day.leg = r.leg
      day.boardings = log.boardings
    }
    if (warp || day.line !== r.line) {
      day.aravet = r.line === 'villeneuve/stade-aravet' ? aravetRun(r) : null
      day.line = r.line
      day.sector = sector(r)
    }
    if (log.bumps.size !== day.bumps) {
      day.bumps = log.bumps.size
      for (const id of log.bumps) if (!data.bumps.has(id)) {
        add('bumps', id)
        if (data.bumps.size < banks.length) {
          notify({ type: 'bump', name: network.pistes[id].name, count: data.bumps.size, total: banks.length })
        }
      }
    }
    if (!moved) return
    // Rejoining the powder tracks keeps the summit exit. Taking a lift
    // or teleporting to a piste replaces it.
    if (log.piste === 'monetier/rochamout' && log.lastHike && r.exit === network.hike?.id && !r.air) {
      add('stamps', 'corneilles')
    }
    if (day.aravet) {
      const hits = day.aravet.update()
      if (hits != null) {
        if (hits < aravetGates || data.aravet === aravetGates) notify({ type: 'aravet', count: hits, total: aravetGates })
        if (hits > data.aravet) {
          data.aravet = hits
          evaluate()
        }
      }
    }
    const before = data.rideMetres[r.ride]
    if (before < rideGoal && !data.rides.has(r.ride)) {
      const metres = Math.min(rideGoal, before + moved)
      data.rideMetres[r.ride] = metres
      if (metres === rideGoal) add('rides', r.ride)
      else if (Math.floor(before / 50) !== Math.floor(metres / 50)) changed()
    }
    if (log.pistes.size !== day.pistes) {
      day.pistes = log.pistes.size
      for (const id of log.pistes) {
        const piste = network.catalog.pistes[id]
        if (!piste) continue
        add('pistes', id)
        if (piste.colour === 'black') add('blacks', id)
      }
    }
    if (log.length >= 30 && log.piste && day.tour.size < 4) {
      day.tour.add(day.sector)
      if (data.tour < day.tour.size) {
        data.tour = day.tour.size
        evaluate()
      }
    }
    if (log.vertical > data.vertical && data.vertical < 10000) {
      const was = data.vertical
      data.vertical = Math.min(10000, Math.floor(log.vertical))
      if (Math.floor(data.vertical / 100) !== Math.floor(was / 100)) evaluate()
    }
    if (!r.label && !r.air && !warp && data.powder < 5000 && r.course.depth(r.x, r.s) > 0.75) {
      const was = data.powder
      data.powder = Math.min(5000, was + moved)
      if (Math.floor(data.powder / 50) !== Math.floor(was / 50)) evaluate()
    }
    if (warp) return
    let cue
    for (const p of day.trail.near(r.x, r.s)) {
      const set = p.secret ? 'secrets' : 'stars'
      if (data[set].has(p.id)) continue
      const dx = p.x - r.x, ds = p.s - r.s, d2 = dx * dx + ds * ds
      if (p.jump && d2 < 36 ** 2 && !r.air) {
        // The skier can mask a star directly ahead. Allow for a key tap
        // and roughly half a second of flight, even on a fast descent.
        const sin = Math.sin(r.heading), cos = Math.cos(r.heading)
        const ahead = dx * sin + ds * cos
        const toJump = Math.max(0, Math.round(ahead - r.speed * 0.68))
        if (ahead > 0 && Math.abs(dx * cos - ds * sin) <= 3.6 + toJump * 0.35) cue = toJump
      }
      if (d2 > (p.secret ? 12 : 3.6) ** 2 || (p.jump && !r.air)) continue
      if (!p.secret) notify({ type: 'star', jump: p.jump, count: data.stars.size + 1 })
      add(set, p.id)
    }
    jumpCue(cue)
  }
  return {
    data, track, shoot, sector, save, merge, earned: id => earned.has(id),
    lunch: () => add('stamps', 'lunch'),
    meet: id => add('guests', id),
    get outing() { return session },
  }
}

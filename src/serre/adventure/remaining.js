import { rideNames } from '../../rides.js'
import { guests, rideGoal } from './passport.js'
import { places, stars } from './trail.js'
import { sideHits } from '../side-hits.js'
import { logFor } from '../ski-day.js'
import { aravetTurns } from '../stadium.js'
import starts from '../starts.json' with { type: 'json' }
import hints from './hints.json' with { type: 'json' }

export const inventory = { blacks: 'black pistes', pistes: 'pistes', lifts: 'lifts', bumps: 'side hits' }
const labels = {
  tour: 'See missing sectors', postcards: 'See missing sectors', friends: 'See missing riders',
  hideouts: 'See missing places', rides: 'See remaining rides', air: 'See missing blue stars',
  constellation: 'See missing stars', first: 'Find a star', quarter: 'See available stars',
  powder: 'See distance left', vertical: 'See vertical left', aravet: 'Check gates',
  sprint: 'See next lift', corneilles: 'See next step', lunch: 'Find the restaurant',
  portrait: 'How to take a selfie', snap: 'See photo tips',
}
export function remainingLabel(id) {
  return inventory[id] ? 'See remaining ' + inventory[id] : labels[id] ?? 'Where to look'
}

const metres = n => Math.ceil(n).toLocaleString('en-US') + ' m'
const one = (title, items, note) => ({ groups: [{ title, items }], note })
function bySector(items, note) {
  const groups = []
  for (const { sector, name } of places) {
    const local = items.filter(item => item.sector === sector)
    if (local.length) groups.push({ title: name + ' · ' + local.length, items: local })
  }
  return { groups, note }
}
function location(id, offset) {
  const [name, altitude] = hints[id]
  const side = Math.abs(offset) < 3 ? 'Centre' : offset < 0 ? 'Left' : 'Right'
  return { name, detail: side + ' · ' + metres(altitude) }
}

function resortItems(id, data, catalog) {
  const rows = []
  for (const [key, { name, colour }] of Object.entries(id === 'lifts' ? catalog.lifts : catalog.pistes)) {
    if (data[id].has(key) || (id === 'blacks' && colour !== 'black')) continue
    const row = { id: key, sector: key.split('/')[0], name, colour }
    if (id === 'bumps') {
      const hit = sideHits[key]
      if (!hit) continue
      row.detail = (hit.side === 'left' ? 'Left' : 'Right') + ' · ' + metres(hit.altitude)
    }
    rows.push(row)
  }
  return bySector(rows.sort((a, b) => a.name.localeCompare(b.name, 'fr')))
}

// Only build these lists when the rider asks. Saved bests don't identify any
// outstanding sectors or gates in a new attempt.
export function remainingFor({ id, goal }, { data, outing }, catalog) {
  const r = outing?.r
  if (inventory[id]) return resortItems(id, data, catalog)

  if (id === 'postcards' || id === 'tour') {
    const photo = id === 'postcards'
    const done = photo ? data.photos : outing?.tour
    const rows = places.filter(p => !done?.has(p.sector)).map(({ sector, name }) => {
      const start = photo && starts.find(s => s.resort === name && s.departure.startsWith(sector + '/') && s.piste)
      return { id: sector, name, detail: start && 'Try ' + start.name + ' · ' + metres(start.altitude) }
    })
    return photo
      ? one('Missing sectors', rows, 'Check the sector at the top of Photo mode. Both selfies and scenery count.')
      : one('Missing sectors', rows, 'Ride 30 m on a piste in each sector this outing. Lifts and hikes keep your tour going.')
  }

  if (id === 'air' || id === 'quarter' || id === 'first' || id === 'constellation') {
    const rows = stars.filter(p => !data.stars.has(p.id) && (id !== 'air' || p.point[3])).map(p => {
      const { name, detail } = location(p.id, p.point[2])
      const jump = !!p.point[3]
      return { id: p.id, sector: p.sector, name, jump, detail: detail + (jump ? ' · Jump' : '') }
    })
    const left = goal - data.stars.size
    const note = id === 'air' ? 'Line up with a blue star and jump when the prompt appears.' :
      id === 'constellation' ? 'Ski through gold stars and jump through blue ones.' :
      left === 1 ? 'Collect any one of these stars.' : 'Collect any ' + left + ' of these stars.'
    return bySector(rows.sort((a, b) => a.name.localeCompare(b.name, 'fr') || hints[b.id][1] - hints[a.id][1]), note)
  }

  if (id === 'rides') {
    const rows = Object.entries(rideNames).filter(([ride]) => !data.rides.has(ride)).map(([ride, name]) =>
      ({ id: ride, name, detail: metres(rideGoal - data.rideMetres[ride]) + ' left' }))
    return one('Remaining rides', rows, 'Distance carries over between outings.')
  }
  if (id === 'powder' || id === 'vertical') {
    const powder = id === 'powder'
    const moved = powder ? data.powder : r ? logFor(r).vertical : 0
    return one(powder ? 'Off piste' : 'This outing', [{
      id, name: metres(goal - moved) + ' left',
      detail: powder ? 'Look for deep snow beyond the piste markers. Every outing counts.' :
        'Use lifts to gain height and ski back down. Starting a new outing resets the descent.',
    }])
  }

  if (id === 'sprint') {
    const seconds = outing ? Math.ceil(outing.deadline - r.time) : 0
    const rows = []
    if (seconds <= 0) rows.push({ id: 'villeneuve/foret', name: 'Forêt', detail: 'Board in Villeneuve to start the clock.' })
    rows.push({ id: 'chantemerle/serre-chevalier', name: 'Serre Chevalier', detail: 'Board the cable car at Serre Ratier.' })
    return one(seconds > 0 ? 'Next lift' : 'Lift sequence', rows, seconds > 0
      ? Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0') + ' left. Follow directions to Serre Ratier without teleporting.'
      : 'Use the map for directions. Teleporting or restarting cancels the timer.')
  }
  if (id === 'corneilles') {
    const rows = []
    if (!r || r.exit !== r.course.network.hike?.id) rows.push({
      id: 'hike', name: 'Hike to La Cucumelle', detail: 'Start at Cucumelle or Vallons. Select Hike or press E by the chair exit.',
    })
    rows.push({ id: 'monetier/rochamout', name: 'Reach Rochamout', detail: 'Follow the powder tracks and gold dashes. You can rejoin the tracks if you stray.' })
    return one('Route to Monêtier', rows)
  }
  if (id === 'aravet') {
    const run = outing?.aravet
    const rows = aravetTurns.map((side, i) => ({
      id: i + 1, name: 'Gate ' + (i + 1) + ' · ' + side,
      detail: i < run?.passed ? 'Missed' : '',
    })).filter(row => !run?.cleared.has(row.id))
    rows.push({ id: 'finish', name: 'Cross the finish' })
    return one('Stade Aravet', rows, run && run.passed > run.hits ?
      'Try again from the top. You need all 12 gates and the finish in one descent.' :
      'Clear all 12 gates in one descent. Find Stade Aravet under Teleport → Pistes.')
  }

  if (id === 'portrait') return one('Selfie', [
    { id: 'camera', name: 'Open Photo mode', detail: 'Tap the camera or press F in Explore.' },
    { id: 'shutter', name: 'Choose Selfie', detail: 'Frame your rider, then tap the shutter or press Space.' },
  ])
  if (id === 'lunch') return one('L’Échaillon · Villeneuve', [
    { id: 'terrace', name: 'Find the terrace', detail: 'Choose L’Échaillon on the start map or teleport to the restaurant.' },
    { id: 'order', name: 'Order a dish', detail: 'Select Lunch or press E, then choose a dish from the menu.' },
  ])

  const guest = guests.find(g => g.id === id)
  if (guest || id === 'friends' || id === 'snap') {
    const rows = guests.filter(g => guest ? g === guest : id === 'snap' || !data.guests.has(g.id))
      .map(g => ({ id: g.id, name: g.name, icon: g.id, detail: g.hint }))
    return id === 'snap'
      ? one('Photo subjects', rows, 'Frame any one of these riders within 35 m in Photo mode. Keep them in clear view and press the shutter.')
      : one(guest ? rideNames[guest.ride] : 'Missing riders', rows, 'Watch the passing crowd on busy pistes in any sector. Keep the rider in view within 25 m.')
  }

  const rows = places.filter(p => id === 'hideouts' ? !data.secrets.has(p.sector) : p.sector === id)
    .map(p => {
      const { name, detail } = location(p.sector, p.point[2])
      return { id: p.sector, name: p.spot, icon: p.sector, detail: p.name + ' · ' + name + ' · ' + detail }
    })
  return one(id === 'hideouts' ? 'Missing places' : 'Hidden place', rows, 'Look beyond the piste markers and pass within 12 m of each place.')
}

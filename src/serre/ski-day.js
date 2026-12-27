export const pisteMetres = 100

// Per rider, bounded by the resort inventory. A multiplayer checkpoint
// carries only the simulation state. Replaying inputs must not add visits.
const logs = new WeakMap()

export function logFor(r) {
  let log = logs.get(r)
  if (!log) {
    log = {
      pistes: new Set(), lifts: new Set(), bumps: new Set(), boardings: 0, vertical: 0,
      leg: 0, travelled: 0, altitude: r.y, piste: null, length: 0,
    }
    logs.set(r, log)
  }
  return log
}

export function depart(r, lift, hike = false) {
  const log = logFor(r)
  if (r.leg < log.leg || r.travelled < log.travelled) return
  if (hike && r.leg > log.leg) log.lastHike = r.leg
  if (lift && r.leg > log.leg) {
    log.lastLift = lift.id
    log.lifts.add(lift.id)
    log.boardings++
  }
  log.leg = r.leg
  log.altitude = r.y
  log.piste = null
  log.bank = null
  log.length = 0
}

export function recordSnow(r, piste, bank, inside) {
  const log = logFor(r)
  const distance = r.travelled - log.travelled
  if (distance <= 0 || r.leg < log.leg) return
  log.travelled = r.travelled
  // Stumble fades gradually, so even a recovered rider can have a small
  // nonzero value. Use the same threshold as a clean turn.
  if (bank && !inside && r.stumble < 0.1) log.bank = bank
  // Measure from snow contact to snow contact so a jump adds no descent.
  if (!r.air) {
    if (log.bank && log.bank === inside && r.stumble < 0.1) log.bumps.add(log.bank.piste)
    log.bank = null
    log.vertical += Math.max(0, log.altitude - r.y)
    log.altitude = r.y
  }
  if (piste !== log.piste) {
    log.piste = piste
    log.length = 0
  }
  // Crossing another run or skiing past a sign is not a visit.
  if (piste && log.length < pisteMetres) {
    log.length += distance
    if (log.length >= pisteMetres) log.pistes.add(piste)
  }
}

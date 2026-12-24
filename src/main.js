import './style.css'
import { trackRuns } from './analytics.js'
import { createView } from './view.js'
import {
  start,
  advance,
  score,
  progress,
  coasting,
  gatePenalty,
  gateSeconds,
  coast,
  dt,
  clamp,
  canPop,
  canTrick,
  airLabel,
  hasRotation,
  releasePose,
  trickScore,
  multiplier,
  perfectBonus,
  landingPoints,
} from './run.js'
import { bestFor, eventFor, isPersonalBest, recorder, resultFor, sample, trailCourse } from './arcade.js'
import { openRecords } from './records.js'
import { destinations, courseFor } from './tour/index.js'
import { startMap } from './serre/landing.js'
import { Heat, latePointsPerSecond, winner } from './duel.js'
import { Match } from './match.js'
import { invitations, lobby } from './lobby.js'
import { sound } from './audio.js'
import { scoreSnow } from './score-snow.js'
import { collection } from './serre/adventure/collection.js'
import { panorama } from './serre/lookout.js'
import { lunchTable } from './serre/lunch.js'
import { navigation, showDay } from './serre/navigation.js'
import { routeMap } from './route-map.js'
import { pisteDisplay } from './tour/piste.js'

const $ = (selector) => document.querySelector(selector)
const trackRun = trackRuns('serre-che')
const body = document.body,
  audio = sound(),
  keys = new Set(),
  grabShifts = new Set()
let r,
  capture = recorder(),
  match,
  finish,
  draw,
  pairView = false,
  grab = false,
  state = 'welcome',
  pointer,
  preload,
  groundSpin = 0,
  groundFlip = 0,
  spinFinger,
  soloShift,
  switchStance = false,
  lift = 0,
  teleport = 0,
  dine = false,
  recover = false,
  jump = false,
  accumulator = 0,
  elapsed = 0,
  last = 0
const pad = (n) => String(n).padStart(2, '0')
const clock = (t, digits = 2) => {
  const unit = 10 ** digits
  const ticks = Math.floor(t * unit + 1e-7)
  const seconds = Math.floor(ticks / unit)
  return Math.floor(seconds / 60) + ':' + pad(seconds % 60) + '.' + String(ticks % unit).padStart(digits, '0')
}
const points = (n) => n.toLocaleString('en-US') + ' pts'
const active = () => state === 'riding'
const formatBest = (best, mode) => (mode === 'freestyle' ? points(best.value) : clock(best.value / 1000))
const scoreboard = $('#duel-scores')
const callout = $('#callout')
const scoreEffect = scoreSnow($('#score-snow'), callout)
const drawRoute = routeMap($('#route-map'))
function stopInput() {
  clearControls()
  if (!match) accumulator = 0
  last = performance.now()
}
const guide = navigation($('#route-map'), () => r, stopInput, destination => { teleport = destination })
const passport = collection(() => { stopInput(); audio.silence() }, audio.serve)
const lookout = panorama(() => r, stopInput, passport)
const lunch = lunchTable(() => { dine = true }, () => {
  audio.serve()
  passport.book.lunch()
})
const showPiste = pisteDisplay($('#piste'))
const runCaption = $('#run-caption')
const runStat = $('#run-stat')
$('#perfect span').textContent = 'Perfect ×' + perfectBonus

// Explore can suspend local play without pausing the room. A passport
// opened from the camera leaves the camera open when it closes.
function trackPlay() {
  const away = active() && (r.dining || guide.isOpen() || passport.isOpen() || lookout.isOpen())
  trackRun(away ? 'paused' : state, r, !!match)
}
for (const dialog of document.querySelectorAll('#lunch, #resort-map, #passport, #lookout'))
  dialog.addEventListener('toggle', trackPlay)

function change(next) {
  state = body.dataset.state = next
  trackPlay()
  clearControls()
  if (state === 'paused' && r?.course.network) showDay(r)
  if (r && !r.course.network) $('#distance').textContent = distance(r.course.finish)
  if (!active()) {
    audio.silence()
    lunch(false)
    passport.close()
    lookout.close()
    guide.close()
  }
  if (match && next === 'finished') $('#result').replaceChildren(scoreboard)
  else if (scoreboard.parentElement !== $('aside')) $('aside').prepend(scoreboard)
  if (match && !active()) return matchOverlay()
  if (active()) {
    if (!r.time) {
      capture = recorder()
      finish = null
    }
    audio.wake(r.ride)
    last = performance.now()
    updateStats()
    return
  }
  if (state === 'finished') {
    finish = { value: resultFor(r), ghost: capture(r) }
    const result = {
      race: r.hits + '/' + r.course.gates.length + ' gates · +' + gatePenalty(r) + 's',
      freeride: Math.round(r.peak * 3.6) + ' km/h · Best combo ×' + r.bestChain,
      freestyle: r.landings + ' landed · Best combo ' + r.bestChain,
    }
    finish.summary = result[r.mode]
    if (r.bestTrick) finish.trick = 'Top trick · ' + r.bestTrick.name + ' · ' + points(r.bestTrick.points)
    $('h1').textContent = r.mode === 'freestyle' ? points(r.points) : clock(score(r))
    refreshFinish()
    if (isPersonalBest(eventFor(current), finish.value)) openRecords(current, finish, refreshFinish, true)
  } else $('h1').textContent = state === 'paused' ? 'Paused' : 'Serre Chevalier'
  $('#go span').textContent = state === 'finished' ? 'Ride again' : state === 'paused' ? 'Resume' : 'Drop in'
}
function clearControls() {
  keys.clear()
  grabShifts.clear()
  pointer = null
  preload = null
  groundSpin = groundFlip = 0
  spinFinger = null
  soloShift = null
  switchStance = false
  jump = false
  lift = 0
  teleport = 0
  dine = false
  recover = false
  grab = false
}
function pause() {
  if (match) match.pause()
  else change('paused')
}
function ride(reset = false) {
  if (match) {
    if (reset || !match.host) return
    if (state === 'paused') match.resume()
    if (state === 'finished') match.start()
    return
  }
  if (state === 'loading') return
  if (reset || state !== 'paused') {
    r = start(r.mode, r.course, r.ride)
    accumulator = 0
  }
  change('riding')
}
function mute() {
  const muted = audio.mute()
  $('#audio').classList.toggle('muted', muted)
  $('#audio').setAttribute('aria-label', muted ? 'Unmute' : 'Mute')
}
function updateStats() {
  lunch(r.dining, current.night)
  if (r.dining) return
  if (r.course.network) guide.draw(r, match?.heat?.other)
  else drawRoute(r)
  showPiste(r)
  const clear = canTrick(r)
  $('#grab').disabled = !clear && !r.grabbing
  const ready = preload && r.time >= preload.readyAt && canPop(r)
  const gasOff = coasting(r)
  const tuckLabel = gasOff ? 'Coast' : r.ride === 'sled' ? 'Power' : 'Tuck'
  spinButton.hidden = !clear && spinFinger == null
  const stance = gasOff ? 'Reverse · Gas off' : r.backwards ? 'Switch' : ''
  const exit = r.blocked && !r.speed ? (r.blocked > 0 ? '← Steer left' : 'Steer right →') : ''
  const rotating = r.air && (r.spinInput || r.flipInput || hasRotation(r))
  $('#stance').textContent = exit || (clear && !rotating && !touch.matches ? '← → Spin · ↑ ↓ Flip' : stance)
  if (preload) jumpButton.textContent = ready ? 'Release' : tuckLabel
  else if (r.air) jumpButton.textContent = tuckLabel
  else jumpButton.textContent = gasOff ? 'Hop' : r.ride === 'sled' ? 'Gas' : 'Jump'
  const move = $('#move')
  const park = r.mode === 'freestyle'
  const age = r.time - r.eventTime
  const airtime = r.air > 0.12 && ((park && clear) || rotating || r.grabTime)
  const banked = park && !r.air && r.award?.name === r.move
  const linked = banked && r.award.multiplier > 1
  const combo = linked && age >= 1
  const perfect = banked && !combo && r.award.perfect === true
  const lost = park && !r.air && r.loss?.name === r.move
  if (airtime) move.textContent = airLabel(r) + (rotating ? '' : ' · ' + r.air.toFixed(1) + 's')
  else move.textContent = r.move + (r.chain > 1 && !park ? ' ×' + r.chain : '')
  if (combo) $('#combo').textContent = 'Combo ×' + r.award.multiplier
  const pose = airtime && releasePose(r)
  const pending = park && airtime ? trickScore(r, pose) : null
  let value = ''
  if (rotating && pose.aligned && (pose.spins || pose.flips) && (r.spinInput || r.flipInput)) {
    value = 'Release'
  } else if (pending) {
    value =
      pending.base.toLocaleString('en-US') +
      ' ×' +
      pending.multiplier +
      (pending.multiplier < 1 ? ' · Repeat' : '')
  } else if (linked && !combo) {
    value = points(landingPoints(r.award, 1))
  } else if (banked) {
    value = '+' + points(r.award.points) + (r.award.multiplier < 1 ? ' · Repeat' : '')
  } else if (lost) {
    if (r.loss.points) value = points(r.loss.points)
    else if (r.loss.multiplier > 1) value = '×' + r.loss.multiplier
  }
  const award = $('#award')
  if (award.textContent !== value) award.textContent = value
  callout.classList.toggle('gate', !airtime && r.move === 'Gate')
  callout.classList.toggle('banked', banked)
  callout.classList.toggle('combo', combo)
  callout.classList.toggle('perfect', perfect)
  callout.classList.toggle('lost', lost)
  scoreEffect(age, perfect, lost && value)
  const duration = linked ? 2.4 : lost && value ? 2.2 : perfect ? 1.95 : banked ? 1.67 : 1.05
  callout.style.opacity = airtime ? 1 : clamp((duration - age) * 4)
  callout.style.transform = 'translateY(' + (airtime ? 0 : -6 * clamp(age)) + 'px)'
  $('#pace strong').textContent = Math.round(r.speed * 3.6)
  $('time').textContent = r.course.network ? distance(Math.round(r.y)) : park ? points(r.points) : clock(score(r))
  const status = $('#gates')
  const penalty = $('#penalty')
  let cost = ''
  status.style.color = ''
  let caption = ''
  let stat = ''
  if (r.course.network) {
    const { network } = r.course
    const here = network.edges.get(r.line)
    caption = network.catalog.sectors[here?.sector] ?? (here ? 'Liaison' : 'Off piste')
    const day = passport.book.outing
    if (day?.r === r && day.aravet) {
      const { hits, total, split, missed } = day.aravet
      caption += ' · '
      stat = hits + ' / ' + total + ' gates'
      if (r.time - split < 1.2) {
        status.style.color = missed ? '#ffb18e' : '#aaffcb'
        cost = missed
      }
    }
  } else if (r.mode === 'race') {
    const split = r.next > 0 && r.time - r.split < 1.25
    stat = r.hits + ' / ' + r.course.gates.length + ' gates'
    if (split) status.style.color = r.passed ? '#aaffcb' : '#ffb18e'
    if (split && r.splitPenalty) cost = '+' + r.splitPenalty + 's penalty'
    else if (r.pendingGates) cost = '+' + r.pendingGates * gateSeconds + 's pending'
    else if (gatePenalty(r)) cost = '+' + gatePenalty(r) + 's total'
  } else if (park) {
    caption = r.chain ? 'Combo ' + r.chain + ' · ' : 'Run score'
    if (r.chain) stat = 'Next ×' + multiplier(r)
    if (match?.heat?.other.finished) cost = 'Rival finished · −' + latePointsPerSecond + ' pts/s'
  } else if (r.chain > 1) stat = 'Combo ×' + r.chain
  else caption = r.mode
  if (runCaption.textContent !== caption) runCaption.textContent = caption
  if (runStat.textContent !== stat) runStat.textContent = stat
  if (penalty.textContent !== cost) penalty.textContent = cost
  const gap = $('#ghost-gap')
  gap.hidden = !current.ghost
  if (current.ghost) {
    const { frames } = current.ghost
    const course = trailCourse(frames, r.course)
    const s = sample(frames, r.time * 1000)[1]
    const metres = Math.round(course === r.course ? r.s - s : progress(r) - progress({ course, s }))
    gap.textContent = current.ghost.name + ' · ' + (metres > 0 ? '+' : '') + metres + ' m'
  }
  const base = r.course.direct ?? r.course
  $('#progress').style.transform = 'scaleX(' + progress(r) / base.finish + ')'
}
$('#go').onclick = () => ride()
$('#pause').onclick = pause
function restart() {
  if (active() && r.course.network) recover = true
  else ride(true)
}
function board() {
  if (!active() || !r.course.network) return
  if (r.course.canDine(r)) {
    clearControls()
    dine = true
  } else lift = guide.nearby()?.number ?? 0
}
$('#restart').onclick = restart
$('#board').onclick = board
$('#guide').onclick = () => guide.open()
$('#peaks').onclick = () => lookout.open(current)
$('#photo-button').onclick = () => lookout.open(current, true)
$('#audio').onclick = mute
// Track the originating key or finger. A button already held across a
// natural takeoff must never turn its release into an accidental spin.
function pressJump(id) {
  if (!active() || preload != null) return
  preload = { id, startedAt: r.time, readyAt: r.time + (r.air ? 0.25 : 0) }
}
function releaseJump(id) {
  if (preload?.id !== id) return
  const tap = r.time - preload.startedAt <= 0.22
  if (active() && !r.air && r.time >= preload.readyAt) jump = tap || canPop(r)
  preload = null
}
const touch = matchMedia('(pointer: coarse)')
const spinButton = $('#spin')
spinButton.onpointerdown = (e) => {
  if (!active() || spinFinger != null) return
  spinButton.setPointerCapture(e.pointerId)
  spinFinger = e.pointerId
}
spinButton.onlostpointercapture = (e) => {
  if (spinFinger === e.pointerId) spinFinger = null
}
const jumpButton = $('#jump')
jumpButton.onpointerdown = (e) => {
  jumpButton.setPointerCapture(e.pointerId)
  pressJump(e.pointerId)
}
jumpButton.onpointerup = (e) => releaseJump(e.pointerId)
jumpButton.onlostpointercapture = (e) => {
  if (preload?.id === e.pointerId) preload = null
}
$('#grab').onpointerdown = (e) => {
  grab = true
  e.currentTarget.setPointerCapture(e.pointerId)
}
$('#grab').onlostpointercapture = () => {
  grab = false
}
const held = (...codes) => codes.some((c) => keys.has(c))
// Decide on release so pressing Shift before a direction still starts a drift.
addEventListener('pointerdown', () => {
  soloShift = null
})
addEventListener('keydown', (e) => {
  if (!e.repeat) soloShift = null
  if (state === 'paused' && e.target instanceof HTMLSelectElement && e.code !== 'Escape' && e.code !== 'KeyP') return
  if (e.code === 'KeyB' && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey &&
      !e.target.closest?.('input,textarea') && !r?.dining && !lookout.isOpen() && !guide.isOpen() &&
      ((picker.open && pending.run === 'explore' && !$('#arcade').open) ||
       (!picker.open && (active() || state === 'paused') && r?.course.network))) return passport.open()
  if (passport.isOpen() || r?.dining && active() || lookout.isOpen() || guide.isOpen() || picker.open || $('#arcade').open || state === 'loading' || e.ctrlKey || e.altKey || e.metaKey) return
  const c = e.code
  if (c === 'Enter' && e.target instanceof HTMLButtonElement) return
  if (c === 'Space' && !active() && e.target.closest?.('button, a')) return
  if (c === 'Enter' && e.target.closest?.('a')) return
  if (c === 'Space' || c.startsWith('Arrow')) e.preventDefault()
  if (e.repeat) return
  if (active()) {
    if (c === 'ShiftLeft' || c === 'ShiftRight') {
      if (r.air) grabShifts.add(c)
      else if (!keys.size && !pointer && !preload) soloShift = c
    }
    keys.add(c)
  }
  if (c === 'KeyM') return mute()
  if (c === 'KeyH') return body.classList.toggle('cinematic')
  if (c === 'KeyR') return restart()
  if (c === 'KeyE') return board()
  if (c === 'KeyC' && active() && r.course.network) return lookout.open(current, true)
  if (c === 'KeyV' && active() && r.course.network) return lookout.open(current)
  if (c === 'KeyL' && active() && r.course.network) return guide.open()
  if (c === 'Escape' || c === 'KeyP') {
    if (active() || state === 'countdown') pause()
    else if (state === 'paused') ride()
    return
  }
  // A late carve or tuck must not dismiss a shared pause or start a rematch.
  if (match && !active()) {
    if (c === 'Enter') ride()
    return
  }
  // Read held directions at each physics tick, across takeoff and landing.
  const forward = c === 'KeyW' || c === 'ArrowUp'
  if (
    !active() &&
    ['Enter', 'Space', 'ArrowUp', 'KeyW', 'ArrowRight', 'ArrowLeft', 'KeyA', 'KeyD'].includes(c)
  ) {
    ride()
    keys.add(c)
  } else if (active() && (c === 'Space' || (forward && !r.air))) pressJump(c)
})
addEventListener('keyup', (e) => {
  if (e.code === soloShift) {
    // Two taps between frames cancel each other.
    if (active() && !r.air) switchStance = !switchStance
    soloShift = null
  }
  keys.delete(e.code)
  grabShifts.delete(e.code)
  releaseJump(e.code)
})
addEventListener('blur', () => {
  if (match) clearControls()
  else if (active() && !r.dining) change('paused')
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !r?.dining && (active() || state === 'countdown')) pause()
})
const canvas = $('canvas')
canvas.onpointerdown = (e) => {
  if (state === 'loading' || pointer || (match && !active())) return
  if (!active()) ride()
  if (!active()) return
  canvas.setPointerCapture(e.pointerId)
  pointer = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    spin: 0,
    flip: 0,
    turn: 0,
    brake: false,
  }
}
canvas.onpointermove = (e) => {
  if (pointer?.id !== e.pointerId) return
  const dx = e.clientX - pointer.x
  const dy = e.clientY - pointer.y
  pointer.turn = clamp(dx / Math.min(96, innerWidth * 0.19), -1, 1)
  pointer.brake = dy > 55
  // Return to the touch origin or lift the finger to stop rotating.
  pointer.spin = Math.abs(dx) >= 28 ? Math.sign(dx) : 0
  pointer.flip = Math.abs(dy) >= 32 ? -Math.sign(dy) : 0
}
canvas.onlostpointercapture = (e) => {
  if (pointer?.id === e.pointerId) pointer = null
}

let load
const loading = $('#load-progress')
const picker = $('#slopes')
const distance = (m) => m.toLocaleString('en-US') + ' m'
let lastStart = 'serre'
let current = { ride: 'skis', slope: lastStart, run: 'explore', weather: 'sunny', night: false }
let pending
$('#records').onclick = () => openRecords(pending, null, refresh)
$('#finish-records').onclick = () => openRecords(current, finish, refreshFinish)
function refreshFinish() {
  if (state !== 'finished') return
  const best = bestFor(eventFor(current))
  $('#result').textContent =
    finish.summary +
    (best ? ' · Best ' + best.name + ' ' + formatBest(best, current.run) : '') +
    (finish.trick ? '\n' + finish.trick : '')
  const label = finish.receipt ? 'Records' : 'Save run & records'
  $('#finish-records').textContent = current.ghost ? label + ' · Ghost ' + current.ghost.name : label
}
function setup() {
  pending = { ...(match?.settings ?? current) }
  $('#close').hidden = !!match || !draw
  lobby(match)
  refresh()
  picker.showModal()
  picker.scrollTop = 0
  revealRoute()
  $('#start').focus({ preventScroll: true })
}
const mountain = startMap(destinations, id => {
  if (match && !match.host) return
  pending.slope = id
  pending.ghost = null
  match?.choose(pending)
  refresh()
})
function revealRoute() {
  mountain.reveal()
}
$('#slope').onclick = () => (match ? match.lobby() : setup())
$('#change-run').onclick = () => match?.lobby()
$('#close').onclick = () => picker.close()
picker.oncancel = (e) => {
  if (match || !draw) e.preventDefault()
}
function refresh() {
  const { slope, run, weather, night, ride } = pending
  const explore = run === 'explore'
  if (explore) lastStart = slope
  mountain.update(slope)
  $('#slopes').classList.toggle('explore', explore)
  $('#modes [data-run=freestyle] small').textContent = match
    ? 'Last down −' + latePointsPerSecond + ' pts/s'
    : 'Tricks & jumps'
  $('#weather span').textContent = night ? 'Clear' : 'Sunny'
  $('#night').setAttribute('aria-pressed', String(night))
  for (const button of picker.querySelectorAll(
    '.choices button:not(#night), #rides button',
  )) {
    const field = Object.keys(button.dataset)[0]
    button.setAttribute('aria-pressed', String(button.dataset[field] === pending[field]))
  }
  $('#setup .keys .steer').textContent = ride === 'sled' ? 'Steer' : 'Carve'
  $('#setup .keys i').textContent = ride === 'sled' ? 'Hop / throttle' : 'Jump / tuck'
  $('#setup .keys').classList.toggle('freestyle', run === 'freestyle')
  $('#setup .touch').textContent =
    run === 'freestyle'
      ? 'Drag in air to rotate · Lift to land'
      : ride === 'sled'
        ? 'Drag to steer · Hold Gas to accelerate'
        : 'Drag to carve · Hold Jump to tuck'
  $('#records span').textContent = pending.ghost ? 'Ghost · ' + pending.ghost.name : 'Records'
  const best = bestFor(eventFor(pending))
  $('#best-name').textContent = best ? ' · ' + best.name : ''
  $('#record').textContent = best ? formatBest(best, run) : run === 'freestyle' ? '— pts' : '–:––.––'
}
$('#rides').onclick = $('.choices').onclick = (e) => {
  const button = e.target.closest('button')
  if (!button || (match && !match.host)) return
  if (button.id === 'night') pending.night = !pending.night
  else {
    const field = Object.keys(button.dataset)[0]
    if (field !== 'weather' && pending[field] !== button.dataset[field]) pending.ghost = null
    Object.assign(pending, button.dataset)
    if (field === 'run') pending.slope = pending.run === 'explore' ? lastStart : 'alphand'
  }
  match?.choose(pending)
  refresh()
  if (button.dataset.slope || button.dataset.run) revealRoute()
}
function deduction(rider, net) {
  if (rider.mode === 'freestyle') return net < rider.points ? '−' + points(rider.points - net) + ' late' : ''
  const seconds = gatePenalty(rider)
  return seconds ? '+' + seconds + 's penalty' : ''
}

function updateScores(heat) {
  const { you, rival, gap, mark } = heat.standings()
  if (heat.me.course.network) {
    const other = heat.other
    const name = other.dining ? 'L’Échaillon' : other.course.piste(other)?.[1] ?? 'Off piste'
    const separation = gap > 1000 ? (gap / 1000).toFixed(1) + ' km' : distance(Math.round(gap))
    $('#duel-mark').textContent = name
    $('#duel-gap').textContent = separation
    $('#duel-gap').dataset.lead = 'Partner'
    return
  }
  const freestyle = heat.me.mode === 'freestyle'
  const finished = heat.me.finished && heat.other.finished
  const digits = finished ? 3 : 2
  const format = freestyle ? (value) => value.toLocaleString('en-US') : (value) => clock(value, digits)
  $('#my-score').textContent = format(you)
  $('#rival-score').textContent = format(rival)
  $('#my-penalty').textContent = deduction(heat.me, you)
  $('#rival-penalty').textContent = deduction(heat.other, rival)
  $('#duel-mark').textContent = freestyle ? '' : finished ? 'Finish' : 'Split · ' + distance(Math.floor(mark))
  const amount = Math.abs(gap)
  const label = gap === 0 ? 'Level' : gap > 0 ? 'Ahead' : 'Behind'
  const difference = freestyle ? points(amount) : amount.toFixed(digits) + ' s'
  const delta = $('#duel-gap')
  if (delta.dataset.lead !== label) delta.dataset.lead = label
  delta.textContent = gap === 0 ? label : label + ' ' + difference
}

function matchOverlay() {
  const { phase, host, heat, connected } = match
  const finished = state === 'finished'
  const done = phase === 'finished'
  if (finished) {
    $('h1').textContent = done ? winner(r, heat.other) : 'Finished'
    updateScores(heat)
  } else if (state === 'paused') $('h1').textContent = connected ? 'Paused' : 'Reconnecting…'
  $('#go').disabled = !host || !connected || (finished && !done)
  if (finished && !done) {
    const left = Math.max(0, Math.round(r.course.finish - heat.other.s))
    $('#go span').textContent = left ? 'Rival · ' + distance(left) + ' left' : 'Waiting for result'
  } else $('#go span').textContent = !host ? 'Waiting for host' : finished ? 'Rematch' : 'Resume'
}

let noticeTimer
function notice(text = '') {
  const box = $('#room-notice')
  picker.append(box)
  box.textContent = text
  clearTimeout(noticeTimer)
  if (text) noticeTimer = setTimeout(() => (box.textContent = ''), 4000)
}
let loadingRound
function roomChanged() {
  const { phase, round, connected } = match
  if (phase === 'closed') {
    const reason = match.reason
    delete body.dataset.room
    match = null
    loadingRound = null
    draw = null
    $('#slope').disabled = $('#go').disabled = false
    $('#countdown').textContent = ''
    change('welcome')
    setup()
    notice(
      reason === 'left'
        ? ''
        : reason === 'host-left'
          ? 'The host left the room.'
          : 'Lost connection to the room.',
    )
    return
  }
  if (phase === 'lobby') {
    const returned = loadingRound != null
    loadingRound = null
    change('welcome')
    $('#countdown').textContent = ''
    if (!picker.open) setup()
    else {
      $('#close').hidden = true
      lobby(match)
      pending = { ...match.settings }
      refresh()
      revealRoute()
    }
    if (returned && !match.peer) notice('Your rival left. Share the code to ride again.')
    return
  }
  if (phase === 'loading') {
    if (loadingRound !== round) {
      loadingRound = round
      pending = { ...match.settings }
      loadRun(match)
    }
    return
  }
  $('#countdown').textContent = ''
  if (phase === 'paused' || (!connected && phase === 'running')) change('paused')
  else if (phase === 'finished') change('finished')
  else if (state === 'loading' || state === 'paused') change('countdown')
}
invitations(
  (room) => {
    match = new Match(room, pending, roomChanged)
    body.dataset.room = match.host ? 'host' : 'guest'
    $('#slope').disabled = !match.host
    notice()
    match.open()
  },
  () => match?.room.leave(),
)
addEventListener('pagehide', () => match?.room.leave())

$('#start').onclick = () => (match ? match.start() : loadRun())
async function loadRun(session) {
  picker.close()
  audio.wake(pending.ride)
  const multiplayer = !!session
  const round = session?.round
  const canceled = () =>
    multiplayer && (session !== match || round !== session.round || session.phase !== 'loading')
  const reuse =
    draw &&
    pairView === multiplayer &&
    ['slope', 'run', 'ride', 'weather', 'night'].every((k) => current[k] === pending[k])
  if (reuse && !multiplayer) {
    current = pending
    return ride(true)
  }
  const { run: mode, slope: id, weather, night, ride: equipment } = pending
  if (!reuse) draw = null
  change('loading')
  loading.value = 0
  const slope = destinations[id]
  $('#loading span').textContent = slope.name
  try {
    const terrain = 2
    loading.max = 12
    const next = start(mode, reuse ? r.course : await courseFor(id, mode), equipment)
    if (canceled()) return
    const heat = multiplayer ? new Heat(session.host, next) : null
    load ??= createView(canvas, passport.book, $('#resolution'))
    // A canceled room can finish loading after the picker is back. Publish
    // the renderer and both riders together only once the first frame is ready.
    const render = reuse
      ? draw
      : await load(
          next.course,
          ({ completed, total }) => {
            if (canceled()) return
            // Reserve two steps for course geometry and the first frame.
            loading.max = terrain + total + 2
            loading.value = terrain + completed
          },
          weather,
          night,
          equipment,
          multiplayer,
        )
    if (canceled()) return
    loading.value = loading.max - 1
    await new Promise(requestAnimationFrame)
    if (canceled()) return
    const renderer = render(next, elapsed, 0, false, null, heat?.other)
    loading.value = loading.max
    await new Promise(requestAnimationFrame)
    if (canceled()) return
    draw = render
    pairView = multiplayer
    r = next
    body.dataset.mode = renderer
    body.dataset.run = mode
    body.dataset.slope = id
    $('#slope b').textContent = slope.name
    $('#distance').textContent = distance(slope.altitude ?? slope.finish)
    current = pending
    body.dataset.ride = equipment
    const sled = equipment === 'sled'
    $('main .steer').textContent = sled ? 'Steer' : 'Carve'
    $('#grab').textContent = sled ? 'Hands off' : 'Grab'
    $('.grab-hint i').textContent = sled ? 'No-hander' : 'Grab'
    $('main .keys i').textContent = sled
      ? 'Tap to hop · Hold for throttle'
      : 'Tap to hop · Hold to tuck · Release at the lip'
    $('main .touch').textContent = sled
      ? 'Drag to steer · Pull down to brake · Hold Gas to accelerate'
      : 'Drag to carve · Pull down to brake · Hold Jump to tuck · Release at the lip'
    body.dataset.weather = weather
    body.dataset.night = String(night)
    $('#conditions').textContent =
      mode + ' · ' + (night ? 'Night' + (weather === 'sunny' ? '' : ' · ' + weather) : weather)
    document.title = 'Serre Chevalier · ' + slope.name
    canvas.setAttribute('aria-label', 'Descent on ' + slope.name)
    $('#objective').textContent = {
      explore: touch.matches
        ? 'Tap the map for directions, the passport for badges or the camera for a selfie.'
        : 'L map · E lift or lunch · B passport · C camera · V panorama · R last start',
      freeride: slope.hint,
      freestyle: matchMedia('(pointer:coarse)').matches
        ? 'Drag and hold to spin or flip. Lift to land.'
        : 'Hold ← → to spin or ↑ ↓ to flip. Release to land.',
      race: 'Each miss adds ' + gateSeconds + 's at the next clean gate or finish.',
    }[mode]
    accumulator = 0
    if (multiplayer) {
      $('#loading span').textContent = 'Waiting for rival'
      session.loaded(heat)
    } else change('riding')
  } catch (error) {
    if (canceled()) return
    console.error(error)
    if (multiplayer) {
      session.room.leave()
      notice('Couldn’t load the mountain. Try again.')
      return
    }
    $('#loading').hidden = true
    $('#error').hidden = false
  }
}
function readControls() {
  const back = held('ArrowDown', 'KeyS')
  const heldSpin = Number(held('ArrowRight', 'KeyD')) - Number(held('ArrowLeft', 'KeyA'))
  const heldFlip = Number(held('ArrowUp', 'KeyW')) - Number(back)
  const spin = heldSpin || pointer?.spin || 0
  const flip = heldFlip || pointer?.flip || 0
  // Carry a carve, brake or tuck through an automatic takeoff. Only a
  // fresh direction in the air should turn it into a spin or a flip.
  if (!r.air) {
    groundSpin = r.course.network && !jump ? spin : 0
    groundFlip = r.course.network && !jump ? flip : 0
  } else {
    if (spin !== groundSpin) groundSpin = 0
    if (flip !== groundFlip) groundFlip = 0
  }
  return {
    turn: pointer?.turn ?? heldSpin,
    spin: (r.air && groundSpin ? 0 : spin) || Number(held('KeyX') || spinFinger != null),
    flip: r.air && groundFlip ? 0 : flip,
    brake: (back || !!pointer?.brake || lookout.isOpen() || guide.isOpen() || passport.isOpen()) && !r.air,
    jump,
    lift,
    teleport,
    dine,
    recover,
    switchStance,
    tuck: preload != null,
    drift: held('ShiftLeft', 'ShiftRight'),
    grab: grab || held('KeyG') || grabShifts.size > 0,
  }
}
function afterTick() {
  // Keep the hold through natural air. Give the rider a moment to
  // stand up on landing without springing straight back off the snow.
  if (preload && r.air) preload.readyAt = r.time + 0.25
  if (r.air) soloShift = null
  if (!r.air && grabShifts.size) grabShifts.clear()
  switchStance = false
  jump = false
  lift = 0
  teleport = 0
  dine = false
  recover = false
}
function run() {
  function frame(now) {
    if (picker.open || state === 'loading' || !draw) return requestAnimationFrame(frame)
    const delta = clamp((now - last) / 1000, 0, 0.1)
    last = now
    // Keep the frame clock current while the map pauses a solo ride.
    const menu = guide.isOpen() || passport.isOpen()
    if (menu && !match) return requestAnimationFrame(frame)
    const brake = held('ArrowDown', 'KeyS') || !!pointer?.brake
    const camera = lookout.isOpen() ? lookout : null
    if (camera && !match) {
      audio.silence()
      draw(r, elapsed, 0, false, null, null, lookout)
      return requestAnimationFrame(frame)
    }
    const before = r.hits
    let other
    if (match) {
      if (match.phase === 'running' && match.connected) {
        const countdown = match.countdown
        if (!countdown && state === 'countdown') change(r.finished ? 'finished' : 'riding')
        $('#countdown').textContent = countdown || (match.room.now() - match.at < 590 ? 'Go!' : '')
        match.frame(readControls, afterTick)
      }
      other = match.heat.opponent()
      if (active()) updateScores(match.heat)
      if (state === 'finished' && match.phase !== 'finished') matchOverlay()
    } else if (active()) {
      accumulator += delta
      while (accumulator >= dt) {
        advance(r, readControls())
        if (!r.course.network) capture(r)
        afterTick()
        accumulator -= dt
      }
    }
    if (active()) {
      if (r.course.network) passport.book.track(r)
      if (r.dining || passport.isOpen()) audio.silence()
      else audio.update(r, brake, before !== r.hits, draw.piste)
      updateStats()
      if (r.finished) change('finished')
    } else if (state === 'finished' && !match) {
      accumulator += delta
      while (accumulator >= dt) {
        coast(r)
        accumulator -= dt
      }
    }
    if (state !== 'paused') elapsed += delta
    // Multiplayer can keep drawing behind the map, passport or camera.
    const playing = active() && !menu && !camera && !r.dining
    const mode = draw(r, elapsed, state === 'paused' ? 0 : delta, brake, current.ghost, other,
      camera, match?.heat ? match.heat.tick * dt : r.time, playing)
    if (playing && r.course.network) passport.showRewards(delta)
    if (body.dataset.mode !== mode) body.dataset.mode = mode
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}

setup()
passport.introduce()
run()

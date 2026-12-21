import './style.css'
import { createView } from './view.js'
import {
  start,
  advance,
  score,
  coast,
  dt,
  clamp,
  canPop,
  canTrick,
  trickName,
  trickScore,
  multiplier,
} from './run.js'
import { bestFor, eventFor, isPersonalBest, recorder, resultFor, sample } from './arcade.js'
import { openRecords } from './records.js'
import { destinations, tour, courseFor } from './tour/index.js'
import { sound } from './audio.js'

const $ = (selector) => document.querySelector(selector)
const body = document.body,
  audio = sound(),
  keys = new Set(),
  grabShifts = new Set()
let r = start('freeride'),
  capture = recorder(),
  finish,
  draw,
  grab = false,
  state = 'welcome',
  pointer,
  preload,
  spin = 0,
  flip = 0,
  jump = false,
  accumulator = 0,
  elapsed = 0,
  last = 0
const pad = (n) => String(n).padStart(2, '0')
const clock = (t) => Math.floor(t / 60) + ':' + pad(Math.floor(t % 60)) + '.' + pad(Math.floor(t * 100) % 100)
const points = (n) => n.toLocaleString('en-US') + ' pts'
const active = () => state === 'riding'
const formatBest = (best, mode) => (mode === 'freestyle' ? points(best.value) : clock(best.value / 1000))

function change(next) {
  state = body.dataset.state = next
  keys.clear()
  grabShifts.clear()
  pointer = null
  preload = null
  spin = flip = 0
  jump = false
  grab = false
  if (active()) {
    if (!r.time) {
      capture = recorder()
      finish = null
    }
    audio.wake()
    last = performance.now()
    updateStats()
    return
  }
  audio.silence()
  if (state === 'finished') {
    finish = { value: resultFor(r), ghost: capture(r) }
    const result = {
      race: r.hits + '/' + r.course.gates.length + ' gates · +' + (r.next - r.hits) * 2 + 's',
      freeride: Math.round(r.peak * 3.6) + ' km/h · ×' + r.bestChain + ' chain',
      freestyle: r.landings + ' landed · Best chain ' + r.bestChain,
    }
    finish.summary = result[r.mode]
    if (r.bestTrick) finish.trick = 'Top trick · ' + r.bestTrick.name + ' · ' + points(r.bestTrick.points)
    $('h1').textContent = r.mode === 'freestyle' ? points(r.points) : clock(score(r))
    refreshFinish()
    if (isPersonalBest(eventFor(current), finish.value)) openRecords(current, finish, refreshFinish, true)
  } else $('h1').textContent = state === 'paused' ? 'Paused' : 'Alpenglow'
  $('#go span').textContent = state === 'finished' ? 'Ride again' : state === 'paused' ? 'Resume' : 'Drop in'
}
function ride(reset = false) {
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
  const clear = canTrick(r)
  $('#grab').disabled = !clear && !r.grabbing
  const ready = preload && r.time >= preload.readyAt && canPop(r)
  const coasting = r.ride === 'sled' && r.backwards
  const tuckLabel = coasting ? 'Coast' : r.ride === 'sled' ? 'Power' : 'Tuck'
  halfTurn.hidden = !clear
  const stance = coasting ? 'Reverse · Gas off' : r.backwards ? 'Switch' : ''
  const exit = r.blocked && !r.speed ? (r.blocked > 0 ? '← Steer left' : 'Steer right →') : ''
  $('#stance').textContent = exit || (clear && !touch.matches ? 'X · 180°' : stance)
  if (preload) jumpButton.textContent = ready ? 'Release' : tuckLabel
  else if (r.air) jumpButton.textContent = clear ? '360' : tuckLabel
  else jumpButton.textContent = coasting ? 'Hop' : r.ride === 'sled' ? 'Gas' : 'Jump'
  const callout = $('#callout')
  const move = $('#move')
  const park = r.mode === 'freestyle'
  const age = r.time - r.eventTime
  const airtime = r.air > 0.12 && ((park && clear) || r.spins || r.flips || r.grabTime)
  move.textContent = airtime
    ? (trickName(r) || 'Air') + ' · ' + r.air.toFixed(1) + 's'
    : r.move + (r.chain > 1 && !park ? ' ×' + r.chain : '')
  const pending = park && airtime ? trickScore(r) : null
  let value = ''
  if (pending) {
    value =
      pending.base.toLocaleString('en-US') +
      ' ×' +
      pending.multiplier +
      (pending.multiplier < 1 ? ' · Repeat' : '')
  } else if (park && !airtime) {
    if (r.award) value = '+' + points(r.award.points) + (r.award.multiplier < 1 ? ' · Repeat' : '')
    else if (r.move === 'Rough landing') value = '0 pts · Chain lost'
  }
  $('#award').textContent = value
  callout.classList.toggle('banked', !!r.award && !airtime)
  callout.style.opacity = airtime ? 1 : clamp(((park ? 1.67 : 1.05) - age) * 4)
  callout.style.transform = 'translateY(' + (airtime ? 0 : -6 * clamp(age)) + 'px)'
  $('strong').textContent = Math.round(r.speed * 3.6)
  $('time').textContent = park ? points(r.points) : clock(score(r))
  const status = $('#gates')
  status.style.color = ''
  if (r.mode === 'race') {
    const split = r.time - r.split < 0.8
    status.textContent = split && !r.passed ? '+2s' : r.hits + ' / ' + r.course.gates.length + ' gates'
    if (split) status.style.color = r.passed ? '#aaffcb' : '#ffb18e'
  } else if (park) {
    status.textContent = r.chain ? 'Chain ' + r.chain + ' · ×' + multiplier(r) : 'Run score'
  } else status.textContent = r.chain > 1 ? 'Chain ×' + r.chain : r.mode
  const gap = $('#ghost-gap')
  gap.hidden = !current.ghost
  if (current.ghost) {
    const metres = Math.round(r.s - sample(current.ghost.frames, r.time * 1000, 0)[1])
    gap.textContent = current.ghost.name + ' · ' + (metres > 0 ? '+' : '') + metres + ' m'
  }
  $('#progress').style.transform = 'scaleX(' + r.s / r.course.finish + ')'
}
$('#go').onclick = () => ride()
$('#pause').onclick = () => change('paused')
$('#restart').onclick = () => ride(true)
$('#audio').onclick = mute
// Track the originating key or finger. A button already held across a
// natural takeoff must never turn its release into an accidental spin.
function pressJump(id) {
  if (!active() || preload != null) return
  // Start loading immediately, even in flight. Only a short tap made
  // entirely inside the trick window counts as a request to spin.
  preload = { id, startedAt: r.time, readyAt: r.time + (r.air ? 0.25 : 0), airborneTap: canTrick(r) }
}
function releaseJump(id) {
  if (preload?.id !== id) return
  const tap = r.time - preload.startedAt <= 0.22
  if (active() && tap && preload.airborneTap && canTrick(r)) jump = true
  else if (active() && !r.air && r.time >= preload.readyAt) jump = tap || canPop(r)
  preload = null
}
const touch = matchMedia('(pointer: coarse)')
const halfTurn = $('#half-turn')
function requestHalfTurn() {
  if (active() && canTrick(r)) spin = 0.5 * (Math.sign(r.turn) || 1)
}
halfTurn.onpointerdown = requestHalfTurn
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
addEventListener('keydown', (e) => {
  if (picker.open || $('#arcade').open || state === 'loading' || e.ctrlKey || e.altKey || e.metaKey) return
  const c = e.code
  if (c === 'Enter' && e.target instanceof HTMLButtonElement) return
  if (c === 'Space' && !active() && e.target.closest?.('button, a')) return
  if (c === 'Enter' && e.target.closest?.('a')) return
  if (c === 'Space' || c.startsWith('Arrow')) e.preventDefault()
  if (e.repeat) return
  if (c === 'KeyM') return mute()
  if (c === 'KeyH') return body.classList.toggle('cinematic')
  if (c === 'KeyR') return ride(true)
  if (c === 'Escape' || c === 'KeyP') {
    if (active()) change('paused')
    else if (state === 'paused') ride()
    return
  }
  // Keep the key down across transitions. Also queue fresh presses so a
  // tap between physics steps still registers, including a second spin.
  const forward = c === 'KeyW' || c === 'ArrowUp'
  const inWindow = active() && canTrick(r)
  if (inWindow) {
    if (c === 'KeyX') requestHalfTurn()
    if (c === 'KeyA' || c === 'ArrowLeft') spin = -1
    if (c === 'KeyD' || c === 'ArrowRight') spin = 1
    if (forward) flip = 1
    if (c === 'KeyS' || c === 'ArrowDown') flip = -1
  }
  if (
    !active() &&
    ['Enter', 'Space', 'ArrowUp', 'KeyW', 'ArrowRight', 'ArrowLeft', 'KeyA', 'KeyD'].includes(c)
  ) {
    ride()
  } else if (active() && (c === 'Space' || (forward && !inWindow))) pressJump(c)
  // Shift held from a skid must not turn into a grab at takeoff.
  if ((c === 'ShiftLeft' || c === 'ShiftRight') && r.air) grabShifts.add(c)
  keys.add(c)
})
addEventListener('keyup', (e) => {
  keys.delete(e.code)
  grabShifts.delete(e.code)
  releaseJump(e.code)
})
addEventListener('blur', () => {
  if (active()) change('paused')
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && active()) change('paused')
})
const canvas = $('canvas')
canvas.onpointerdown = (e) => {
  if (state === 'loading' || pointer) return
  if (!active()) ride()
  canvas.setPointerCapture(e.pointerId)
  pointer = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    airX: e.clientX,
    airY: e.clientY,
    turn: 0,
    brake: false,
  }
}
canvas.onpointermove = (e) => {
  if (pointer?.id !== e.pointerId) return
  if (canTrick(r)) {
    const dx = e.clientX - pointer.airX,
      dy = e.clientY - pointer.airY
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 38) {
      if (Math.abs(dx) > 28) spin = Math.sign(dx)
      if (Math.abs(dy) > 28) flip = -Math.sign(dy)
      pointer.airX = e.clientX
      pointer.airY = e.clientY
    }
    return
  }
  pointer.airX = e.clientX
  pointer.airY = e.clientY
  pointer.turn = clamp((e.clientX - pointer.x) / Math.min(96, innerWidth * 0.19), -1, 1)
  pointer.brake = e.clientY > pointer.y + 55
}
canvas.onlostpointercapture = (e) => {
  if (pointer?.id === e.pointerId) pointer = null
}

let load
const loading = $('#load-progress')
const picker = $('#slopes')
const distance = (m) => m.toLocaleString('en-US') + ' m'
let current = { ride: 'board', slope: 'ambre', run: 'freeride', weather: 'sunny', night: false }
let pending
if (['localhost', '127.0.0.1', '[::1]'].includes(location.hostname))
  for (const link of document.querySelectorAll('.back-menu')) link.href = 'http://127.0.0.1:8787/3d-games/'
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
  pending = { ...current }
  $('#close').hidden = !draw
  refresh()
  picker.showModal()
  picker.scrollTop = 0
  revealRoute()
  $('#start').focus({ preventScroll: true })
}
function revealRoute() {
  if (picker.open && tour[pending.slope]) {
    $('#routes [aria-pressed=true]').scrollIntoView({ block: 'nearest' })
  }
}
window.addEventListener('resize', revealRoute)
$('#slope').onclick = setup
$('#close').onclick = () => picker.close()
picker.oncancel = (e) => {
  if (!draw) e.preventDefault()
}
for (const slope of Object.values(destinations)) {
  const button = document.createElement('button')
  button.dataset.slope = slope.id
  button.textContent = slope.name
  if (slope.resort) {
    button.title = slope.resort + ' · ' + slope.country
    const location = document.createElement('span')
    location.textContent = slope.resort + '\u00a0· ' + slope.country
    const label = document.createElement('b')
    label.textContent = slope.name
    label.append(location)
    button.replaceChildren(label)
  }
  const length = document.createElement('small')
  length.textContent = distance(slope.finish)
  button.append(length)
  $('#routes').append(button)
}
for (const tab of picker.querySelectorAll('[data-collection]')) {
  const world = tab.dataset.collection === 'world'
  tab.dataset.count = Object.keys(destinations).filter((id) => Boolean(tour[id]) === world).length
}
const lastRoute = { originals: 'ambre', world: Object.keys(tour)[0] }
function refresh() {
  const { slope, run, weather, night, ride } = pending
  const collection = tour[slope] ? 'world' : 'originals'
  lastRoute[collection] = slope
  for (const button of picker.querySelectorAll('[data-collection]')) {
    button.setAttribute('aria-pressed', String(button.dataset.collection === collection))
  }
  for (const button of $('#routes').children) {
    button.hidden = !!tour[button.dataset.slope] !== !!tour[slope]
  }
  $('#routes').classList.toggle('world', Boolean(tour[slope]))
  $('#credits').hidden = !tour[slope]
  const image = tour[slope] ? 'setup/' + slope : slope === 'ambre' ? 'peaks' : slope
  $('#terrain-title').style.backgroundImage = 'url(' + image + '.webp)'
  $('#mode-title').style.backgroundImage =
    'url(setup/' + (ride === 'board' ? '' : ride + '-') + run + '.webp)'
  $('#weather-title').style.backgroundImage = 'url(setup/' + (night ? 'night-' : '') + weather + '.webp)'
  $('#weather span').textContent = night ? 'Clear' : 'Sunny'
  $('#night').setAttribute('aria-pressed', String(night))
  for (const button of picker.querySelectorAll(
    '.choices button:not(#night,[data-collection]), #rides button',
  )) {
    const field = Object.keys(button.dataset)[0]
    button.setAttribute('aria-pressed', String(button.dataset[field] === pending[field]))
  }
  $('#setup .keys .steer').textContent = ride === 'sled' ? 'Steer' : 'Carve'
  $('#setup .keys i').textContent = ride === 'sled' ? 'Hop / throttle' : 'Jump / tuck'
  $('#setup .touch').textContent =
    ride === 'sled' ? 'Drag to steer · Hold Gas to accelerate' : 'Drag to carve · Hold Jump to tuck'
  $('#records span').textContent = pending.ghost ? 'Ghost · ' + pending.ghost.name : 'Records'
  const best = bestFor(eventFor(pending))
  $('#best-name').textContent = best ? ' · ' + best.name : ''
  $('#record').textContent = best ? formatBest(best, run) : run === 'freestyle' ? '— pts' : '–:––.––'
}
$('#rides').onclick = $('.choices').onclick = (e) => {
  const button = e.target.closest('button')
  if (!button) return
  if (button.dataset.collection) {
    const id = lastRoute[button.dataset.collection]
    if (pending.slope !== id) pending.ghost = null
    pending.slope = id
    refresh()
    revealRoute()
    return
  }
  if (button.id === 'night') pending.night = !pending.night
  else {
    const field = Object.keys(button.dataset)[0]
    if (field !== 'weather' && pending[field] !== button.dataset[field]) pending.ghost = null
    Object.assign(pending, button.dataset)
  }
  refresh()
  if (button.dataset.slope) revealRoute()
}
$('#start').onclick = async () => {
  picker.close()
  audio.wake()
  if (draw && ['slope', 'run', 'ride', 'weather', 'night'].every((k) => current[k] === pending[k])) {
    current = pending
    return ride(true)
  }
  const { run: mode, slope: id, weather, night, ride: equipment } = pending
  change('loading')
  loading.value = 0
  const slope = destinations[id]
  $('#loading span').textContent = slope.name
  try {
    const terrain = tour[id] ? 2 : 0
    loading.max = 12
    const next = start(mode, await courseFor(id, mode), equipment)
    load ??= createView(canvas)
    draw = await load(
      next.course,
      ({ completed, total }) => {
        // Reserve two steps for course geometry and the first frame.
        loading.max = terrain + total + 2
        loading.value = terrain + completed
      },
      weather,
      night,
      equipment,
    )
    loading.value = loading.max - 1
    await new Promise(requestAnimationFrame)
    const renderer = draw(next, elapsed, 0, false)
    loading.value = loading.max
    await new Promise(requestAnimationFrame)
    r = next
    body.dataset.mode = renderer
    body.dataset.run = mode
    body.dataset.slope = id
    $('#slope b').textContent = slope.name
    $('#distance').textContent = distance(slope.finish)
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
    document.title = 'Alpenglow · ' + slope.name
    canvas.setAttribute('aria-label', 'Descent on ' + slope.name)
    $('#objective').textContent = {
      freeride:
        slope.hint ??
        {
          ambre: 'Link carves and close calls for speed.',
          cape: sled ? 'Hold the throttle over the rollers.' : 'Tuck over two rollers. Pop off the third.',
          birch: 'Carve through the trees to the frozen lake.',
          gorge: 'Ride the banks to carry speed through bends.',
          bell: 'Take the lit jumps or follow the winding piste.',
        }[id],
      freestyle: matchMedia('(pointer:coarse)').matches
        ? 'Swipe sideways to spin or vertically to flip.'
        : 'In air, X for 180°, ← → for 360°, ↑ ↓ to flip.',
      race: 'Miss a gate and add two seconds.',
    }[mode]
    accumulator = 0
    change('riding')
  } catch (error) {
    console.error(error)
    $('#loading').hidden = true
    $('#error').hidden = false
  }
}
function run() {
  function frame(now) {
    if (picker.open || state === 'loading') return requestAnimationFrame(frame)
    const delta = clamp((now - last) / 1000, 0, 0.1)
    last = now
    const back = held('ArrowDown', 'KeyS')
    const brake = back || !!pointer?.brake
    if (active()) {
      const heldSpin = Number(held('ArrowRight', 'KeyD')) - Number(held('ArrowLeft', 'KeyA'))
      const heldFlip = Number(held('ArrowUp', 'KeyW')) - Number(back)
      const before = r.hits
      accumulator += delta
      while (accumulator >= dt) {
        advance(r, {
          turn: pointer?.turn ?? heldSpin,
          heldSpin,
          heldFlip,
          brake,
          jump,
          spin,
          flip,
          tuck: preload != null,
          drift: held('ShiftLeft', 'ShiftRight'),
          grab: grab || held('KeyG') || grabShifts.size > 0,
        })
        capture(r)
        // Keep the hold through natural air. Give the rider a moment to
        // stand up on landing without springing straight back off the snow.
        if (preload && r.air) preload.readyAt = r.time + 0.25
        if (!r.air && grabShifts.size) grabShifts.clear()
        spin = flip = 0
        jump = false
        accumulator -= dt
      }
      audio.update(r, brake, before !== r.hits)
      updateStats()
      if (r.finished) change('finished')
    } else if (state === 'finished') {
      accumulator += delta
      while (accumulator >= dt) {
        coast(r)
        accumulator -= dt
      }
    }
    if (state !== 'paused') elapsed += delta
    const mode = draw(r, elapsed, state === 'paused' ? 0 : delta, brake, current.ghost)
    if (body.dataset.mode !== mode) body.dataset.mode = mode
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}

setup()
run()

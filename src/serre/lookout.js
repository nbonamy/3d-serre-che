import { Vector3 } from 'three'
import { selfie, caption } from './adventure/lens.js'
import { shutter } from './adventure/photos.js'
import { visiblePeaks } from './peaks.js'
import { treeCover, unobstructed } from './sightlines.js'
import './lookout.css'

const $ = s => document.querySelector(s)
const deg = Math.PI / 180
const difference = a => Math.atan2(Math.sin(a), Math.cos(a))
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const eye = 2.5
const cardinals = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
const arrows = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }

export function panorama(rider, reset, passport) {
  const view = $('#lookout'), skyline = $('#skyline'), compass = $('#compass')
  const point = new Vector3()
  const capture = shutter(passport)
  const touches = new Map()
  const held = new Set()
  let sweep, dx = 0, dy = 0
  let peaks = [], heading, tilt, fov, x, n, clear, last, photo, self, covered
  function stopPan() {
    held.clear()
    sweep = null
    dx = dy = 0
  }
  function centre(p) {
    heading = p.heading
    tilt = p.tilt
  }
  function glide(p) {
    stopPan()
    const yaw = difference(p.heading - heading), pitch = p.tilt - tilt
    const duration = Math.min(0.65, 0.18 + Math.hypot(yaw, pitch) / 5)
    sweep = { heading, tilt, yaw, pitch, duration, time: 0, target: p }
  }
  // Follow the game clock instead of the operating system's key repeat.
  // Smooth the last few pixels of a drag without introducing free spin.
  function pan(delta) {
    if (sweep) {
      sweep.time += delta
      if (sweep.time >= sweep.duration) {
        centre(sweep.target)
        sweep = null
        return
      }
      const t = sweep.time / sweep.duration
      const eased = t * t * (3 - 2 * t)
      heading = sweep.heading + sweep.yaw * eased
      tilt = sweep.tilt + sweep.pitch * eased
      return
    }
    if (held.size) {
      const step = fov * deg * 1.2 * delta / Math.sqrt(held.size)
      for (const [x, y] of held) {
        dx += x * step
        dy += y * step
      }
    }
    if (!dx && !dy) return
    const fraction = Math.max(Math.abs(dx), Math.abs(dy)) < 0.00001 ? 1 : 1 - Math.exp(-32 * delta)
    heading += dx * fraction
    tilt = clamp(tilt + dy * fraction, -1.3, 1.3)
    dx *= 1 - fraction
    dy *= 1 - fraction
  }
  function survey(r, camera, tiles) {
    x = r.x
    n = r.s
    last = null
    peaks = clear ? unobstructed(visiblePeaks(r.course.terrain, x, n, r.y + eye), camera.position, tiles, covered) : []
    skyline.replaceChildren()
    for (const p of peaks) {
      const pin = document.createElement('button')
      const title = document.createElement('strong')
      title.textContent = p.name
      const info = document.createElement('span')
      const far = p.distance >= 1000
      const distance = far ? (p.distance / 1000).toFixed(1) + ' km' : Math.round(p.distance) + ' m'
      info.textContent = p.altitude.toLocaleString('en-US') + ' m  ·  ' + distance + ' away'
      pin.append(title, info)
      pin.onclick = () => glide(p)
      p.pin = pin
      skyline.append(pin)
    }
    for (const p of peaks) p.width = p.pin.offsetWidth
    $('#peak-left').parentNode.hidden = !peaks.length
  }
  function lens(portrait, keep = false) {
    stopPan()
    const r = rider()
    self = portrait
    if (!keep) {
      fov = self ? 46 : 54
      heading = self ? r.board + Math.PI + 0.26 : r.heading
      tilt = self ? -0.15 : -0.1
    }
    $('#selfie').setAttribute('aria-pressed', self)
    $('#scenery').setAttribute('aria-pressed', !self)
  }
  function photograph(portrait, keep = false) {
    photo = true
    view.classList.add('photograph')
    view.ariaLabel = 'Photo mode'
    lens(portrait, keep)
    const { piste, area, altitude } = caption(passport.book, rider())
    $('#camera-title').textContent = [area, piste, altitude.toLocaleString('en-US') + ' m'].join(' · ')
    $('#shutter').focus({ preventScroll: true })
  }
  function open(settings, camera = false) {
    if (view.open) return
    stopPan()
    reset()
    capture.reset()
    const r = rider()
    photo = false
    view.classList.remove('photograph')
    view.ariaLabel = 'Mountain panorama'
    fov = 48
    heading = r.heading
    tilt = 0.02
    clear = settings.weather === 'sunny' && !settings.night
    peaks = []
    x = null
    if (camera) photograph(true)
    view.showModal()
    if (camera) $('#shutter').focus()
    else compass.focus()
  }
  function cycle(sign) {
    const from = sweep?.target.heading ?? heading
    let best = Infinity, pick
    for (const p of peaks) {
      let d = sign * difference(p.heading - from)
      if (d < 0.0001) d += Math.PI * 2
      if (d < best) {
        best = d
        pick = p
      }
    }
    glide(pick ?? { heading: from + sign * Math.PI / 6, tilt })
  }
  function zoom(factor) {
    fov = clamp(fov * factor, 13, 75)
  }
  function aim(camera, tiles, trees) {
    const r = rider()
    if (photo && self) return selfie(camera, r, heading, tilt, fov)
    camera.position.set(r.x, r.y + eye, -r.s)
    if (!photo && (x == null || Math.hypot(r.x - x, r.s - n) > 5)) {
      const first = x == null
      if (clear && trees) covered ??= treeCover(trees)
      survey(r, camera, tiles)
      if (first && peaks.length) {
        const nearby = peaks.filter(p => p.distance < 850).sort((a,b) => a.distance - b.distance)[0]
        const angle = p => Math.abs(difference(p.heading - heading))
        const ahead = peaks.filter(p => angle(p) < fov * deg * camera.aspect * 0.34)
        if (nearby) centre(nearby)
        else if (!ahead.length) centre(peaks.reduce((a,b) => angle(a) < angle(b) ? a : b))
        // Keep the rider's bearing, leaving sky for labels above a steep valley wall.
        else tilt = Math.max(tilt, Math.max(...ahead.map(p => p.tilt)) - fov * deg * 0.15)
      }
    }
    camera.rotation.set(tilt, -heading, 0, 'YXZ')
    camera.fov = fov
    // At full zoom the riding near plane quantises distant slopes into
    // visible bands. The panorama eye sits 2.5 m above the snow.
    camera.near = Math.min(1.65, 38 / fov)
  }
  function label(camera, guest, tiles, canvas) {
    if (photo) return capture.frame(rider(), self, camera, guest, tiles, canvas)
    if (last && last.heading === heading && last.tilt === tilt && last.fov === fov &&
        last.width === innerWidth && last.height === innerHeight && camera.position.equals(last.position)) return
    last = { heading, tilt, fov, width: innerWidth, height: innerHeight, position: camera.position.clone() }
    const degrees = (Math.round(heading / deg) % 360 + 360) % 360
    const bearing = cardinals[Math.round(degrees / 45) % 8] + '  ' + String(degrees).padStart(3, '0') + '°'
    if (compass.textContent !== bearing) compass.textContent = bearing
    // Honour the peak under the compass. Elsewhere prefer the higher
    // silhouette over its shoulders, even when the latter are closer.
    const placed = []
    const width = innerWidth, height = innerHeight
    const byAngle = p => Math.abs(difference(p.heading - heading))
    const priority = p => byAngle(p) < 0.001 ? Infinity : p.tilt
    peaks.sort((a,b) => priority(b) - priority(a) || byAngle(a) - byAngle(b))
    for (const p of peaks) {
      point.set(p.at[0], p.height, -p.at[1]).project(camera)
      const u = (1 + point.x) * width / 2, v = (1 - point.y) * height / 2
      const half = p.width / 2 + 8
      let stem = 0
      if (Math.abs(point.z) <= 1 && u >= half && u <= width - half && v >= 100 && v <= height - 90) {
        for (const length of [42, 110]) {
          const y = v - length
          if (y < 110) break
          if (placed.some(q => Math.abs(u - q.u) < half + q.half && (Math.abs(y - q.y) < 60 || Math.abs(u - q.u) < half))) continue
          placed.push({ u, y, half })
          stem = length
          break
        }
      }
      // Move visible pins with the projected summit, keeping focus intact.
      const pin = p.pin
      if (pin.hidden !== !stem) pin.hidden = !stem
      if (!stem) continue
      pin.style.translate = u + 'px ' + (v - stem) + 'px'
      pin.style.setProperty('--stem', stem + 'px')
    }
  }

  $('#peak-photo').onclick = () => photograph(false, true)
  $('#photo-out').onclick = () => zoom(1.24)
  $('#photo-in').onclick = () => zoom(1 / 1.24)
  $('#photo-home').onclick = () => lens(self)
  $('#selfie').onclick = () => lens(true)
  $('#scenery').onclick = () => lens(false)
  $('#close-camera').onclick = () => view.close()
  $('#peak-left').onclick = () => cycle(-1)
  $('#peak-right').onclick = () => cycle(1)
  $('#peak-minus').onclick = () => zoom(1.3)
  $('#peak-plus').onclick = () => zoom(1 / 1.3)
  $('#back-to-snow').onclick = () => view.close()
  view.onclose = () => {
    if (view.open) return
    stopPan()
    touches.clear()
    skyline.replaceChildren()
  }
  view.onkeydown = e => {
    // WebKit can leave the last modal focused for the next key press.
    if (!view.open || e.altKey || e.ctrlKey || e.metaKey) return
    e.stopPropagation()
    if (e.code === 'KeyF' && !e.repeat && !e.shiftKey) return photo ? view.close() : photograph(false, true)
    if (photo) {
      if (e.code === 'KeyB' && !e.repeat) return passport.open('photos')
      if (e.code === 'KeyX' && !e.repeat && !e.shiftKey) return lens(!self)
      if (e.code === 'KeyR' && !e.repeat) return lens(self)
      if (e.code === 'Space') {
        e.preventDefault()
        if (!e.repeat) capture.press()
        return
      }
    }
    if (e.code === 'KeyV' && !e.repeat) return view.close()
    if (e.key === '+' || e.key === '=') zoom(0.9)
    if (e.key === '-') zoom(1.1)
    const arrow = arrows[e.key]
    if (!arrow) return
    e.preventDefault()
    if (e.repeat || held.has(arrow)) return
    sweep = null
    held.add(arrow)
    // A quick tap can start and end between two rendered frames.
    dx += arrow[0] * fov * deg / 48
    dy += arrow[1] * fov * deg / 48
  }
  view.onkeyup = e => { held.delete(arrows[e.key]) }
  addEventListener('blur', stopPan)
  view.onpointerdown = e => {
    if (e.target.closest('button,a') || e.button !== 0 || touches.size >= 2) return
    if (sweep || held.size) stopPan()
    view.setPointerCapture(e.pointerId)
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
  }
  view.onpointermove = e => {
    const p = touches.get(e.pointerId)
    if (!p) return
    if (touches.size > 1) {
      const other = [...touches.values()].find(q => q !== p)
      const before = Math.hypot(p.x - other.x, p.y - other.y)
      const after = Math.hypot(e.clientX - other.x, e.clientY - other.y)
      if (before && after) zoom(before / after)
    } else {
      const scale = fov * deg / innerHeight
      dx -= (e.clientX - p.x) * scale
      dy += (e.clientY - p.y) * scale
    }
    p.x = e.clientX
    p.y = e.clientY
  }
  view.onlostpointercapture = e => touches.delete(e.pointerId)
  view.onwheel = e => zoom(Math.exp(e.deltaY * 0.001))
  return {
    open, close: () => view.close(), isOpen: () => view.open, isPhoto: () => photo, pan, aim, label,
    get capturing() { return photo && capture.pending },
  }
}

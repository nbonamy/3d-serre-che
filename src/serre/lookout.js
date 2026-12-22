import { Vector3 } from 'three'
import { visiblePeaks } from './peaks.js'
import { unobstructed } from './sightlines.js'
import './lookout.css'

const $ = s => document.querySelector(s)
const deg = Math.PI / 180
const difference = a => Math.atan2(Math.sin(a), Math.cos(a))
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const eye = 2.5
const cardinals = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']

export function panorama(rider, reset) {
  const view = $('#lookout'), skyline = $('#skyline'), compass = $('#compass')
  const point = new Vector3()
  let peaks = [], heading, tilt, fov, drag, x, n, clear, last
  function centre(p) {
    heading = p.heading
    tilt = p.tilt
  }
  function survey(r, camera, tiles) {
    x = r.x
    n = r.s
    last = null
    peaks = clear ? unobstructed(visiblePeaks(r.course.terrain, x, n, r.y + eye), camera.position, tiles) : []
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
      pin.onclick = () => centre(p)
      p.pin = pin
      skyline.append(pin)
    }
    for (const p of peaks) p.width = p.pin.offsetWidth
    $('#peak-left').parentNode.hidden = !peaks.length
  }
  function open(settings) {
    if (view.open) return
    reset()
    const r = rider()
    fov = 48
    heading = r.heading
    tilt = 0.02
    clear = settings.weather === 'sunny' && !settings.night
    peaks = []
    x = null
    view.showModal()
    compass.focus()
  }
  function cycle(sign) {
    let best = Infinity, pick
    for (const p of peaks) {
      let d = sign * difference(p.heading - heading)
      if (d < 0.0001) d += Math.PI * 2
      if (d < best) {
        best = d
        pick = p
      }
    }
    if (pick) centre(pick)
    else heading += sign * Math.PI / 6
  }
  function zoom(factor) {
    fov = clamp(fov * factor, 13, 75)
  }
  function aim(camera, tiles) {
    const r = rider()
    camera.position.set(r.x, r.y + eye, -r.s)
    if (x == null || Math.hypot(r.x - x, r.s - n) > 5) {
      const first = x == null
      survey(r, camera, tiles)
      if (first && peaks.length) {
        const nearby = peaks.filter(p => p.distance < 850).sort((a,b) => a.distance - b.distance)[0]
        const angle = p => Math.abs(difference(p.heading - heading))
        if (nearby) centre(nearby)
        else if (!peaks.some(p => angle(p) < fov * deg * camera.aspect * 0.34)) {
          centre(peaks.reduce((a,b) => angle(a) < angle(b) ? a : b))
        }
      }
    }
    camera.rotation.set(tilt, -heading, 0, 'YXZ')
    camera.fov = fov
  }
  function label(camera) {
    if (last && last.heading === heading && last.tilt === tilt && last.fov === fov &&
        last.width === innerWidth && last.height === innerHeight && camera.position.equals(last.position)) return
    last = { heading, tilt, fov, width: innerWidth, height: innerHeight, position: camera.position.clone() }
    const degrees = (Math.round(heading / deg) % 360 + 360) % 360
    const bearing = cardinals[Math.round(degrees / 45) % 8] + '  ' + String(degrees).padStart(3, '0') + '°'
    if (compass.textContent !== bearing) compass.textContent = bearing
    // Keep the most central summit first. Move a crowded name up one
    // line, or hide it until a pan or zoom separates the two peaks.
    const placed = []
    const width = innerWidth, height = innerHeight
    const byAngle = p => Math.abs(difference(p.heading - heading))
    peaks.sort((a,b) => byAngle(a) - byAngle(b))
    for (const p of peaks) {
      point.set(p.at[0], p.height, -p.at[1]).project(camera)
      const u = (1 + point.x) * width / 2, v = (1 - point.y) * height / 2
      const half = p.width / 2 + 8
      const pin = p.pin
      pin.hidden = true
      if (point.z < -1 || point.z > 1 || u < half || u > width - half || v < 100 || v > height - 90) continue
      for (const stem of [42, 110]) {
        const y = v - stem
        if (y < 110) break
        if (placed.some(q => Math.abs(u - q.u) < half + q.half && (Math.abs(y - q.y) < 60 || Math.abs(u - q.u) < half))) continue
        pin.style.left = u + 'px'
        pin.style.top = y + 'px'
        pin.style.setProperty('--stem', stem + 'px')
        pin.hidden = false
        placed.push({ u, y, half })
        break
      }
    }
  }

  $('#peak-left').onclick = () => cycle(-1)
  $('#peak-right').onclick = () => cycle(1)
  $('#peak-minus').onclick = () => zoom(1.3)
  $('#peak-plus').onclick = () => zoom(1 / 1.3)
  $('#back-to-snow').onclick = () => view.close()
  view.onclose = () => {
    if (view.open) return
    drag = null
    skyline.replaceChildren()
  }
  view.onkeydown = e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    e.stopPropagation()
    if (e.code === 'KeyV' && !e.repeat) return view.close()
    if (e.key === '+' || e.key === '=') zoom(0.9)
    if (e.key === '-') zoom(1.1)
    if (e.key === 'ArrowLeft') heading -= fov * deg / 12
    if (e.key === 'ArrowRight') heading += fov * deg / 12
    if (e.key === 'ArrowUp') tilt = Math.min(1.3, tilt + fov * deg / 12)
    if (e.key === 'ArrowDown') tilt = Math.max(-1.3, tilt - fov * deg / 12)
    if (e.key.startsWith('Arrow')) e.preventDefault()
  }
  view.onpointerdown = e => {
    if (!e.isPrimary || e.target.closest('button')) return
    view.setPointerCapture(e.pointerId)
    drag = { id:e.pointerId, x:e.clientX, y:e.clientY, heading, tilt }
  }
  view.onpointermove = e => {
    if (drag?.id !== e.pointerId) return
    const scale = fov * deg / innerHeight
    heading = drag.heading - (e.clientX - drag.x) * scale
    tilt = clamp(drag.tilt + (e.clientY - drag.y) * scale, -1.3, 1.3)
  }
  view.onlostpointercapture = () => { drag = null }
  view.onwheel = e => zoom(Math.exp(e.deltaY * 0.001))
  return { open, close: () => view.close(), isOpen: () => view.open, aim, label }
}

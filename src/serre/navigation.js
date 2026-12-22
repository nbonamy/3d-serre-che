import './navigation.css'
import { itinerary, nextTurn } from './routing.js'

const $ = s => document.querySelector(s)
const distance = d => d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km'
const ink = { black: '#142139', blue: '#1d84ff', green: '#0dbb78', red: '#ed3048' }
const range = (r, lift) => Math.hypot(lift.from.point[0] - r.x, lift.from.point[1] - r.s)

function drawMap(canvas, r, route, target, large) {
  const { network } = r.course
  const ctx = canvas.getContext('2d')
  const w = canvas.width, h = canvas.height
  const angle = large ? 0 : r.heading
  const cos = Math.cos(angle), sin = Math.sin(angle)
  let x = r.x, y = r.s, scale = 0.62
  if (large) {
    const points = [...network.nodes.values()].filter(p => p.in.length || p.out.length).map(p => p.point)
    const xs = points.map(p => p[0]), ys = points.map(p => p[1])
    const left = Math.min(r.x, ...xs), right = Math.max(r.x, ...xs)
    const low = Math.min(r.s, ...ys), high = Math.max(r.s, ...ys)
    x = (left + right) / 2
    y = (low + high) / 2
    scale = Math.min((w - 180) / (right - left), (h - 110) / (high - low))
  }
  function pixel(e, n) {
    return [w / 2 + scale * ((e - x) * cos - (n - y) * sin),
      (large ? 0.5 : 0.7) * h - scale * ((e - x) * sin + (n - y) * cos)]
  }
  function path(points, color, size) {
    ctx.beginPath()
    for (const p of points) ctx.lineTo(...pixel(...p))
    ctx.lineWidth = size
    ctx.strokeStyle = color
    ctx.stroke()
  }
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, w, h)
  ctx.lineCap = ctx.lineJoin = 'round'
  if (!large) {
    ctx.beginPath()
    ctx.arc(w / 2, h / 2, 175, 0, Math.PI * 2)
    ctx.clip()
    ctx.fillStyle = '#0a1c364b'
    ctx.fillRect(0, 0, w, h)
  }
  ctx.setLineDash([5, 9])
  for (const lift of network.lifts.values()) path(lift.points, large ? '#122944b3' : '#f7d67a', 3)
  ctx.setLineDash([])
  for (const edge of network.edges.values()) {
    if (!large && Math.hypot(edge.from.point[0] - r.x, edge.from.point[1] - r.s) > edge.length + 580) continue
    path(edge.points, large ? '#f5fbff' : '#101f39aa', large ? 7 : 12)
    path(edge.points, ink[edge.sign?.[2]] ?? '#adbacc', large ? 4 : 8)
  }
  for (const edge of route) {
    if (!edge.segments) break
    path(edge.points, large ? '#ff601b' : '#fff', large ? 5 : 4)
  }
  for (const lift of network.lifts.values()) {
    const [u, v] = pixel(...lift.from.point)
    ctx.fillStyle = lift === target ? '#ff6024' : '#102644'
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(u, v, lift === target ? 12 : 8, 0, 2 * Math.PI)
    ctx.fill()
    ctx.stroke()
    if (large && (lift === target || network.lifts.size < 10)) {
      ctx.font = 'bold 22px sans-serif'
      ctx.textAlign = u < w / 2 ? 'left' : 'right'
      const dx = u + (u < w / 2 ? 18 : -18)
      ctx.strokeText(lift.name, dx, v + 6)
      ctx.fillStyle = '#122644'
      ctx.fillText(lift.name, dx, v + 6)
    }
  }
  ctx.translate(...pixel(r.x, r.s))
  ctx.rotate(r.heading - angle)
  ctx.beginPath()
  ctx.moveTo(0, -21)
  ctx.lineTo(17, 18)
  ctx.lineTo(0, 12)
  ctx.lineTo(-17, 18)
  ctx.closePath()
  ctx.fillStyle = '#ff5924'
  ctx.strokeStyle = 'white'
  ctx.lineWidth = 3
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}

export function navigation(canvas, rider, reset) {
  const map = $('#resort-map')
  const search = $('#lift-search')
  const list = $('#lift-list')
  const board = $('#board')
  let last, leg, active, target, route, pinned
  function nearby() {
    const r = rider()
    return !r.air && r.course.network.boarding(r.x, r.s, target?.id)
  }
  function update(r) {
    const { network } = r.course
    if (last !== r || leg !== r.leg) {
      if (last !== r || target?.exit.id === r.exit) pinned = false
      last = r
      leg = r.leg
      active = null
      if (!pinned) {
        const toForet = ['hub/depart', 'hub/queue'].includes(r.exit)
        target = network.lifts.get(toForet ? 'villeneuve/foret' : 'chantemerle/serre-chevalier')
      }
    }
    const edge = network.edges.get(r.line)
    if (active !== edge) {
      active = edge
      route = edge ? [edge, ...itinerary(edge.to, target.from)] : []
    }
  }
  function draw(r) {
    update(r)
    const here = r.course.network.locate(r.x, r.s, r.line, r.heading)
    const lift = nearby()
    const turn = nextTurn(route, here?.s ?? 0)
    const first = lift || route.find(edge => !edge.segments) || target
    const d = range(r, first)
    const direct = Math.atan2(first.from.point[0] - r.x, first.from.point[1] - r.s) - r.heading
    const arrow = ['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(direct * 4 / Math.PI) % 8 + 8) % 8]
    const message = turn && turn.distance < 230 && !lift
      ? turn.arrow + ' ' + turn.name + ' · ' + distance(turn.distance)
      : arrow + ' ' + first.name + ' · ' + distance(d)
    $('#guide b').textContent = message
    $('#guide small').textContent = (turn && turn.distance < 230 && !lift ? target.name + ' · ' : '') + 'Lift map'
    board.hidden = !lift
    if (lift) $('#board span').textContent = 'Take ' + lift.name
    drawMap(canvas, r, route, target, false)
  }
  function results() {
    const r = rider()
    const { network } = r.course
    list.replaceChildren()
    const plain = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    const sorted = [...network.lifts.values()].sort((a,b) => range(r,a)-range(r,b))
    for (const lift of sorted) {
      const area = network.catalog.sectors[lift.id.split('/')[0]]
      if (!plain(lift.name + ' ' + area).includes(plain(search.value.trim()))) continue
      const button = document.createElement('button')
      button.dataset.lift = lift.id
      button.setAttribute('aria-pressed', String(lift === target))
      button.textContent = lift.name
      const detail = document.createElement('small')
      detail.textContent = area + ' · ' + distance(range(r, lift))
      button.append(detail)
      button.onclick = () => {
        target = lift
        pinned = true
        active = null
        map.close()
      }
      list.append(button)
    }
    if (!list.childElementCount) list.textContent = 'No lifts found'
  }
  function open() {
    const r = rider()
    update(r)
    reset()
    search.value = ''
    results()
    map.showModal()
    drawMap(map.querySelector('canvas'), r, route, target, true)
  }
  map.onclose = reset
  search.oninput = results
  $('#map-close').onclick = () => map.close()
  map.onkeydown = e => {
    if (e.code === 'KeyL' && e.target !== search) map.close()
  }
  return { draw, nearby, open, isOpen: () => map.open }
}

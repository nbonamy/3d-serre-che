import { panorama } from './projection.js'
import { grades, paint } from './atlas.js'

const range = (e, n, p) => Math.hypot(p[0] - e, p[1] - n)
function line(ctx, points, pixel, color, size) {
  ctx.beginPath()
  for (const point of points) ctx.lineTo(...pixel(point))
  ctx.lineWidth = size
  ctx.strokeStyle = color
  ctx.stroke()
}
function marker(ctx, u, v, selected, size) {
  ctx.fillStyle = selected ? '#ff6024' : '#102644'
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = size * 0.35
  ctx.beginPath()
  ctx.arc(u, v, selected ? size * 1.5 : size, 0, 2 * Math.PI)
  ctx.fill()
  ctx.stroke()
}
function player(ctx, u, v, angle, scale) {
  ctx.save()
  ctx.translate(u, v)
  ctx.rotate(angle)
  ctx.scale(scale, scale)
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

// The live map turns with the skier and only spends time drawing nearby lines.
export function miniMap(canvas, r, route, target) {
  const { network } = r.course
  const ctx = canvas.getContext('2d')
  const w = canvas.width, h = canvas.height
  const cos = Math.cos(r.heading), sin = Math.sin(r.heading)
  function pixel([e, n]) {
    return [w / 2 + 0.62 * ((e - r.x) * cos - (n - r.s) * sin),
      0.7 * h - 0.62 * ((e - r.x) * sin + (n - r.s) * cos)]
  }
  ctx.save()
  ctx.resetTransform()
  ctx.clearRect(0, 0, w, h)
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.arc(w / 2, h / 2, 175, 0, Math.PI * 2)
  ctx.clip()
  ctx.fillStyle = '#0a1c364b'
  ctx.fillRect(0, 0, w, h)
  ctx.setLineDash([5, 9])
  for (const lift of network.lifts.values()) {
    if (range(r.x, r.s, lift.from.point) > range(...lift.to.point, lift.from.point) + 580) continue
    line(ctx, lift.points, pixel, '#f7d67a', 3)
  }
  ctx.setLineDash([])
  for (const edge of network.edges.values()) {
    if (range(r.x, r.s, edge.from.point) > edge.length + 580) continue
    line(ctx, edge.points, pixel, '#101f39aa', 12)
    line(ctx, edge.points, pixel, grades[edge.sign?.[2]] ?? '#adbacc', 8)
  }
  for (const edge of route) {
    if (!edge.segments) break
    if (range(r.x, r.s, edge.from.point) < edge.length + 580) line(ctx, edge.points, pixel, '#fff', 4)
  }
  for (const lift of network.lifts.values()) {
    if (range(r.x, r.s, lift.from.point) < 510)
      marker(ctx, ...pixel(lift.from.point), lift === target, 8)
  }
  player(ctx, w / 2, h * 0.7, 0, 1)
  ctx.restore()
}

// The pause map uses exactly the same projection as the start screen.
// Pins on this map point to boarding areas, not lift exits.
export function largeMap(canvas, atlas, r, route, target, items) {
  const w = canvas.clientWidth, h = canvas.clientHeight
  const ctx = canvas.getContext('2d')
  function pixel([e, n]) {
    const [u, v] = panorama(e, n, r.course.ground(e, n))
    return [u * w, v * h]
  }
  paint(canvas, atlas, ([u, v]) => [w * u / 10000, h * v / 10000],
    target.colour ? { piste: target.id } : { lift: target.id })
  for (const edge of route) {
    if (!edge.segments) ctx.setLineDash([5, 4])
    line(ctx, edge.points, pixel, 'white', 5)
    line(ctx, edge.points, pixel, '#fa5918', 3)
    ctx.setLineDash([])
  }
  const pins = items.map(item => {
    const [x, y] = pixel(item.from.point)
    marker(ctx, x, y, false, 4.3)
    return { item, x, y }
  })
  const [u, v] = pixel(target.from.point)
  marker(ctx, u, v, true, 6)
  ctx.font = 'bold 14px "Inter Variable", sans-serif'
  ctx.textAlign = u < w / 2 ? 'left' : 'right'
  ctx.strokeStyle = '#122644'
  ctx.lineWidth = 4
  const dx = u + (u < w / 2 ? 13 : -13)
  ctx.strokeText(target.name, dx, v + 5)
  ctx.fillStyle = 'white'
  ctx.fillText(target.name, dx, v + 5)
  const [x, y] = pixel([r.x, r.s])
  const [a, b] = pixel([r.x + 5 * Math.sin(r.heading), r.s + 5 * Math.cos(r.heading)])
  player(ctx, x, y, Math.atan2(a - x, y - b), 0.63)
  return pins
}

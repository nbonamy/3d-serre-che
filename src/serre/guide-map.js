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
function player(ctx, u, v, angle, scale, color = '#ff5924') {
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
  ctx.fillStyle = color
  if (color === '#26adff') {
    ctx.strokeStyle = '#102644'
    ctx.lineWidth = 6
    ctx.stroke()
  }
  ctx.strokeStyle = 'white'
  ctx.lineWidth = 3
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}

// The live map turns with the skier and only spends time drawing nearby lines.
export function miniMap(canvas, r, route, target, partner) {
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
    if (range(r.x, r.s, edge.from.point) > edge.length + 580) continue
    if (edge === network.hike) {
      ctx.setLineDash([12, 12])
      line(ctx, edge.points, pixel, '#162640', 11)
      line(ctx, edge.points, pixel, '#ffdc72', 6)
      ctx.setLineDash([])
    } else line(ctx, edge.points, pixel, '#fff', 4)
  }
  for (const lift of network.lifts.values()) {
    if (range(r.x, r.s, lift.from.point) < 510)
      marker(ctx, ...pixel(lift.from.point), lift === target, 8)
  }
  if (partner) {
    // Keep an off-map partner on the rim, pointing toward their position.
    const [x, y] = pixel([partner.x, partner.s])
    const dx = x - w / 2, dy = y - h / 2
    const radius = Math.hypot(dx, dy)
    if (radius > 150) {
      player(ctx, w / 2 + 150 * dx / radius, h / 2 + 150 * dy / radius, Math.atan2(dx, -dy), 0.82, '#26adff')
    } else player(ctx, x, y, partner.heading - r.heading, 0.94, '#26adff')
  }
  player(ctx, w / 2, h * 0.7, 0, 1)
  ctx.restore()
}

// The pause map uses exactly the same projection as the start screen.
// Route pins indicate boarding areas. Teleport pins indicate departures.
export function largeMap(canvas, atlas, r, route, target, groups, partner, view) {
  const w = canvas.clientWidth, h = canvas.clientHeight
  const ctx = canvas.getContext('2d')
  const project = view.projection(w, h)
  const pixel = ([e, n]) => project(...panorama(e, n, r.course.ground(e, n)))
  paint(canvas, atlas, ([u, v]) => project(u / 10000, v / 10000),
    { zoom: view.zoom, [target?.colour ? 'piste' : 'lift']: target?.id })
  for (const edge of route) {
    if (!edge.segments || edge === r.course.network.hike) ctx.setLineDash([5, 4])
    line(ctx, edge.points, pixel, 'white', 5)
    line(ctx, edge.points, pixel, '#fa5918', 3)
    ctx.setLineDash([])
  }
  const pins = []
  for (const [node, group] of groups) {
    const [x, y] = pixel(node.point)
    const shared = group.length > 1
    marker(ctx, x, y, false, shared ? 7 : 4.3)
    if (shared) {
      ctx.fillStyle = 'white'
      ctx.fillRect(x - 4, y - 1, 8, 2)
      ctx.fillRect(x - 1, y - 4, 2, 8)
    }
    pins.push({ item: group[0], x, y })
  }
  const destination = target && pixel(target.from.point)
  // Two Prorel stages share one station. Keep transfer numbers legible
  // beside the player and draw a leader back to the exact boarding point.
  const occupied = [pixel([r.x, r.s])]
  if (destination) occupied.push(destination)
  if (partner) occupied.push(pixel([partner.x, partner.s]))
  let number = 0
  for (const edge of route) {
    if (edge.segments) continue
    const [a, b] = pixel(edge.from.point)
    const offset = [[0, 0], [0, -28], [28, 0], [-28, 0], [0, 28]].find(([dx, dy]) =>
      a + dx >= 10 && a + dx <= w - 10 && b + dy >= 30 && b + dy <= h - 10 &&
      occupied.every(([x, y]) => Math.hypot(a + dx - x, b + dy - y) > 24))
    const [dx, dy] = offset ?? [0, 0]
    const x = a + dx, y = b + dy
    occupied.push([x, y])
    if (dx || dy) {
      ctx.beginPath()
      ctx.moveTo(a, b)
      ctx.lineTo(x, y)
      ctx.strokeStyle = '#10233e'
      ctx.lineWidth = 2
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.arc(x, y, 9, 0, 2 * Math.PI)
    ctx.fillStyle = '#ffd26e'
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = ctx.fillStyle = '#10233e'
    ctx.stroke()
    ctx.textAlign = 'center'
    ctx.font = 'bold 12px "Inter Variable", sans-serif'
    ctx.fillText(String(++number), x, y + 4)
  }
  if (destination) {
    const [u, v] = destination
    marker(ctx, u, v, true, 6)
    ctx.font = 'bold 14px "Inter Variable", sans-serif'
    ctx.textAlign = u < w / 2 ? 'left' : 'right'
    ctx.strokeStyle = '#122644'
    ctx.lineWidth = 4
    const dx = u + (u < w / 2 ? 13 : -13)
    ctx.strokeText(target.name, dx, v + 5)
    ctx.fillStyle = 'white'
    ctx.fillText(target.name, dx, v + 5)
  }
  function show(rider, color) {
    const [x, y] = pixel([rider.x, rider.s])
    const [a, b] = pixel([rider.x + 5 * Math.sin(rider.heading), rider.s + 5 * Math.cos(rider.heading)])
    player(ctx, x, y, Math.atan2(a - x, y - b), 0.63, color)
  }
  if (partner) show(partner, '#26adff')
  show(r)
  return pins
}

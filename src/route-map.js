import { clamp } from './courses.js'

const { min, max, cos, sin, atan2 } = Math
const width = 200
const height = 180
const pad = 15

// Use the measured world line on the resorts. Their cross-track x alone
// would turn even a hairpin into a straight line.
export function routePreview({ course, s, x, heading }) {
  const point = course.world ?? ((e, n) => ({ e, n, bearing: 0 }))
  const centre = (at, route = course) => (route.world ?? point)(route.centre(at), at)
  // Anchor the arrow to the route. Lateral position only picks the lane at a fork.
  const here = centre(s)
  const a = centre(max(0, s - 12))
  const b = centre(min(course.finish, s + 16))
  const slope = atan2(b.e - a.e, b.n - a.n)
  const turn = heading + here.bearing - slope
  // Share the turn between the map and arrow so the line stays readable
  // in quick linked carves. Use travel direction even in switch or a spin.
  const angle = atan2(sin(turn), cos(turn))
  const pan = slope + angle * 0.3
  const u = cos(pan)
  const v = sin(pan)
  let left = 0,
    right = 0,
    top = 0,
    bottom = 0
  const project = (at, route) => {
    const p = centre(at, route)
    const e = p.e - here.e
    const n = p.n - here.n
    const x = e * u - n * v
    const y = -n * u - e * v
    left = min(left, x)
    right = max(right, x)
    top = min(top, y)
    bottom = max(bottom, y)
    return { x, y }
  }
  function line(route, from, to) {
    const points = []
    for (let at = from; at < to; at += 4) points.push(project(at, route))
    points.push(project(to, route))
    return points
  }
  const past = line(course, max(0, s - 24), s)
  const end = min(course.finish, s + 120)
  const fork = course.fork
  const choice = fork && s < fork.split && end > fork.split
  const loop = choice && x - course.centre(s) > fork.offset
  const ahead = line(loop ? fork.loop : course, s, end)
  const branch = choice ? line(loop ? course : fork.loop, fork.split, end) : []

  // Hold a fixed scale unless a wide shortcut or a hairpin needs more room.
  const scale = min(1, (width - 2 * pad) / (right - left), (height - 2 * pad) / (bottom - top))
  const arrow = {
    x: clamp(width / 2, pad - left * scale, width - pad - right * scale),
    y: clamp(140, pad - top * scale, height - pad - bottom * scale),
    angle: angle * 0.7,
  }
  for (const p of [...past, ...ahead, ...branch]) {
    p.x = arrow.x + p.x * scale
    p.y = arrow.y + p.y * scale
  }
  return { past, ahead, branch, arrow }
}

export function routeMap(canvas) {
  const ctx = canvas.getContext('2d')
  ctx.scale(canvas.width / width, canvas.height / height)
  ctx.lineCap = ctx.lineJoin = 'round'
  function stroke(points, colour, weight) {
    ctx.beginPath()
    for (const p of points) ctx.lineTo(p.x, p.y)
    ctx.lineWidth = weight
    ctx.strokeStyle = colour
    ctx.stroke()
  }
  return (r) => {
    const { past, ahead, branch, arrow } = routePreview(r)
    ctx.clearRect(0, 0, width, height)
    if (past.length > 1) {
      const start = past[0]
      const end = past.at(-1)
      const fade = ctx.createLinearGradient(start.x, start.y, end.x, end.y)
      fade.addColorStop(0, '#ffffff47')
      fade.addColorStop(1, '#ffffffbb')
      stroke(past, fade, 4.5)
    }
    if (branch.length) {
      stroke(branch, '#10213b73', 5)
      stroke(branch, '#ffffffae', 3)
    }
    stroke(ahead, '#10213b73', 6.5)
    stroke(ahead, '#fffdf5', 4.5)
    stroke(ahead.slice(-3), '#ff652d', 4.5)
    ctx.save()
    ctx.translate(arrow.x, arrow.y)
    ctx.rotate(arrow.angle)
    ctx.beginPath()
    ctx.moveTo(0, -11)
    ctx.lineTo(9, 9)
    ctx.lineTo(0, 6)
    ctx.lineTo(-9, 9)
    ctx.closePath()
    ctx.fillStyle = '#ff5924'
    ctx.fill()
    ctx.lineWidth = 1.4
    ctx.strokeStyle = '#fffdf5'
    ctx.stroke()
    ctx.restore()
  }
}

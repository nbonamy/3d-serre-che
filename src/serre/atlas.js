export const grades = { green: '#008a52', blue: '#046dd9', red: '#e32a39', black: '#14182b' }

let data
export async function overview() {
  data ??= fetch('serre/overview.json').then(res => res.json())
  return data
}

// Coordinates on the illustration are fractions of 10,000. Redraw the
// surveyed overlay at native pixel density after each pan or zoom.
export function paint(canvas, atlas, pixel, { classic, lift, piste, zoom = 1 } = {}) {
  const ratio = Math.min(2, devicePixelRatio)
  const w = canvas.clientWidth, h = canvas.clientHeight
  const ctx = canvas.getContext('2d')
  if (canvas.width !== Math.round(w * ratio)) canvas.width = Math.round(w * ratio)
  if (canvas.height !== Math.round(h * ratio)) canvas.height = Math.round(h * ratio)
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  ctx.clearRect(0, 0, w, h)
  ctx.lineJoin = ctx.lineCap = 'round'
  const width = Math.min(3, Math.max(1.05, w / 850) * Math.sqrt(zoom))
  function trace(points) {
    ctx.beginPath()
    for (const point of points) ctx.lineTo(...pixel(point))
  }
  function ink(color, size) {
    ctx.lineWidth = size
    ctx.strokeStyle = color
    ctx.stroke()
  }
  if (classic) {
    trace(atlas.alphand)
    ink('white', 7)
    ink('#fe5323', 4.5)
    return
  }
  for (const [id, colour, points] of atlas.pistes) {
    trace(points)
    ink('#f7fbffb8', width + 1.6)
    ink(grades[colour], width)
  }
  if (zoom >= 1.6) {
    ctx.setLineDash([1, 3 * width])
    for (const points of atlas.parks ?? []) {
      trace(points)
      ink('white', width + 2.8)
      ink('#7924ae', width + 1)
    }
    ctx.setLineDash([])
  }
  for (const [id, points] of atlas.lifts) {
    trace(points)
    ink('#ffffffa6', width + 0.6)
    ink('#172034', width * 0.68)
    ctx.setLineDash([0.6, 12])
    ink('#172034', width * 1.7)
    ctx.setLineDash([])
  }
  for (const [id, points] of atlas.lifts) if (lift === id) {
    trace(points)
    ink('white', width + 3.2)
    ink('#ff5924', width + 1.4)
  }
  for (const [id, , points] of atlas.pistes) if (piste === id) {
    trace(points)
    ink('#fff', width + 4)
    ink('#fc5721', width + 2)
  }
}

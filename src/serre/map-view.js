// Keep the view in fractions of the panorama. Resizing the dialog or
// showing connecting lifts changes the frame, never the point at its centre.
export function mapView(canvas, redraw, hover, select) {
  const zoomIn = document.querySelector('#resort-in')
  const zoomOut = document.querySelector('#resort-out')
  const fit = document.querySelector('#resort-fit')
  const pointers = new Map()
  let zoom = 1, x = 0, y = 0, dragged = false, focus
  const bound = n => Math.min(0, Math.max(1 - zoom, n))

  // The buttons zoom into a search result or the skier. A direct gesture
  // takes over from that point and keeps the map under the pointer.
  function center(point) {
    focus = point
    if (!point) return
    x = bound(0.5 - point[0] * zoom)
    y = bound(0.5 - point[1] * zoom)
  }

  function projection(w, h) {
    canvas.style.backgroundSize = zoom * 100 + '% ' + zoom * 100 + '%'
    canvas.style.backgroundPosition = x * w + 'px ' + y * h + 'px'
    zoomIn.disabled = zoom >= 8
    zoomOut.disabled = fit.disabled = zoom === 1
    return (u, v) => [w * (x + u * zoom), h * (y + v * zoom)]
  }
  function transform(factor, u = 0.5, v = 0.5, dx = 0, dy = 0) {
    const old = zoom
    zoom = Math.min(8, Math.max(1, zoom * factor))
    if (focus) center(focus)
    else {
      x = bound(u + dx - (u - x) * zoom / old)
      y = bound(v + dy - (v - y) * zoom / old)
    }
    canvas.style.cursor = zoom === 1 ? '' : pointers.size ? 'grabbing' : 'grab'
    redraw()
  }
  zoomIn.onclick = () => transform(1.6)
  zoomOut.onclick = () => transform(1 / 1.6)
  fit.onclick = () => transform(0)
  function key(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const button = { '+': zoomIn, '=': zoomIn, '-': zoomOut, '0': fit }[event.key]
    if (!button) return
    event.preventDefault()
    button.click()
  }
  canvas.onwheel = event => {
    event.preventDefault()
    focus = null
    const rect = canvas.getBoundingClientRect()
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rect.height : 1
    transform(Math.exp(-event.deltaY * unit * 0.0025),
      (event.clientX - rect.x) / rect.width, (event.clientY - rect.y) / rect.height)
  }

  canvas.onpointerdown = event => {
    if (event.button !== 0 || pointers.size >= 2) return
    dragged = pointers.size > 0
    pointers.set(event.pointerId, event)
    canvas.setPointerCapture(event.pointerId)
  }
  canvas.onpointermove = event => {
    const prev = pointers.get(event.pointerId)
    if (!prev) {
      if (!pointers.size && event.pointerType === 'mouse')
        canvas.style.cursor = hover(event) ? 'pointer' : zoom > 1 ? 'grab' : ''
      return
    }
    const dx = event.clientX - prev.clientX, dy = event.clientY - prev.clientY
    if (!dragged && Math.hypot(dx, dy) < 5) return
    dragged = true
    focus = null
    const rect = canvas.getBoundingClientRect()
    const other = [...pointers.values()].find(p => p !== prev)
    const span = p => Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY)
    const scale = other && span(prev) ? span(event) / span(prev) : 1
    const midX = other ? (prev.clientX + other.clientX) / 2 : prev.clientX
    const midY = other ? (prev.clientY + other.clientY) / 2 : prev.clientY
    pointers.set(event.pointerId, event)
    transform(scale, (midX - rect.left) / rect.width, (midY - rect.top) / rect.height,
      dx / pointers.size / rect.width, dy / pointers.size / rect.height)
  }
  canvas.onlostpointercapture = event => {
    pointers.delete(event.pointerId)
    if (!pointers.size && dragged) canvas.style.cursor = zoom > 1 ? 'grab' : ''
  }
  canvas.onclick = event => {
    if (!dragged) select(event)
  }
  function reset() {
    pointers.clear()
    focus = null
    dragged = false
    x = y = 0
    zoom = 1
    canvas.style.cursor = ''
  }
  function location(u, v, w, h) {
    return [(u / w - x) / zoom, (v / h - y) / zoom, w * zoom, h * zoom]
  }
  return { projection, location, center, reset, key, get zoom() { return zoom } }
}

import './landing.css'
import { plain } from './search.js'
import { overview, paint } from './atlas.js'
import { starts } from './index.js'
import { liftTypes } from './lift-signs.js'

const $ = s => document.querySelector(s)
const altitude = s => s.altitude.toLocaleString('en-US') + ' m'
const detail = s => [liftTypes[s.type], s.resort, altitude(s)].filter(Boolean).join(' · ')
const tops = Object.values(starts)
const prominent = new Set(['serre', 'foret', 'prorel', 'yret', 'oree', 'aravet', 'villeneuve/vallons',
  'villeneuve/clot-gauthier', 'briancon/rocher-blanc', 'chantemerle/ratier', 'villeneuve/pontillas',
  'monetier/bachas', 'briancon/prorel-1', 'chantemerle/aiguillette', 'villeneuve/eychauda'])
const villages = [['Briançon', 889, 8460], ['Chantemerle', 4190, 9110], ['Villeneuve', 5920, 8730], ['Le Monêtier', 9110, 8200]]
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))

export function startMap(destinations, choose) {
  const frame = $('#domain'), image = $('#panorama'), canvas = $('#pistes')
  const search = $('#start-search'), results = $('#start-results'), group = $('#start-group')
  const classic = { ...destinations.alphand, at: starts.serre.at, altitude: starts.serre.altitude }
  let selected = starts.serre, focus, atlas, zoom = 1, x = 0, y = 0, width, height, pending
  const pixel = ([u, v]) => [x + width * u / 10000, y + height * v / 10000]
  const minimum = () => Math.min(1, frame.clientWidth / (frame.clientHeight * 1.28))
  const labels = villages.map(([name, u, v]) => {
    const tag = document.createElement('span')
    tag.textContent = name
    $('#villages').append(tag)
    return { tag, at: [u, v] }
  })
  const markers = new Map()
  for (const item of [...tops, classic]) {
    const pin = document.createElement('button')
    pin.dataset.slope = item.id
    pin.ariaLabel = item.name + ' · ' + detail(item)
    pin.className = 'pin'
    const title = document.createElement('b')
    title.textContent = item.name
    pin.append(title)
    const preview = value => {
      focus = value
      schedule()
    }
    pin.onpointerenter = e => { if (e.pointerType === 'mouse') preview(item) }
    pin.onpointerleave = pin.onblur = () => preview(null)
    pin.onfocus = () => preview(item)
    pin.onclick = () => {
      const { options, at } = markers.get(item.id)
      close()
      if (options.length > 1) {
        listing(group, options)
        const [u, v] = pixel(at)
        group.style.left = clamp(u + 15, 8, frame.clientWidth - group.offsetWidth - 8) + 'px'
        group.style.top = clamp(v - 15, 8, frame.clientHeight - group.offsetHeight - 8) + 'px'
      } else if (item !== classic) select(item)
    }
    markers.set(item.id, { pin, at: item.at })
    $('#routes').append(pin)
  }

  function draw() {
    pending = null
    const w = frame.clientWidth, h = frame.clientHeight
    if (!w || !h) return
    width = Math.max(w, h * 1.28) * zoom
    height = h * zoom
    x = clamp(x, w - width, 0)
    y = height < h ? (h - height) / 2 : clamp(y, h - height, 0)
    frame.classList.toggle('overview', zoom < 1)
    image.style.width = width + 'px'
    image.style.height = height + 'px'
    image.style.transform = 'translate(' + x + 'px,' + y + 'px)'
    const timed = selected === classic
    if (atlas) paint(canvas, atlas, pixel, { classic: timed, lift: focus?.lift ?? selected.lift, zoom })
    for (const { tag, at } of labels) {
      const [u, v] = pixel(at)
      tag.style.left = u + 'px'
      tag.style.top = v + 'px'
      tag.hidden = zoom > 2.4
    }
    const placed = []
    const order = timed ? [classic] : [selected, ...tops.filter(s => s !== selected)]
    const gap = matchMedia('(pointer:coarse)').matches ? 35 : 25
    for (const marker of markers.values()) marker.options = []
    for (const s of order) {
      const [u, v] = pixel(s.at)
      const same = placed.find(p => Math.hypot(u - p.u, v - p.v) < gap)
      if (same) {
        markers.get(same.id).options.push(s)
        continue
      }
      placed.push({ id: s.id, u, v })
      markers.get(s.id).options.push(s)
    }
    for (const [id, { pin, options, at }] of markers) {
      const [u, v] = pixel(at)
      pin.hidden = !options.length || u < 0 || u > w || v < 0 || v > h
      pin.setAttribute('aria-pressed', String(id === selected.id))
      if (pin.hidden) continue
      pin.style.left = u + 'px'
      pin.style.top = v + 'px'
      pin.disabled = document.body.dataset.room === 'guest'
      pin.classList.toggle('main-pin', prominent.has(id) || prominent.has(starts[id]?.lift))
      pin.classList.toggle('left-edge', u < 90)
      pin.classList.toggle('right-edge', u > w - 90)
      // On phones the search box takes up the row below the title.
      pin.classList.toggle('below', v < (w <= 520 ? 150 : 90))
      pin.dataset.count = options.length > 1 ? '+' : ''
      pin.ariaHasPopup = options.length > 1 ? 'true' : 'false'
    }
    $('#map-in').disabled = zoom === 7
    $('#map-out').disabled = zoom <= minimum()
  }
  function schedule() {
    pending ??= requestAnimationFrame(draw)
  }
  function close() {
    focus = null
    search.value = ''
    results.hidden = group.hidden = true
    schedule()
  }
  function select(s) {
    close()
    search.blur()
    choose(s.id)
    reveal()
  }
  function listing(container, items) {
    container.replaceChildren()
    container.hidden = false
    for (const s of items) {
      const b = document.createElement('button')
      b.dataset.start = s.id
      b.textContent = s.name
      const extra = document.createElement('small')
      extra.textContent = detail(s)
      b.append(extra)
      b.onpointerenter = b.onfocus = () => { focus = s; schedule() }
      b.onpointerleave = b.onblur = () => { focus = null; schedule() }
      b.onclick = () => select(s)
      container.append(b)
    }
    if (!items.length) container.textContent = 'No matching starts'
    container.scrollTop = 0
  }
  search.oninput = () => {
    const needle = plain(search.value)
    group.hidden = true
    if (!needle) return close()
    listing(results, tops.filter(s => plain([s.name, s.resort, s.piste, liftTypes[s.type], s.hike].join(' ')).includes(needle)))
  }
  search.onkeydown = e => {
    if (results.hidden) return
    if (e.key === 'Enter') results.querySelector('button')?.click()
    if (e.key === 'ArrowDown') results.querySelector('button')?.focus()
  }
  frame.addEventListener('keydown', e => {
    if (e.key === 'Escape' && (!results.hidden || !group.hidden)) {
      e.preventDefault()
      close()
    }
  })
  $('#setup').addEventListener('pointerdown', e => {
    if (!e.target.closest('#start-group,#summit-search')) close()
  })
  function reveal() {
    draw()
    if (!width || !height) return
    const [u, v] = pixel(selected.at)
    const w = frame.clientWidth, h = frame.clientHeight
    if (u < 40 || u > w - 40 || v < 72 || v > h - 36) {
      x += w / 2 - u
      y += h / 2 - v
      draw()
    }
  }
  function magnify(factor, u = frame.clientWidth / 2, v = frame.clientHeight / 2) {
    const next = clamp(zoom * factor, minimum(), 7)
    x = u - (u - x) * next / zoom
    y = v - (v - y) * next / zoom
    zoom = next
    close()
  }
  $('#map-in').onclick = () => magnify(1.6)
  $('#map-out').onclick = () => magnify(1 / 1.6)
  function fit(all = false) {
    zoom = all ? minimum() : 1
    x = all ? 0 : Math.min(0, (frame.clientWidth - frame.clientHeight * 1.28) / 2)
    y = 0
    close()
  }
  $('#map-fit').onclick = () => fit(true)
  frame.onwheel = e => {
    if (e.target.closest('#start-group,#summit-search')) return
    e.preventDefault()
    const bounds = frame.getBoundingClientRect()
    magnify(Math.exp(-e.deltaY * 0.0025), e.clientX - bounds.left, e.clientY - bounds.top)
  }
  const touches = new Map()
  const span = () => {
    const [a, b] = touches.values()
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  frame.onpointerdown = e => {
    if (e.target.closest('button,a,input,label,details,#start-group') || e.button !== 0) return
    frame.setPointerCapture(e.pointerId)
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
  }
  frame.onpointermove = e => {
    const p = touches.get(e.pointerId)
    if (!p) return
    const pinch = touches.size === 2 && span()
    x += (e.clientX - p.x) / touches.size
    y += (e.clientY - p.y) / touches.size
    p.x = e.clientX
    p.y = e.clientY
    if (pinch) {
      const [a, b] = touches.values(), rect = frame.getBoundingClientRect()
      magnify(span() / pinch, (a.x + b.x) / 2 - rect.left, (a.y + b.y) / 2 - rect.top)
    }
    schedule()
  }
  frame.onlostpointercapture = e => touches.delete(e.pointerId)
  new ResizeObserver(() => {
    if (document.activeElement !== search) fit()
    reveal()
  }).observe(frame)
  overview().then(value => { atlas = value; schedule() })
  function update(id) {
    selected = starts[id] ?? classic
    search.disabled = document.body.dataset.room === 'guest'
    $('#selected-start b').textContent = selected.name
    $('#selected-start span').textContent = selected.resort + ' · ' + altitude(selected)
    close()
    draw()
  }
  return { update, reveal }
}

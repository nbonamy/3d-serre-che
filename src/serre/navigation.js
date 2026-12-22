import './navigation.css'
import { directions, hint, nextTurn, pisteGoals } from './routing.js'
import { largeMap, miniMap } from './guide-map.js'
import { mapView } from './map-view.js'
import { overview, grades } from './atlas.js'
import { plain } from './search.js'
import { logFor } from './ski-day.js'
import { liftTypes, liftPaths } from './lift-signs.js'

const $ = s => document.querySelector(s)
const distance = d => d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km'
const range = (r, item) => Math.hypot(item.from.point[0] - r.x, item.from.point[1] - r.s)
function atExit(r, edge) {
  // A turn out of a shared lift station can cross another arm of the
  // same fork. Keep routing from the junction until clear of the apron.
  return !!edge && edge.from === r.course.network.edges.get(r.exit).from && range(r, edge) < 17
}
function arrow(angle) {
  return ['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(angle * 4 / Math.PI) % 8 + 8) % 8]
}

export function showDay(r) {
  const { vertical, pistes, boardings } = logFor(r)
  const time = Math.floor(r.time)
  const two = n => String(n).padStart(2, '0')
  const hours = Math.floor(time / 3600)
  $('#day-time').textContent = (hours ? hours + ':' : '') + two(Math.floor(time / 60) % 60) + ':' + two(time % 60)
  $('#day-distance').textContent = distance(r.travelled)
  $('#day-descent').textContent = Math.round(vertical).toLocaleString('en-US') + ' m'
  $('#day-pistes').textContent = pistes.size
  $('#day-lifts').textContent = boardings
}

export function navigation(canvas, rider, reset) {
  const map = $('#resort-map'), overviewCanvas = map.querySelector('canvas')
  const connections = $('#connections')
  const search = $('#lift-search'), list = $('#lift-list'), board = $('#board')
  const title = $('#guide b'), subtitle = $('#guide small'), lunch = $('#restaurant-route')
  const unvisited = $('#unvisited')
  const icon = board.querySelector('svg'), action = board.querySelector('span')
  let partner, last, leg, active, target, pinned, leaving, atlas, preview, refreshAt
  let route = [], pins = [], items = [], pistes = false
  overview().then(value => { atlas = value; render() })

  function nearby() {
    const r = rider()
    return !r.air && r.course.network.boarding(r.x, r.s, target?.number ? target.id : undefined)
  }
  function update(r) {
    const { network } = r.course
    const edge = network.edges.get(r.line)
    if (last !== r || leg !== r.leg) {
      if (last !== r) unvisited.checked = false
      if (last !== r || target?.exit?.id === r.exit) pinned = false
      last = r
      leg = r.leg
      active = null
      if (!pinned) target = edge?.to === network.restaurant?.from ? network.restaurant : hint(network, network.edges.get(r.exit))
    }
    const departing = pinned && atExit(r, edge)
    if (active !== edge || leaving !== departing) {
      active = edge
      leaving = departing
      if (network.restaurant && edge?.to === network.restaurant.from && !pinned) target = network.restaurant
      // Lift and piste IDs have separate namespaces. Forêt is both.
      const onPiste = pinned && target.colour && edge?.piste === target.id
      if ((target === network.restaurant && edge === network.restaurant.exit) || onPiste) {
        pinned = false
        target = hint(network, edge)
      }
      route = directions(edge, target, departing)
      if (!pinned && edge && route.some(s => !s.segments)) {
        target = hint(network, edge)
        route = directions(edge, target)
      }
    }
  }
  function draw(r, other) {
    partner = other
    update(r)
    const here = r.course.network.locate(r.x, r.s, r.line, r.heading)
    const lift = nearby(), dining = r.course.canDine(r)
    const first = lift || route.find(e => !e.segments) || target
    const along = here && here.edge === route[0] ? here.s : 0
    const turn = nextTurn(route, along, target)
    const branch = leaving && route[0]?.segments && route[0] !== active
    const showTurn = turn && turn.distance < 230 && !lift
    const line = route[0]
    const ahead = line?.segments && line.at(along + 28)
    const [e, n] = ahead && !lift ? [ahead.e, ahead.n] : first.from.point
    const direction = arrow(Math.atan2(e - r.x, n - r.s) - r.heading)
    let d = -along
    for (const edge of route) {
      if (!edge.segments) break
      d += edge.length
    }
    if (lift || !line || d < 5) d = range(r, first)
    const instruction = branch ? direction + ' ' + (line.sign?.[1] ?? first.name)
      : showTurn ? turn.arrow + ' ' + turn.name + ' · ' + distance(turn.distance)
        : direction + ' ' + first.name + ' · ' + distance(d)
    const destination = (showTurn || branch || first !== target ? target.name + ' · ' : '') + 'Lift map'
    if (title.textContent !== instruction) title.textContent = instruction
    if (subtitle.textContent !== destination) subtitle.textContent = destination
    board.hidden = !lift && !dining
    if (!board.hidden) {
      icon.style.display = dining ? 'none' : ''
      if (!dining && icon.dataset.type !== lift.type) {
        icon.dataset.type = lift.type
        icon.querySelector('path').setAttribute('d', liftPaths[lift.type])
        icon.setAttribute('aria-label', liftTypes[lift.type])
      }
      const label = dining ? 'Lunch at L’Échaillon' : 'Take ' + lift.name
      if (action.textContent !== label) action.textContent = label
    }
    miniMap(canvas, r, route, target, partner)
    if (partner && map.open && performance.now() >= refreshAt) render(preview)
  }
  function render(item = plain(search.value) && items.length ? items[0] : target) {
    if (!map.open || !atlas) return
    preview = item
    refreshAt = performance.now() + 180
    const r = rider()
    const plan = directions(active, item, atExit(r, active))
    const transfers = plan.filter(s => !s.segments)
    const key = transfers.map(s => s.id).join(' ')
    if (connections.dataset.route !== key) {
      connections.dataset.route = key
      connections.replaceChildren(...transfers.map(lift => {
        const stop = document.createElement('li')
        stop.textContent = lift.name
        return stop
      }))
    }
    pins = largeMap(overviewCanvas, atlas, r, plan, item, items, partner, view)
  }
  function pin(item) {
    target = item
    pinned = true
    active = null
    map.close()
  }
  function results() {
    const r = rider()
    const { network } = r.course
    list.replaceChildren()
    lunch.setAttribute('aria-pressed', String(network.restaurant === target))
    const day = logFor(r)
    const visits = pistes ? day.pistes : day.lifts
    $('#show-lifts small').textContent = day.lifts.size + '/' + network.lifts.size
    $('#show-pistes small').textContent = day.pistes.size + '/' + Object.keys(network.pistes).length
    const choices = pistes ? pisteGoals(network) : [...network.lifts.values()]
    const needle = plain(search.value)
    items = choices.filter(item => {
      if (unvisited.checked && visits.has(item.id)) return false
      const area = network.catalog.sectors[item.id.split('/')[0]]
      return plain([item.name, area, item.colour ?? liftTypes[item.type]].join(' ')).includes(needle)
    }).sort((a,b) => range(r,a)-range(r,b))
    for (const item of items) {
      const area = network.catalog.sectors[item.id.split('/')[0]]
      const button = document.createElement('button')
      button.dataset[pistes ? 'piste' : 'lift'] = item.id
      button.setAttribute('aria-pressed', String(pistes === !!target.colour && item.id === target.id))
      button.textContent = item.name
      if (visits.has(item.id)) {
        const check = document.createElement('span')
        check.setAttribute('aria-label', 'Visited')
        check.textContent = '✓'
        button.append(check)
      }
      const detail = document.createElement('small')
      detail.textContent = area + ' · ' + (item.colour ?? liftTypes[item.type]) + ' · ' + distance(range(r, item))
      if (pistes) button.style.borderLeft = '6px solid ' + grades[item.colour]
      button.append(detail)
      button.onclick = () => pin(item)
      button.onfocus = () => render(item)
      button.onpointerenter = e => { if (e.pointerType === 'mouse') render(item) }
      list.append(button)
    }
    if (!items.length) list.textContent = !needle && unvisited.checked
      ? (pistes ? 'Every piste skied!' : 'Every lift taken!') : 'No matches'
    list.scrollTop = 0
    render()
  }
  function filter(showPistes) {
    pistes = showPistes
    $('#show-lifts').setAttribute('aria-pressed', String(!pistes))
    $('#show-pistes').setAttribute('aria-pressed', String(pistes))
    search.placeholder = pistes ? 'Find a piste' : 'Find a lift'
    search.ariaLabel = search.placeholder
    search.value = ''
    results()
  }
  function open() {
    const r = rider()
    update(r)
    // A dialog's close event can arrive after the next keydown. Clear the
    // previous carve here so the first new carve survives closing the map.
    reset()
    view.reset()
    hovered = null
    map.showModal()
    // Keep shortcuts in the dialog even when the first zoom tool is disabled.
    map.focus({ preventScroll: true })
    filter(false)
  }
  function closest(event) {
    const rect = overviewCanvas.getBoundingClientRect()
    let nearest, limit = 16
    for (const { x, y, item } of pins) {
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) continue
      const d = Math.hypot(event.clientX - rect.left - x, event.clientY - rect.top - y)
      if (d < limit) {
        nearest = item
        limit = d
      }
    }
    return nearest
  }
  let hovered
  function hover(event) {
    const item = closest(event)
    if (item !== hovered) {
      hovered = item
      render(item)
    }
    return item
  }
  const view = mapView(overviewCanvas, () => render(preview), hover, event => {
    const item = closest(event)
    if (item) pin(item)
  })
  new ResizeObserver(() => render(preview)).observe(overviewCanvas)
  list.onpointerleave = () => render()
  search.oninput = results
  unvisited.onchange = results
  lunch.onclick = () => pin(rider().course.network.restaurant)
  lunch.onfocus = lunch.onpointerenter = () => render(rider().course.network.restaurant)
  lunch.onpointerleave = () => render()
  $('#map-close').onclick = () => map.close()
  $('#show-lifts').onclick = () => filter(false)
  $('#show-pistes').onclick = () => filter(true)
  map.onkeydown = e => {
    // WebKit can leave the closing dialog focused until the next frame.
    if (!map.open) return
    e.stopPropagation()
    if (e.target !== search) view.key(e)
    if (e.code === 'KeyL' && e.target !== search && !e.repeat) map.close()
    if (e.key === 'Enter' && e.target === search && items.length) {
      // Returning focus to the map button must not activate it again.
      e.preventDefault()
      pin(items[0])
    }
  }
  return { draw, nearby, open, close: () => map.close(), isOpen: () => map.open }
}

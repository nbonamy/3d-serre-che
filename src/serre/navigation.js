import './navigation.css'
import { directions, hint, nextTurn, pisteGoals } from './routing.js'
import { largeMap, miniMap } from './guide-map.js'
import { mapView } from './map-view.js'
import { panorama } from './projection.js'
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
  const { network } = r.course
  return !!edge && edge !== network.hike && edge.from === network.departure(r.exit).from && range(r, edge) < 17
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

export function navigation(canvas, rider, reset, teleport) {
  const map = $('#resort-map'), overviewCanvas = map.querySelector('canvas')
  const connections = $('#connections')
  const search = $('#lift-search'), list = $('#lift-list'), board = $('#board')
  const title = $('#guide b'), subtitle = $('#guide small'), lunch = $('#restaurant-route')
  const unvisited = $('#unvisited')
  const routeButton = $('#map-route'), teleportButton = $('#map-teleport')
  const mapHint = $('#map-hint'), feedback = $('#map-feedback')
  const choices = $('#map-choices')
  const groups = new Map()
  const icon = board.querySelector('svg'), action = board.querySelector('span')
  let partner, last, leg, active, target, pinned, leaving, atlas, preview, refreshAt
  let route = [], pins = [], items = [], pistes = false, teleporting = false
  let hovered, allowed, dismiss
  overview().then(value => { atlas = value; render() })

  function nearby() {
    const r = rider()
    return !r.air && r.course.network.boarding(r.x, r.s, target?.number ? target.id : undefined)
  }
  function update(r) {
    const { network } = r.course
    const snow = network.hike?.position(r)
    const edge = snow ? network.hike : network.edges.get(r.line)
    if (last !== r || leg !== r.leg) {
      if (last !== r) unvisited.checked = false
      if (last !== r || target?.exit?.id === r.exit) pinned = false
      last = r
      leg = r.leg
      active = null
      if (!pinned) {
        if (snow) {
          target = network.hike.home
          pinned = true
        } else target = edge?.to === network.restaurant?.from ? network.restaurant : hint(network, network.departure(r.exit))
      }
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
    return snow
  }
  function draw(r, other) {
    partner = other
    const snow = update(r)
    const hike = r.course.network.hike
    const here = !snow && r.course.network.locate(r.x, r.s, r.line, r.heading)
    const lift = nearby(), dining = r.course.canDine(r)
    const walk = !lift && !dining && hike?.action(r, snow)
    const first = lift || route.find(e => !e.segments) || target
    const along = snow?.at ?? (here && here.edge === route[0] ? here.s : 0)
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
    let instruction = branch ? direction + ' ' + (line.sign?.[1] ?? first.name)
      : showTurn ? turn.arrow + ' ' + turn.name + ' · ' + distance(turn.distance)
        : direction + ' ' + first.name + ' · ' + distance(d)
    let destination = pinned ? 'Route to ' + target.name
      : (showTurn || branch || first !== target ? target.name + ' · ' : '') + 'Resort map'
    if (snow && !lift) {
      const remaining = hike.length - snow.at
      instruction = snow.wide ? arrow(snow.turn) + ' Back to tracks · ' + distance(snow.distance) : hike.name
      destination = snow.wide ? hike.name : arrow(snow.turn) + ' Rochamout · ' + distance(remaining)
    }
    subtitle.classList.toggle('pinned', !!pinned)
    if (title.textContent !== instruction) title.textContent = instruction
    if (subtitle.textContent !== destination) subtitle.textContent = destination
    board.hidden = !lift && !dining && !walk
    if (!board.hidden) {
      icon.style.display = dining || walk ? 'none' : ''
      if (lift && !dining && icon.dataset.type !== lift.type) {
        icon.dataset.type = lift.type
        icon.querySelector('path').setAttribute('d', liftPaths[lift.type])
        icon.setAttribute('aria-label', liftTypes[lift.type])
      }
      const label = walk ? walk.label : dining ? 'Lunch at L’Échaillon' : 'Take ' + lift.name
      if (action.textContent !== label) action.textContent = label
    }
    miniMap(canvas, r, route, target, partner)
    if (partner && map.open && performance.now() >= refreshAt) render(preview)
  }
  function render(item = plain(search.value) && items.length ? items[0] : teleporting ? null : target) {
    if (!map.open || !atlas) return
    preview = item
    refreshAt = performance.now() + 180
    const r = rider()
    const plan = teleporting ? [] : directions(active, item, atExit(r, active))
    const transfers = plan.filter(s => !s.segments)
    mapHint.hidden = !!transfers.length || !!plain(search.value) || view.zoom > 1 || !items.length
    const key = transfers.map(s => s.id).join(' ')
    if (connections.dataset.route !== key) {
      connections.dataset.route = key
      connections.replaceChildren(...transfers.map(lift => {
        const stop = document.createElement('li')
        stop.textContent = lift.name
        return stop
      }))
    }
    pins = largeMap(overviewCanvas, atlas, r, plan, item, groups, partner, view)
  }
  function select(item) {
    if (choices.matches(':popover-open')) choices.hidePopover()
    const hiking = active && active === rider().course.network.hike
    pinned = !teleporting
    if (teleporting) teleport(item.teleport)
    else target = item
    active = null
    map.close()
    feedback.querySelector('b').textContent = (teleporting ? 'Arrived at ' : 'Route set for ') + item.name
    feedback.querySelector('small').textContent = teleporting ? ''
      : hiking ? 'Follow the gold dashes to Rochamout' : 'Follow the white line on the minimap'
    feedback.hidden = false
    clearTimeout(dismiss)
    dismiss = setTimeout(() => { feedback.hidden = true }, teleporting ? 1800 : 3600)
  }
  function choosePin(event) {
    const item = closest(event)
    if (!item) return
    // At a shared col the side you face depends on which lift or piste
    // you choose. Never decide that by the ordering of the search results.
    const group = groups.get(item.from)
    if (!group || group.length === 1) return select(item)
    const { sectors } = rider().course.network.catalog
    $('#map-choice-title').textContent = teleporting ? 'Choose a departure' : 'Choose a destination'
    choices.querySelector('div').replaceChildren(...group.map(option => {
      const button = document.createElement('button')
      const detail = document.createElement('small')
      const [, name, colour] = option.exit?.sign ?? []
      button.textContent = option.name
      detail.textContent = sectors[option.id.split('/')[0]] + ' · ' + (name ?? option.colour)
      button.style.borderLeftColor = grades[colour ?? option.colour]
      button.append(detail)
      button.onclick = () => select(option)
      button.onfocus = button.onpointerenter = () => render(option)
      return button
    }))
    choices.showPopover()
    const { width, height } = choices.getBoundingClientRect()
    const right = event.clientX + 14, left = event.clientX - width - 14
    const position = right + width + 10 <= innerWidth ? right : left >= 10 ? left : (innerWidth - width) / 2
    choices.style.left = position + 'px'
    choices.style.top = Math.max(10, Math.min(event.clientY - height / 2, innerHeight - height - 10)) + 'px'
  }
  function mode(move) {
    teleporting = move
    teleportButton.setAttribute('aria-pressed', String(move))
    routeButton.setAttribute('aria-pressed', String(!move))
    $('#show-lifts span').textContent = move ? 'Lift tops' : 'Lifts'
    overviewCanvas.ariaLabel = move ? 'Teleport to a lift top or piste' : 'Piste map'
  }
  const restaurant = () => teleporting ? rider().course.travel.restaurant : rider().course.network.restaurant
  function results() {
    const r = rider()
    const { network } = r.course
    list.replaceChildren()
    groups.clear()
    hovered = null
    lunch.setAttribute('aria-pressed', String(!teleporting && network.restaurant === target))
    const day = logFor(r)
    const visits = pistes ? day.pistes : day.lifts
    $('#show-lifts small').textContent = day.lifts.size + '/' + network.lifts.size
    $('#show-pistes small').textContent = day.pistes.size + '/' + Object.keys(network.pistes).length
    const destinations = teleporting ? (pistes ? r.course.travel.pistes : r.course.travel.lifts)
      : (pistes ? pisteGoals(network) : [...network.lifts.values()])
    const needle = plain(search.value)
    items = destinations.filter(item => {
      if (unvisited.checked && visits.has(item.id)) return false
      const area = network.catalog.sectors[item.id.split('/')[0]]
      return plain([item.name, area, item.colour ?? liftTypes[item.type], item.hike].join(' ')).includes(needle)
    }).sort((a,b) => range(r,a)-range(r,b))
    const match = needle && items[0]?.from
    if (match) view.center(panorama(...match.point, match.height))
    else view.center(view.zoom === 1 ? panorama(r.x, r.s, r.y) : null)
    // A search or the unvisited filter must not land on a hidden piste.
    allowed = pistes ? new Set(items.map(item => item.id)) : null
    mapHint.textContent = teleporting
      ? pistes ? 'Pick a point on a piste' : unvisited.checked ? 'Pick a lift top' : 'Pick a lift top or a point on a piste'
      : pistes ? 'Pick a piste start for directions' : 'Pick a lift base for directions'
    for (const item of items) {
      if (!groups.has(item.from)) groups.set(item.from, [])
      groups.get(item.from).push(item)
      const area = network.catalog.sectors[item.id.split('/')[0]]
      const button = document.createElement('button')
      button.dataset[pistes ? 'piste' : 'lift'] = item.id
      button.setAttribute('aria-pressed', String(!teleporting && pistes === !!target.colour && item.id === target.id))
      button.textContent = item.name
      if (visits.has(item.id)) {
        const check = document.createElement('span')
        check.setAttribute('aria-label', 'Visited')
        check.textContent = '✓'
        button.append(check)
      }
      const detail = document.createElement('small')
      const location = teleporting ? Math.round(item.from.height).toLocaleString('en-US') + ' m' : distance(range(r, item))
      detail.textContent = area + ' · ' + (item.colour ?? liftTypes[item.type]) + ' · ' + location
      if (pistes) button.style.borderLeft = '6px solid ' + grades[item.colour]
      button.append(detail)
      button.onclick = () => select(item)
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
    feedback.hidden = true
    view.reset()
    mode(false)
    map.showModal()
    // Keep shortcuts in the dialog even when the first zoom tool is disabled.
    map.focus({ preventScroll: true })
    filter(false)
  }
  function closest(event) {
    const rect = overviewCanvas.getBoundingClientRect()
    let nearest, limit = teleporting && event.pointerType === 'mouse' ? 10 : 16
    for (const { x, y, item } of pins) {
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) continue
      const d = Math.hypot(event.clientX - rect.left - x, event.clientY - rect.top - y)
      if (d < limit) {
        nearest = item
        limit = d
      }
    }
    if (nearest || !teleporting || !pistes && (plain(search.value) || unvisited.checked)) return nearest
    const at = view.location(event.clientX - rect.x, event.clientY - rect.y, rect.width, rect.height)
    return rider().course.travel.nearest(...at, allowed)
  }
  function hover(event) {
    if (choices.matches(':popover-open')) return
    const item = closest(event)
    if (item !== hovered && (!item?.teleport || item.teleport !== hovered?.teleport)) {
      hovered = item
      render(item)
    }
    return item
  }
  const view = mapView(overviewCanvas, () => render(preview), hover, choosePin)
  new ResizeObserver(() => render(preview)).observe(overviewCanvas)
  overviewCanvas.onpointerleave = () => {
    if (!hovered) return
    hovered = null
    render()
  }
  list.onpointerleave = () => render()
  search.oninput = results
  unvisited.onchange = results
  lunch.onclick = () => select(restaurant())
  lunch.onfocus = lunch.onpointerenter = () => render(restaurant())
  lunch.onpointerleave = () => render()
  $('#map-close').onclick = () => map.close()
  $('#show-lifts').onclick = () => filter(false)
  $('#show-pistes').onclick = () => filter(true)
  routeButton.onclick = () => { mode(false); results() }
  teleportButton.onclick = () => { mode(true); results() }
  // Disabling a zoom button at the limit can send focus to the body.
  // WebKit can also leave the closing dialog focused until the next frame.
  document.addEventListener('keydown', e => {
    if (!map.open) return
    e.stopPropagation()
    if (e.target !== search) view.key(e)
    if (e.code === 'KeyL' && e.target !== search && !e.repeat) map.close()
    if (e.key === 'Enter' && e.target === search && items.length) {
      // Returning focus to the map button must not activate it again.
      e.preventDefault()
      select(items[0])
    }
  })
  return { draw, nearby, open, close: () => map.close(), isOpen: () => map.open }
}

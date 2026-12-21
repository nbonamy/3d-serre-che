import { eventFor, saveBest, validName, validTrail } from './arcade.js'
import { destinations, courseFor } from './tour/index.js'

const $ = (selector) => document.querySelector(selector)
const dialog = $('#arcade')
const form = $('#post-run')
const submit = form.querySelector('button')
const initials = $('#initials')
const status = $('#board-status')
const scores = $('#scores')
const remove = $('#remove-ghost')
let client,
  attempt = 0

// The shared module owns browser identity and sessions. A failed dynamic
// import can be cached by the browser, so retry it under a fresh URL.
async function connect() {
  if (!client) {
    const url = '/3d-games/api/client.js' + (attempt ? '?retry=' + attempt : '')
    try {
      const { arcade } = await import(/* @vite-ignore */ url)
      client = arcade('alpenglow')
    } catch (error) {
      attempt++
      throw error
    }
  }
  return client
}

function format(value, metric) {
  if (metric === 'points') return value.toLocaleString('en-US') + ' pts'
  const seconds = String(Math.floor(value / 1000) % 60).padStart(2, '0')
  return Math.floor(value / 60000) + ':' + seconds + '.' + String(value % 1000).padStart(3, '0')
}

let visit
export function openRecords(settings, finish, refresh, celebrate = false) {
  const event = eventFor(settings)
  const { slope, run, ride } = settings
  const equipment = { board: 'Snowboard', skis: 'Skis', sled: 'Snowmobile' }[ride]
  const current = { finish, showSave, list, refresh }
  visit = current
  let scope = 'all',
    request = 0
  const active = () => visit === current && dialog.open
  $('#event').textContent = [destinations[slope].name, run[0].toUpperCase() + run.slice(1), equipment].join(
    ' · ',
  )
  $('#submission').hidden = !finish
  initials.value = finish?.name || (validName(client?.name) ? client.name : '')
  let edited = false
  function updateSubmit() {
    submit.disabled = !!finish?.saving || !validName(initials.value)
  }
  initials.oninput = () => {
    edited = true
    initials.value = initials.value.replace(/[^a-z0-9]/gi, '').toUpperCase()
    updateSubmit()
  }
  function prefill(api) {
    if (!active() || !finish || edited || initials.value || !validName(api.name)) return
    initials.value = api.name
    updateSubmit()
    if (document.activeElement === initials) initials.select()
  }

  function selection(ghost) {
    settings.ghost = ghost
    remove.hidden = !ghost
    remove.textContent = ghost ? 'Ghost · ' + ghost.name + ' ×' : ''
    for (const button of scores.querySelectorAll('button'))
      button.setAttribute('aria-pressed', String(button.dataset.id === String(ghost?.id)))
    refresh()
  }
  remove.onclick = () => {
    request++
    status.textContent = ''
    selection(null)
    list()
  }

  function showSave() {
    const award = celebrate && !finish?.receipt
    dialog.classList.toggle('celebrating', award)
    $('#records-title').textContent = award ? 'Congratulations!' : 'Records'
    $('#done').textContent = !finish || finish.receipt ? 'Done' : finish.name ? 'Close' : 'Skip'
    if (!finish) return
    const receipt = finish.receipt
    form.hidden = !!receipt
    updateSubmit()
    initials.readOnly = !!finish.name
    submit.textContent = finish.saving
      ? 'Saving…'
      : finish.error
        ? 'Retry'
        : award
          ? 'Save record'
          : 'Save run'
    const result = format(finish.value, event.metric)
    $('#record-value').textContent = result
    const rank = receipt?.rank
      ? '#' + receipt.rank + ' all-time'
      : receipt?.personalRank
        ? '#' + receipt.personalRank + ' in Mine'
        : 'Outside your top 20'
    const resultLabel = award ? 'result' : 'result (' + result + ')'
    $('#save-status').textContent = receipt
      ? [finish.name, result, rank].join(' · ')
      : (finish.error ? 'Couldn’t upload. ' : '') +
        'Your initials, ' +
        resultLabel +
        ' and replay will be public.'
  }

  form.onsubmit = async (e) => {
    e.preventDefault()
    if (!finish || finish.receipt || finish.saving || !validName(initials.value)) return
    finish.saving = true
    finish.error = false
    finish.name = initials.value
    saveBest(event, finish.name, finish.value)
    refresh()
    showSave()
    try {
      finish.runId ??= crypto.randomUUID()
      const api = await connect()
      const { name, value, ghost, runId } = finish
      finish.receipt = await api.save({ ...event, name, value, ghost, runId })
    } catch {
      finish.error = true
    }
    finish.saving = false
    if (visit?.finish === finish) {
      visit.refresh()
      if (!dialog.open) return
      visit.showSave()
      if (finish.receipt) {
        visit.list()
        $('#done').focus({ preventScroll: true })
      }
    }
  }

  async function loadGhost(entry) {
    if (settings.ghost?.id === entry.id) return remove.click()
    const token = ++request
    status.textContent = 'Loading ghost…'
    try {
      const [{ ghost }, course] = await Promise.all([client.ghost(entry.id), courseFor(slope, run)])
      if (!active() || token !== request) return
      if (!validTrail(ghost, course)) throw new Error('Invalid trail')
      selection({ id: entry.id, name: entry.name, frames: ghost.frames })
      status.textContent = 'Ghost ready for your next run.'
    } catch {
      if (active() && token === request) status.textContent = 'Ghost unavailable. Try another run.'
    }
  }

  function row(entry) {
    const item = document.createElement('li')
    if (entry.mine) item.className = 'mine'
    for (const text of ['#' + entry.rank, entry.name, format(entry.value, event.metric)]) {
      const cell = document.createElement('span')
      cell.textContent = text
      item.append(cell)
    }
    if (entry.hasGhost) {
      const button = document.createElement('button')
      button.textContent = 'Ghost'
      button.setAttribute('aria-label', 'Ghost for ' + entry.name + ' at rank ' + entry.rank)
      button.dataset.id = entry.id
      button.setAttribute('aria-pressed', String(settings.ghost?.id === entry.id))
      button.onclick = () => loadGhost(entry)
      item.append(button)
    }
    return item
  }

  async function list() {
    const token = ++request
    for (const tab of dialog.querySelectorAll('[data-scope]'))
      tab.setAttribute('aria-pressed', String(scope === tab.dataset.scope))
    scores.replaceChildren()
    status.textContent = 'Loading records…'
    try {
      const api = await connect()
      if (!active() || token !== request) return
      prefill(api)
      const result = await api.list({ ...event, scope, limit: scope === 'mine' ? 20 : 10 })
      if (!active() || token !== request) return
      scores.replaceChildren(...result.scores.map(row))
      status.textContent = result.scores.length
        ? ''
        : scope === 'mine'
          ? 'No saved runs on this browser.'
          : 'No records yet.'
    } catch {
      if (!active() || token !== request) return
      status.textContent = 'Records unavailable. '
      const retry = document.createElement('button')
      retry.textContent = 'Retry'
      retry.onclick = list
      status.append(retry)
    }
  }
  for (const tab of dialog.querySelectorAll('[data-scope]'))
    tab.onclick = () => {
      scope = tab.dataset.scope
      list()
    }
  selection(settings.ghost)
  showSave()
  dialog.showModal()
  if (finish && !finish.receipt) {
    initials.focus()
    initials.select()
  }
  if (celebrate)
    connect()
      .then(prefill)
      .catch(() => {}) // Keep offline entry available.
  else list()
}

// A carve held across the finish line mustn't type over the saved initials.
initials.onkeydown = (e) => {
  if (e.repeat && e.key.length === 1) e.preventDefault()
}
$('#dismiss').onclick = $('#done').onclick = () => dialog.close()

import './multiplayer.css'
import { connect } from './match.js'

const $ = (selector) => document.querySelector(selector)
const dialog = $('#invite')
const input = $('#invite-code')
const status = $('#room-error')
const errors = {
  'not-found': 'No game with that code. Check it and try again.',
  full: 'Both spots in this room are taken.',
  locked: 'That run has already started.',
  busy: 'The game server is busy. Try again shortly.',
}

let attempt = 0
function busy(value) {
  input.disabled = $('#create-game').disabled = $('#join-game button').disabled = value
}
export function invitations(enter, leave) {
  $('#multiplayer').onclick = () => {
    busy(false)
    status.textContent = ''
    input.value = ''
    dialog.showModal()
  }
  $('#cancel-invite').onclick = () => dialog.close()
  dialog.onclose = () => attempt++
  $('#create-game').onclick = () => open()
  input.oninput = () => {
    input.value = input.value
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 6)
    status.textContent = ''
  }
  $('#join-game').onsubmit = (e) => {
    e.preventDefault()
    if (!/^[A-HJ-NP-Z2-9]{6}$/.test(input.value)) {
      status.textContent = 'Enter the six characters shown by the host.'
      return input.focus()
    }
    open(input.value)
  }
  async function open(code) {
    const current = ++attempt
    status.textContent = code ? 'Joining…' : 'Creating room…'
    busy(true)
    try {
      const room = await connect(code)
      if (!dialog.open || current !== attempt) return room.leave()
      dialog.close()
      enter(room)
    } catch (err) {
      if (current !== attempt) return
      busy(false)
      status.textContent = errors[err.message] ?? 'Can’t reach the game server. Try again or ride solo.'
      if (code) input.select()
    }
  }
  $('#leave-lobby').onclick = $('#exit-room').onclick = $('#cancel-load').onclick = leave
  let reset
  $('#copy-code').onclick = async () => {
    const code = $('#room-code')
    try {
      await navigator.clipboard.writeText(code.textContent)
      $('#copy-label').textContent = 'Copied!'
    } catch {
      const range = document.createRange()
      range.selectNodeContents(code)
      const selection = getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      $('#copy-label').textContent = 'Select & copy'
    }
    clearTimeout(reset)
    reset = setTimeout(() => ($('#copy-label').textContent = 'Room code'), 1700)
  }
}

export function lobby(match) {
  const guest = !!match && !match.host
  for (const button of document.querySelectorAll('#weather button, .choices button')) button.disabled = guest
  const start = $('#start')
  start.disabled = !!match && (guest || !match.connected)
  $('#start span').textContent = !match
    ? 'Drop in'
    : guest
      ? 'Host starts'
      : match.connected
        ? 'Start run'
        : 'Waiting…'
  if (!match) return
  $('#room-code').textContent = match.room.code
  $('#seats').classList.toggle('waiting', !match.connected)
  $('#seats').textContent = match.connected
    ? guest
      ? 'Host choosing'
      : 'Rival joined'
    : !match.room.connected || match.peer
      ? 'Reconnecting…'
      : 'Invite a friend'
}

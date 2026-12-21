import { dt } from './run.js'
import { validSetup } from './duel.js'

let attempt = 0
export async function connect(code) {
  const url = '/api/multiplayer.js' + (attempt ? '?retry=' + attempt : '')
  attempt++
  const { multiplayer } = await import(/* @vite-ignore */ url)
  attempt = 0
  // Use the shared WebSocket relay for the whole run, even on a LAN.
  const sessions = multiplayer('alpenglow', { direct: false })
  return code ? sessions.join(code) : sessions.create({ maxPlayers: 2 })
}
const settings = ({ slope, ride, run, weather, night }) => ({ slope, ride, run, weather, night })
const cadence = Math.round(0.05 / dt)

// The host owns the picker, load barrier, shared clock and results.
// Each new run has its own round number, even a rematch on the same hill.
export class Match {
  round = 0
  phase = 'lobby'
  heat = null
  constructor(room, setup, changed) {
    this.room = room
    this.host = room.isHost
    this.settings = settings(setup)
    this.changed = changed
  }
  open() {
    const room = this.room
    room.addEventListener('message', ({ detail }) => this.message(detail))
    room.addEventListener('snapshot', ({ detail }) => this.receive(detail))
    room.addEventListener('players', () => this.roster())
    room.addEventListener('reconnecting', () => this.roster())
    room.addEventListener('reconnected', () => {
      if (this.host) {
        this.room.lock(this.phase !== 'lobby')
        this.publish()
      } else {
        this.receive(room.snapshot)
      }
      this.roster()
    })
    room.addEventListener('close', ({ detail }) => {
      this.phase = 'closed'
      this.reason = detail
      this.changed()
    })
    if (this.host) this.publish()
    else this.receive(room.snapshot)
    this.changed()
  }
  get peer() {
    return this.room.players.find((p) => p.id !== this.room.id)
  }
  get connected() {
    return this.room.connected && !!this.peer?.connected
  }
  get countdown() {
    return this.phase === 'running' ? Math.max(0, Math.ceil((this.at - this.room.now()) / 1000)) : 0
  }
  roster() {
    if (this.host) {
      if (!this.peer && this.phase !== 'lobby' && this.phase !== 'finished') return this.lobby()
      if (!this.connected && this.phase === 'running') return this.pause()
      if (this.connected && this.phase === 'loading') this.checkReady()
    } else if (this.connected && this.phase === 'loading' && this.heat) this.send('ready')
    this.changed()
  }
  choose(setup) {
    if (!this.host || this.phase !== 'lobby' || !validSetup(setup)) return
    this.settings = settings(setup)
    this.publish()
  }
  lobby() {
    if (!this.host) return
    this.phase = 'lobby'
    this.heat = null
    if (this.room.connected) this.room.lock(false)
    this.publish()
    this.changed()
  }
  start() {
    if (!this.host || !this.connected || !['lobby', 'finished'].includes(this.phase)) return
    this.round++
    this.heat = null
    this.guestReady = false
    this.phase = 'loading'
    this.room.lock(true)
    this.publish()
    this.changed()
  }
  loaded(heat) {
    if (this.phase !== 'loading') return
    this.heat = heat
    if (this.host) this.checkReady()
    else this.send('ready')
  }
  checkReady() {
    if (this.guestReady && this.heat && this.connected) this.resume()
  }
  resume() {
    if (
      !this.host ||
      !this.connected ||
      !(this.phase === 'paused' || (this.phase === 'loading' && this.guestReady && this.heat))
    )
      return
    this.at = this.room.now() + 3000
    this.base = this.last = this.checkpoint = this.heat.tick
    this.phase = 'running'
    this.publish()
    this.changed()
  }
  pause() {
    if (this.phase !== 'running') return
    if (!this.host) return this.send('pause')
    this.phase = 'paused'
    this.publish()
    this.changed()
  }
  send(action, extra) {
    if (!this.connected) return
    this.transmit(() => this.room.send({ action, round: this.round, ...extra }, this.room.hostId))
  }
  publish(checkpoint = true) {
    if (!this.room.connected) return
    const data = { phase: this.phase, round: this.round }
    if (this.phase === 'lobby' || this.phase === 'loading') data.settings = this.settings
    else Object.assign(data, { at: this.at, base: this.base, ...this.heat.snapshot(checkpoint) })
    this.transmit(() => this.room.publish(data))
  }
  transmit(write) {
    try {
      write()
    } catch (error) {
      // The next update includes all unacknowledged input. Do not build
      // another queue behind a saturated or reconnecting WebSocket.
      if (!['disconnected', 'unavailable', 'backpressure'].includes(error.message)) throw error
    }
  }
  message({ from, data }) {
    if (!this.host || from !== this.peer?.id || !this.connected || data?.round !== this.round) return
    if (data.action === 'ready' && this.phase === 'loading') {
      this.guestReady = true
      this.checkReady()
    }
    if (this.phase !== 'running') return
    if (data.action === 'pause') this.pause()
    if (data.action === 'input') this.heat.accept(data)
  }
  receive(packet) {
    const d = packet?.data
    if (this.host || !d || !Number.isSafeInteger(d.round) || d.round < this.round) return
    if (d.phase === 'lobby' || d.phase === 'loading') {
      if (!validSetup(d.settings)) return
      if (d.phase === 'lobby' || this.round !== d.round) this.heat = null
      this.settings = settings(d.settings)
      this.round = d.round
    } else {
      if (
        !this.heat ||
        d.round !== this.round ||
        !['running', 'paused', 'finished'].includes(d.phase) ||
        !Number.isFinite(d.at) ||
        !Number.isSafeInteger(d.base) ||
        d.base < 0 ||
        d.base > d.tick
      )
        return
      if (d.phase === 'finished' && (!d.leader?.finished || !d.guest?.finished)) return
      if (!this.heat.sync(d)) return
      this.at = d.at
      this.base = d.base
      if (this.phase === d.phase) return
      this.last = this.heat.tick
    }
    this.phase = d.phase
    this.changed()
  }
  frame(read, after) {
    if (this.phase !== 'running' || !this.connected || this.countdown) return
    const h = this.heat
    const target = this.base + Math.floor((this.room.now() - this.at) / (1000 * dt))
    h.step(target, read, after)
    if (this.host && h.me.finished && h.other.finished) {
      this.phase = 'finished'
      this.publish()
      this.changed()
      return
    }
    if (h.tick - this.last < cadence) return
    this.last += cadence * Math.floor((h.tick - this.last) / cadence)
    if (this.host) {
      const full = h.tick - this.checkpoint >= 120
      if (full) this.checkpoint = h.tick
      this.publish(full)
    } else this.send('input', h.inputs())
  }
}

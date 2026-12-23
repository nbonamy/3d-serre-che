import { caption } from './lens.js'
import { unobstructed } from '../sightlines.js'
import { emblem } from './emblems.js'
import './photos.css'

const capacity = 24
const $ = s => document.querySelector(s)
const altitude = n => n.toLocaleString('en-US') + ' m'
const filename = photo => 'serre-che-' + new Date(photo.date).toISOString().replace(/[:.]/g, '-') + '.jpg'
const imageURL = data => URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: 'image/jpeg' }))

// Keep the JPEGs out of localStorage. Count and insert in one transaction
// so concurrent tabs cannot evict each other's photos or exceed the cap.
async function transaction(mode, action) {
  const db = await new Promise((resolve, reject) => {
    const req = indexedDB.open('serre-che.album', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('photos', { keyPath: 'id', autoIncrement: true })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('photos', mode)
      let result
      tx.oncomplete = () => resolve(result)
      tx.onabort = () => reject(tx.error)
      action(tx.objectStore('photos'), value => { result = value })
    })
  } finally { db.close() }
}

function jpeg(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(Error('Empty camera image')), 'image/jpeg', quality)
  })
}

// Called immediately after rendering, while the WebGL framebuffer is still
// available. Only the world canvas is copied, never overlays or controls.
async function take(canvas, metadata) {
  const copy = document.createElement('canvas'), thumb = document.createElement('canvas')
  copy.width = canvas.width
  copy.height = canvas.height
  copy.getContext('2d').drawImage(canvas, 0, 0)
  const scale = Math.min(1, 420 / Math.max(copy.width, copy.height))
  thumb.width = Math.round(copy.width * scale)
  thumb.height = Math.round(copy.height * scale)
  thumb.getContext('2d').drawImage(copy, 0, 0, thumb.width, thumb.height)
  const [file, thumbnail] = await Promise.all([jpeg(copy, 0.94), jpeg(thumb, 0.8)])
  return { ...metadata, date: Date.now(), file, thumbnail }
}

export function album() {
  const unsaved = new Map()
  const detail = $('#photo-detail')
  $('#close-photo').onclick = () => detail.close()
  detail.onkeydown = e => { if (detail.open) e.stopPropagation() }
  let serial = 0, urls = [], revision = 0
  async function store(photo) {
    let used = unsaved.size
    try {
      // Private WebKit stores IndexedDB bytes but rejects Blob records.
      // Finish both reads before opening the short, atomic transaction.
      const [file, thumbnail] = await Promise.all([photo.file.arrayBuffer(), photo.thumbnail.arrayBuffer()])
      return await transaction('readwrite', (photos, done) => {
        const count = photos.count()
        count.onsuccess = () => {
          used += count.result
          if (used >= capacity) return done('full')
          photos.add({ ...photo, file, thumbnail })
          done('saved')
        }
      })
    } catch {
      if (used >= capacity) return 'full'
      unsaved.set(--serial, { ...photo, id: serial })
      return 'temporary'
    }
  }
  async function list() {
    let photos = []
    try {
      photos = await transaction('readonly', (store, done) => {
        const req = store.getAll()
        req.onsuccess = () => done(req.result)
      })
    } catch { /* A private browser may only allow session photos. */ }
    return [...photos, ...unsaved.values()].sort((a,b) => b.date - a.date)
  }
  function clear() {
    revision++
    for (const url of urls) URL.revokeObjectURL(url)
    urls = []
  }
  function url(blob) {
    const path = imageURL(blob)
    urls.push(path)
    return path
  }
  async function render(content) {
    clear()
    const version = revision, photos = await list()
    if (version !== revision) return
    content.replaceChildren()
    $('[data-page="photos"] span').textContent = photos.length
    if (!photos.length) {
      content.innerHTML = `<div class="passport-empty">${emblem('camera')}<h3>Bring home a view</h3>
        <p>Tap the camera or press C while exploring. Take a selfie or frame the peaks, then press the shutter.</p></div>`
      return
    }
    const note = document.createElement('p')
    note.id = 'album-note'
    note.textContent = photos.some(p => p.id < 0)
      ? 'Download session photos before leaving this page.'
      : photos.length + ' of ' + capacity + ' photos on this browser'
    const grid = document.createElement('div')
    grid.id = 'photo-grid'
    content.append(note, grid)
    for (const [i, p] of photos.entries()) {
      const item = document.createElement('button')
      if (p.selfie) item.className = 'selfie'
      item.innerHTML = '<img alt=""><b></b><small></small>'
      item.querySelector('img').src = url(p.thumbnail)
      item.querySelector('b').textContent = p.piste
      item.querySelector('small').textContent = p.area + ' · ' + altitude(p.altitude) + (p.id < 0 ? ' · Session only' : '')
      item.onclick = () => show(i)
      grid.append(item)
    }

    function show(i) {
      const photo = photos[i]
      const image = detail.querySelector('img'), remove = $('#remove-photo')
      const download = detail.querySelector('a')
      const path = imageURL(photo.file)
      let confirm = false
      image.src = download.href = path
      image.alt = (photo.selfie ? 'Selfie' : 'View') + ' · ' + photo.piste
      download.download = filename(photo)
      $('#photo-title').textContent = photo.piste
      $('#photo-info').textContent = [photo.area, altitude(photo.altitude),
        new Date(photo.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })].join(' · ')
      remove.textContent = 'Delete'
      remove.onclick = async () => {
        if (!confirm) {
          confirm = true
          remove.textContent = 'Confirm delete'
          return
        }
        try {
          if (photo.id < 0) unsaved.delete(photo.id)
          else await transaction('readwrite', store => store.delete(photo.id))
          detail.close()
          if (version === revision) {
            content.focus()
            render(content)
          }
        } catch { remove.textContent = 'Retry delete' }
      }
      detail.addEventListener('close', () => {
        URL.revokeObjectURL(path)
        if (detail.open) return
        remove.onclick = null
        image.removeAttribute('src')
        download.removeAttribute('href')
      }, { once: true })
      detail.showModal()
    }
  }
  return { store, render, clear }
}

export function shutter(passport) {
  const trigger = $('#shutter'), result = $('#photo-result'), download = $('#download-shot')
  const canvas = $('body > canvas'), view = $('#lookout')
  let pending = false, version = 0
  function reset() {
    version++
    pending = false
    trigger.removeAttribute('aria-disabled')
    result.hidden = true
    if (download.hasAttribute('href')) URL.revokeObjectURL(download.href)
    download.removeAttribute('href')
  }
  function press() {
    if (trigger.hasAttribute('aria-disabled')) return
    reset()
    pending = true
    trigger.setAttribute('aria-disabled', 'true')
  }
  async function frame(r, self, camera, guest, tiles) {
    if (!pending) return
    pending = false
    const id = version
    const info = caption(passport.book, r)
    const subject = guest && { at: [guest.x, guest.s], height: guest.y + 1 }
    const seen = subject && unobstructed([subject], camera.position, tiles).length
    try {
      const photo = await take(canvas, { ...info, selfie: self })
      passport.book.shoot(info.sector, self, seen)
      const status = await passport.album.store(photo)
      if (version !== id) return
      download.href = URL.createObjectURL(photo.file)
      download.download = filename(photo)
      download.textContent = status === 'saved' ? 'Download' : 'Download to keep'
      result.querySelector('span').textContent = {
        saved: 'Saved to passport',
        temporary: 'Session only',
        full: 'Album full',
      }[status]
    } catch {
      result.querySelector('span').textContent = 'Couldn’t save. Try another shot.'
    } finally {
      if (version === id) {
        result.hidden = false
        trigger.removeAttribute('aria-disabled')
      }
    }
  }
  trigger.onclick = press
  $('#view-photos').onclick = () => passport.open('photos')
  view.addEventListener('close', () => { if (!view.open) reset() })
  return { press, frame, reset }
}

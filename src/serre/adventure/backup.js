import { badges, passport } from './passport.js'
import { albumLimit, passportKey, photoTransaction, readPhotos } from './storage.js'

const format = 'serre-che-passport-and-photos/v1'
const maxFile = 128 * 1024 * 1024
const conflict = 'Your collection changed. Choose the file again to review the latest totals.'
const invalid = 'This file is not a readable Serre Che Passport backup.'
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value)

function check(ok, message = invalid) {
  if (!ok) throw Error(message)
}

// The game tolerates broken saves by skipping invalid entries. A file import
// must instead stop if that would discard a stamp or reduce a personal best.
function readBook(raw) {
  const book = passport({ saved: raw })
  if (raw === null) return book
  check(typeof raw === 'string' && raw.length <= 65536)
  const saved = JSON.parse(raw)
  check(object(saved))
  for (const [name, value] of Object.entries(book.data)) {
    if (!Object.hasOwn(saved, name)) continue
    const field = saved[name]
    if (value instanceof Set) {
      check(Array.isArray(field) && field.length <= 100 && field.every(id => value.has(id)))
    } else if (name === 'rideMetres') {
      check(object(field) && Object.entries(field).every(([ride, metres]) => value[ride] === metres))
    } else check(field === value)
  }
  return book
}

function record({ date, sector, area, piste, altitude, selfie, file, thumbnail }) {
  // IDs belong to one browser. Never ask IndexedDB to reuse an imported key.
  return { date, sector, area, piste, altitude, selfie, file, thumbnail }
}

async function jpeg(value) {
  const bytes = value instanceof Blob ? await value.arrayBuffer() : value
  check(bytes instanceof ArrayBuffer && bytes.byteLength <= 12 * 1024 * 1024)
  const b = new Uint8Array(bytes)
  check(b[0] === 255 && b[1] === 216 && b[2] === 255 && b.at(-2) === 255 && b.at(-1) === 217)
  return bytes
}

async function photo(value) {
  check(object(value) && Number.isSafeInteger(value.date) && value.date > 0 && value.date < 8.64e15)
  check([value.sector, value.area, value.piste].every(text => typeof text === 'string' && text.length <= 256))
  check(Number.isFinite(value.altitude) && typeof value.selfie === 'boolean')
  const file = await jpeg(value.file), thumbnail = await jpeg(value.thumbnail)
  const digest = await crypto.subtle.digest('SHA-256', file)
  return { ...record(value), id: value.id, file, thumbnail, hash: encode(digest) }
}

export async function snapshot(raw, rows) {
  check(Array.isArray(rows) && rows.length <= albumLimit)
  const book = readBook(raw)
  const photos = await Promise.all(rows.map(photo))
  photos.sort((a, b) => b.date - a.date)
  return { raw, book, photos, earned: badges.filter(b => book.earned(b.id)) }
}

export async function currentPassport() {
  const photos = await readPhotos()
  return snapshot(localStorage.getItem(passportKey), photos)
}

function encode(bytes) {
  const data = new Uint8Array(bytes)
  if (data.toBase64) return data.toBase64()
  let binary = ''
  for (let i = 0; i < data.length; i += 16384) binary += String.fromCharCode(...data.subarray(i, i + 16384))
  return btoa(binary)
}

function decode(text) {
  check(typeof text === 'string' && text.length <= 16 * 1024 * 1024)
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(text).buffer
  const binary = atob(text), bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes.buffer
}

export function exportFile({ raw, photos }) {
  const images = photos.map(p => ({ ...record(p), file: encode(p.file), thumbnail: encode(p.thumbnail) }))
  const file = new Blob([JSON.stringify({ format, raw, photos: images })], { type: 'application/json' })
  check(file.size <= maxFile, 'This album is too large to back up in one file.')
  return file
}

export async function importFile(file) {
  check(file.size <= maxFile, 'Choose a Passport file smaller than 128 MB.')
  try {
    const data = JSON.parse(await file.text())
    check(data.format === format && Array.isArray(data.photos) && data.photos.length <= albumLimit)
    const images = data.photos.map(p => ({ ...record(p), file: decode(p.file), thumbnail: decode(p.thumbnail) }))
    return await snapshot(data.raw, images)
  } catch { throw Error(invalid) }
}

export function compare(here, file) {
  const merged = passport({ saved: here.raw })
  merged.merge(file.raw)
  const changed = merged.save() !== here.book.save()
  const next = JSON.stringify({ ...JSON.parse(here.raw), ...JSON.parse(merged.save()) })
  readBook(next)
  const newBadges = badges.filter(b => merged.earned(b.id) && !here.book.earned(b.id))
  const seen = new Set(here.photos.map(p => p.hash))
  const missing = file.photos.filter(p => {
    if (seen.has(p.hash)) return false
    seen.add(p.hash)
    return true
  })
  return { next, changed, newBadges, missing, slots: albumLimit - here.photos.length }
}

export async function applyImport(here, change, selected) {
  const photos = change.missing.filter(p => selected.has(p.hash))
  const unchanged = () => localStorage.getItem(passportKey) === here.raw
  check(unchanged() && photos.length <= change.slots, conflict)
  if (photos.length) {
    // All writers only add or delete. Check the preview's keys again inside
    // the write transaction, then append the entire batch or none of it.
    const added = await photoTransaction('readwrite', (store, done) => {
      const keys = store.getAllKeys()
      keys.onsuccess = () => {
        const ids = new Set(keys.result)
        if (!unchanged() || ids.size !== here.photos.length || here.photos.some(p => !ids.has(p.id))) return
        for (const p of photos) store.add(record(p))
        done(true)
      }
    })
    check(added, conflict)
  }
  // IndexedDB and localStorage cannot share a transaction. If a separate tab
  // saved in the meantime, keep its progress. A retry skips the added JPEGs.
  if (change.changed) {
    try {
      check(unchanged(), conflict)
      localStorage.setItem(passportKey, change.next)
    } catch (error) {
      if (photos.length) throw Error('Photos saved. Choose the file again to add the remaining progress.')
      throw error
    }
  }
  return currentPassport()
}

import { currentPassport, exportFile, importFile, compare, applyImport } from '../src/serre/adventure/backup.js'
import { rideNames } from '../src/serre/adventure/passport.js'
import { emblem } from '../src/serre/adventure/emblems.js'
import { albumLimit } from '../src/serre/adventure/storage.js'

const $ = selector => document.querySelector(selector)
const urls = []
const chosen = new Set()
let current, change

function summary(book) {
  $('#earned').textContent = book.earned.length
  $('#stars').textContent = book.book.data.stars.size
  $('#count').textContent = book.photos.length
  const empty = !book.raw && !book.photos.length
  $('#export').disabled = empty
  $('#import').disabled = false
  $('#description').textContent = empty
    ? 'No Passport saved here yet. Import a backup file or start exploring in the game.'
    : 'Save your progress and photos in one JSON file, or bring them over from another browser.'
}

function home() {
  for (const url of urls) URL.revokeObjectURL(url)
  urls.length = 0
  chosen.clear()
  change = current = null
  for (const section of ['tbody', '#badges', '#grid']) $(section).replaceChildren()
  $('#home').hidden = false
  $('#review').hidden = true
  $('#status').textContent = $('#error').textContent = ''
}

async function run(action) {
  $('#error').textContent = $('#status').textContent = ''
  for (const button of document.querySelectorAll('button')) button.disabled = true
  try {
    await action()
  } catch (error) {
    home()
    $('#error').textContent = error?.message || 'Check your browser storage and try again.'
    $('#import').disabled = false
    try { summary(await currentPassport()) } catch { /* Leave export disabled if storage is unavailable. */ }
  } finally {
    $('#cancel').disabled = false
    $('#apply').disabled = false
  }
}

function row(title, before, file, after) {
  const tr = $('tbody').insertRow()
  const label = document.createElement('th')
  label.scope = 'row'
  label.textContent = title
  tr.append(label)
  for (const count of [before, file, after]) tr.insertCell().textContent = count
  return tr.lastElementChild
}

function reviewProgress(input) {
  const before = current.book.data, from = input.book.data, after = JSON.parse(change.next)
  row('Badges', current.earned.length, input.earned.length, current.earned.length + change.newBadges.length)
  const total = row('Photos', current.photos.length, input.photos.length, current.photos.length)
  const lists = {
    stars: 'Stars', pistes: 'Pistes', blacks: 'Black pistes', lifts: 'Lifts',
    secrets: 'Hideouts', guests: 'Encounters', photos: 'Photo sectors',
  }
  for (const [id, label] of Object.entries(lists)) {
    if (after[id].length > before[id].size) row(label, before[id].size, from[id].size, after[id].length)
  }
  const metres = n => Math.floor(n).toLocaleString('en-US') + ' m'
  for (const [id, label] of Object.entries({ vertical: 'Vertical', powder: 'Off piste', tour: 'Sectors', aravet: 'Gates' })) {
    const display = id === 'vertical' || id === 'powder' ? metres : n => n
    if (after[id] > before[id]) row(label, display(before[id]), display(from[id]), display(after[id]))
  }
  for (const [id, label] of Object.entries(rideNames)) {
    const value = book => book.rides.has(id) ? 'Done' : metres(book.rideMetres[id])
    if (after.rideMetres[id] > before.rideMetres[id] || (!before.rides.has(id) && after.rides.includes(id))) {
      row(label, value(before), value(from), after.rides.includes(id) ? 'Done' : metres(after.rideMetres[id]))
    }
  }
  for (const badge of change.newBadges) {
    const tag = document.createElement('span')
    tag.innerHTML = emblem(badge.icon)
    tag.append(badge.name)
    $('#badges').append(tag)
  }
  return total
}

function imageURL(bytes) {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' }))
  urls.push(url)
  return url
}

async function reviewPhotos(total) {
  const { missing, slots } = change
  $('#photos').hidden = !missing.length
  const boxes = []
  function update() {
    total.textContent = current.photos.length + chosen.size
    $('#apply').hidden = !change.changed && !chosen.size
    $('#cancel').textContent = $('#apply').hidden ? 'Back' : 'Cancel'
    for (const box of boxes) box.disabled = !box.checked && chosen.size >= slots
    $('#space').textContent = slots
      ? chosen.size + ' of ' + missing.length + ' selected · ' + slots + ' free slots in this album'
      : 'All ' + albumLimit + ' slots are full. You can still download the extra photos here.'
  }
  for (const [index, photo] of missing.entries()) {
    const card = document.createElement('div')
    card.innerHTML = '<label><img alt=""><input type="checkbox"><b></b></label><a>Save JPEG</a>'
    const box = card.querySelector('input'), link = card.querySelector('a')
    const thumb = card.querySelector('img'), original = new Image()
    thumb.src = imageURL(photo.thumbnail)
    original.src = link.href = imageURL(photo.file)
    // Refuse broken images before they can take up an album slot.
    try { await Promise.all([thumb.decode(), original.decode()]) }
    catch { throw Error('A photo in this file could not be opened. No changes were made.') }
    link.download = 'serre-che-' + photo.date + '-' + (index + 1) + '.jpg'
    card.querySelector('b').textContent = photo.piste
    box.checked = index < slots
    if (box.checked) chosen.add(photo.hash)
    boxes.push(box)
    box.onchange = () => {
      if (box.checked) chosen.add(photo.hash)
      else chosen.delete(photo.hash)
      update()
    }
    $('#grid').append(card)
  }
  update()
}

$('#export').onclick = () => run(async () => {
  const book = await currentPassport()
  const link = document.createElement('a')
  link.download = 'serre-che-passport-' + new Date().toISOString().slice(0, 10) + '.json'
  link.href = URL.createObjectURL(exportFile(book))
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 60000)
  summary(book)
})
$('#import').onclick = () => $('#file').click()
$('#file').onchange = () => {
  const file = $('#file').files[0]
  $('#file').value = ''
  if (!file) return
  run(async () => {
    $('#status').textContent = 'Checking backup…'
    const input = await importFile(file)
    current = await currentPassport()
    change = compare(current, input)
    if (!change.changed && !change.missing.length) {
      summary(current)
      home()
      $('#status').textContent = 'Everything in this file is already in your Passport.'
      return
    }
    $('#summary').textContent = 'Keep your current collection and add missing items. The higher score or distance wins.'
    await reviewPhotos(reviewProgress(input))
    $('#status').textContent = ''
    $('#home').hidden = true
    $('#review').hidden = false
    $('#review h2').focus()
  })
}
$('#cancel').onclick = () => {
  summary(current)
  home()
  $('#import').focus()
}
$('#apply').onclick = () => run(async () => {
  const updated = await applyImport(current, change, chosen)
  const left = change.missing.length - chosen.size
  summary(updated)
  home()
  $('#status').textContent = left
    ? 'Passport saved. Unselected photos are still in your backup file.'
    : 'Passport saved. Open Explore to see your collection.'
})

for (const el of document.querySelectorAll('[data-icon]')) el.insertAdjacentHTML('afterbegin', emblem(el.dataset.icon))
if (self === top) run(async () => summary(await currentPassport()))
else $('#description').textContent = 'Open this page directly in your browser.'

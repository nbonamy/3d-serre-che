import '../../src/setup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { snapshot, exportFile, importFile, compare } from '@nbonamy/3d-snow-sim/explore/adventure/backup.js'
import { passport } from '@nbonamy/3d-snow-sim/explore/adventure/passport.js'

function photo(id, value, blob = false) {
  const bytes = Uint8Array.of(255, 216, 255, 224, value, 255, 217)
  const file = blob ? new Blob([bytes], { type: 'image/jpeg' }) : bytes.buffer
  return { id, file, thumbnail: file, date: 1750000000000 + id, selfie: true, piste: 'Eftanis',
    sector: 'chantemerle', area: 'Chantemerle', altitude: 2310 }
}

test('backups keep legacy stamps, use best progress per ride and never count the same file twice', async () => {
  const here = await snapshot(JSON.stringify({
    guests: ['disco'], stamps: ['lunch'], rides: ['skis'], rideMetres: { board: 3100, sled: 180 },
    bumps: ['chantemerle/draye'],
    pistes: ['chantemerle/draye'], stars: ['hub/eftanis'], tour: 4, aravet: 6, vertical: 8800, powder: 3150,
  }), [])
  const other = await snapshot(JSON.stringify({
    guests: ['disco', 'santa'], stamps: ['portrait'], rides: ['board', 'sled'],
    bumps: ['chantemerle/draye', 'villeneuve/foret'],
    rideMetres: { skis: 3500, board: 500, sled: 3000 }, pistes: ['chantemerle/eftanis'],
    lifts: ['villeneuve/foret'], stars: ['hub/eftanis', 'monetier/yret-high'], tour: 1, aravet: 12, vertical: 3300,
  }), [])
  const file = await importFile(exportFile(other))
  const change = compare(here, file)
  assert.ok(change.changed)
  assert.deepEqual(change.newBadges.map(b => b.id).sort(), ['aravet', 'portrait', 'rides', 'santa'])
  const { data } = passport({ saved: change.next })
  assert.deepEqual(data.rideMetres, { skis: 3500, board: 3100, sled: 3000 })
  assert.equal(data.pistes.size, 2)
  assert.equal(data.stars.size, 2)
  assert.equal(data.lifts.size, 1)
  assert.deepEqual([...data.bumps], ['chantemerle/draye', 'villeneuve/foret'])
  assert.deepEqual([...data.stamps], ['lunch', 'portrait'])
  assert.deepEqual([data.tour, data.aravet, data.vertical, data.powder], [4, 12, 8800, 3150])
  assert.equal(compare(await snapshot(change.next, []), file).changed, false)
  assert.equal(here.book.data.pistes.size, 1, 'Preview must not modify the current book')
})

test('the first JSON backup format still works without any other website', async () => {
  const raw = JSON.stringify({ stamps: ['portrait'], rides: ['skis', 'board', 'sled'] })
  const file = new Blob([JSON.stringify({ format: 'serre-che-passport-and-photos/v1', raw, photos: [] })])
  const loaded = await importFile(file)
  assert.equal(loaded.book.earned('rides'), true)
  assert.equal(loaded.book.earned('portrait'), true)
  assert.equal(loaded.book.data.rideMetres.skis, 0)
})

test('identical JPEGs merge regardless of database IDs, blobs or array buffers', async () => {
  const here = await snapshot(null, [photo(1, 1)])
  const other = await snapshot(null, [photo(1, 2, true), photo(2, 1), photo(3, 2)])
  const file = exportFile(other)
  const saved = JSON.parse(await file.text())
  assert.equal(saved.photos[0].id, undefined)
  assert.equal(saved.photos[0].hash, undefined)
  const restored = await importFile(file)
  const change = compare(here, restored)
  assert.equal(change.missing.length, 1)
  assert.deepEqual(change.missing[0].file, photo(1, 2).file)
  assert.equal(change.slots, 23)
  assert.equal(compare(other, restored).missing.length, 0)
  const full = await snapshot(null, Array.from({ length: 24 }, (_, i) => photo(i, i + 5)))
  assert.equal(compare(full, restored).slots, 0)
  assert.equal(compare(full, restored).missing.length, 2)
})

test('malformed saves, oversized files and damaged photos fail before import', async () => {
  for (const bad of ['{', 'null', '[]', '{"stamps":3}', '{"pistes":[null]}', '{"rideMetres":{"sled":6000}}']) {
    await assert.rejects(snapshot(bad, []))
  }
  for (const raw of ['{}', 'null', 'not json', '{"photos":[]}']) await assert.rejects(importFile(new Blob([raw])))
  await assert.rejects(importFile({ size: 2 ** 30, text: () => assert.fail('Read oversized file') }))
  const file = exportFile(await snapshot(null, [photo(1, 5)]))
  const bad = JSON.parse(await file.text())
  bad.photos[0].file = 'bm90anBlZw=='
  await assert.rejects(importFile(new Blob([JSON.stringify(bad)])))
  bad.photos = new Array(25).fill(null)
  await assert.rejects(importFile(new Blob([JSON.stringify(bad)])))
})

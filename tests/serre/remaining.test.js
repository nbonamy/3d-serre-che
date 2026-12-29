import '../../src/setup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { catalog, network, terrain } from './data.js'
import { start } from '@nbonamy/3d-snow-sim/run.js'
import { openCourse } from '@nbonamy/3d-snow-sim/explore/course.js'
import { depart, recordSnow } from '@nbonamy/3d-snow-sim/explore/ski-day.js'
import { trainingLines } from '@nbonamy/3d-snow-sim/explore/stadium.js'
import { badges, passport } from '@nbonamy/3d-snow-sim/explore/adventure/passport.js'
import { remainingFor } from '@nbonamy/3d-snow-sim/explore/adventure/remaining.js'
import { stars, treasures } from '@nbonamy/3d-snow-sim/explore/adventure/trail.js'

const open = (book, id) => remainingFor(badges.find(b => b.id === id), book, catalog)
const items = (book, id) => open(book, id).groups.flatMap(group => group.items)
const ids = (book, id) => items(book, id).map(row => row.id)
const graph = network()

test('every missing badge offers a next step without altering the Passport', () => {
  const book = passport(), before = book.save()
  for (const { id } of badges) {
    const rows = items(book, id)
    assert.ok(rows.length && rows.every(item => item.name), id)
    assert.equal(new Set(rows.map(item => item.id)).size, rows.length, id)
  }
  assert.equal(book.save(), before)
})

test('postcard stamps survive repeat photos, reloads and merges independently of tours', () => {
  const book = passport()
  book.shoot('chantemerle', true)
  book.shoot('chantemerle', false)
  const next = passport({ saved: book.save() })
  next.merge(JSON.stringify({ photos: ['villeneuve'], tour: 3 }))
  assert.deepEqual(ids(next, 'postcards'), ['briancon', 'monetier'])
  assert.deepEqual(items(next, 'postcards').map(row => row.name), ['Briançon', 'Monêtier'])
  assert.deepEqual(ids(next, 'tour'), Object.keys(catalog.sectors))
  next.shoot('monetier', false)
  next.shoot('briancon', false)
  assert.ok(next.earned('postcards'))
  assert.ok(!next.earned('tour'))
})

test('Double take keeps the two falls separate from sector photos across outings', () => {
  const book = passport()
  book.shoot('villeneuve', false)
  book.shoot('chantemerle', true)
  assert.deepEqual(ids(book, 'double-take'), ['clot-gauthier', 'grand-alpe'])
  for (let shot = 0; shot < 2; shot++) book.shoot('villeneuve', false, false, ['clot-gauthier'])
  const next = passport({ saved: book.save() })
  assert.deepEqual(ids(next, 'double-take'), ['grand-alpe'])
  assert.ok(!next.earned('double-take'))
  next.merge(JSON.stringify({ photoTargets: ['grand-alpe'] }))
  assert.ok(next.earned('double-take'))
  assert.deepEqual(ids(next, 'double-take'), [])
  assert.ok(next.earned('portrait'))
  assert.ok(!next.earned('snap'))
})

test('missing collections exclude individual stamps, including legacy ride completions', () => {
  const book = passport({ saved: JSON.stringify({
    rides: ['board'], rideMetres: { skis: 4999.8, sled: 5000 }, secrets: ['briancon', 'monetier'],
    guests: ['santa', 'disco'], bumps: ['chantemerle/draye'], lifts: ['villeneuve/foret'],
    blacks: ['chantemerle/mur-chevalier'], pistes: ['chantemerle/mur-chevalier'],
  }) })
  assert.deepEqual(ids(book, 'friends'), ['yeti', 'rex'])
  assert.deepEqual(ids(book, 'hideouts'), ['chantemerle', 'villeneuve'])
  assert.deepEqual(ids(book, 'rides'), ['skis'])
  assert.match(items(book, 'rides')[0].detail, /\b1 m left/)
  for (const [id, count] of [['bumps', 15], ['pistes', 81], ['blacks', 12], ['lifts', 57]]) {
    assert.equal(ids(book, id).length, count)
    assert(!ids(book, id).some(key => book.data[id].has(key)))
  }
})

test('a lift preserves a tour, a shortcut clears it and a personal best never shortens a new attempt', () => {
  const book = passport({ saved: JSON.stringify({ tour: 3, vertical: 9000, powder: 4999.4 }) })
  const r = start('explore', openCourse(graph, terrain, 'hub/depart'), 'skis')
  book.track(r)
  r.y -= 120
  r.travelled += 350
  recordSnow(r, graph.edges.get(r.line).piste)
  book.track(r)
  assert.deepEqual(ids(book, 'tour'), ['briancon', 'villeneuve', 'monetier'])
  assert.equal(items(book, 'vertical')[0].name, '9,880 m left')
  assert.equal(items(book, 'powder')[0].name, '1 m left')
  r.leg++
  depart(r, graph.lifts.get('villeneuve/foret'))
  book.track(r)
  assert.equal(ids(book, 'tour').length, 3)
  assert.deepEqual(ids(book, 'sprint'), ['chantemerle/serre-chevalier'])
  r.leg++
  depart(r)
  book.track(r)
  assert.deepEqual(ids(book, 'tour'), Object.keys(catalog.sectors))
  assert.deepEqual(ids(book, 'sprint'), ['villeneuve/foret', 'chantemerle/serre-chevalier'])
  assert.equal(book.data.tour, 3)
})

test('Aravet lists only uncleared gates in this descent, including a missed turn', () => {
  const book = passport({ saved: '{"aravet":11}' })
  const course = openCourse(graph, terrain, 'villeneuve/stade-aravet')
  const r = start('explore', course, 'skis')
  book.track(r)
  const gates = trainingLines(graph, course.ground, [graph.edges.get(r.line)])
  assert.equal(items(book, 'aravet').length, 13)
  for (const [i, gate] of gates.slice(0, 3).entries()) {
    const side = i === 1 ? 0 : (gate.posts[0].offset + gate.posts[1].offset) / 2
    r.x = gate.e + Math.cos(gate.bearing) * side + Math.sin(gate.bearing)
    r.s = gate.n - Math.sin(gate.bearing) * side + Math.cos(gate.bearing)
    r.travelled += 25
    book.track(r)
  }
  const left = items(book, 'aravet')
  assert.equal(left[0].id, 2)
  assert.equal(left[0].detail, 'Missed')
  assert.equal(left[1].id, 4)
  assert.equal(left.at(-1).id, 'finish')
})

test('star clues match the actual piste, altitude, side and jump type even before loading Explore', () => {
  const all = items(passport(), 'constellation')
  assert.equal(all.length, 100)
  for (const point of treasures(graph).all.filter(p => !p.secret)) {
    const row = all.find(item => item.id === point.id)
    assert.equal(row.name, point.edge.sign[1])
    const height = 10 * Math.round(terrain.sample(point.x, point.s) / 10)
    assert.ok(row.detail.includes(height.toLocaleString('en-US') + ' m'), row.id)
    assert.ok(row.detail.includes(Math.abs(point.offset) < 3 ? 'Centre' : point.offset < 0 ? 'Left' : 'Right'))
    assert.equal(row.detail.includes('Jump'), point.jump)
  }
  const picked = [stars.find(p => p.point[3]).id, 'hub/eftanis']
  const book = passport({ saved: JSON.stringify({ stars: picked }) })
  assert.equal(ids(book, 'air').length, 7)
  assert.ok(ids(book, 'air').every(id => stars.some(p => p.id === id && p.point[3])))
  assert.equal(ids(book, 'quarter').length, 98)
  assert.match(open(book, 'quarter').note, /any 23/i)
  for (const id of ['quarter', 'constellation', 'air']) {
    assert(!ids(book, id).some(key => picked.includes(key)))
  }
})

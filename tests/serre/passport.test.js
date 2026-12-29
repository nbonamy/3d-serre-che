import '../../src/setup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { network, terrain } from './data.js'
import { openCourse } from '@nbonamy/3d-snow-sim/explore/course.js'
import { depart, recordSnow } from '@nbonamy/3d-snow-sim/explore/ski-day.js'
import { start, advance } from '@nbonamy/3d-snow-sim/run.js'
import { driver, outbound, inbound } from './driver.js'
import { passport, badges } from '@nbonamy/3d-snow-sim/explore/adventure/passport.js'
import { treasures } from '@nbonamy/3d-snow-sim/explore/adventure/trail.js'

const g = network(), trail = treasures(g)
const course = openCourse(g, terrain, 'hub/depart')
const ride = () => start('explore', course, 'skis')
function move(r, x, s, dist = 1) {
  Object.assign(r, { x, s, travelled: r.travelled + dist, time: r.time + dist / 12 })
  recordSnow(r, g.edges.get(r.line)?.piste)
}
function board(r, lift) {
  r.leg++
  r.time += 1 / 120
  depart(r, lift && g.lifts.get(lift))
}

test('stars, jump stars and hidden places persist once, without connecting teleports', () => {
  const events = []
  const book = passport({ notify: event => events.push(event) }), r = ride()
  book.track(r)
  for (const p of trail.all) {
    board(r)
    move(r, p.x - 6, p.s)
    book.track(r)
    move(r, p.x - 1, p.s, 5)
    book.track(r)
    if (p.jump) {
      assert(!book.data.stars.has(p.id))
      r.air = 0.3
      move(r, p.x + 1, p.s, 2)
      book.track(r)
      r.air = 0
    }
    move(r, p.x + 2, p.s)
    book.track(r)
  }
  assert.equal(book.data.stars.size, 100)
  assert.equal(book.data.secrets.size, 4)
  assert.equal(events.filter(x => x.type === 'star').length, 100)
  assert.equal(events.filter(x => x.type === 'badge' && x.id === 'constellation').length, 1)
  const reopened = passport({ saved: book.save() })
  assert(reopened.earned('constellation') && reopened.earned('air') && reopened.earned('hideouts'))
  assert(!passport({ saved: '{' }).earned('air'))
  assert(!passport({ saved: '{"stars":"not an array","vertical":"99999"}' }).earned('vertical'))
})

test('a blue star cues a jump at riding speed, clears on a miss and returns on another attempt', () => {
  const cues = []
  const book = passport({ notify: event => { if (event.type === 'jump') cues.push(event.metres) } })
  const r = ride(), p = trail.all.find(p => p.jump)
  book.track(r)
  function approach(ahead, speed, side = 0) {
    r.heading = 0
    r.speed = speed
    move(r, p.x + side, p.s - ahead)
    book.track(r)
  }
  approach(30, 12, 24)
  approach(-20, 12)
  assert.deepEqual(cues, [])
  approach(30, 12)
  assert(cues[0] > 15 && cues[0] < 30)
  approach(12, 12)
  assert(cues.at(-1) > 0)
  approach(12, 24)
  assert.equal(cues.at(-1), 0)
  approach(-2, 24)
  assert.equal(cues.at(-1), undefined)
  assert(!book.data.stars.has(p.id))
  approach(24, 15)
  assert(cues.at(-1) > 0)
  board(r)
  book.track(r)
  assert.equal(cues.at(-1), undefined)
  approach(8, 15)
  assert.equal(cues.at(-1), 0)
  r.air = 0.3
  approach(1, 15)
  assert(book.data.stars.has(p.id))
  assert.equal(cues.at(-1), undefined)
  approach(24, 15)
  assert.equal(cues.at(-1), undefined)
})

test('the real loop earns Last lift home, lift and ski visits, without changing simulation', () => {
  const r = ride(), book = passport()
  book.track(r)
  for (const [path, name] of [[outbound, 'villeneuve/foret'], [inbound, 'chantemerle/serre-chevalier']]) {
    const steer = driver(g, path)
    for (let i = 0; i < 30000 && !g.boarding(r.x, r.s, name); i++) {
      advance(r, steer(r))
      if (i % 2 === 0) book.track(r)
    }
    advance(r, { lift: g.lifts.get(name).number })
    book.track(r)
  }
  assert.equal(r.leg, 2)
  assert(book.earned('sprint'))
  assert.equal(book.data.lifts.size, 2)
  assert.equal(book.data.tour, 2)
  assert(book.data.pistes.has('chantemerle/draye'))
  assert(!book.data.pistes.has('chantemerle/lievre-blanc'))
  assert.equal(book.data.pistes.size, 4)
  assert.equal(book.data.rides.size, 0)
  assert.ok(Math.abs(book.data.rideMetres.skis - r.travelled) < 0.001)
  assert(book.data.stars.has('hub/eftanis'))
  assert(!book.earned('tour'))
})

test('piste stamps need 100 continuous metres, including across sections of the same piste', () => {
  const book = passport(), r = ride()
  function ski(line, metres) {
    r.line = line
    move(r, r.x, r.s + metres, metres)
    book.track(r)
  }
  ski('hub/depart', 25)
  ski('hub/eftanis', 74)
  assert.equal(book.data.pistes.size, 0)
  assert.equal(book.data.tour, 1)
  ski('hub/eftanis', 1)
  assert.deepEqual([...book.data.pistes], ['chantemerle/eftanis'])
  const black = 'chantemerle/mur-chevalier'
  ski(black, 80)
  ski('hub/draye-high', 5)
  ski(black, 80)
  board(r)
  ski(black, 99)
  assert(!book.data.pistes.has(black))
  assert(!book.data.blacks.has(black))
  ski(black, 1)
  assert(book.data.pistes.has(black))
  assert(book.data.blacks.has(black))
})

test('Double threat banks 5 km separately per ride across outings, reloads and replays', () => {
  const earned = []
  const notify = e => { if (e.type === 'badge') earned.push(e.id) }
  const first = passport({ notify })
  for (const [type, metres] of [['skis', 5100], ['board', 2000]]) {
    const r = start('explore', course, type)
    first.track(r)
    r.travelled = metres
    first.track(r)
    advance(r, { recover: true })
    first.track(r)
    r.travelled -= 100
    first.track(r)
    r.travelled += 100
    first.track(r)
  }
  assert.deepEqual(first.data.rideMetres, { skis: 5000, board: 2000 })
  assert.deepEqual([...first.data.rides], ['skis'])
  const saved = first.save()
  const book = passport({ saved, notify })
  const boarder = start('explore', course, 'board')
  boarder.travelled = 2999.5
  book.track(boarder)
  book.merge(saved)
  assert.equal(book.data.rideMetres.board, 4999.5)
  assert(!book.earned('rides'))
  boarder.travelled += 0.5
  book.track(boarder)
  assert(book.earned('rides'))
  boarder.travelled += 100
  book.track(boarder)
  assert.equal(book.data.rideMetres.board, 5000)
  assert(passport({ saved: book.save(), notify }).earned('rides'))
  assert.equal(earned.filter(name => name === 'rides').length, 1)
})

test('the two-ride badge credits existing ski and board stamps without counting a retired ride', () => {
  const cases = [
    [{ rides: ['skis', 'board'] }, true],
    [{ rideMetres: { skis: 5000, board: 5000, sled: 60 } }, true],
    [{ rides: ['skis', 'board', 'sled'] }, true],
    [{ rides: ['skis', 'sled'], rideMetres: { board: 4999.5 } }, false],
    [{ rides: ['board'], rideMetres: { sled: 5000 } }, false],
  ]
  for (const [legacy, awarded] of cases) {
    const book = passport({ saved: JSON.stringify(legacy), notify: () => assert.fail('Replayed an award') })
    assert.equal(book.earned('rides'), awarded)
    assert.equal(passport({ saved: book.save() }).earned('rides'), awarded)
  }
  assert(!passport().save().includes('sled'))
})

test('old passports retain completed badges and individual stamps without inventing mileage', () => {
  const black = 'chantemerle/mur-chevalier'
  const old = { rides: ['board'], pistes: [black], blacks: [black], stamps: ['lunch'], stars: ['hub/eftanis'] }
  const book = passport({ saved: JSON.stringify(old) })
  const r = ride()
  r.travelled = 50
  book.track(r)
  book.merge(JSON.stringify({ rideMetres: { skis: -500, board: '5000', sled: null, bike: 9000 } }))
  const restored = passport({ saved: book.save() })
  assert.deepEqual(restored.data.rideMetres, { skis: 50, board: 0 })
  assert.deepEqual([...restored.data.rides], ['board'])
  assert(restored.data.pistes.has(black) && restored.data.blacks.has(black))
  assert(restored.earned('first') && restored.earned('lunch'))
  assert(!restored.earned('rides'))
  restored.merge(JSON.stringify({ rides: ['skis', 'sled'] }))
  assert(passport({ saved: restored.save() }).earned('rides'))
})

test('the tour requires real skiing in four sectors and the clock excludes shortcuts', () => {
  const r = ride(), book = passport()
  book.track(r)
  const ski = line => {
    r.line = line
    move(r, r.x, r.s + 31, 31)
    book.track(r)
  }
  ski('briancon/bergers')
  board(r, 'villeneuve/foret')
  book.track(r)
  ski('hub/foret-high')
  board(r)
  book.track(r)
  ski('hub/eftanis')
  board(r, 'chantemerle/serre-chevalier')
  book.track(r)
  ski('monetier/tabuc')
  assert(!book.earned('tour') && !book.earned('sprint'))
  ski('hub/foret-high')
  ski('briancon/bergers')
  assert(book.earned('tour'))
  board(r, 'villeneuve/foret')
  book.track(r)
  r.time += 242
  board(r, 'chantemerle/serre-chevalier')
  book.track(r)
  assert(!book.earned('sprint'))
})

test('the passport is finite and awards only catalogued pistes, rides and lifts', () => {
  const book = passport()
  for (const type of ['skis','board']) {
    const r = start('explore', course, type)
    book.track(r)
    for (const e of g.edges.values()) {
      if (!e.piste) continue
      r.line = e.id
      move(r, r.x, r.s + 100, 100)
      book.track(r)
    }
    for (const id of g.lifts.keys()) { board(r, id); book.track(r) }
  }
  for (const [id, count] of [['pistes',82],['lifts',58],['blacks',13],['rides',2]]) {
    assert.equal(book.data[id].size, count)
    assert(book.earned(id))
  }
  assert.equal(new Set(badges.map(b => b.id)).size, badges.length)
  assert(book.save().length < 12000)
})

test('powder and equipment carry across outings without combining separate tours', () => {
  const earned = []
  let saved
  for (const ride of ['skis', 'board', 'skis', 'board', 'skis', 'board']) {
    const r = start('explore', course, ride)
    const book = passport({ saved, notify: e => { if (e.type === 'badge') earned.push(e.id) } })
    const before = book.data.powder
    book.track(r)
    // Cover the same 1.3 km per outing at every speed. Holding tuck
    // through the bend on Eftanis puts about 880 m of it in powder.
    for (let i = 1; i <= 180 * 120 && r.travelled < 1300; i++) {
      advance(r, { tuck: true })
      if (i % 12 === 0) book.track(r)
    }
    book.track(r)
    assert.ok(r.travelled >= 1300)
    assert(book.data.powder > before && book.data.powder - before < r.travelled)
    assert(!book.earned('tour'))
    saved = book.save()
  }
  const reopened = passport({ saved })
  assert(reopened.earned('powder'))
  assert.equal(reopened.data.powder, 5000)
  assert.equal(earned.filter(name => name === 'powder').length, 1)
  assert(!reopened.earned('rides'))
  for (const metres of Object.values(reopened.data.rideMetres)) assert(metres > 2000 && metres < 5000)
})

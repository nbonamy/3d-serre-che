import test from 'node:test'
import assert from 'node:assert/strict'
import { network, terrain } from './data.js'
import { openCourse } from '../../src/serre/course.js'
import { depart, recordSnow } from '../../src/serre/ski-day.js'
import { start, advance } from '../../src/run.js'
import { driver, outbound, inbound } from './driver.js'
import { passport, badges } from '../../src/serre/adventure/passport.js'
import { treasures } from '../../src/serre/adventure/trail.js'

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
  assert(book.data.stars.has('hub/eftanis'))
  assert(!book.earned('tour'))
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
  for (const type of ['skis','board','sled']) {
    const r = start('explore', course, type)
    book.track(r)
    for (const e of g.edges.values()) {
      if (!e.piste) continue
      r.line = e.id
      move(r, r.x, r.s + 31, 31)
      book.track(r)
    }
    for (const id of g.lifts.keys()) { board(r, id); book.track(r) }
  }
  for (const [id, count] of [['pistes',82],['lifts',58],['blacks',13],['rides',3]]) {
    assert.equal(book.data[id].size, count)
    assert(book.earned(id))
  }
  assert.equal(new Set(badges.map(b => b.id)).size, badges.length)
  assert(book.save().length < 12000)
})

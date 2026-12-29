import '../../src/setup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { network, terrain } from './data.js'
import { openCourse } from '@nbonamy/3d-snow-sim/explore/course.js'
import { advance, start } from '@nbonamy/3d-snow-sim/run.js'
import { directions } from '@nbonamy/3d-snow-sim/explore/routing.js'
import { passport } from '@nbonamy/3d-snow-sim/explore/adventure/passport.js'
import { logFor } from '@nbonamy/3d-snow-sim/explore/ski-day.js'
import { driver } from './driver.js'
import { starts } from '@nbonamy/3d-snow-sim/explore/index.js'
import { powderTracks, glade } from '@nbonamy/3d-snow-sim/explore/hike.js'

const g = network(),
  { hike } = g
const course = openCourse(g, terrain, 'villeneuve/cucumelle-high')
const walk = { teleport: course.travel.hike }

test('the two shared chair exits advertise the hike without adding a lift, piste or start', () => {
  const startsWithHike = Object.values(starts).filter(s => s.hike === hike.name)
  const chairs = ['monetier/cucumelle', 'villeneuve/vallons']
  assert.deepEqual(startsWithHike.map(s => s.lift).sort(), chairs)
  assert.deepEqual(
    course.travel.lifts
      .filter(l => l.hike === hike.name)
      .map(l => l.id)
      .sort(),
    chairs,
  )
  assert.ok(!course.travel.pistes.some(p => p.id === hike.id))
  assert.ok(!g.edges.has(hike.id))
  assert.ok(!g.lifts.has(hike.id))
})

test('the powder tracks are continuous and clear of trees all the way through the forest', () => {
  const open = glade(hike)
  const tile = {}
  powderTracks(hike, () => tile)
  const stripes = tile.cuts
  assert.ok(stripes.length > 1)
  for (const [i, strip] of stripes.entries()) {
    if (i) assert.deepEqual(strip.slice(0, 2), stripes[i - 1].slice(-2))
    for (const point of strip) {
      if (point.travelled > 1800) assert.ok(open(point.x, point.s))
    }
  }
  assert.ok(stripes.at(-1).at(-1).travelled > hike.length - 30)
})

test('boarding either chair and hiking require separate actions, with only one lift credited', () => {
  for (const id of ['villeneuve/vallons', 'monetier/cucumelle']) {
    const r = start('explore', course)
    const chair = g.lifts.get(id)
    const queue = chair.from.in[0]
    course.place(r, queue, 0, Math.floor(queue.length - 10))
    assert.equal(hike.action(r), undefined)
    advance(r, { lift: chair.number })
    assert.equal(r.exit, chair.exit.id)
    assert.equal(hike.position(r), undefined)
    for (let i = 0; i < 120; i++) advance(r, {})
    assert.equal(r.exit, chair.exit.id)
    assert.equal(r.label, chair.exit.id)
    assert.equal(hike.action(r).label, 'Hike to La Cucumelle')
    advance(r, walk)
    assert.equal(r.exit, hike.id)
    assert.equal(r.label, '')
    assert.equal(r.line, '')
    assert.equal(r.leg, 2)
    assert.equal(logFor(r).boardings, 1)
    assert.deepEqual([...logFor(r).lifts], [id])
    assert.equal(hike.position(r).distance, 0)
    assert.equal(course.depth(r.x, r.s), 1)
  }
  const away = start('explore', course)
  course.place(away, g.lifts.get('monetier/bachas').exit)
  advance(away, walk)
  assert.equal(away.leg, 0)
})

test('hiking preserves Grand tour, only skiing earns distance and a rejoin counts as recovery', () => {
  const r = start('explore', course, 'skis'),
    book = passport()
  book.track(r)
  for (let i = 0; i < 540 && !book.outing.tour.size; i++) {
    advance(r, {})
    book.track(r)
  }
  assert.deepEqual([...book.outing.tour], ['villeneuve'])
  const { travelled } = r
  const { vertical } = logFor(r)
  advance(r, walk)
  book.track(r)
  assert.equal(r.exit, hike.id)
  assert.equal(logFor(r).boardings, 0)
  assert.equal(logFor(r).vertical, vertical)
  assert.equal(r.travelled, travelled)
  assert.equal(book.data.pistes.size, 0)
  assert.equal(book.data.lifts.size, 0)
  assert.equal(book.outing.sector, 'monetier')
  assert.deepEqual([...book.outing.tour], ['villeneuve'])
  // Coast past the first bend. The guide suggests a return and waits.
  for (let i = 0; i < 3600 && !hike.action(r); i++) {
    advance(r, {})
    book.track(r)
  }
  assert.equal(r.leg, 1)
  assert.equal(hike.action(r)?.label, 'Rejoin tracks')
  assert.ok(book.data.powder > 200)
  const before = [r.travelled, logFor(r).vertical, book.data.powder]
  advance(r, walk)
  book.track(r)
  assert.deepEqual([r.travelled, logFor(r).vertical, book.data.powder], before)
  assert.equal(book.data.lifts.size, 0)
  assert.equal(book.outing.tour.size, 0)
  assert.ok(r.exitAt > 0)
  const rejoined = [r.x, r.s, r.heading, r.exitAt]
  for (let i = 0; i < 120; i++) advance(r, { turn: 1 })
  advance(r, { recover: true })
  assert.deepEqual([r.x, r.s, r.heading, r.exitAt], rejoined)
  book.track(r)
  assert.ok(!book.earned('corneilles'))
  const steer = driver({ edges: new Map([[hike.id, hike]]) }, [hike.id], r.exitAt)
  for (let t = 0; t < 2000 && !r.label; t++) {
    const input = steer(r)
    for (let i = 0; i < 12; i++) advance(r, input)
    book.track(r)
  }
  assert.equal(course.piste(r)?.[1], 'Rochamout')
  assert.ok(book.earned('corneilles'), 'rejoining the tracks keeps the descent eligible')
})

test('ordinary runs and map jumps to Rochamout cannot earn the Corneilles badge', () => {
  const book = passport()
  const r = start('explore', course, 'board')
  const { teleport } = course.travel.pistes.find(p => p.id === 'monetier/rochamout')
  const ski = () => {
    for (let i = 0; i < 240; i++) {
      advance(r, {})
      book.track(r)
    }
    assert.equal(course.piste(r)?.[1], 'Rochamout')
    assert.ok(!book.earned('corneilles'))
  }
  course.place(r, g.edges.get('monetier/rochamout-low'))
  ski()
  advance(r, { teleport: course.travel.lifts.find(l => l.id === 'villeneuve/vallons').teleport })
  advance(r, walk)
  book.track(r)
  assert.equal(r.exit, hike.id)
  assert.ok(!book.earned('corneilles'))
  advance(r, { teleport })
  ski()
})

test('wide lines stay free, with an optional return just above a missed turn that narrows in the forest', () => {
  for (const [at, distance, wide, lost] of [
    [320, 25, false, false],
    [320, 45, true, false],
    [320, 97, true, true],
    [2180, 8, false, false],
    [2180, 16, true, false],
    [2180, 38, true, true],
  ]) {
    const r = start('explore', course)
    advance(r, walk)
    const { e, n, bearing } = hike.at(at)
    r.x = e + distance * Math.cos(bearing)
    r.s = n - distance * Math.sin(bearing)
    r.y = course.ground(r.x, r.s)
    const here = hike.position(r)
    assert.equal(here.wide, wide)
    assert.equal(here.lost, lost)
    if (lost) {
      assert.equal(hike.action({ ...r, air: 0.1 }), undefined)
      assert.equal(hike.action({ ...r, dining: true }), undefined)
    }
    const leg = r.leg
    advance(r, walk)
    assert.equal(r.leg, leg + Number(lost))
    if (lost) {
      assert.equal(r.exitAt, Math.floor(here.at - 40))
      assert.ok(hike.position(r).distance < 0.01)
      assert.equal(logFor(r).boardings, 0)
    }
  }
})

test('Vallon des Corneilles descends continuously to blue Rochamout, then all rides can reach Bachas', () => {
  let prev = Infinity
  for (let d = 0; d < hike.length; d++) {
    const { e, n } = hike.at(d)
    const height = course.ground(e, n)
    assert.ok(height <= prev + 0.01, 'adverse slope at ' + d)
    prev = height
  }
  const route = directions(hike, hike.home).map(s => s.id)
  const edges = new Map([...g.edges, [hike.id, hike]])
  for (const ride of ['skis', 'board']) {
    const r = start('explore', course, ride)
    const steer = driver({ edges }, route)
    const earned = []
    const book = passport({ notify: event => { if (event.type === 'badge') earned.push(event.id) } })
    advance(r, walk)
    book.track(r)
    let joined = false
    for (let t = 0; t < 3200 && !g.boarding(r.x, r.s); t++) {
      const input = steer(r)
      for (let i = 0; i < 12; i++) advance(r, input)
      book.track(r)
      if (!joined) assert.equal(book.earned('corneilles'), !!r.label)
      assert.ok(r.stumble < 0.1)
      if (r.label && !joined) {
        assert.equal(course.piste(r)[1], 'Rochamout')
        assert.equal(hike.position(r), undefined)
        joined = true
      }
    }
    assert.ok(joined && r.travelled > 4200 && r.travelled < 4350)
    assert.equal(earned.filter(id => id === 'corneilles').length, 1)
    assert.ok(passport({ saved: book.save() }).earned('corneilles'))
    assert.equal(g.boarding(r.x, r.s)?.id, 'monetier/bachas')
    assert.equal(r.leg, 1)
    advance(r, { lift: hike.home.number })
    assert.equal(r.exit, hike.home.exit.id)
    assert.equal(logFor(r).boardings, 1)
  }
})

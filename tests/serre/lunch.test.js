import '../../src/setup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { network, terrain, survey } from './data.js'
import { openCourse } from '@nbonamy/3d-snow-sim/explore/course.js'
import { advance, start } from '@nbonamy/3d-snow-sim/run.js'
import { itinerary } from '@nbonamy/3d-snow-sim/explore/routing.js'
import { driver } from './driver.js'

const g = network()

test('a signed branch off Fangeas reaches the chalet and rejoins the surveyed runout', () => {
  const rest = g.restaurant
  const chair = g.lifts.get('villeneuve/casse-du-boeuf')
  assert.equal(rest.name, 'L’Échaillon')
  const way = itinerary(chair.to, rest.from)
  assert.ok(way.every(e => e.segments))
  assert.equal(way[0].piste, 'villeneuve/fangeas')
  assert.equal(way.at(-1).piste, null)
  const connection = [...way.flatMap(edge => edge.points), ...rest.exit.points]
  for (const point of survey.lines.dcd2013.points.slice(0, 17)) {
    assert.ok(connection.some(([x,y]) => Math.hypot(point[0]-x,point[1]-y) < 20))
  }
  assert.equal(rest.exit.to.id, 'villeneuve/traverse')
  assert.ok(!g.boarding(...rest.from.point))
  assert.ok(itinerary(rest.from, g.lifts.get('villeneuve/clot-gauthier').from).length)
})

test('E serves lunch only at the terrace and resumes this run with a clear departure', () => {
  const path = itinerary(g.lifts.get('villeneuve/casse-du-boeuf').to, g.restaurant.from).map(e => e.id)
  const course = openCourse(g, terrain, path[0])
  const r = start('explore', course, 'skis')
  const controls = driver(g, path)
  advance(r, { dine: true })
  assert.equal(r.dining, false)
  for (let i = 0; i < 900 && !course.canDine(r); i++) {
    const input = controls(r)
    for (let n = 0; n < 12; n++) advance(r, input)
  }
  assert.ok(course.canDine(r), r.line + ' at ' + [r.x, r.s])
  assert.equal(course.piste(r)[1], 'Fangeas')
  assert.ok(!course.canDine({ ...r, air: 1 }))
  const { time, peak, leg, travelled, exit } = r
  advance(r, { dine: true })
  assert.ok(r.dining)
  const { x, s } = r
  for (let i = 0; i < 240; i++) advance(r, { turn: 1, tuck: true })
  assert.deepEqual([r.x, r.s, r.time, r.travelled], [x, s, time, travelled])
  advance(r, { dine: true })
  assert.equal(r.dining, false)
  assert.equal(r.y, terrain.sample(r.x,r.s))
  assert.deepEqual([r.time, r.peak, r.leg, r.travelled, r.exit], [time, peak, leg, travelled, exit])
  assert.equal(r.line, g.restaurant.exit.id)
  for (let i = 0; i < 240; i++) advance(r, {})
  assert.ok(r.travelled > travelled + 15)
  assert.equal(r.line, g.restaurant.exit.id)
})

test('the quick lunch start coasts to the entrance and waits for explicit input', () => {
  const course = openCourse(g, terrain, 'villeneuve/restaurant-approach')
  for (const ride of ['skis', 'board']) {
    const r = start('explore', course, ride)
    for (let i = 0; i < 30 * 120; i++) advance(r, {})
    assert.ok(course.canDine(r), ride)
    assert.ok(r.speed < 0.1)
    assert.equal(r.dining, false)
    advance(r, { dine: true })
    assert.equal(r.dining, true)
    advance(r, { dine: true })
    assert.equal(course.canDine(r), false)
  }
})

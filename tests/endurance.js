import '../src/setup.js'
import assert from 'node:assert/strict'
import { advance, dt, start } from '@nbonamy/3d-snow-sim/run.js'
import { openCourse } from '@nbonamy/3d-snow-sim/explore/course.js'
import { cast } from '@nbonamy/3d-snow-sim/explore/crowd.js'
import { logFor } from '@nbonamy/3d-snow-sim/explore/ski-day.js'
import { passport } from '@nbonamy/3d-snow-sim/explore/adventure/passport.js'
import { skiDay } from './serre/day.js'
import { catalog, network, terrain } from './serre/data.js'
import { driver } from './serre/driver.js'

const graph = network()
const course = openCourse(graph, terrain, 'hub/depart')
const head = graph.edges.get(course.departure).from

const trip = skiDay(graph, head)
const observed = new Set()

function day(ride) {
  const r = start('explore', course, ride)
  const basic = ride === 'board'
  const visitors = cast(course, 2026)
  const book = passport()
  book.track(r)
  const sectors = new Set()
  const pistes = new Set(),
    boardings = new Set()
  let ticks = 0,
    lastLabel
  for (const [leg, { path, lift }] of trip.entries()) {
    const steer = driver(graph, path)
    const limit = path.reduce((sum, id) => sum + graph.edges.get(id).length, 0) * 1.3 + 90
    const begin = r.travelled
    const [e, n] = lift.from.point
    for (let frame = 0; ; frame++) {
      const input = steer(r)
      // Sample the visible crowd every half second of the same ski day,
      // including the first frame after each instant lift.
      if (frame % 5 === 0) {
        const people = visitors(r, null, basic, false, r.time)
        assert.ok(people.length <= (basic ? 9 : 15))
        assert.equal(new Set(people.map(p => p.slot)).size, people.length)
        for (const p of people) {
          assert.ok(Math.hypot(p.x - r.x, p.s - r.s) > 1.25)
          assert.ok(Number.isFinite(p.heading) && Number.isFinite(p.speed))
          assert.equal(p.y, course.terrain.sample(p.x, p.s))
          if (p.walk) assert.ok(course.footpath.paths.includes(p.path))
          else sectors.add(graph.edges.get(p.line).sector)
        }
      }
      const close = Math.hypot(e - r.x, n - r.s) < 6.7 && input.left < 12
      if (close && !r.air && graph.boarding(r.x, r.s, lift.id) === lift) break
      if (frame > 10 * limit || input.deviation > 45 || r.travelled - begin > limit)
        assert.fail(ride + ' missed ' + lift.id + ' on ' + r.line + ' in leg ' + leg)
      // Tuck past a loading area if we want the next lift or piste.
      const keys = {
        turn: input.turn,
        brake: input.brake,
        tuck: input.left > 4 && r.speed < 6 && !input.turn,
      }
      for (let k = 0; k < 12; k++) {
        const { x, s } = r
        advance(r, keys)
        ticks++
        if (r.leg !== leg || r.finished || !(Math.hypot(x - r.x, s - r.s) < 0.4))
          assert.fail(ride + ' lost continuity on ' + r.line)
        if (r.line) observed.add(r.line)
        if (r.label !== lastLabel) {
          lastLabel = r.label
          const sign = course.piste(r)
          if (sign) {
            const id = graph.edges.get(r.label).piste
            const entry = graph.pistes[id]
            assert.equal(sign[1], entry.name)
            assert.equal(sign[2], entry.colour)
            pistes.add(id)
          }
        }
      }
      book.track(r)
    }
    const distance = r.travelled
    const time = r.time
    advance(r, { lift: lift.number })
    book.track(r)
    ticks++
    assert.equal(r.exit, lift.exit.id)
    assert.equal(r.leg, leg + 1)
    assert.equal(r.travelled, distance)
    assert.equal(r.time, time + dt)
    assert.equal(r.course, course)
    assert.equal(r.air, 0)
    assert.equal(r.y, terrain.sample(r.x, r.s))
    assert.deepEqual([r.x, r.s], lift.to.point)
    boardings.add(lift.id)
  }
  assert.equal(graph.edges.get(r.exit).from, head)
  assert.ok(Math.abs(ticks * dt - r.time) < 1e-5)
  assert.ok(r.time >= 14400)
  assert.deepEqual(sectors, new Set(Object.keys(catalog.sectors)))
  assert.deepEqual(boardings, new Set(Object.keys(catalog.lifts)))
  assert.deepEqual(pistes, new Set(Object.keys(graph.pistes)))
  const log = logFor(r)
  assert.deepEqual(log.pistes, pistes)
  assert.deepEqual(log.lifts, boardings)
  assert.equal(log.boardings, trip.length)
  const nextDay = passport({ saved: book.save() })
  for (const id of ['pistes', 'blacks', 'lifts', 'tour', 'vertical'])
    assert.ok(nextDay.earned(id), ride + ' lost ' + id)
  assert.ok(book.save().length < 12000)
  assert.ok(log.vertical > 30000 && log.vertical < r.travelled)
  console.log(
    ride,
    Math.floor(r.time / 3600) + 'h ' + Math.floor((r.time % 3600) / 60) + 'm',
    (r.travelled / 1000).toFixed(1) + ' km',
    Math.round(log.vertical) + ' m descent',
    ticks + ' ticks',
    pistes.size + ' piste labels',
    boardings.size + ' lifts',
    r.leg + ' boardings, back at ' + head.id,
  )
}

for (const ride of ['skis', 'board']) day(ride)
assert.deepEqual(
  [...graph.edges.keys()].filter((id) => !observed.has(id)),
  [],
)
console.log('All', observed.size, 'ski sections observed across both rides')

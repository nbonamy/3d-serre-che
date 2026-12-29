import '../../src/setup.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { createModelBuilder } from '@nbonamy/3d'
import { grooming } from '@nbonamy/3d-engine-snow/grooming.js'
import { advance, dt, start } from '@nbonamy/3d-snow-sim/run.js'
import { bumpTracks } from '@nbonamy/3d-snow-sim/explore/bump-tracks.js'
import { openCourse } from '@nbonamy/3d-snow-sim/explore/course.js'
import { passport } from '@nbonamy/3d-snow-sim/explore/adventure/passport.js'
import { logFor, recordSnow } from '@nbonamy/3d-snow-sim/explore/ski-day.js'
import { sideHits } from '../../src/serre/side-hits.js'
import { network, terrain } from './data.js'

const graph = network()
const edge = graph.lifts.get('chantemerle/oree-du-bois').exit
const course = openCourse(graph, terrain, edge.id)
const { e, n, bearing } = edge.at(105)
const point = (along, side) => [
  e + along * Math.sin(bearing) + side * Math.cos(bearing),
  n + along * Math.cos(bearing) - side * Math.sin(bearing),
]

test('the 16 tracks lead to separate powder banks between boundary poles, four per sector', () => {
  assert.equal(course.bumps.length, 16)
  assert.equal(course.bumps.length, Object.keys(sideHits).length)
  for (const sector of Object.keys(graph.catalog.sectors)) {
    const local = course.bumps.filter(p => p.edge.sector === sector)
    assert.equal(local.length, 4)
    assert.equal(local.filter(p => p.side > 0).length, 2)
  }
  for (const p of course.bumps) {
    const { edge, e, n } = p
    const site = sideHits[edge.piste]
    assert.equal(edge.id, site.edge)
    assert.ok(site.at > 55 && edge.length - site.at > 45)
    assert.ok(Math.abs((site.at - 23) % 32 - 16) <= 2)
    assert.ok(Math.abs(site.altitude - terrain.sample(e, n)) <= 5, edge.id)
    const at = graph.locate(e, n)
    assert.equal(at.edge, edge)
    assert.ok(at.distance > edge.width / 2)
    assert.ok(course.depth(e, n) > 0.28)
    const rise = course.height(e, n) - terrain.sample(e, n)
    assert.ok(rise > 0.7 && rise < 1)
    for (let d = -45; d <= 30; d += 0.5) {
      const centre = edge.at(site.at + d)
      assert.equal(course.height(centre.e, centre.n), terrain.sample(centre.e, centre.n), edge.id)
    }
  }
})

test('prior ski tracks arc outside the markers and resume on the snow after a gap', () => {
  const piste = grooming(course, 'sunny')
  for (const p of course.bumps) {
    const builder = createModelBuilder(1)
    const draw = bumpTracks(builder, [p], course, piste)
    const model = builder.finish()
    draw(model)
    const { position } = model.geometry.attributes
    let approach = false, powder = false, landing = false
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), s = -position.getZ(i)
      if (position.getY(i) < course.height(x, s)) continue
      const along = (x - p.e) * Math.sin(p.bearing) + (s - p.n) * Math.cos(p.bearing)
      const hit = graph.locate(x, s)
      assert.equal(hit.edge, p.edge)
      const margin = p.edge.width / 2 - hit.distance
      if (along < -35 && margin > 3) approach = true
      if (along < -6 && margin < -4) powder = true
      if (along > 6 && margin > 3) landing = true
      assert.ok(along < 1 || along > 4, 'track in midair at ' + p.edge.id)
    }
    assert.ok(approach && powder && landing, p.edge.id)
  }
})

test('the Draye crest is in powder and the previous inside line stays flat', () => {
  const rise = (along, side) => {
    const [x, s] = point(along, side)
    assert.equal(course.terrain.sample(x, s), course.height(x, s))
    return course.height(x, s) - terrain.sample(x, s)
  }
  assert.ok(rise(0, -20) > 0.8)
  assert.ok(course.depth(...point(0, -21)) > 0.5)
  for (const sign of [-1, 1]) {
    assert.equal(rise(sign * 12, -20), 0)
    assert.equal(rise(0, -20 + sign * 5), 0)
  }
  for (let d = -40; d <= 20; d++) assert.equal(rise(d, -10), 0)
})

test('only an approach from powder back onto Draye carries speed off the crest', () => {
  function crosses(a, b) {
    const [x, s] = b
    return course.crossesLip({ x, s, speed: 16 }, ...a)
  }
  const outside = point(0, -23), inside = point(0, -17)
  assert.ok(crosses(outside, inside))
  assert.ok(!crosses(inside, outside))
  assert.ok(!crosses(point(-6, -20), point(6, -20)))
})

test('carve out at Orée du Bois and land back on Draye without pressing jump', () => {
  const r = start('explore', course, 'skis')
  let jumps = 0, air = 0, clearance = 0, outside = 0, landing
  while (r.travelled < 130 && r.time < 18) {
    const grounded = !r.air
    const turn = r.time >= 3.5 && r.time < 4 ? -1 : r.time >= 7.25 && r.time < 8.2 ? 1 : 0
    advance(r, { turn })
    const hit = graph.locate(r.x, r.s)
    const margin = edge.width / 2 - hit.distance
    outside = Math.max(outside, -margin)
    if (grounded && r.air) {
      jumps++
      assert.ok(margin < 0 && outside > 4)
      assert.ok(Math.sin(r.heading - bearing) > 0.4)
    }
    if (!grounded && !r.air) {
      landing = margin
      assert.equal(r.label, edge.id)
    }
    air = Math.max(air, r.air)
    clearance = Math.max(clearance, r.y - course.terrain.sample(r.x, r.s))
    assert.equal(r.stumble, 0)
  }
  assert.equal(jumps, 1)
  assert.ok(air > 0.35 && air < 1)
  assert.ok(clearance > 0.3 && clearance < 1.8)
  assert.ok(landing > 2)
  assert.ok(r.travelled >= 130 && !r.air)
  assert.equal(r.y, course.ground(r.x, r.s))
})

// Coast through the last nine metres of a return carve. The shared physics
// takes over from here, including takeoff, airtime and contact with the piste.
function coast(p, speed, ride, book, interrupt) {
  const r = start('explore', course, ride)
  const heading = p.bearing + p.side * 37 * Math.PI / 180
  const x = p.e - p.side * Math.cos(p.bearing) - Math.sin(heading) * 9
  const s = p.n + p.side * Math.sin(p.bearing) - Math.cos(heading) * 9
  const y = course.height(x, s)
  const vy = (course.height(x + Math.sin(heading) * speed * dt, s + Math.cos(heading) * speed * dt) - y) / dt
  Object.assign(r, { x, s, y, vy, speed, heading, board: heading, line: p.edge.id })
  book?.track(r)
  let jumps = 0, air = 0, gap = 0, margin
  for (let i = 0; i < 480 && r.travelled < 34; i++) {
    const before = r.air
    advance(r, {})
    if (!before && r.air) {
      jumps++
      const hit = graph.locate(r.x, r.s)
      assert.ok(hit.distance > p.edge.width / 2)
      if (interrupt) {
        interrupt(r)
        book.track(r)
        break
      }
    }
    if (before && !r.air) {
      const hit = graph.locate(r.x, r.s)
      assert.equal(hit.edge, p.edge)
      margin = p.edge.width / 2 - hit.distance
    }
    air = Math.max(air, r.air)
    gap = Math.max(gap, r.y - course.height(r.x, r.s))
    assert.equal(r.stumble, 0)
    if (i % 7 === 0) book?.track(r)
  }
  book?.track(r)
  return { jumps, air, gap, margin }
}

test('modest speed gives a small automatic hop on every return line, with no jump key', () => {
  for (const p of course.bumps) {
    for (const [speed, ride] of [[10.5, 'skis'], [14, 'board'], [18, 'skis']]) {
      const { jumps, air, gap, margin } = coast(p, speed, ride)
      const id = p.edge.id + ' ' + ride
      assert.equal(jumps, 1, id)
      assert.ok(air > 0.15 && air < 1, id + ' air ' + air)
      assert.ok(gap > 0.1 && gap < 1.65, id + ' height ' + gap)
      assert.ok(margin > 0.9, id + ' landing ' + margin)
    }
    assert.equal(coast(p, 6, 'skis').jumps, 0)
  }
})

test('Side hits counts clean returns once across outings and ignores interrupted jumps', () => {
  const events = []
  const notify = e => events.push(e)
  let book = passport({ saved: '{"stamps":["lunch"]}', notify })
  const first = course.bumps[0]
  coast(first, 14, 'skis', book, r => advance(r, { recover: true }))
  assert.equal(book.data.bumps.size, 0)
  for (const p of course.bumps) {
    assert.ok(!book.earned('bumps'))
    coast(p, 14, 'skis', book)
    assert.ok(book.data.bumps.has(p.edge.piste))
    book = passport({ saved: book.save(), notify })
    coast(p, 14, 'board', book)
  }
  assert.ok(book.earned('lunch') && book.earned('bumps'))
  assert.equal(book.data.bumps.size, 16)
  assert.equal(events.filter(e => e.id === 'bumps').length, 1)
  assert.equal(events.filter(e => e.type === 'bump').length, 15)
  assert.equal(passport({ saved: '{"bumps":["unknown","briancon/nope"]}' }).data.bumps.size, 0)
})

test('a miss, a stumble or a landing on a different run gives no credit', () => {
  const r = start('explore', course, 'skis')
  function fly(landing, stumble) {
    r.air = 0.1
    r.travelled++
    recordSnow(r, edge.piste, edge)
    r.air = 0
    r.travelled++
    r.stumble = stumble
    recordSnow(r, edge.piste, null, landing)
  }
  fly(null, 0)
  fly(course.bumps[0].edge, 0)
  fly(edge, 1)
  assert.equal(logFor(r).bumps.size, 0)
  r.stumble = 0.003
  fly(edge, 0.001)
  assert.deepEqual([...logFor(r).bumps], [edge.piste])
})

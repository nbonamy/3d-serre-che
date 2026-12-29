import '../../src/setup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createModelBuilder } from '@nbonamy/3d'
import { slalom } from './driver.js'
import { start, advance } from '@nbonamy/3d-snow-sim/run.js'
import { passport } from '@nbonamy/3d-snow-sim/explore/adventure/passport.js'
import { openCourse } from '@nbonamy/3d-snow-sim/explore/course.js'
import { trainingLines, stadiums } from '@nbonamy/3d-snow-sim/explore/stadium.js'
import { labels } from '@nbonamy/3d-snow-sim/explore/scenery.js'
import { network, terrain } from './data.js'

const graph = network()
const lanes = trainingLines(graph, terrain.sample)

test('each slalom course has a bank of gates and exactly one finish before the shared piste', () => {
  const finishes = lanes.filter((mark) => mark.kind === 'finish')
  assert.equal(finishes.length, 3)
  for (const end of finishes) {
    const gates = lanes.filter((mark) => mark.kind === 'gate' && mark.edge.piste === end.edge.piste)
    assert.ok(gates.length >= 9, end.edge.id)
    assert.ok(end.edge.length - end.s >= 35, end.edge.id)
    assert.ok(gates.some((m) => m.right) && gates.some((m) => !m.right))
    assert.ok(end.edge.to.out.some((e) => !e.training))
  }
  for (const mark of lanes) {
    assert.ok(mark.edge.training)
    for (const { e, n, h, offset } of mark.posts) {
      assert.equal(h, terrain.sample(e, n))
      assert.ok(Math.abs(offset) >= (mark.kind === 'gate' ? 2.5 : 6))
      assert.equal(graph.locate(e, n).edge, mark.edge)
      assert.ok(!graph.boarding(e, n))
      assert.ok(
        graph.sites.every((site) => Math.hypot(site.at[0] - e, site.at[1] - n) > (site.clearance ?? 12)),
      )
    }
  }
})

test('the Ratier arch and course panels use the shared atlas and leave free skiing unscored', () => {
  const keys = new Set(['SERRE CHEVALIER'])
  labels(graph, (name, c, icon, key = name) => keys.add(key))
  const course = openCourse(graph, terrain, 'hub/depart')
  const b = createModelBuilder(1)
  const names = []
  stadiums(b, course, (_, key) => {
    assert.ok(keys.has(key))
    names.push(key)
  })
  const mesh = b.finish().geometry
  assert.ok(mesh.attributes.position.count > 1000 && mesh.attributes.position.count < 35000)
  assert.ok(mesh.attributes.position.array.every(Number.isFinite))
  assert.equal(names.filter((n) => n === 'SERRE CHEVALIER').length, 1)
  assert.deepEqual(course.gates, [])
})

test('Aravet demands a new line on every turn with space for both flags', () => {
  const aravet = lanes.filter(m => m.edge.id === 'villeneuve/stade-aravet' && m.kind === 'gate')
  assert.equal(aravet.length, 12)
  let side = 0
  for (const {posts, s} of aravet) {
    const [a,b] = posts.map(p => p.offset)
    assert(Math.min(Math.abs(a), Math.abs(b)) >= 2.5)
    assert(a*b > 0, 'centre line cuts the gate at ' + s)
    assert(Math.sign(a) !== side)
    assert(Math.abs(a-b) >= 6 && Math.abs(a-b) <= 8)
    side = Math.sign(a)
  }
})

test('Aravet rewards all twelve gates in one descent on skis and snowboard', () => {
  const course = openCourse(graph, terrain, 'villeneuve/stade-aravet')
  const gates = lanes.filter(m => m.edge.id === course.departure)
  function run(ride, limit, skip = -1, restart = false) {
    const r = start('explore', course, ride), book = passport()
    book.track(r)
    let steer = slalom(gates, limit, skip), input
    for (let tick = 0; tick < 6500; tick++) {
      if (tick % 5 === 0) input = steer(r)
      advance(r, input)
      if (tick % 2 === 0) book.track(r)
      if (restart && input.target === 6) {
        advance(r, { recover:true })
        book.track(r)
        restart = false
        steer = slalom(gates, limit, skip)
      }
      if (input.target === gates.length - 1 && r.line !== course.departure) break
    }
    return book
  }
  for (const ride of ['skis','board']) {
    const clean = run(ride, 12)
    assert.equal(clean.data.aravet, 12, ride)
    assert(clean.earned('aravet'))
    assert(passport({ saved: clean.save() }).earned('aravet'))
  }
  const missed = run('skis', 12, 4)
  assert.equal(missed.data.aravet, 11)
  assert(!missed.earned('aravet'))
  assert(!run('skis', 12, 4, true).earned('aravet'))
})

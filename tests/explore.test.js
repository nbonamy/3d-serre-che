import '../src/setup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { grooming } from '@nbonamy/3d-engine-snow/grooming.js'
import { start, advance, dt } from '@nbonamy/3d-snow-sim/run.js'
import { openCourse } from '@nbonamy/3d-snow-sim/explore/course.js'
import { network, terrain } from './serre/data.js'

const graph = network([])
const course = openCourse(graph, terrain, 'hub/depart')
const skier = () => start('explore', course, 'skis')

test('Explore grooming follows Draye and leaves both shoulders in powder', () => {
  const edge = graph.edges.get('hub/draye-middle')
  const { e, n, bearing } = edge.at(edge.length / 2)
  const piste = grooming(course, 'sunny')
  assert.ok(piste.contains(e, n))
  for (const side of [-1, 1]) {
    const offset = side * (edge.width / 2 + 3)
    const x = e + offset * Math.cos(bearing)
    const s = n - offset * Math.sin(bearing)
    assert.ok(!piste.contains(x, s))
    assert.ok(course.depth(x, s) > course.depth(e, n))
  }
})

test('a skier can turn through south in this world without snapping onto a route', () => {
  const r = skier()
  const at = r.s
  let previous = at
  for (let i = 0; i * dt < 3 && r.heading <= Math.PI; i++) {
    previous = r.s
    advance(r, { turn: 1 })
  }
  assert.ok(r.heading > Math.PI)
  assert.ok(r.s < previous && r.s < at + 5)
  assert.ok(!r.finished)
  assert.equal(r.course, course)
})
test('unmarked links and lift signs never supply the live piste name', () => {
  const r = skier()
  assert.deepEqual(course.piste(r), [0, 'Eftanis', 'blue'])
  for (const [id, name] of [['hub/marteau-low', 'Marteau'], ['hub/queue', 'Marteau']]) {
    const p = graph.edges.get(id).at(42)
    Object.assign(r, { x: p.e, s: p.n, heading: p.bearing })
    course.follow(r)
    assert.equal(course.piste(r)[1], name)
  }
  Object.assign(r, { x: -4200, s: 6000 })
  course.follow(r)
  assert.equal(course.piste(r), undefined)
})
test('boarding is local, grounded, deliberate and puts the skier on the actual exit in a single tick', () => {
  for (const l of graph.lifts.values()) {
    const r = skier()
    const input = { lift: l.number }
    advance(r, input)
    assert.equal(r.leg, 0)
    const [x, s] = l.from.point
    Object.assign(r, { x, s, y: course.height(x, s), speed: 0, vy: 0 })
    advance(r, {})
    assert.equal(r.leg, 0)
    Object.assign(r, { air: 0.1, y: r.y + 2 })
    advance(r, input)
    assert.equal(r.leg, 0)
    Object.assign(r, { air: 0, y: course.height(x, s), vy: 0 })
    const time = r.time
    advance(r, input)
    assert.equal(r.leg, 1)
    assert.equal(r.time, time + dt)
    assert.deepEqual([r.x, r.s], l.to.point)
    assert.equal(r.y, terrain.sample(r.x, r.s))
    assert.equal(r.air, 0)
    assert.equal(r.line, l.exit.id)
    assert.ok(r.speed > 0 && r.speed < 12)
    assert.equal(r.course, course)
    advance(r, input)
    assert.equal(r.leg, 1)
    assert.ok(!r.air)
  }
})

test('Aravet is a playable approach to the loading pen, with no automatic boarding', () => {
  const r = start('explore', openCourse(graph, terrain, 'hub/queue'), 'skis')
  for (let i = 0; i < 15 * 120; i++) advance(r, {})
  assert.equal(r.leg, 0)
  assert.equal(graph.boarding(r.x, r.s)?.id, 'villeneuve/foret')
  assert.ok(r.speed < 0.1)
})

test('crossing the mouth of Génépi on Draye keeps the name until the skier commits', () => {
  const full = network()
  const guide = openCourse(full, terrain, 'hub/depart')
  const r = start('explore', guide, 'skis')
  r.line = r.label = 'hub/merge'
  // Fast carve across the start of the blue line, aiming down the red.
  for (const [x, s, heading] of [[178.83, 266.55, 1.12], [180.21, 267.27, 1.07], [181.18, 267.82, 1.04], [183.45, 269.21, 1.01]]) {
    Object.assign(r, { x, s, heading })
    guide.follow(r)
    assert.equal(guide.piste(r)[1], 'Draye')
  }
  const blue = full.edges.get('villeneuve/genepi').at(14)
  Object.assign(r, { x: blue.e, s: blue.n, heading: blue.bearing })
  guide.follow(r)
  assert.deepEqual(guide.piste(r), [0, 'Génépi', 'blue'])
})

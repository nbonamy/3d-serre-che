import '../../src/setup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, start, dt } from '@nbonamy/3d-snow-sim/run.js'
import { openCourse } from '@nbonamy/3d-snow-sim/explore/course.js'
import { logFor } from '@nbonamy/3d-snow-sim/explore/ski-day.js'
import { panorama } from '../../src/serre/projection.js'
import { network, terrain } from './data.js'

const g = network()
const course = openCourse(g, terrain, 'hub/depart')
const { travel } = course

test('map departures put all riders on the chosen lift exit or the named piste, facing along the run', () => {
  assert.equal(travel.lifts.length, g.lifts.size)
  assert.equal(travel.pistes.length, Object.keys(g.pistes).length)
  for (const ride of ['skis', 'board']) {
    const r = start('explore', course, ride)
    for (const item of [...travel.lifts, ...travel.pistes]) {
      advance(r, { teleport: item.teleport })
      const edge = g.edges.get(r.line)
      assert.equal(r.ride, ride)
      assert.equal(r.exit, r.line)
      assert.equal(r.exitAt, 0)
      if (item.colour) {
        assert.equal(edge.piste, item.id)
        assert.deepEqual(course.piste(r).slice(1), [item.name, item.colour])
      } else {
        const lift = g.lifts.get(item.id)
        assert.equal(edge, lift.exit)
        assert.equal(item.from, lift.to)
      }
      assert.deepEqual([r.x, r.s], item.from.point)
      assert.equal(r.y, terrain.sample(r.x, r.s))
      assert.equal(r.air, 0)
      const ahead = edge.at(22)
      assert.equal(r.heading, Math.atan2(ahead.e - r.x, ahead.n - r.s))
      assert.equal(r.speed, course.launch)
      advance(r, {})
      assert.ok(Number.isFinite(r.y) && r.speed > 0, item.id)
    }
    assert.equal(logFor(r).boardings, 0)
  }
})

test('a map move keeps the ski day and recovery point without adding distance, descent or visits', () => {
  const r = start('explore', openCourse(g, terrain, 'hub/draye-middle'), 'skis')
  const day = logFor(r)
  for (let i = 0; i < 10 * 120; i++) advance(r, {})
  assert.ok(day.pistes.size > 0 && day.vertical > 0)
  const { time, peak, leg, travelled } = r
  const { vertical } = day
  const pistes = [...day.pistes]
  const edge = g.edges.get('villeneuve/cucumelle-high')
  const { e, n } = edge.at(80)
  const [u, v] = panorama(e, n, terrain.sample(e, n))
  const item = travel.nearest(u, v, 4000, 3600)
  assert.equal(item.id, edge.piste)
  assert.equal(travel.nearest(0, 0, 4000, 3600), undefined)
  assert.equal(travel.nearest(u, v, 4000, 3600, new Set()), undefined)
  advance(r, { teleport: item.teleport })
  assert.equal(r.line, edge.id)
  assert.ok(Math.hypot(r.x - e, r.s - n) <= 5)
  assert.equal(r.time, time + dt)
  assert.deepEqual([r.peak, r.leg, r.travelled], [peak, leg + 1, travelled])
  assert.equal(day.vertical, vertical)
  assert.deepEqual([...day.pistes], pistes)
  assert.equal(day.boardings, 0)
  assert.equal(day.lifts.size, 0)
  const pose = [r.x, r.s, r.heading, r.label, r.exitAt]
  for (let i = 0; i < 72; i++) advance(r, { turn: 1 })
  advance(r, { recover: true })
  assert.deepEqual([r.x, r.s, r.heading, r.label, r.exitAt], pose)
})

test('the Échaillon shortcut waits for E at the terrace and preserves recovery after lunch', () => {
  const r = start('explore', course, 'board')
  advance(r, { teleport: travel.restaurant.teleport })
  const { x, s } = r
  assert.ok(course.canDine(r))
  assert.ok(!r.dining)
  for (let i = 0; i < 500; i++) advance(r, {})
  assert.ok(course.canDine(r))
  advance(r, { dine: true })
  assert.ok(r.dining)
  advance(r, { teleport: travel.lifts[0].teleport })
  assert.ok(r.dining)
  advance(r, { dine: true })
  assert.equal(r.line, g.restaurant.exit.id)
  advance(r, { recover: true })
  assert.deepEqual([r.x, r.s], [x, s])
  assert.ok(course.canDine(r))
})

test('only registered map destinations are accepted', () => {
  const r = start('explore', course, 'board')
  for (const teleport of [-1, 0, 0.5, '1', Infinity, 999999999]) {
    advance(r, { teleport })
    assert.equal(r.leg, 0)
    assert.equal(r.exit, course.departure)
  }
})

test('every piste landing keeps its name through the first tick in solo and both multiplayer lanes', () => {
  const r = start('explore', course, 'skis')
  const runs = new Set()
  for (let teleport = 1; travel.destination(teleport); teleport++) {
    const { edge } = travel.destination(teleport)
    if (!edge.piste) continue
    for (const lane of [0, -1.17, 1.17]) {
      r.lane = lane
      advance(r, { teleport })
      assert.equal(r.y, course.terrain.sample(r.x, r.s))
      advance(r, {})
      assert.equal(g.edges.get(r.line)?.piste, edge.piste, edge.id + ' at ' + r.exitAt + ' m, lane ' + lane)
      assert.equal(r.label, r.line)
      assert.equal(r.air, 0)
    }
    if (r.exitAt) runs.add(edge.piste)
  }
  assert.deepEqual(runs, new Set(Object.keys(g.pistes)))
})

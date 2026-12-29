import '../../src/setup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createModelBuilder } from '@nbonamy/3d'
import { start, advance } from '@nbonamy/3d-snow-sim/run.js'
import { openCourse } from '@nbonamy/3d-snow-sim/explore/course.js'
import { crowd, cast } from '@nbonamy/3d-snow-sim/explore/crowd.js'
import { network, terrain } from './data.js'
import { driver, outbound } from './driver.js'

const graph = network()
const course = openCourse(graph, terrain, 'hub/depart')

test('a seated boarder and standing companion are drawn at the summit in both modes', () => {
  for (const basic of [true, false]) {
    const view = cast(course, 21)
    const player = start('explore', course, 'skis')
    const visible = view(player, null, basic, false, 0)
    const group = visible.filter(r => r.waiting && r.line === 'hub/depart')
    assert.ok(group.some(r => r.seated && r.ride === 'board'))
    assert.ok(group.some(r => !r.seated && r.ride === 'skis'))
    assert.ok(visible.some(r => r.speed && r.ride === 'skis'))
    assert.ok(visible.some(r => r.speed && r.ride === 'board'))
    assert.equal(new Set(visible.map(r => r.slot)).size, visible.length)
    assert.deepEqual(view(player, null, basic, false, 0), visible)
  }
})

test('looking away then opening the camera keeps a nearby special rider in costume', () => {
  for (const [seed, name] of [[5, 'santa'], [2, 'yeti'], [0, 'disco'], [10, 'rex']]) {
    for (const basic of [true, false]) {
      const local = cast(course, seed)
      const player = start('explore', course, 'skis')
      const guest = local(player, null, basic, false, 0).find(p => p.guest)
      assert.equal(guest.guest, name)
      player.heading += Math.PI
      assert(!local(player, null, basic, false, 0.1).some(p => p.id === guest.id))
      const people = local(player, null, basic, true, 0.2)
      const same = people.find(p => p.id === guest.id)
      assert.equal(same?.guest, name)
      assert.equal(same.slot, guest.slot)
      assert.equal(new Set(people.map(p => p.slot)).size, people.length)
    }
  }
})

test('passing riders keep their outfits, move smoothly and leave the chase camera clear', () => {
  const view = cast(course, 4)
  const player = start('explore', course, 'skis')
  const steer = driver(graph, outbound)
  let prior = new Map(), frames = 0, close = 0
  for (let i = 0; i < 1050; i++) {
    const visible = view(player, null, false, false, player.time)
    const current = new Map()
    for (const r of visible) {
      const dx = r.x - player.x, ds = r.s - player.s
      const ahead = dx * Math.sin(player.heading) + ds * Math.cos(player.heading)
      const aside = dx * Math.cos(player.heading) - ds * Math.sin(player.heading)
      assert.ok(ahead > 1 || Math.abs(aside) > 1.5)
      assert.ok(Math.hypot(dx, ds) > 1.25)
      if (Math.hypot(dx, ds) < 10) close++
      const last = prior.get(r.id)
      if (last) {
        assert.equal(r.slot, last.slot)
        const speed = 30 * Math.hypot(last.x - r.x, last.s - r.s)
        assert.ok(speed < 36, r.id + ' jumped at ' + speed + ' m/s')
      }
      current.set(r.id, r)
    }
    prior = current
    if (visible.length) frames++
    for (let j = 0; j < 4; j++) advance(player, steer(player))
  }
  assert.ok(frames >= 850 && close > 30)
  assert.equal(player.line, 'hub/foret-middle')
})

test('fixed size models and wakes move to the new sector without mutating either skier', () => {
  const b = createModelBuilder(64)
  const draw = crowd(b, course, 'sunny', false, null, 0, 7)
  const model = b.finish()
  const scene = { mode: 'hdr', model }
  const { position, normal } = model.geometry.attributes
  assert.ok(position.count < 30000)
  const player = start('explore', course, 'skis')
  const other = start('explore', course, 'board')
  other.x += 1.88
  const before = { ...player }, rival = { ...other }
  for (let i = 0; i < 6; i++) {
    const sprites = draw(scene, player, other, 0.1, [], false, i / 10)
    assert.ok(sprites.length <= 336)
    for (const p of sprites) assert.ok([p.x, p.y, p.z, p.opacity].every(Number.isFinite))
  }
  assert.deepEqual(player, before)
  assert.deepEqual(other, rival)
  course.place(player, graph.edges.get('monetier/yret-crest'))
  draw(scene, player, other, 0.1, [], false, 0.6)
  assert.ok(position.array.every(Number.isFinite) && normal.array.every(Number.isFinite))
  let active = 0
  for (let i = 0; i < position.count; i++) {
    if (position.getY(i) < 0) continue
    const distance = Math.hypot(position.getX(i) - player.x, -position.getZ(i) - player.s)
    assert.ok(distance < 110, 'stale model or track ' + distance + ' m away')
    active++
  }
  assert.ok(active > 500)
})

test('entering a junction never creates a new group just ahead of the player', () => {
  const view = cast(course, 7)
  const player = start('explore', course, 'skis')
  const steer = driver(graph, outbound)
  const seen = new Set()
  for (let frame = 0; frame < 820; frame++) {
    for (const r of view(player, null, false, false, player.time)) {
      if (frame && !seen.has(r.id)) {
        const ahead = (r.x - player.x) * Math.sin(player.heading) + (r.s - player.s) * Math.cos(player.heading)
        assert.ok(r.distance > 30 || ahead < r.distance * 0.81 || r.travelled > 4, r.line)
      }
      seen.add(r.id)
    }
    for (let j = 0; j < 4; j++) advance(player, steer(player))
  }
})

test('all four sectors host surprise visitors inside the existing crowd budget', () => {
  const legends = new Set()
  for (const [j, id] of ['hub/depart','villeneuve/cucumelle-high','monetier/yret-crest','briancon/prorel'].entries()) {
    const basic = j % 2 === 0
    const player = start('explore', course, 'skis')
    course.place(player, graph.edges.get(id))
    const local = cast(course, 100 + j)
    let sightings = 0, prior = new Map()
    for (let i = 0; i < 1800; i++) {
      const people = local(player, null, basic, false, i / 3)
      assert(people.length <= (basic ? 9 : 15))
      assert(people.filter(p => p.guest).length <= 1)
      for (const p of people) {
        if (prior.has(p.id)) assert.equal(p.guest, prior.get(p.id))
        if (p.guest) {
          legends.add(p.guest)
          sightings++
          assert(!p.lesson && !p.seated)
          assert.equal(p.ride, ['yeti', 'rex'].includes(p.guest) ? 'board' : 'skis')
        }
      }
      prior = new Map(people.map(p => [p.id, p.guest]))
    }
    assert(sightings > 0 && sightings < 900, id + ' sightings ' + sightings)
  }
  assert.deepEqual(legends, new Set(['santa','yeti','disco','rex']))
})

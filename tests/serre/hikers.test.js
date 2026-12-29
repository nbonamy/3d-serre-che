import '../../src/setup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { followCamera } from '@nbonamy/3d-engine-snow/camera.js'
import { start, advance } from '@nbonamy/3d-snow-sim/run.js'
import { openCourse } from '@nbonamy/3d-snow-sim/explore/course.js'
import { cast } from '@nbonamy/3d-snow-sim/explore/crowd.js'
import { walking } from '@nbonamy/3d-snow-sim/explore/hikers.js'
import { network, terrain } from './data.js'

const g = network()
const course = openCourse(g, terrain, 'monetier/eychauda-col')
const exits = g.hike.col.arrivals.map(l => l.exit)

test('both chair exits frame a pair walking across the view as the rider skis away', () => {
  for (const edge of exits) for (const basic of [true, false]) {
    const people = cast(course, 21)
    const ride = basic ? 'board' : 'skis'
    const player = start('explore', course, ride)
    const follow = followCamera({ course, ride, clearValley: true })
    const camera = new PerspectiveCamera(53, basic ? 844 / 390 : 16 / 10, 0.2, 10000)
    const scene = { camera, reset() {} }
    course.place(player, edge)
    for (let frame = 0; frame <= 30; frame++) {
      const time = frame / 60
      follow.update(scene, player, follow.begin(scene, player), time, 1 / 60)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      const group = people(player, null, basic, false, 9800 + time)
      const near = group.filter(r => {
        if (!r.walk || r.distance > 23) return false
        const body = new Vector3(r.x, r.y + 0.85, -r.s).project(camera)
        const bearing = Math.atan2(r.x - player.x, r.s - player.s)
        // See the equipment side-on, clear of the rider in the centre.
        return Math.abs(body.x) > 0.12 && Math.abs(body.x) < 0.93 &&
          Math.abs(body.y) < 0.85 && Math.abs(body.z) < 1 && Math.abs(Math.sin(r.heading - bearing)) > 0.55
      })
      assert.deepEqual(new Set(near.map(r => r.ride)), new Set(['skis', 'board']), edge.id)
      assert.ok(group.length <= (basic ? 9 : 15))
      assert.equal(new Set(group.map(r => r.slot)).size, group.length)
      assert(near.every(r => !r.guest && !r.speed))
      assert.equal(g.hike.action(player).climb, true)
      advance(player, {})
      advance(player, {})
    }
  }
})

test('the boot trail climbs the crest from both chairs, clear of the two downhill starts and the patrol hut', () => {
  const { paths, ridge } = course.footpath
  const hut = g.sites.find(p => p.model === 'patrol' && p.owner === 'villeneuve')
  for (const path of paths) {
    assert.equal(path.at(-1), ridge.at(-1))
    for (const [i, p] of path.entries()) {
      assert.equal(p.y, course.height(p.x, p.s))
      assert.ok(Math.hypot(p.x - hut.at[0], p.s - hut.at[1]) > 10)
      if (i) {
        const a = path[i - 1]
        assert.equal(p.side, -a.side)
        const gap = Math.hypot(a.x - p.x, a.s - p.s)
        assert.ok(gap > 0.32 && gap < 0.66, 'step ' + i + ' spans ' + gap)
      }
      if (p.s > g.hike.col.point[1] + 8) continue
      for (const exit of exits) for (let d = 0; d < 40; d++) {
        const { e, n } = exit.at(d)
        assert(Math.hypot(p.x - e, p.s - n) > 2.5, 'blocked ' + exit.id)
      }
    }
  }
  assert.ok(ridge.at(-1).y - ridge[0].y > 175)
  assert.ok(Math.hypot(ridge.at(-1).x - g.hike.from.point[0], ridge.at(-1).s - g.hike.from.point[1]) < 12)
})

test('the hikers move in panorama, freeze for a photo and stay on the ridge after travel', () => {
  const people = cast(course, 8)
  const player = start('explore', course, 'board')
  const walkers = time => people(player, null, false, true, player.time, time).filter(r => r.walk)
  const first = walkers(0).find(r => r.s > player.s && r.distance < 20)
  const later = walkers(5).find(r => r.id === first.id)
  assert.ok(later.s > first.s && later.y > first.y)
  assert.equal(first.slot, later.slot)
  assert.equal(later.walk, walkers(5).find(r => r.id === first.id).walk)
  advance(player, { teleport: course.travel.hike })
  const top = walkers(6)
  assert.ok(top.every(r => r.distance < 103))
  assert.deepEqual(new Set(top.filter(r => r.distance < 13).map(r => r.ride)), new Set(['skis', 'board']))
  course.place(player, g.edges.get('monetier/yret-crest'))
  assert.deepEqual(walkers(7), [])
})

test('boots plant on the prints with paired skis above the shoulder or a board tucked against the hip', () => {
  const player = start('explore', course, 'skis')
  const people = cast(course, 21)
  for (let i = 0; i < 90; i++) {
    for (const r of people(player, null, false, true, i / 30).filter(r => r.walk)) {
      const foot = r.path[Math.floor(r.walk)]
      const { limbs, base } = walking(r)
      const planted = limbs.find(l => l.side === foot.side)
      assert.ok(planted.ankle.distanceTo(new Vector3(foot.x, foot.y + 0.11, -foot.s)) < 0.001)
      const load = new Vector3().setFromMatrixPosition(base)
      if (r.ride === 'skis') {
        assert.ok(load.y > limbs.find(l => l.side === r.carry).shoulder.y)
        assert.ok(limbs.every(l => l.ski && l.pole))
      } else {
        assert.ok(load.y > r.y + 0.7 && load.y < r.y + 1.15)
        assert.ok(Math.hypot(load.x - r.x, -load.z - r.s) > 0.21)
        assert.ok(limbs.every(l => !l.ski && !l.pole))
      }
    }
  }
})

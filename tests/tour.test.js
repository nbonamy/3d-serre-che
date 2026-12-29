import '../src/setup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, buildTour } from '@nbonamy/3d-snow-sim/tour/course.js'
import { advance, canPop, canTrick, clamp, coast, dt, progress, score, start } from '@nbonamy/3d-snow-sim/run.js'
import { recorder, validTrail } from '@nbonamy/3d-snow-sim/arcade.js'
import { ghostPose } from '@nbonamy/3d-snow-sim/ghost.js'
import { tour } from '@nbonamy/3d-snow-sim/tour/index.js'
import { createModelBuilder } from '@nbonamy/3d'
import { lifts, spans } from '@nbonamy/3d-snow-sim/tour/lifts.js'
import { outcrops } from '@nbonamy/3d-snow-sim/tour/rocks.js'
import { grooming } from '@nbonamy/3d-engine-snow/grooming.js'
import { relief } from '@nbonamy/3d-engine-snow/terrain.js'

const data = (id) =>
  decode(gunzipSync(readFileSync(new URL('../src/tour/data/' + id + '.bin', import.meta.url))))
const mountain = data('alphand')

test('Grand Serre to Chantemerle follows the surveyed ridge, lift lines and wide lower walls', () => {
  const c = buildTour(mountain, 'freeride')
  assert.ok(c.finish > 4150 && c.finish < 4400)
  assert.ok(Math.abs(c.height(0, 0) - 2483) < 6)
  assert.ok(Math.abs(c.height(0, c.finish) - 1349) < 6)
  assert.ok(c.width(c.finish - 160) >= 30)
  assert.ok(c.width(1600) < 19)
  assert.ok(mountain.lifts.some((l) => l.type === 'cable_car' && l.name === 'Serre Chevalier'))
  assert.ok(mountain.lifts.some((l) => l.name.includes('Ratier')))
  for (const [e, n, z] of [
    [33, 212, 2431],
    [781, 624, 2258],
    [1528, 1615, 1857],
    [2887, 2376, 1349],
  ]) {
    let nearest = Infinity
    for (let s = 0; s <= c.finish; s += 2) {
      const p = c.world(c.centre(s), s)
      nearest = Math.min(nearest, Math.hypot(p.e - e, p.n - n, c.height(c.centre(s), s) - z))
    }
    assert.ok(nearest < 12, 'missed surveyed junction by ' + nearest)
  }
})

test('a configured rock occupies the same line in the model and the simulation', () => {
  const c = buildTour(mountain, 'freeride', { boulders: [[680, 3, 2, 1.8]] })
  const index = c.hazards.findIndex((h) => h.type === 'rock')
  const rock = c.hazards[index]
  assert.deepEqual(rock, { type: 'rock', x: c.centre(680) + 3, s: 680, radius: 2, top: 1.8 })
  const builder = createModelBuilder(64)
  outcrops(builder, c)
  const { position } = builder.finish().geometry.attributes
  const { e, n } = c.world(rock.x, rock.s)
  let crown = 0
  for (let i = 0; i < position.count; i++) {
    if (Math.hypot(position.getX(i) - e, -position.getZ(i) - n) < rock.radius)
      crown = Math.max(crown, position.getY(i) - c.ground(e, n))
  }
  assert.ok(crown > rock.top * 0.9)
  for (const side of [-1, 0, 1]) {
    const r = start('freeride', c)
    r.s = rock.s - 0.1
    r.hazard = index
    r.x = rock.x + side * (rock.radius + 2)
    r.y = c.height(r.x, r.s)
    r.speed = 26
    advance(r, {})
    assert.ok(r.s > rock.s && !r.blocked)
    assert.equal(r.collisions, side === 0 ? 1 : 0)
  }
})

test('the summit and moving ground use the same focused landscape texture', () => {
  const c = buildTour(mountain, 'freeride')
  c.terrain = { ...c.terrain, map: [-256, 256, 2048, 0.5], summit: [0, 0] }
  const builder = createModelBuilder(64)
  const setup = relief(builder, c, 0)
  const model = builder.finish()
  setup(model)(0, 0)
  const { position, pigment, uv } = model.geometry.attributes
  let matches = 0
  for (let i = 0; i < position.count; i++) {
    if (position.getX(i) || position.getZ(i) || pigment.getW(i) !== 28) continue
    assert.equal(uv.getX(i), Math.fround(0.7))
    assert.equal(uv.getY(i), Math.fround(0.3))
    matches++
  }
  assert.equal(matches, 7) // Six distant terrain levels and the summit.
})

test('the Serre Chevalier surface lifts have stations and moving platter poles', () => {
  const c = buildTour(mountain, 'freeride', tour.alphand)
  const tows = c.lifts.filter((l) => l.type === 'drag_lift' || l.type === 'platter')
  assert.equal(tows.length, 5)
  const stations = []
  const builder = createModelBuilder(64)
  const move = lifts(builder, { ...c, lifts: tows }, (_, name) => stations.push(name), false)
  for (const l of tows) {
    assert.equal(stations.filter((s) => s === l.name).length, 2, l.name)
    assert.ok(spans(l, c.ground).surface)
  }
  const model = builder.finish()
  const { position } = model.geometry.attributes
  const { e, n } = c.world(c.centre(2680), 2680)
  move(model, e, n, 0)
  const first = position.array.slice()
  move(model, e, n, 1)
  let moving = 0
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = -position.getZ(i)
    if (Math.hypot(x - e, y - n) > 55 || x === first[i * 3]) continue
    assert.ok(position.getY(i) > c.ground(x, y), 'platter below the snow')
    moving++
  }
  assert.ok(moving > 0, 'no moving Champcella tow beside the piste')
})

for (const settings of Object.values(tour)) {
  const { id, finish } = settings
  const grid = data(id)
  const c = buildTour(grid, 'freeride', settings)
  test(id + ' grooming follows the surveyed bends and leaves both shoulders in powder', () => {
    const piste = grooming(c, 'sunny')
    for (let s = 0; s < finish; s += 27) {
      const centre = c.centre(s)
      assert.ok(piste.contains(centre, s), 'missing pass at ' + s)
      for (const side of [-1, 1]) {
        assert.ok(piste.contains(centre + side * 0.78 * c.width(s), s), 'missing pass at ' + s)
        assert.ok(!piste.contains(centre + side * (c.width(s) + 2), s), 'groomed shoulder at ' + s)
      }
    }
  })

  test(id + ' lets every ride rejoin the marked piste from each shortcut', () => {
    for (const [, s, , extra] of settings.cuts) {
      const side = Math.sign(extra)
      assert.ok(c.width(s, side) > c.width(s) + 3, 'closed shortcut at ' + s)
      for (const ride of ['board', 'skis']) {
        const r = start('freeride', c, ride)
        const x = c.centre(s) + side * (c.width(s) + 1.5)
        const heading = -side * 0.68
        const y = c.height(x, s)
        Object.assign(r, { x, s, y, heading, board: heading, speed: 15 })
        r.vy = (c.height(x + Math.sin(heading) * 0.1, s + Math.cos(heading) * 0.1) - y) * r.speed * 10
        for (let i = 0; i < 0.5 / dt; i++) advance(r, {})
        assert.equal(r.blocked, 0)
        assert.ok(Math.abs(r.x - c.centre(r.s)) < c.width(r.s), ride + ' blocked at ' + s)
      }
    }
  })

  test(id + ' follows its elevation grid and keeps the lift carriers off the snow', () => {
    assert.equal(grid.id, id)
    assert.equal(finish, grid.finish)
    assert.ok(c.height(0, 0) > c.height(0, finish) + 300)
    const source = JSON.parse(readFileSync(new URL('../public/tour/' + id + '.json', import.meta.url)))
    assert.equal(c.lifts.length, source.lifts.length)
    for (let s = 0; s < finish; s += 4) {
      const x = c.centre(s),
        w = c.width(s)
      assert.ok(w >= 3 && w <= 98, 'unexpected half width ' + w)
      const p = c.world(x, s)
      const at = c.locate(p.e, p.n)
      assert.ok(Math.abs(at.x - x) < 0.25 && Math.abs(at.s - s) < 2, 'station ' + s + ' shifted to ' + at.s)
      for (const f of [-1, 0, 1]) {
        const h = c.height(x + f * w, s)
        assert.ok(Number.isFinite(h) && h > 0, 'bad elevation at ' + s)
      }
    }
    for (const l of c.lifts) {
      const { line, large, group } = spans(l, c.ground)
      assert.ok(group && line.length, 'missing lift geometry for ' + l.name)
      for (const seg of line)
        for (let f = 0; f <= 1; f += 0.025)
          for (const dir of [-1, 1]) {
            const [e, h, z] = seg.point(f, dir)
            assert.ok(h - c.ground(e, -z) > (large ? 7 : 4.4), 'grounded carrier on ' + l.name)
          }
    }
  })
  for (const mode of ['freeride', 'race', 'freestyle']) {
    const root = buildTour(grid, mode, settings)
    function check(course) {
      const { finish } = course
      if (mode === 'race') {
        assert.ok(course.gates.length > finish / 70)
        for (const g of course.gates) {
          assert.ok(Math.abs(g.x - course.centre(g.s)) + 3.6 <= course.width(g.s), 'gate off trail at ' + g.s)
        }
      }
      for (const ride of ['board', 'skis']) {
        const r = start(mode, root, ride)
        const record = recorder()
        let popped = false
        let inReach = false
        const kickers = course.jumps.filter((j) => !j.roller)
        let ramp = 0
        while (!r.finished && r.time < finish / 7) {
          const at = r.s + Math.max(14, 0.95 * r.speed)
          const goal = mode === 'race' ? course.gates[r.next] : kickers[ramp]
          let line =
            course.centre(at) + (goal ? clamp(1 - (goal.s - at) / 42) * (goal.x - course.centre(goal.s)) : 0)
          if (course.direct && r.s > 210 && r.s < 288) line += 9
          const bend = course.yaw(at) - course.yaw(r.s)
          const turn = clamp(0.15 * (line - r.x - r.heading * r.speed * 0.47 + r.speed * bend * 0.55), -1, 1)
          const lip = mode === 'freestyle' && goal && goal.s - r.s <= 12
          const jump = lip && !popped && goal.s - r.s <= 2.4 && canPop(r)
          if (jump) popped = true
          const overRidge = root.fork && ramp && r.air && progress(r) < root.fork.merge
          advance(r, { turn, jump, tuck: lip && !popped })
          if (overRidge && !r.air)
            assert.ok(Math.abs(r.x - course.centre(r.s)) < course.width(r.s), ride + ' landed off piste at ' + r.s)
          if (lip && r.s >= goal.s) {
            assert.ok(popped && Math.abs(r.x - goal.x) < goal.radius * 0.65, ride + ' missed ' + goal.s)
            if (ramp) assert.ok(inReach, ride + ' no trick height at ' + kickers[ramp - 1].s)
            ramp++
            popped = inReach = false
          }
          if (ramp && r.s - kickers[ramp - 1].s < 42 && canTrick(r)) inReach = true
          record(r)
        }
        assert.equal(r.s, finish, ride + ' stuck at ' + r.s)
        const trail = record(r)
        assert.ok(validTrail(trail, root), ride + ' replay')
        if (root.fork) {
          const ghost = ghostPose(trail.frames, root, 40, ride)
          assert.ok(ghost.course === course, ride + ' ghost on wrong piste')
          assert.equal(progress(r), root.finish)
          assert.ok(start(mode, r.course, ride).course === root, 'restart lost the fork')
        }
        if (mode === 'freestyle') assert.ok(ramp === kickers.length && inReach, ride + ' missed the park')
        if (mode === 'race') assert.ok(r.hits >= r.next * 0.25, ride + ' missed most gates')
        if (mode === 'freeride') assert.equal(score(r), r.time)
        if (mode === 'freestyle') assert.equal(score(r), r.points)
        const end = r.time
        const result = score(r)
        advance(r, { turn: 1 })
        for (let i = 0; i < 800; i++) coast(r)
        assert.equal(score(r), result)
        assert.equal(r.time, end)
        assert.equal(r.speed, 0)
        assert.ok(Number.isFinite(r.y))
      }
    }
    test(id + ' ' + mode + ' can finish, coast and replay on both rides', () => check(root))
    if (root.fork) test(id + ' ' + mode + ' via the loop on both rides', () => check(root.fork.loop))
  }
}

test('inside lines open into powder and follow the surveyed snow', () => {
  for (const settings of Object.values(tour)) {
    const grid = data(settings.id)
    const c = buildTour(grid, 'race', settings)
    assert.ok(settings.cuts?.length, settings.id)
    for (const [from, apex, end, extra] of settings.cuts) {
      const side = Math.sign(extra)
      assert.ok(c.width(apex, side) > c.width(apex) + 2, settings.id + ' ' + apex)
      for (let s = from; s < end; s += 2) {
        const w = c.width(s, side)
        if (w <= c.width(s) + 0.1) continue
        const x = c.centre(s) + side * w
        const p = c.world(x, s),
          q = c.world(x, s + 0.2)
        assert.ok(
          (q.e - p.e) * Math.sin(p.bearing) + (q.n - p.n) * Math.cos(p.bearing) > 0.04,
          settings.id + ' fold ' + s,
        )
        assert.ok(c.terrain.sample(p.e, p.n, true) <= 0, settings.id + ' trees ' + s)
        assert.ok(c.depth(x, s) > c.depth(c.centre(s), s))
        assert.equal(c.height(x, s), grid.sample(p.e, p.n))
      }
    }
  }
})

test('open snow on either side of every Luc Alphand run stays rideable between the turns', () => {
  for (const settings of Object.values(tour)) {
    const c = buildTour(data(settings.id), 'freeride', settings)
    for (const side of [-1, 1]) {
      let extra = 0
      for (let s = 40; s < c.finish - 40; s += 4) {
        const w = c.width(s, side)
        if (w >= c.width(s) + 3) extra += 4
        if (w <= c.width(s) + 0.05) continue
        const x = c.centre(s) + side * w
        const p = c.world(x, s),
          q = c.world(x, s + 0.1)
        assert.ok(
          (q.e - p.e) * Math.sin(p.bearing) + (q.n - p.n) * Math.cos(p.bearing) > 0.015,
          settings.id + ' fold ' + s,
        )
        assert.ok(c.terrain.sample(p.e, p.n, true) < 0.12, settings.id + ' trees ' + s)
      }
      assert.ok(extra > c.finish * 0.66, settings.id + ' ' + side + ' ' + extra)
      assert.equal(c.width(c.finish, side), c.width(c.finish))
    }
  }
})

test('open shortcuts across the Luc Alphand fit a continuous line on the elevation grid', () => {
  const lines = {
    alphand: [
      [120, 340],
      [2970, 3190],
    ],
  }
  for (const [id, cuts] of Object.entries(lines)) {
    const c = buildTour(data(id), 'freeride', tour[id])
    for (const [a, b] of cuts) {
      const p = c.world(c.centre(a), a)
      const q = c.world(c.centre(b), b)
      let s = a,
        x = c.centre(a)
      for (let i = 1; i <= 400; i++) {
        const e = p.e + ((q.e - p.e) * i) / 400,
          n = p.n + ((q.n - p.n) * i) / 400
        const next = c.project(e, n, s, x)
        assert.ok(next.s >= s && next.s - s < 4, id + ' discontinuity at ' + s)
        s = next.s
        x = next.x
        const offset = x - c.centre(s)
        assert.ok(Math.abs(offset) <= c.width(s, Math.sign(offset)), id + ' blocked at ' + s)
        const spot = c.world(x, s)
        assert.ok(Math.hypot(e - spot.e, n - spot.n) < 0.001, id + ' drift at ' + s)
      }
    }
  }
})

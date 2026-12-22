import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, start, ridingYaw, canPop, canTrick, dt } from '../src/run.js'
import { courseFor, destinations, collectionFor } from '../src/tour/index.js'
import { railX, railTop } from '../src/park.js'
import { Heat, validSetup } from '../src/duel.js'
import { recorder, validTrail } from '../src/arcade.js'
import { ghostPose } from '../src/ghost.js'
import { routePreview } from '../src/route-map.js'
import { skier } from '../src/skier.js'
import { snowboarder } from '../src/snowboard.js'
import { Vector3 } from 'three'

const setup = { ride: 'board', run: 'freestyle', weather: 'sunny', night: false }
test('both park lines accept only Freestyle on skis and snowboards, including in rooms', async () => {
  for (const slope of ['park', 'bigair']) {
    assert.equal(collectionFor(slope), 'park')
    const course = await courseFor(slope, 'freestyle')
    assert.equal(destinations[slope].finish, course.finish)
    for (const ride of ['skis', 'board', 'sled'])
      for (const run of ['freeride', 'race', 'freestyle']) {
        const allowed = run === 'freestyle' && ride !== 'sled'
        assert.equal(validSetup({ ...setup, slope, run, ride }), allowed)
        if (allowed) assert.equal(start(run, slope, ride).course, course)
        else assert.throws(() => start(run, course, ride))
      }
    await assert.rejects(courseFor(slope, 'race'))
  }
})

function until(r, done, input = {}) {
  for (let i = 0; i < 18000; i++) {
    if (done(r)) return
    if (r.finished) break
    advance(r, typeof input === 'function' ? input(r) : input)
  }
  assert.fail('Missed target at ' + r.s + ' m')
}

for (const ride of ['board', 'skis']) {
  test(ride + ' gets a clear run-in on both lines and still reaches the features at speed', () => {
    for (const id of ['park', 'bigair']) {
      for (const tuck of [false, true]) {
        const r = start('freestyle', id, ride)
        const rail = r.course.rails[0]
        const first = rail?.s ?? r.course.stadium.s
        until(
          r,
          (r) => r.s >= first,
          (r) => {
            assert.equal(r.rail, 0)
            assert.equal(r.air, 0)
            return { tuck }
          },
        )
        assert.ok(r.time >= (rail ? 4.7 : 5.8), id + ' reached in ' + r.time + ' s')
        if (!tuck) assert.ok(Math.abs(r.speed * 3.6 - (rail ? 66.5 : 85)) < 2)
      }
    }
  })
  test(ride + ' can still choose either outside feature after looking ahead for several seconds', () => {
    for (const side of [-1, 1]) {
      const r = start('freestyle', 'park', ride)
      until(r, (r) => r.time >= 3.9)
      const ticks = ride === 'board' ? (side > 0 ? 92 : 87) : side > 0 ? 95 : 91
      for (let i = 0; i < ticks * 2; i++) advance(r, { turn: i < ticks ? side : -side })
      if (side > 0) {
        until(r, (r) => r.s >= r.course.rails[1].s)
        assert.equal(r.rail, 2)
      } else {
        until(r, (r) => r.s >= r.course.jumps[0].s + 0.5)
        assert.ok(Math.abs(r.x + 10) < 1 && r.air > 0)
      }
      assert.equal(r.collisions, 0)
    }
  })
  test(ride + ' has a continuous centre line clear of the sides of crossing rails', () => {
    const r = start('freestyle', 'park', ride)
    const features = new Set()
    until(
      r,
      (r) => r.finished,
      (r) => {
        assert.equal(r.collisions, 0, 'clipped at ' + r.s + ' m')
        if (r.rail) features.add(r.course.rails[r.rail - 1].kind)
        return { grab: !!r.rail, spin: canTrick(r) && r.spin < 0.98 ? 1 : 0 }
      },
    )
    assert.deepEqual([...features], ['box', 'rainbow', 'kink'])
    assert.equal(r.landings, 9)
  })
  test(ride + ' rides the opening box, banks only on snow and earns more for a slide', () => {
    function rideBox(grab) {
      const r = start('freestyle', 'park', ride)
      until(r, (r) => r.rail)
      const rail = r.course.rails[r.rail - 1]
      assert.equal(rail.kind, 'box')
      assert.equal(canPop(r), true)
      while (r.rail) {
        assert.equal(r.air, 0)
        assert.ok(Math.abs(r.y - railTop(rail, r.s)) < 0.001)
        assert.equal(r.points, 0)
        advance(r, { grab })
      }
      assert.ok(r.air > 0)
      assert.equal(r.points, 0)
      if (grab) assert.ok(Math.abs(ridingYaw(r)) > 1)
      until(r, (r) => !r.air)
      assert.equal(r.points, r.award.points)
      assert.equal(r.landings, 1)
      assert.equal(r.chain, 1)
      assert.ok(r.points >= 200)
      advance(r, {})
      assert.equal(r.points, r.award.points)
      return r.points
    }
    assert.ok(rideBox(true) > rideBox(false))
  })
  test(ride + ' can bypass, pop early and choose an exit direction without snapping back', () => {
    const miss = start('freestyle', 'park', ride)
    miss.x = 4
    until(miss, (r) => r.s >= r.course.rails[0].end + 8)
    assert.equal(miss.points, 0)
    assert.equal(miss.rail, 0)
    assert.equal(miss.x, 4)
    const r = start('freestyle', 'park', ride)
    until(r, (r) => r.rail && r.railMeters > 7)
    advance(r, { jump: true, turn: -1 })
    assert.equal(r.rail, 0)
    assert.ok(r.air > 0 && r.heading < 0)
    until(r, (r) => !r.air)
    assert.ok(r.x < -1)
    assert.ok(r.points > 0)
  })
  test(ride + ' can hop back onto the box without counting the gap or cashing in twice', () => {
    const r = start('freestyle', 'park', ride)
    until(r, (r) => r.railMeters > 2, { grab: true })
    const box = r.course.rails[0]
    advance(r, { jump: true })
    const distance = r.railMeters
    assert.ok(r.air)
    until(
      r,
      (r) => !r.air,
      (r) => {
        assert.equal(canTrick(r), false, 'a one-metre hop over a deck is too low for aerial tricks')
        return { grab: true }
      },
    )
    assert.ok(r.s < box.end)
    assert.equal(r.rail, 1)
    assert.equal(r.railMeters, distance)
    assert.equal(r.points, 0)
    assert.equal(r.stumble, 0)
    assert.equal(r.y, railTop(box, r.s))
    until(r, (r) => r.s >= box.end)
    assert.ok(r.railMeters < 9 && r.railMeters > 5)
    until(r, (r) => !r.air)
    assert.equal(r.landings, 1)
    assert.ok(r.points > 0 && r.points < 300)
  })
  test(ride + ' can pop off the end, rotate and land a boardslide or ski slide into switch', () => {
    const r = start('freestyle', 'park', ride)
    until(r, (r) => r.railMeters > 17, { grab: true })
    advance(r, { jump: true })
    until(
      r,
      (r) => !r.air,
      (r) => ({ spin: r.spin < 0.48 ? 1 : 0 }),
    )
    assert.equal(r.backwards, true)
    assert.equal(r.award?.name, (ride === 'board' ? 'Boardslide' : 'Ski slide') + ' + 180')
    assert.equal(r.landings, 1)
  })
  test(ride + ' glances off a box approached from the side below the deck', () => {
    const r = start('freestyle', 'park', ride)
    const box = r.course.rails[0]
    const x = 3.5,
      s = box.s + 5
    Object.assign(r, { x, s, y: r.course.height(x, s), heading: -0.5, board: -0.5 })
    until(
      r,
      (r) => r.s > box.end,
      (r) => {
        assert.equal(r.rail, 0)
        assert.ok(r.x >= box.width / 2)
        return {}
      },
    )
    assert.equal(r.collisions, 1)
    assert.equal(r.points, 0)
    assert.ok(r.speed > 5)
  })
  test(ride + ' can lean off a deck or risk the slide points on a spin out', () => {
    const lean = start('freestyle', 'park', ride)
    until(lean, (r) => r.rail)
    until(lean, (r) => r.air, { turn: 1 })
    assert.ok(lean.s < lean.course.rails[0].end)
    until(lean, (r) => !r.air)
    assert.ok(lean.x > 2 && lean.points > 0)
    assert.equal(lean.collisions, 0)

    const spin = start('freestyle', 'park', ride)
    until(spin, (r) => r.railMeters > 17, { grab: true })
    advance(spin, { jump: true })
    until(spin, (r) => !r.air, { spin: 1 })
    assert.equal(spin.points, 0)
    assert.ok(spin.loss.points > 500)
    assert.equal(spin.railMeters, 0)
  })
  test(ride + ' can absorb Big Air or time a tuck release for extra air', () => {
    function duration(tuck, release) {
      const r = start('freestyle', 'bigair', ride)
      const lip = r.course.stadium.s
      let air = 0
      while (!r.finished) {
        const jump = release && tuck && r.s >= lip - 5
        if (jump) {
          assert.ok(canPop(r))
          tuck = false
        }
        advance(r, { tuck, jump })
        air = Math.max(air, r.air)
      }
      return air
    }
    const natural = duration(false, false)
    assert.ok(duration(true, false) < natural - 0.3)
    assert.ok(duration(true, true) > natural + 0.25)
  })
  test(ride + ' gets one long Big Air trick window, lands and rolls to the line', () => {
    const r = start('freestyle', 'bigair', ride)
    let apex = 0,
      air = 0,
      launches = 0
    assert.equal(r.course.jumps.length, 1)
    until(
      r,
      (r) => r.finished,
      (r) => {
        if (r.air === dt) launches++
        apex = Math.max(apex, r.y - r.course.height(r.x, r.s))
        air = Math.max(air, r.air)
        return { spin: canTrick(r) && r.spin < 1.98 ? 1 : 0 }
      },
    )
    assert.equal(launches, 1)
    assert.ok(apex > 10 && air > 2.45, 'apex ' + apex + ', air ' + air)
    assert.equal(r.air, 0)
    assert.equal(r.landings, 1)
    assert.match(r.award.name, /720/)
    assert.equal(r.award.perfect, true)
  })
}

test('replays keep the rider on top of a rail and preserve the slide angle', () => {
  const r = start('freestyle', 'park')
  const capture = recorder()
  let at
  while (!r.finished) {
    advance(r, { grab: !!r.rail })
    capture(r)
    if (!at && r.railMeters > 10) at = r.time
  }
  const ghost = capture(r)
  assert.ok(validTrail(ghost, r.course))
  const copy = ghostPose(ghost.frames, r.course, at)
  assert.equal(copy.rail, 1)
  assert.ok(Math.abs(ridingYaw(copy)) > 1)
  assert.ok(Math.abs(copy.y - railTop(r.course.rails[0], copy.s)) < 0.04)
})

test('both multiplayer lanes offer the same jumps until a player steers off their line', () => {
  const { me, other } = new Heat(true, start('freestyle', 'park'))
  for (const r of [me, other]) {
    until(
      r,
      (r) => r.finished,
      (r) => ({ grab: !!r.rail, spin: canTrick(r) && r.spin < 0.98 ? 1 : 0 }),
    )
    assert.equal(r.collisions, 0)
  }
  assert.equal(me.landings, other.landings)
  assert.equal(me.points, other.points)
  assert.equal(me.time, other.time)
})

test('two riders share the wide opening box and can resume mid-slide from a checkpoint', () => {
  const create = () => start('freestyle', 'park', 'skis')
  const host = new Heat(true, create()),
    guest = new Heat(false, create())
  const held = () => ({ grab: true })
  let grinding = false
  for (let i = 1; i < 160; i++) {
    host.step(i * 6, held)
    guest.step(i * 6, held)
    host.accept(guest.inputs())
    const packet = JSON.parse(JSON.stringify(host.snapshot(true)))
    assert.equal(guest.sync(packet), true)
    assert.deepEqual(guest.me, host.other)
    if (host.me.rail && guest.me.rail && host.me.slide > 0.8) {
      grinding = true
      assert.ok(guest.me.x - host.me.x > 1.65)
    }
  }
  assert.ok(grinding)
  assert.ok(guest.me.points > 0)
  assert.equal(host.me.points, guest.me.points)
})

for (const ride of ['board', 'skis']) {
  test(ride + ' can enter and ride every rail, including transfers, from the snow', () => {
    const { course } = start('freestyle', 'park', ride)
    for (const [i, rail] of course.rails.entries()) {
      const r = start('freestyle', course, ride)
      const s = rail.s - 12
      const x = railX(rail, s)
      const yaw = Math.atan(rail.slope)
      Object.assign(r, { x, s, y: course.height(x, s), heading: yaw, board: yaw, speed: 20 })
      until(r, (r) => r.s >= rail.s)
      assert.equal(r.rail, i + 1, 'missed ' + rail.kind + ' at ' + rail.s)
      while (r.rail) {
        assert.ok(r.y >= course.height(r.x, r.s), rail.s + ' buried at ' + r.s)
        advance(r, { grab: true })
      }
      assert.equal(r.s, rail.end)
      until(r, (r) => !r.air)
      assert.ok(r.points > 500, 'slide at ' + rail.s)
    }
  })

  test(ride + ' has enough air for a clean 360 on every Slopestyle kicker', () => {
    const { course } = start('freestyle', 'park', ride)
    for (const j of course.jumps) {
      const r = start('freestyle', course, ride)
      const s = j.s - j.length - 7
      Object.assign(r, { x: j.x, s, y: course.height(j.x, s), speed: 21 })
      until(
        r,
        (r) => r.landings || r.s > j.s + 68,
        (r) => ({ spin: canTrick(r) && r.spin < 0.98 ? 1 : 0 }),
      )
      assert.equal(r.award?.name, '360', 'jump at ' + j.s)
      assert.ok(r.award.perfect)
    }
  })
}

test('the park preview shows the chosen lane relative to the next jumps and rails', () => {
  const r = start('freestyle', 'park')
  const { arrow, rails, jumps } = routePreview(r)
  assert.equal(rails[0].a.x, arrow.x)
  assert.ok(jumps[0].x < arrow.x && rails[1].a.x > arrow.x)
  assert.equal(routePreview({ ...r, x: -10 }).arrow.x, jumps[0].x)
  assert.ok(rails[0].b.y < rails[0].a.y && rails[0].a.y < arrow.y)
  const big = start('freestyle', 'bigair')
  assert.equal(routePreview(big).jumps.length, 1)
  assert.equal(routePreview({ ...big, s: big.course.finish - 28 }).jumps.length, 0)
})

test('both rigs balance above a curved rail with the feet on its tangent and eyes on the exit', () => {
  for (const ride of ['skis', 'board']) {
    const r = start('freestyle', 'park', ride)
    const draw = ride === 'skis' ? skier() : snowboarder()
    until(r, (r) => r.rail && r.course.rails[r.rail - 1].kind === 'rainbow')
    while (r.rail) {
      advance(r, { grab: true })
      const body = draw(r, r.time)
      if (!r.rail || r.slide < 1) continue
      const runner = ride === 'skis' ? body.limbs.map((l) => l.ski) : [body.base]
      for (const matrix of runner) {
        const foot = new Vector3().setFromMatrixPosition(matrix)
        const above = foot.y - railTop(r.course.rails[r.rail - 1], -foot.z)
        assert.ok(above > -0.02 && above < 0.06, ride + ' clearance ' + above)
      }
      const gaze = new Vector3(0, 0, -1).transformDirection(body.head)
      assert.ok(gaze.z < -0.85, ride + ' looking down the line')
      const hands = body.limbs.map((l) => l.hand)
      assert.ok(hands[1].distanceTo(hands[0]) > 1, ride + ' with arms spread')
    }
  }
})

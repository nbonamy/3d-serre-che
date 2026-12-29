import '../../src/setup.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { advance, dt, start } from '@nbonamy/3d-snow-sim/run.js'
import { openCourse } from '@nbonamy/3d-snow-sim/explore/course.js'
import { network, terrain } from './data.js'

const course = openCourse(network(), terrain, 'monetier/yret-crest')

for (const ride of ['skis', 'board']) {
  test('linked turns carry speed in the open snow below Yret on ' + ride, () => {
    const r = start('explore', course, ride)
    // A straight line cuts across the first bend, rejoins Rouge Yret,
    // then leaves the marked run again above a long stretch of powder.
    let left = false, rejoined = false
    while (r.travelled < 300 && r.time < 25) {
      advance(r, {})
      if (!r.label) left = true
      else if (left && r.label === 'monetier/yret-high') rejoined = true
    }
    assert.ok(rejoined && !r.label)
    const entry = r.speed
    const heading = r.heading
    let leftTurn = false, rightTurn = false
    for (let tick = 0; tick < 4 / dt; tick++) {
      const phase = (tick * dt) % 1
      advance(r, { turn: phase < 0.25 || phase >= 0.75 ? 1 : -1 })
      assert.equal(course.depth(r.x, r.s), 1)
      assert.equal(r.air, 0)
      leftTurn ||= r.heading < heading - 0.08
      rightTurn ||= r.heading > heading + 0.08
    }
    assert.ok(leftTurn && rightTurn)
    assert.ok(r.speed > entry * 0.8, 'lost too much speed carving in deep snow')
    for (let tick = 0; tick < 4 / dt; tick++) advance(r, { brake: true })
    assert.equal(r.speed, 0)
  })
}

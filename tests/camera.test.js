import test from 'node:test'
import assert from 'node:assert/strict'
import { createModelBuilder } from '@nbonamy/3d'
import { courses } from '../src/run.js'
import { mountain } from '../src/mountain.js'

test('the chase camera clears a passed outcrop and restores it on restart', () => {
  const builder = createModelBuilder(64, { seed: 67 })
  const setup = mountain(builder, 0, courses.freeride)
  const model = builder.finish()
  const update = setup(model)
  const outcrop = courses.freeride.hazards.find((h) => h.s === 604)
  const indices = () => model.geometry.index.array.slice(0, model.geometry.drawRange.count)
  update(602, outcrop.x, outcrop.x, 598)
  const before = indices()
  update(607, outcrop.x, outcrop.x, 603)
  assert.ok(indices().some((v, i) => !v && before[i]))
  update(0, 0, 0, -4)
  update(602, outcrop.x, outcrop.x, 598)
  assert.ok(indices().every((v, i) => before[i] === v))
})

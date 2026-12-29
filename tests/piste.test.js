import '../src/setup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { tour } from '@nbonamy/3d-snow-sim/tour/index.js'
import { pisteAt, pisteLabel } from '@nbonamy/3d-snow-sim/tour/piste.js'

const route = (id) => ({ settings: tour[id] })
const label = (course, s) => pisteLabel(course.settings, pisteAt(course, s))

test('Luc Alphand identifies a piste, including the first and final metres', () => {
  for (const [id, settings] of Object.entries(tour)) {
    for (const s of [0, ...settings.signs.map(([s]) => s), settings.finish]) {
      const { name, colour } = label(route(id), s)
      assert.ok(name, id + ' at ' + s)
      assert.ok(['blue', 'green', 'red', 'black'].includes(colour))
    }
  }
})

test('the current run changes at the junction, ignoring signs for lifts and buildings', () => {
  const c = route('alphand')
  assert.equal(label(c, 0).name, 'Eftanis')
  assert.equal(label(c, 287.9).colour, 'blue')
  assert.equal(label(c, 288).colour, 'red')
  assert.equal(label(c, 1050).name, 'Pylônes')
  assert.equal(label(c, 2420).name, 'Luc Alphand')
  const signs = [[0, 'Eftanis', 'blue'], [7, 'Forêt', 'red', null]]
  assert.equal(pisteAt({ settings: { signs } }, 8), signs[0])
})

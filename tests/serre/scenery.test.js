import '../../src/setup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createModelBuilder } from '@nbonamy/3d'
import { network, sector, terrain } from './data.js'
import { clearings } from '@nbonamy/3d-snow-sim/tour/forest.js'
import { scenery, localGround } from '@nbonamy/3d-snow-sim/explore/decor.js'
import { labels } from '@nbonamy/3d-snow-sim/explore/scenery.js'

test('named and distant scenery shares the resort grid and stays separate from piste and lift signs', () => {
  const site = { name: 'Forêt', type: 'village', at: [7234, -1344], clearance: 35, distant: true }
  const graph = network(['briancon'], { briancon: {
    ...sector('briancon'), landmarks: [site], features: [{ model: 'wall', at: [7250, -1310] }],
  } })
  assert.equal(graph.sites.length, 2)
  assert.equal(graph.features[0].owner, 'briancon')
  assert.equal(graph.sites[0].owner, 'briancon')
  const course = { network: graph, ground: terrain.sample, lifts: [] }
  assert.ok(clearings(course)(7264, -1344))
  const keys = new Map()
  labels(graph, (name, colour, icon, key = name) => keys.set(key, name))
  assert.equal(keys.get('site/Forêt'), 'Forêt')
  assert.ok(!keys.has('Forêt'))
  const permanent = createModelBuilder(1)
  let groups = 0
  scenery({ group() { groups++ } }, permanent, course, (_, key) => assert.ok(keys.has(key)), true)
  assert.equal(groups, 1)
  const { position } = permanent.finish().geometry.attributes
  assert.ok(position.count && position.array.every(Number.isFinite))
  assert.ok(Math.abs(position.getX(0) - 7234) < 10)
})

test('local terrain follows the actual bearing of a building', () => {
  const sample = (e, n) => 1000 + 2 * e + 3 * n
  for (const [front, expectedX, expectedZ] of [[180, 2, -3], [90, 3, 2], [0, -2, 3], [270, -3, -2]]) {
    const ground = localGround(sample, 8, 24, (180 - front) * Math.PI / 180)
    assert.equal(ground(0, 0), 0)
    assert.equal(ground(1, 0), expectedX)
    assert.equal(ground(0, 1), expectedZ)
  }
})

test('invalid feature model, placement or clearance fails at integration', () => {
  const pack = sector('briancon')
  for (const props of [{ model: '' }, { front: NaN }, { clearance: -2 }, { distant: 'yes' }]) {
    const features = [{ model: 'wall', at: [7220, -1240], ...props }]
    assert.throws(() => network([], { briancon: { ...pack, features } }), /feature|scenery/)
  }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { createModelBuilder } from '@nbonamy/3d'
import { openCourse } from '../../src/serre/course.js'
import { trainingLines, stadiums } from '../../src/serre/stadium.js'
import { labels } from '../../src/serre/scenery.js'
import { network, terrain } from './data.js'

const graph = network()
const lanes = trainingLines(graph, terrain.sample)

test('each slalom course has a bank of gates and exactly one finish before the shared piste', () => {
  const finishes = lanes.filter((mark) => mark.kind === 'finish')
  assert.equal(finishes.length, 3)
  for (const end of finishes) {
    const gates = lanes.filter((mark) => mark.kind === 'gate' && mark.edge.piste === end.edge.piste)
    assert.ok(gates.length >= 9, end.edge.id)
    assert.ok(end.edge.length - end.s >= 35, end.edge.id)
    assert.ok(gates.some((m) => m.right) && gates.some((m) => !m.right))
    assert.ok(end.edge.to.out.some((e) => !e.training))
  }
  for (const mark of lanes) {
    assert.ok(mark.edge.training)
    for (const { e, n, h, offset } of mark.posts) {
      assert.equal(h, terrain.sample(e, n))
      assert.ok(Math.abs(offset) >= (mark.kind === 'gate' ? 2.5 : 6))
      assert.equal(graph.locate(e, n).edge, mark.edge)
      assert.ok(!graph.boarding(e, n))
      assert.ok(
        graph.sites.every((site) => Math.hypot(site.at[0] - e, site.at[1] - n) > (site.clearance ?? 12)),
      )
    }
  }
})

test('the Ratier arch and course panels use the shared atlas and leave free skiing unscored', () => {
  const keys = new Set(['SERRE CHEVALIER'])
  labels(graph, (name, c, icon, key = name) => keys.add(key))
  const course = openCourse(graph, terrain, 'hub/depart')
  const b = createModelBuilder(1)
  const names = []
  stadiums(b, course, (_, key) => {
    assert.ok(keys.has(key))
    names.push(key)
  })
  const mesh = b.finish().geometry
  assert.ok(mesh.attributes.position.count > 1000 && mesh.attributes.position.count < 35000)
  assert.ok(mesh.attributes.position.array.every(Number.isFinite))
  assert.equal(names.filter((n) => n === 'SERRE CHEVALIER').length, 1)
  assert.deepEqual(course.gates, [])
})

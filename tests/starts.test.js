import '../src/setup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { catalog, network } from './serre/data.js'
import { resort, startFrom } from '@nbonamy/3d-snow-sim'
import { starts } from '@nbonamy/3d-snow-sim/explore/index.js'

test('the starting map and Passport use the same Serre Che inventory as the ski network', () => {
  const pistes = Object.values(catalog.pistes)
  assert.deepEqual(resort.sectors, catalog.sectors)
  assert.deepEqual(resort.counts, {
    pistes: pistes.length,
    blacks: pistes.filter(p => p.colour === 'black').length,
    lifts: Object.keys(catalog.lifts).length,
  })
  for (const { id, name } of [resort.sprint.first, resort.sprint.last]) {
    assert.equal(catalog.lifts[id].name, name)
  }
})

test('the existing Corneilles link still starts at the hike entrance on the col', () => {
  const g = network()
  const start = starts[startFrom('?corneilles')]
  assert.equal(start.hike, resort.hike.name)
  assert.equal(g.edges.get(start.departure).from.id, resort.hike.pass)
})

test('the first four starts cover the valley and every lift offers its measured exit as a start', () => {
  const g = network()
  const entries = Object.values(starts)
  assert.deepEqual(new Set(entries.slice(0, 4).map(s => s.resort)), new Set(Object.values(g.catalog.sectors)))
  for (const l of g.lifts.values()) {
    const start = entries.find(s => s.departure === l.exit.id)
    assert.ok(start, 'missing ' + l.id)
    assert.equal(start.altitude, Math.round(l.to.height))
    assert.equal(start.resort, g.catalog.sectors[l.id.split('/')[0]])
  }
  for (const s of entries) assert.ok(g.edges.has(s.departure), s.id)
})

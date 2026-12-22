import test from 'node:test'
import assert from 'node:assert/strict'
import { network } from './serre/data.js'
import { starts } from '../src/serre/index.js'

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

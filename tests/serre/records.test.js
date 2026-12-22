import test from 'node:test'
import assert from 'node:assert/strict'
import { rank, scores } from '../../src/serre/records.js'

test('each board keeps twenty local runs and retries preserve the first saved ghost', () => {
  let records = []
  for (let i = 0; i < 20; i++) {
    const run = { runId: 'run' + i, name: i % 2 ? 'SKI' : 'ABC', value: 3000 + i, metric: 'time' }
    const result = rank(records, run)
    assert.equal(result.rank, i + 1)
    records = result.records
  }
  const retry = rank(records, { runId: 'run5', name: 'SKI', value: 88, metric: 'time' })
  assert.equal(retry.rank, 6)
  assert.equal(retry.insert, false)
  assert.deepEqual(retry.records, records)
  const late = rank(records, { runId: 'last', name: 'ZZZ', value: 4000, metric: 'time' })
  assert.equal(late.insert, false)
  assert.equal(late.rank, null)
  const best = rank(records, { runId: 'win', name: 'ABC', value: 2999, metric: 'time' })
  assert.equal(best.remove, 'run19')
  assert.equal(best.rank, 1)
  assert.equal(best.records.length, 20)
  const top = scores(best.records, 'all', 'ABC', 10)
  assert.equal(top.length, 10)
  assert.equal(top[0].mine, true)
  assert.equal(top[0].hasGhost, true)
  assert.equal(top[0].id, 'win')
  const personal = scores(best.records, 'mine', 'SKI', 20)
  assert.equal(personal.length, 9)
  assert.ok(personal.every((s) => s.name === 'SKI' && s.mine))
  assert.equal(personal[0].rank, 3)
})

test('higher points win and ties keep save order', () => {
  let records = []
  for (const [runId, value] of [
    ['a', 400],
    ['b', 401],
    ['c', 400],
  ]) {
    records = rank(records, { runId, name: 'ABC', value, metric: 'points' }).records
  }
  assert.deepEqual(
    records.map((s) => s.id),
    ['b', 'a', 'c'],
  )
  assert.deepEqual(scores(records, 'mine', '', 20), [])
})

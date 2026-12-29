import '../src/setup.js'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { decode } from '@nbonamy/3d-snow-sim/tour/course.js'

const asset = (path) => readFileSync(new URL('../public/serre/' + path, import.meta.url))
const survey = JSON.parse(asset('survey.json'))
const catalog = JSON.parse(asset('catalog.json'))

test('the Serre Chevalier extract separates geometry records from operator pistes and lift stations', () => {
  assert.equal(survey.area, '94cb050e1e20e04e822c14216840885aea2eafcc')
  assert.deepEqual(['lines', 'areas', 'lifts'].map((key) => Object.keys(survey[key]).length), [275, 152, 70])
  const grades = {}
  for (const [id, piste] of Object.entries(catalog.pistes)) {
    assert.ok(catalog.sectors[id.split('/')[0]], id)
    grades[piste.colour] = (grades[piste.colour] ?? 0) + 1
    for (const key of piste.sources) assert.ok(survey.lines[key]?.points.length >= 2, id)
  }
  assert.deepEqual(grades, { green: 15, blue: 26, red: 28, black: 13 })
  const ids = Object.values(catalog.lifts).map((l) => l.source)
  assert.equal(ids.length, 58)
  assert.equal(Object.values(catalog.lifts).filter(l => !l.mapOnly).length, 57)
  assert.equal(catalog.lifts['briancon/serre-pelat'].source, 'fe7b2a1')
  assert.equal(new Set(ids).size, ids.length)
  for (const id of ids) assert.ok(survey.lifts[id]?.points.length >= 2)
})

test('the zoomed panorama keeps surveyed play areas separate from navigable pistes', () => {
  const atlas = JSON.parse(asset('overview.json'))
  const records = Object.values(survey.parks)
  assert.equal(records.length, 12)
  assert.deepEqual(atlas.parks.map(line => line.length),
    records.filter(p => p.points).map(p => p.points.length))
  assert.equal(atlas.parks.length, 6)
  assert.equal(new Set(atlas.pistes.map(([id]) => id)).size, 90)
})

test('additional pistes on the printed winter plan have separate survey evidence', () => {
  for (const [id, piste] of Object.entries(catalog.mapPistes)) {
    assert.ok(!catalog.pistes[id], id)
    assert.ok(catalog.sectors[id.split('/')[0]], id)
    assert.ok(piste.sources.length, id)
    for (const key of piste.sources) assert.ok(survey.lines[key]?.points.length >= 2, id)
  }
  assert.equal(catalog.mapPistes['briancon/dame-des-neiges'].colour, 'blue')
  assert.equal(catalog.mapPistes['briancon/club'].colour, 'red')
})

test('one continuous grid spans every surveyed line and station across the four sectors', () => {
  const terrain = decode(gunzipSync(asset('terrain.bin')))
  assert.deepEqual(terrain.origin, survey.origin)
  assert.deepEqual(terrain.origin, [6.55, 44.911])
  assert.equal(terrain.levels[0].step, 4)
  for (const { points } of [...Object.values(survey.lines), ...Object.values(survey.lifts)]) {
    for (const [e, n] of points) {
      assert.ok(e > -5120 && e < 6656 && n > -2560 && n < 7168)
      const z = terrain.sample(e, n)
      assert.ok(z > 1150 && z < 2850, [e, n, z].join(', '))
    }
  }
  // Spot checks protect the east/north convention and tile decoding.
  for (const [e, n, h] of [[6319, -1578, 1204], [1649, 1544, 1893], [933, 1458, 1971], [-4619, 2655, 2765]]) {
    assert.ok(Math.abs(terrain.sample(e, n) - h) < 3)
  }
})

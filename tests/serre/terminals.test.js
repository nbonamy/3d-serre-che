import '../../src/setup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createModelBuilder } from '@nbonamy/3d'
import { openCourse } from '@nbonamy/3d-snow-sim/explore/course.js'
import { installation, terminal } from '@nbonamy/3d-snow-sim/explore/terminals.js'
import { spans } from '@nbonamy/3d-snow-sim/tour/lifts.js'
import { network, terrain } from './data.js'

const { lifts, ground } = openCourse(network(), terrain, 'hub/depart')
const find = id => lifts.find(l => l.id === id)

test('each lift has the appropriate machinery and chair capacity', () => {
  const structures = {}
  for (const l of lifts) {
    const { type } = installation(l)
    structures[type] = 1 + (structures[type] ?? 0)
  }
  assert.deepEqual(structures, { tram: 1, gondola: 5, detachable: 12, fixed: 8, platter: 25, rope_tow: 2, magic_carpet: 5 })
  assert.equal(installation(find('monetier/yret')).seats, 3)
  assert.equal(installation(find('monetier/cucumelle')).seats, 4)
  assert.equal(installation(find('villeneuve/vallons')).seats, 6)
  assert.equal(installation(find('monetier/bachas')).type, 'detachable')
})

test('drag lifts, open chair stations, gondolas and cable car halls have distinct structures', () => {
  const footprints = []
  for (const id of ['villeneuve/pre-de-jeanne', 'monetier/yret', 'villeneuve/vallons', 'villeneuve/pontillas', 'chantemerle/serre-chevalier']) {
    const lift = find(id)
    const b = createModelBuilder(1)
    const signs = []
    const { points, gauge } = spans(lift, ground)
    terminal(b, lift, (_, name) => signs.push(name), points[0].h - points[0].z, gauge, false, false)
    const { geometry } = b.finish()
    geometry.computeBoundingBox()
    const { min, max } = geometry.boundingBox
    assert.ok(geometry.attributes.position.array.every(Number.isFinite))
    assert.ok(signs.length && signs.every(s => s === lift.name))
    footprints.push([Math.round(max.x - min.x), Math.round(max.z - min.z)].join('×'))
  }
  assert.equal(new Set(footprints).size, footprints.length, footprints.join(', '))
})

test('tow lines follow the ground on sparse records with actual stops at both ends', () => {
  for (const l of lifts) {
    if (installation(l).type !== 'platter') continue
    const { points, line } = spans(l, ground)
    assert.equal(points.filter(p => p.stop).length, 2)
    assert.ok(line.every(s => s.d < 120), l.name)
    for (const p of points.filter(p => p.stop)) assert.ok(p.h - p.z < 9, l.name)
    for (const seg of line) for (let i = 0; i <= 25; i++) for (const side of [-1, 1]) {
      const [x, h, z] = seg.point(i / 25, side)
      assert.ok(h - ground(x, -z) > 4.4, l.name)
    }
  }
})

test('each gondola line has its own carrier type', () => {
  for (const [id, colour] of [
    ['villeneuve/aravet', 'egg'], ['villeneuve/pontillas', 'graphite'],
    ['chantemerle/ratier', 'red'], ['briancon/prorel-1', 'white'], ['briancon/prorel-2', 'white'],
  ]) assert.equal(installation(find(id)).colour, colour)
  const geometry = id => {
    const b = createModelBuilder(1)
    terminal(b,find(id),() => {},8,2.76,false,false)
    const { geometry } = b.finish()
    assert.ok(geometry.attributes.position.array.every(Number.isFinite))
    return geometry.attributes.position.count
  }
  assert.notEqual(geometry('villeneuve/aravet'), geometry('chantemerle/ratier'))
})

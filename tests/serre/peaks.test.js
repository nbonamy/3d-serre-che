import { test } from 'node:test'
import assert from 'node:assert/strict'
import { network, terrain } from './data.js'
import { openCourse } from '../../src/serre/course.js'
import { visiblePeaks, crestVertices } from '../../src/serre/peaks.js'

const g = network()
const { terrain: world } = openCourse(g, terrain, 'hub/depart')
const look = id => {
  const { point: [e, n], height } = g.lifts.get(id).to
  return visiblePeaks(world, e, n, height + 2.4)
}

test('published spot heights are labels, each crest samples real terrain', () => {
  const { peaks } = world
  assert.equal(peaks.length, 25)
  assert.equal(new Set(peaks.map(p => p.ign)).size, peaks.length)
  for (const p of peaks) {
    assert.equal(p.height, terrain.sample(...p.at))
    assert.ok(Math.abs(p.height - p.altitude) < 50, p.name)
  }
  const summit = peaks.find(p => p.name === 'La Cucumelle')
  assert.equal(summit.altitude, 2698)
  assert.ok(Math.abs(summit.height - 2691) < 1)
  for (const lift of ['villeneuve/vallons','monetier/cucumelle']) {
    const sight = look(lift).find(p => p.name === 'La Cucumelle')
    assert.ok(sight.distance > 630 && sight.distance < 650)
    assert.ok(sight.heading < 0 && sight.heading > -0.16)
    assert.ok(sight.tilt > 0.26 && sight.tilt < 0.29)
  }
})

test('intervening ridges and the camera far plane hide peaks', () => {
  const views = id => look(id).map(p => p.name)
  assert.ok(views('monetier/yret').includes('La Cucumelle'))
  assert.ok(!views('briancon/prorel-2').includes('La Cucumelle'))
  assert.ok(views('chantemerle/serre-chevalier').includes('Grand Aréa'))
  assert.ok(!views('chantemerle/serre-chevalier').includes('Grand Galibier'))
  assert.ok(!views('chantemerle/serre-chevalier').includes('Barre des Écrins'))
})

test('crest samples meet exactly on both sides of a moving terrain rim', () => {
  for (const step of [4,8,16,32,64,128]) {
    const h = 2748
    for (const [e,n] of [[0.38,4.76],[126.92,0.65],[128.6,64.9],[62,128.8],[-1,-1]]) {
      const peaks = [{ at:[e*step,n*step], height:h }]
      const fine = crestVertices(peaks, {x:0,y:0,step}, 128)
      const coarse = crestVertices(peaks, {x:-64*step,y:-64*step,step:step*2}, 128)
      const i = Math.round(e/2), j = Math.round(n/2)
      const pt = fine.get(2*i+2*j*129)
      assert.equal(pt.height, h)
      assert.deepEqual(pt, coarse.get((i+32)+(j+32)*129))
      const [di,dj] = i===0 || i===64 ? [0,j===64 ? -1 : 1] : [i===64 ? -1 : 1,0]
      const mid = fine.get(2*i+di+(2*j+dj)*129)
      assert.equal(mid.e, (pt.e + (i+di)*step*2)/2)
      assert.equal(mid.n, (pt.n + (j+dj)*step*2)/2)
    }
  }
})

test('the Vallons terminal hides a sightline behind its roof, leaving Cucumelle visible', async () => {
  const { createModelBuilder } = await import('@nbonamy/3d')
  const { Vector3 } = await import('three')
  const { unobstructed } = await import('../../src/serre/sightlines.js')
  const id = 'villeneuve/vallons'
  const { point: [e,n], height } = g.lifts.get(id).to
  const origin = new Vector3(e, height + 2.5, -n)
  const b = createModelBuilder(1)
  b.box(e + 14, height + 3.4, -n - 14, 8, 3, 10, [1,1,1,8])
  const result = unobstructed(look(id), origin, [b.finish().geometry])
  assert.ok(result.some(p => p.name === 'La Cucumelle'))
  assert.ok(!result.some(p => p.name === 'Grand Aréa'))
})

import '../../src/setup.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { network, terrain } from './data.js'
import { openCourse } from '@nbonamy/3d-snow-sim/explore/course.js'
import { visiblePeaks, crestVertices } from '@nbonamy/3d-snow-sim/explore/peaks.js'

const g = network()
const { terrain: world } = openCourse(g, terrain, 'hub/depart')
const look = id => {
  const { point: [e, n], height } = g.lifts.get(id).to
  return visiblePeaks(world, e, n, height + 2.4)
}

test('published spot heights are labels, each crest samples real terrain', () => {
  const { peaks } = world
  assert.ok(peaks.length >= 55)
  assert.equal(new Set(peaks.map(p => p.name)).size, peaks.length)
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
  assert.ok(views('chantemerle/serre-chevalier').includes('Grand Galibier'))
  assert.ok(!views('chantemerle/serre-chevalier').includes('Barre des Écrins'))
})

test('a foreshortened crest stays identifiable at Col du Prorel', () => {
  for (const id of ['briancon/rocher-blanc', 'chantemerle/prorel']) {
    const summit = look(id).find(p => p.name === 'Sommet du Prorel')
    assert.ok(summit, id)
    assert.equal(Math.round(summit.heading * 180 / Math.PI), 73)
  }
  // The same small obstruction halfway across the valley is a different ridge.
  const peaks = [{ at: [0, 550], height: 2550 }]
  const sample = (e, n) => n > 270 && n < 278 ? 2400 + 150 * n / 550 + 2.2 : 2400
  assert.deepEqual(visiblePeaks({ sample, peaks, sight: 1000 }, 0, 0, 2400), [])
})

test('the opposite skyline follows the skier across all four sectors', () => {
  // Bearings clockwise from true north, at points along the actual descents.
  const views = [
    ['briancon/vauban-middle', 267, [['Le Janus', 80], ['Pic de Rochebrune', 123], ['Pic de Peyre Eyraute', 175]]],
    ['chantemerle/luc-alphand-high', 102, [['Tête Noire', 347], ['Grand Aréa', 2], ['La Gardiole', 20]]],
    ['villeneuve/casse-du-boeuf-low', 204, [['La Benoîte', 336], ['Tête Noire', 351], ['Grand Aréa', 14]]],
    ['monetier/rochamout-middle', 230, [['Grand Galibier', 335], ['Aiguillette du Lauzet', 346], ['Tête Noire', 33]]],
  ]
  for (const [id, metres, skyline] of views) {
    const { e, n } = g.edges.get(id).at(metres)
    const peaks = visiblePeaks(world, e, n, terrain.sample(e, n) + 2.5)
    for (const [name, bearing] of skyline) {
      const peak = peaks.find(p => p.name === name)
      assert.ok(peak, id + ' → ' + name)
      assert.equal(Math.round(peak.heading * 180 / Math.PI + 360) % 360, bearing, name)
    }
  }
})

test('distant peaks require a clear line of sight as well as range', () => {
  const summit = look('chantemerle/serre-chevalier')
  const rochebrune = summit.find(p => p.name === 'Pic de Rochebrune')
  assert.ok(rochebrune?.distance > 21000 && rochebrune.distance < 21400)
  assert.ok(!visiblePeaks({ ...world, sight: 17400 }, -1, 11, 2481).some(p => p.name === 'Pic de Rochebrune'))
  const arves = summit.filter(p => p.name.endsWith('d’Arves'))
  assert.equal(arves.length, 3)
  assert.ok(arves.every(p => p.distance > 28000 && p.distance < 30000))
  assert.ok(!look('briancon/prorel-2').some(p => p.name === 'Grand Aréa'))
})

test('crest samples meet exactly on both sides of a moving terrain rim', () => {
  for (const step of [4,8,16,32,64,128,256]) {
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
  const { unobstructed } = await import('@nbonamy/3d-snow-sim/explore/sightlines.js')
  const id = 'villeneuve/vallons'
  const { point: [e,n], height } = g.lifts.get(id).to
  const origin = new Vector3(e, height + 2.5, -n)
  const b = createModelBuilder(1)
  b.box(e + 14, height + 3.4, -n - 14, 8, 3, 10, [1,1,1,8])
  const result = unobstructed(look(id), origin, [b.finish().geometry])
  assert.ok(result.some(p => p.name === 'La Cucumelle'))
  assert.ok(!result.some(p => p.name === 'Grand Aréa'))
})

test('only the opaque parts of a tree hide the panorama behind it', async () => {
  const { PlaneGeometry, BufferAttribute, Vector3 } = await import('three')
  const { unobstructed } = await import('@nbonamy/3d-snow-sim/explore/sightlines.js')
  const tree = new PlaneGeometry(4, 4).translate(0, 0, -5)
  tree.setAttribute('pigment', new BufferAttribute(new Float32Array(16).fill(22), 4))
  const fir = { at: [-2, 10], height: 2 }
  const gap = { at: [2, 10], height: 2 }
  const above = { at: [0, 10], height: 5 }
  const visible = unobstructed([fir, gap, above], new Vector3(), [tree], (u, v) => u < 0.5 && v > 0.5)
  assert.deepEqual(visible, [gap, above])
})

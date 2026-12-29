import '../../../src/setup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createModelBuilder } from '@nbonamy/3d'
import { Line3, PlaneGeometry, Vector3 } from 'three'
import { scenery } from '@nbonamy/3d-snow-sim/explore/decor.js'
import { catalog, network, survey, terrain } from '../data.js'

const graph = network(['villeneuve'])
const sites = graph.sites.filter(site => site.owner === 'villeneuve')

function build(site, night) {
  const b = createModelBuilder(1, { seed: 67 })
  const signs = []
  scenery(b, b, { ground: terrain.sample, network: { sites: [site] } }, (builder, label, x, y, z, w, h) => {
    assert.ok(w / h >= 3.5 && w / h <= 4.5, label)
    builder.emit(new PlaneGeometry(w, h).translate(x, y, z), [1.15, 1.15, 1.15, 30])
    signs.push(label)
  }, night)
  assert.deepEqual([...new Set(signs)], site.name ? ['site/' + site.name] : [])
  return b.finish().geometry
}

const daylight = sites.map(site => [site, build(site, false)])

test('the approach to Aravet, the col and the valley have their own silhouettes', () => {
  const anchors = [
    // model, east, north, minimum top above local terrain
    ['timing', 805, 1445, 7], ['school', 816, 1521, 3], ['stone', 817, 1530, 2],
    ['aravet', 853, 1572, 10], ['cabane', 778, 1631, 7],
    ['picnic', -3147, 2250, 4], ['patrol', -3156, 2384, 5], ['webcam', -3136, 2316, 5],
    ['pimai', -1099, 2258, 8], ['alpage', -872, 1839, 5], ['bivouac', -34, 879, 5],
    ['saint-roch', 287, 3628, 22], ['pontillas', 327, 4102, 8], ['mea', -1648, 1137, 5],
  ]
  for (const [model, e, n, height] of anchors) {
    const found = daylight.find(([site]) => site.model === model)
    assert.ok(found, model)
    const [{ at }, geometry] = found
    assert.ok(Math.hypot(at[0] - e, at[1] - n) < 19, model)
    geometry.computeBoundingBox()
    assert.ok(geometry.boundingBox.min.y <= terrain.sample(...at), model)
    assert.ok(geometry.boundingBox.max.y > terrain.sample(...at) + height, model)
  }
  assert.ok(sites.filter(site => site.model === 'grange').length >= 5)
  assert.equal(sites.filter(site => site.model === 'checkpoint').length, 3)
  assert.ok(new Set(sites.map(site => site.name).filter(Boolean)).size <= 18)
})

test('key façades and the Le Bez spire clear the terrain in the skier’s field of view', () => {
  for (const [model, approach, height] of [
    ['school', 'aravet-school', 2.4], ['aravet', 'aravet-2-return', 10],
    ['cabane', 'aravet-1-approach', 7.6], ['pimai', 'cucumelle-village', 4.5],
    ['grange', 'route-frejus-prairies', 8], ['alpage', 'frejus-approach', 5.5],
    ['picnic', 'cucumelle-high', 3], ['mea', 'clot-return', 5.8],
    ['saint-roch', 'route-frejus-chazelay', 16], ['pontillas', 'bez-queue', 6.3],
  ]) {
    const { at: [x, y] } = sites.find(site => site.model === model)
    const edge = graph.edges.get('villeneuve/' + approach)
    let visible = false
    for (let s = 0; s < edge.length && !visible; s += 5) {
      const { e, n, bearing } = edge.at(s)
      const distance = Math.hypot(x - e, y - n)
      if (distance > 280 || Math.cos(Math.atan2(x - e, y - n) - bearing) < Math.SQRT1_2) continue
      const eye = terrain.sample(e, n) + 1.55
      const rise = terrain.sample(x, y) + height - eye
      visible = true
      for (let d = 1; d < distance; d++) {
        const t = d / distance
        if (terrain.sample(e + (x - e) * t, n + (y - n) * t) >= eye + t * rise) {
          visible = false
          break
        }
      }
    }
    assert.ok(visible, model + ' from ' + approach)
  }
})

test('Villeneuve scenery has finite day and night meshes within the moving tile budget', () => {
  const totals = new Map()
  let lights = 0
  for (const [site, geometry] of daylight) {
    const dark = build(site, true)
    const { position, normal, pigment } = geometry.attributes
    assert.ok(position.count && geometry.index.count, site.model)
    assert.deepEqual(position.array, dark.attributes.position.array)
    for (const attribute of [position, normal, pigment, dark.attributes.pigment]) {
      assert.ok(attribute.array.every(Number.isFinite), site.model)
    }
    const key = site.at.map(v => Math.floor(v / 192)).join(',')
    totals.set(key, (totals.get(key) ?? 0) + position.count)
    if (dark.attributes.pigment.array.includes(29)) lights++
  }
  assert.ok(lights >= 10)
  for (const [tile, total] of totals) assert.ok(total <= 30000, tile + ' has ' + total + ' vertices')
})

test('all placed geometry clears pistes, lift structures and exits', () => {
  const keepOut = []
  for (const { id, from, to, points } of graph.lifts.values()) {
    keepOut.push([id, from.point, 10], [id, to.point, 10])
    points.forEach((point, i) => keepOut.push([id, point, i === 0 || i === points.length - 1 ? 10 : 4]))
  }
  for (const [{ at, model, name, clearance }, geometry] of daylight) {
    const nearby = keepOut.filter(([, [x, n], r]) => Math.hypot(x - at[0], n - at[1]) < (clearance ?? 12) + r)
    const { position } = geometry.attributes
    for (let i = 0; i < position.count; i++) {
      const e = position.getX(i), n = -position.getZ(i)
      const hit = graph.locate(e, n)
      if (hit && hit.distance < hit.edge.width / 2 + 1) assert.fail(model + ' overlaps ' + hit.edge.id)
      if (Math.hypot(e - at[0], n - at[1]) > (clearance ?? 12)) assert.fail('Clearance too small for ' + (name ?? model))
      for (const [id, [x, y], radius] of nearby) {
        if (Math.hypot(x - e, y - n) < radius) assert.fail(model + ' conflicts with ' + id)
      }
    }
  }
})

test('neighbouring huts and chalets have separate footprints', () => {
  function extent(geometry, angle) {
    const { position } = geometry.attributes
    const x = Math.cos(angle), z = Math.sin(angle)
    let min = Infinity, max = -Infinity
    for (let i = 0; i < position.count; i++) {
      const projection = position.getX(i) * x + position.getZ(i) * z
      min = Math.min(min, projection)
      max = Math.max(max, projection)
    }
    return [min, max]
  }
  for (const [i, [a, first]] of daylight.entries()) {
    for (const [b, second] of daylight.slice(i + 1)) {
      const distance = Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1])
      if (distance > (a.clearance ?? 12) + (b.clearance ?? 12) + 1) continue
      // Check both local axes of each building, including roof overhangs.
      const separate = [a, b].some(site => [0, 90].some(offset => {
        const angle = ((site.front ?? 180) + offset) * Math.PI / 180
        const [minA, maxA] = extent(first, angle)
        const [minB, maxB] = extent(second, angle)
        return minA - maxB > 1 || minB - maxA > 1
      }))
      assert.ok(separate, a.model + ' at ' + a.at + ' is too close to ' + b.model + ' at ' + b.at)
    }
  }
})

test('the col huts also clear the winding Monêtier departure and the other chair', () => {
  // Use the common survey so this check runs with Villeneuve alone.
  const project = ([e, n]) => new Vector3(e, 0, n)
  const [line] = catalog.pistes['monetier/eychauda'].sources
  const way = survey.lines[line].points.slice(0, 13).map(project)
  const segments = way.slice(1).map((end, i) => new Line3(way[i], end))
  const station = project(survey.lifts[catalog.lifts['monetier/cucumelle'].source].points.at(-1))
  const p = new Vector3(), q = new Vector3()
  for (const [{ model, at }, geometry] of daylight) {
    if (at[0] > -3000) continue
    const { position } = geometry.attributes
    for (let i = 0; i < position.count; i++) {
      p.set(position.getX(i), 0, -position.getZ(i))
      assert.ok(p.distanceTo(station) > 10, model)
      for (const segment of segments) {
        segment.closestPointToPoint(p, true, q)
        assert.ok(p.distanceTo(q) > 9.5, model)
      }
    }
  }
})

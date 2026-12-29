import '../../../src/setup.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { createModelBuilder } from '@nbonamy/3d'
import { scenery } from '@nbonamy/3d-snow-sim/explore/decor.js'
import { network, terrain } from '../data.js'

const graph = network(['monetier'])
const sites = graph.sites.filter(site => site.owner === 'monetier')

function render(site, night) {
  const b = createModelBuilder(1, { seed: 12 })
  const signs = []
  function panel(builder, key, x, y, z, width, height) {
    signs.push(key)
    assert.ok(Math.abs(width / height - 4) < 0.1)
    builder.box(x, y, z, width, height, 0.01, [1, 1, 1, 8])
  }
  scenery(b, b, { network: { sites: [site] }, ground: terrain.sample }, panel, night)
  assert.deepEqual(signs, site.name ? ['site/' + site.name] : [])
  const { geometry } = b.finish()
  geometry.computeBoundingBox()
  return geometry
}

test('Monêtier landmarks retain their different footprints and silhouettes', () => {
  const anchors = [
    // Model, east, north, minimum horizontal span and height above the snow.
    ['halte', -3247, 6751, 72, 8],
    ['flocon', -3945, 4313, 30, 8],
    ['peyra', -2829, 5746, 14, 5],
    ['bains', -3467, 7052, 60, 10],
    ['assomption', -3356, 7281, 30, 32],
    ['pierre', -3351, 7210, 17, 21],
    ['michel', -2852, 5786, 6, 4],
    ['relay', -4571, 2745, 2, 7],
    ['mast', -4966, 3883, 2, 7],
    ['chapka', -3899, 4421, 18, 7],
    ['horsSac', -3884, 4412, 5, 4],
    ['groomer', -3150, 6724, 6, 3],
    ['depot', -3066, 4975, 38, 11],
    ['turbine', -4514, 6393, 9, 5],
    ['bridge', -3497, 6987, 20, 4],
    ['sagnes', -3320, 6792, 65, 8],
  ]
  for (const [model, x, y, span, height] of anchors) {
    const site = sites.find(s => s.model === model)
    assert.ok(site && Math.hypot(site.at[0] - x, site.at[1] - y) < 7, model)
    const { min, max } = render(site, false).boundingBox
    assert.ok(Math.max(max.x - min.x, max.z - min.z) >= span, model)
    assert.ok(max.y - terrain.sample(...site.at) >= height, model)
  }
})

test('both bell towers rise to the IGN surveyed points on the valley skyline', () => {
  for (const [model, east, north, elevation] of [
    ['assomption', -3340.9, 7281.6, 1536.7],
    ['pierre', -3344.8, 7215.5, 1516.5],
  ]) {
    const { position } = render(sites.find(s => s.model === model), false).attributes
    let top = 0
    for (let i = 1; i < position.count; i++) if (position.getY(i) > position.getY(top)) top = i
    assert.ok(Math.hypot(position.getX(top) - east, position.getZ(top) + north) < 2, model)
    assert.ok(Math.abs(position.getY(top) - elevation) < 1.5, model)
  }
})

test('the terrain leaves the main approach views open', () => {
  function sightline(model, e, n, eye, height) {
    const [x, y] = sites.find(site => site.model === model).at
    const start = terrain.sample(e, n) + eye
    const end = terrain.sample(x, y) + height
    const distance = Math.hypot(x - e, y - n)
    for (let d = 2; d < distance; d += 2) {
      const t = d / distance
      const h = terrain.sample(e + (x - e) * t, n + (y - n) * t)
      assert.ok(h < start + (end - start) * t, model + ' hidden at ' + d + ' m')
    }
  }
  for (const [model, edge, metres, height] of [
    ['halte', 'rochamout-home', 275, 5],
    ['peyra', 'rochamout-low', 290, 4],
    ['flocon', 'bachas-crossing', 20, 5],
    ['chapka', 'bachas-west', 10, 5],
    ['relay', 'col-du-vent', 88, 4],
    ['bains', 'espagnols-home', 108, 8],
  ]) {
    const { e, n } = graph.edges.get('monetier/' + edge).at(metres)
    sightline(model, e, n, 1.65, height)
  }
  const [e, n] = graph.lifts.get('monetier/cibouit').points.at(-5)
  sightline('mast', e, n, 5, 8)
})

test('scenery stays off the pistes and clear of lift lines, queues and exits', () => {
  const exits = [...graph.lifts.values()].map(lift => lift.to.point)
  const spans = []
  for (const { id, type, points } of graph.lifts.values()) {
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1]
      const dx = points[i][0] - x, dy = points[i][1] - y
      spans.push({ id, x, y, dx, dy, length2: dx * dx + dy * dy, gap: type === 'chair_lift' ? 5 : 3.5 })
    }
  }
  for (const site of sites) {
    const { position } = render(site, false).attributes
    const [east, north] = site.at
    const radius = site.clearance ?? 12, margin = radius + 10
    const nearby = spans.filter(s => Math.abs(east - s.x) < Math.abs(s.dx) + margin
      && Math.abs(north - s.y) < Math.abs(s.dy) + margin)
    let bottom = Infinity
    for (let i = 0; i < position.count; i++) {
      const e = position.getX(i), n = -position.getZ(i)
      bottom = Math.min(bottom, position.getY(i) - terrain.sample(e, n))
      assert.ok(Math.hypot(e - east, n - north) <= radius, site.model + ' outside its clearing')
      const hit = graph.locate(e, n)
      assert.ok(!hit || hit.distance > hit.edge.width / 2 + 2, site.model + ' on ' + hit?.edge.id)
      assert.ok(!graph.boarding(e, n), site.model + ' in queue')
      for (const [x, y] of exits) assert.ok(Math.hypot(e - x, n - y) > 10, site.model + ' at exit')
      for (const { id, x, y, dx, dy, length2, gap } of nearby) {
        const t = Math.max(0, Math.min(1, ((e - x) * dx + (n - y) * dy) / length2))
        assert.ok(Math.hypot(e - x - t * dx, n - y - t * dy) > gap, site.model + ' under ' + id)
      }
    }
    assert.ok(bottom <= 0, site.model + ' floating')
  }
})

test('real day and night meshes fit the shared tile and sign budgets', () => {
  const names = sites.filter(s => s.name).map(s => s.name)
  assert.ok(names.length <= 18)
  assert.equal(new Set(names).size, names.length)
  const tiles = new Map()
  const lit = new Set()
  for (const site of sites) {
    const day = render(site, false), night = render(site, true)
    assert.deepEqual(day.attributes.position.array, night.attributes.position.array, site.model)
    for (const mesh of [day, night]) {
      for (const { array } of Object.values(mesh.attributes)) assert.ok(array.every(Number.isFinite), site.model)
    }
    const { position, pigment } = night.attributes
    assert.ok(position.count && night.index.count && night.index.array.every(i => i < position.count))
    for (let i = 0; i < pigment.count; i++) {
      if (pigment.getW(i) === 29 && day.attributes.pigment.getW(i) !== 29) lit.add(site.model)
    }
    const tile = site.at.map(p => Math.floor(p / 192)).join(',')
    tiles.set(tile, (tiles.get(tile) ?? 0) + position.count)
  }
  for (const model of ['halte', 'flocon', 'chapka', 'peyra', 'bridge', 'bains']) assert.ok(lit.has(model), model)
  for (const [tile, vertices] of tiles) assert.ok(vertices <= 30000, tile + ' has ' + vertices + ' vertices')
})

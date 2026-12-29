import '../../../src/setup.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { createModelBuilder } from '@nbonamy/3d'
import { Box3, Matrix4, PlaneGeometry, Ray, Triangle, Vector3 } from 'three'
import { openCourse } from '@nbonamy/3d-snow-sim/explore/course.js'
import { scenery } from '@nbonamy/3d-snow-sim/explore/decor.js'
import { spans } from '@nbonamy/3d-snow-sim/tour/lifts.js'
import { network, terrain } from '../data.js'

const graph = network(['briancon'])
const sites = graph.sites.filter(site => site.owner === 'briancon')
const ground = terrain.sample
const find = model => sites.find(site => site.model === model)

function render(site, night) {
  const b = createModelBuilder(1, { seed: 1 })
  const signs = []
  function panel(builder, name, x, y, z, width, height) {
    signs.push(name)
    assert.ok(Math.abs(width / height - 4) <= 0.3, name)
    builder.emit(new PlaneGeometry(width, height).translate(x, y, z), [1, 1, 1, 30])
  }
  scenery(b, b, { network: { sites: [site] }, ground }, panel, night)
  return { geometry: b.finish().geometry, signs }
}

// Heights of upward-facing surfaces at a world position. In a station
// the same ray can meet the canopy, the platform and a foundation.
function surfaces(geometry, e, n) {
  const ray = new Ray(new Vector3(e, ground(e, n) + 60, -n), new Vector3(0, -1, 0))
  const triangle = new Triangle(), hit = new Vector3()
  const p = geometry.attributes.position, indices = geometry.index.array
  const heights = []
  for (let i = 0; i < indices.length; i += 3) {
    triangle.setFromAttributeAndIndices(p, indices[i], indices[i + 1], indices[i + 2])
    const { a, b, c } = triangle
    if (ray.intersectTriangle(a, b, c, true, hit)) heights.push(hit.y)
  }
  return heights
}

test('the Prorel shells follow both surveyed stages and the ramparts stay on the far hill', () => {
  const first = graph.lifts.get('briancon/prorel-1')
  const second = graph.lifts.get('briancon/prorel-2')
  assert.deepEqual(find('prorel-base')?.at, first.points[0])
  assert.deepEqual(find('prorel-mid')?.at, first.points.at(-1))
  assert.deepEqual(find('prorel-mid')?.at, second.points[0])
  assert.deepEqual(find('prorel-top')?.at, second.points.at(-1))
  assert.deepEqual(sites.filter(s => s.model.startsWith('prorel-') && s.name).map(s => s.name).sort(),
    ['Le Prorel', 'Prorel 1', 'Prorel 2'])
  assert.deepEqual(sites.filter(s => s.distant).map(s => s.at), [[7234, -1344]])
  assert.deepEqual(find('notre-dame')?.at, [3179, -1516])
  assert.deepEqual(find('saint-jean')?.at, [6033, -1592])
  assert.deepEqual(find('belvedere')?.at, [2734, -1366])
  assert.deepEqual(find('nore-cross')?.at, [2957, -1017])
  assert.deepEqual(sites.filter(s => s.model === 'wind-turbine').map(s => s.at), [[2016, -706], [2052, -742]])
})

test('the three galleries have raised platforms and both footbridge lanes meet the valley station', () => {
  const base = render(find('prorel-base'), false).geometry
  const water = render(find('guisane'), false).geometry
  for (const [model, x, z, height] of [
    ['prorel-base', -8, 0, 3.16],
    ['prorel-mid', -0.5, 1.3, 2.55],
    ['prorel-top', -4.9, 0, 3.14],
  ]) {
    const site = find(model)
    const angle = (180 - site.front) * Math.PI / 180
    const [e, n] = site.at
    const u = e + x * Math.cos(angle) + z * Math.sin(angle)
    const v = n + x * Math.sin(angle) - z * Math.cos(angle)
    const deck = ground(e, n) + height
    const samples = surfaces(render(site, false).geometry, u, v)
    assert.ok(samples.some(y => Math.abs(y - deck) < 0.03), model)
  }
  const level = ground(...find('prorel-base').at) + 3.16
  for (const side of [-1.4, 1.4]) for (let dx = -21; dx <= 15; dx += 0.5) {
    const e = 6341 + dx, n = -1573 - 0.147 * dx + side
    const samples = [...surfaces(base, e, n), ...surfaces(water, e, n)]
    assert.ok(samples.some(y => Math.abs(y - level) < 0.04), `footbridge at ${e}, ${n}`)
  }
  const crossings = sites.filter(s => s.model === 'road-bridge')
  assert.equal(crossings.length, 3)
  for (const site of crossings) {
    const [e, n] = site.at
    const deck = Math.max(...surfaces(render(site, false).geometry, e, n))
    const river = Math.min(...surfaces(water, e, n))
    assert.ok(deck > river + 1.5, `bridge at ${e}, ${n}`)
  }
})

test('Vauban ends between the two approach rails, opposite the Prorel gallery', () => {
  const approach = graph.edges.get('briancon/prorel-queue')
  const { geometry } = render(find('prorel-access'), false)
  const p = geometry.attributes.position
  for (const d of [18, 30]) {
    const { e, n } = approach.at(d)
    const sides = new Set()
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = -p.getZ(i)
      const height = p.getY(i) - ground(x, y)
      if (Math.abs(x - e) < 1.8 && Math.abs(y - n) < 16 && height > 0.9 && height < 1.5) {
        sides.add(Math.sign(y - n))
      }
    }
    assert.deepEqual(sides, new Set([-1, 1]))
  }
})

test('all three raised Prorel galleries leave both moving cabin tracks clear', () => {
  const course = openCourse(graph, terrain, 'briancon/prorel')
  const stages = [
    ['briancon/prorel-1', 'prorel-base', 'prorel-mid'],
    ['briancon/prorel-2', 'prorel-mid', 'prorel-top'],
  ]
  for (const [id, lower, upper] of stages) {
    const lift = course.lifts.find(ride => ride.id === id)
    const { line } = spans(lift, ground)
    for (const top of [false, true]) {
      const model = top ? upper : lower
      const site = find(model)
      const { geometry, signs } = render(site, false)
      assert.equal(signs.length, 1, model)
      const segment = line.at(top ? -1 : 0)
      const [e, n] = site.at
      const local = new Matrix4().makeRotationY(segment.angle).setPosition(e, ground(e, n), -n).invert()
      geometry.applyMatrix4(local)
      geometry.computeBoundingBox()
      const size = geometry.boundingBox.getSize(new Vector3())
      assert.ok(size.z > 26 && size.x > 8 && size.y > 11, model)
      // Body with rails, hanger and clamp at both ends of each span.
      const route = []
      for (const side of [-1, 1]) for (let d = 0; d < segment.d; d += 0.5) {
        const t = top ? 1 - d / segment.d : d / segment.d
        const p = new Vector3(...segment.point(t, side)).applyMatrix4(local)
        route.push(new Box3().setFromCenterAndSize(p.clone().setY(p.y - 3.38), new Vector3(2.36, 2.45, 2.64)))
        route.push(new Box3().setFromCenterAndSize(p.clone().setY(p.y - 1.05), new Vector3(0.42, 2.51, 1.48)))
        route.push(new Box3().setFromCenterAndSize(p, new Vector3(0.42, 0.37, 1.76)))
      }
      const t = new Triangle(), index = geometry.index.array
      for (let j = 0; j < index.length; j += 3) {
        t.setFromAttributeAndIndices(geometry.attributes.position, index[j], index[j + 1], index[j + 2])
        const hit = route.find(box => box.intersectsTriangle(t))
        assert.ok(!hit, model + ' cabin at ' + hit?.getCenter(new Vector3()).toArray())
      }
    }
  }
})

test('terrain sight lines from the ski routes reach the actual rooflines and bell towers', () => {
  const views = [
    ['bergers', 36, 'wind-turbine', 10, 2016, -706],
    ['bergers', 0, 'col-du-prorel', 2, 1969, -769],
    ['chauvet', 16, 'rocher-hut', 3, 1963, -815],
    ['chauvet', 660, 'serre-blanc', 5, 2387, -1343],
    ['pelvoux', 144, 'belvedere', 2, 2736, -1360],
    ['couloirs-high', 4, 'notre-dame', 9, 3184, -1520],
    ['chemin-low', 156, 'saint-pierre', 24, 5386, -2067],
    ['nursery-access', 64, 'pralong', 8, 5133, -1511],
    ['vauban-low', 284, 'saint-jean', 8, 6032, -1596],
    ['vauban-low', 608, 'sainte-catherine', 21, 6715, -1733],
    ['vauban-middle', 420, 'vauban', 30, 7318, -1211],
    ['vauban-middle', 420, 'vauban', 30, 7334, -1202],
    ['vauban-middle', 420, 'vauban', 8, 7509, -1314],
    ['vauban-middle', 420, 'vauban', 34, 7513, -1298],
  ]
  for (const [edge, along, model, minHeight, east, north] of views) {
    const { e, n, bearing } = graph.edges.get('briancon/' + edge).at(along)
    const site = find(model)
    const p = render(site, false).geometry.attributes.position
    let high = -1
    for (let i = 0; i < p.count; i++) {
      if (Math.hypot(p.getX(i) - east, p.getZ(i) + north) > 3.2) continue
      if (high < 0 || p.getY(i) > p.getY(high)) high = i
    }
    assert.ok(high >= 0 && p.getY(high) > ground(east, north) + minHeight, `${model} at ${east}, ${north}`)
    const x = p.getX(high), y = -p.getZ(high)
    const eye = ground(e, n) + 1.8
    const rise = p.getY(high) - eye
    const length = Math.hypot(x - e, y - n)
    assert.ok(Math.cos(Math.atan2(x - e, y - n) - bearing) > 0.5, model)
    for (let d = 3; d < length; d += 3) {
      const t = d / length
      assert.ok(ground(e + t * (x - e), n + t * (y - n)) < eye + t * rise, model)
    }
  }
})

test('the real builder produces finite day and night geometry within each streaming tile', () => {
  const names = new Set(sites.map(s => s.name).filter(Boolean))
  assert.ok(names.size <= 18)
  for (const night of [false, true]) {
    const tiles = new Map()
    let lights = 0
    for (const site of sites) {
      const { geometry, signs } = render(site, night)
      assert.deepEqual(signs, site.name ? ['site/' + site.name] : [], site.model)
      const { position, pigment } = geometry.attributes
      assert.ok(position.count > 0 && geometry.index.count > 0, site.model)
      for (const attr of Object.values(geometry.attributes)) {
        assert.ok(attr.array.every(Number.isFinite), site.model)
      }
      assert.ok(geometry.index.array.every(i => i < position.count), site.model)
      for (let i = 0; i < pigment.count; i++) if (pigment.getW(i) === 29) lights++
      const tile = site.distant ? 'skyline' : site.at.map(v => Math.floor(v / 192)).join(',')
      tiles.set(tile, (tiles.get(tile) ?? 0) + position.count)
    }
    for (const [tile, count] of tiles) assert.ok(count <= 30000, tile + ' has ' + count + ' vertices')
    assert.equal(lights > 0, night)
  }
})

test('buildings and props leave the groomed lane and its shoulders clear under the canopies', () => {
  function check(site, e, n, y) {
    const hit = graph.locate(e, n)
    if (!hit || hit.distance > hit.edge.width / 2 + 1) return
    const height = y - ground(e, n)
    assert.ok(height > 6, `${site.model} over ${hit.edge.id} at ${e}, ${n} has ${height} m`)
  }
  const triangle = new Triangle(), point = new Vector3()
  for (const site of sites) {
    const { geometry } = render(site, false)
    const p = geometry.attributes.position, index = geometry.index.array
    for (let i = 0; i < p.count; i++) check(site, p.getX(i), -p.getZ(i), p.getY(i))
    // Sample the interiors too. A wide span could cross a piste with
    // every corner and both supporting piers clear of the snow.
    for (let i = 0; i < index.length; i += 3) {
      triangle.setFromAttributeAndIndices(p, index[i], index[i + 1], index[i + 2])
      const { a, b, c } = triangle
      if (![a, b, c].some(v => graph.locate(v.x, -v.z))) continue
      const count = Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)))
      if (count < 2) continue
      for (let u = 0; u <= count; u++) for (let v = 0; v <= count - u; v++) {
        point.copy(a).multiplyScalar((count - u - v) / count).addScaledVector(b, u / count).addScaledVector(c, v / count)
        check(site, point.x, -point.z, point.y)
      }
    }
  }
})

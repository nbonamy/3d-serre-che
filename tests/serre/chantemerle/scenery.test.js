import '../../../src/setup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createModelBuilder } from '@nbonamy/3d'
import { PerspectiveCamera } from 'three'
import { photoSubjects } from '@nbonamy/3d-snow-sim/explore/adventure/lens.js'
import { openCourse } from '@nbonamy/3d-snow-sim/explore/course.js'
import { localGround } from '@nbonamy/3d-snow-sim/explore/decor.js'
import { decorate } from '../../../src/serre/sectors/chantemerle/decor.js'
import { photoTargets } from '../../../src/serre/adventure/badges.js'
import { terminal } from '@nbonamy/3d-snow-sim/explore/terminals.js'
import { spans } from '@nbonamy/3d-snow-sim/tour/lifts.js'
import { network, terrain } from '../data.js'

const graph = network(['chantemerle'])
const course = openCourse(graph, terrain, 'hub/depart')
const { lifts, ground, depth } = course
const sites = graph.sites.filter(site => site.owner === 'chantemerle')
const yaw = site => (180 - site.front) * Math.PI / 180

test('Chantemerle landmarks follow the snowfront, Ratier and Grand Alpe footprints', () => {
  const anchors = [
    // East, north and allowed offset from the observed building or place.
    ['Chantemerle', 2965, 2428, 6],
    ['Le Serre d’Aigle', 2904, 2480, 3],
    ['Grand Hôtel', 2965, 2527, 3],
    ['Café Soleil', 1604, 1522, 18],
    ['Le Relais Ratier', 1676, 1482, 10],
    ['Le Refuge', 1719, 1505, 3],
    ['Camp des Marmottes', 1651, 1387, 9],
    ['Le Briance', 2335, 1527, 6],
    ['Grand Alpe', 1059, 422, 4],
    ['Col de la Ricelle', 521, -414, 7],
  ]
  for (const [name, e, n, radius] of anchors) {
    const site = sites.find(s => s.name === name)
    assert.ok(site && Math.hypot(site.at[0] - e, site.at[1] - n) <= radius, name)
  }
  assert.equal(sites.filter(s => s.type).length, 4)
  assert.equal(sites.filter(s => s.model === 'lance').length, 9)
  assert.equal(sites.filter(s => s.model === 'farm').length, 7)
  assert.ok(sites.some(s => s.model === 'church' && s.distant))
  assert.ok(sites.some(s => s.model === 'finishWall' && s.at[1] > 2300))
  assert.ok(sites.some(s => s.model === 'eagle' && Math.hypot(...s.at) < 30))
  assert.ok(new Set(sites.map(s => s.name).filter(Boolean)).size <= 18)
})

function model(site, night) {
  const b = createModelBuilder(1)
  const ground = localGround(terrain.sample, ...site.at, yaw(site))
  const labels = []
  decorate(b, site, (x, y, z, w, h) => {
    assert.ok([x, y, z, w, h].every(Number.isFinite) && w > 0 && h > 0)
    assert.ok(Math.abs(w / h - 4) < 0.3)
    labels.push(site.name)
    b.box(x, y, z, w, h, 0.02, [1, 1, 1, 8])
  }, night, ground)
  assert.deepEqual(labels, site.name ? [site.name] : [])
  return b.finish().geometry
}

test('Double take recognises the fallen skier from Grand Serre and the opposite bank', () => {
  const site = sites.find(s => s.model === 'skiAssist')
  const [e, n] = site.at
  const geometry = model(site, false).rotateY(yaw(site)).translate(e, ground(e, n), -n)
  const camera = new PerspectiveCamera(54, 1.6, 0.1, 2000)
  const edge = graph.edges.get('chantemerle/grand-serre')
  for (const point of [edge.at(348), edge.at(356), edge.at(364), edge.at(372), edge.at(380), { e, n: n - 14 }]) {
    const { e: x, n: s } = point
    camera.position.set(x, ground(x, s) + 2.5, -s)
    camera.lookAt(e, ground(e, n) + 0.3, -n)
    camera.updateMatrixWorld()
    const subjects = photoSubjects({ course, x, s }, camera, { tiles: [geometry] })
    assert.deepEqual(subjects.targets, ['grand-alpe'], `from ${x}, ${s}`)
  }
  geometry.dispose()
})

test('the fallen skier and three helpers are in the hollow between Grand Alpe and Grand Serre', () => {
  const group = sites.filter(site => site.model === 'skiAssist')
  assert.equal(group.length, 1)
  const [site] = group, [e, n] = site.at
  const [x, s] = photoTargets['grand-alpe'].at
  assert.ok(Math.hypot(x - e, s - n) < 0.8, 'photo target stays on the prone skier')
  // The upper pocket below the shaded bank, just uphill from the Grand Serre bend.
  assert.ok(Math.abs(ground(e, n) - 2213) < 1)
  for (const k of [-1, 1]) assert.ok(ground(e, n + k * 8) > ground(e, n))
  const near = graph.locate(e, n)
  assert.equal(near.edge.id, 'chantemerle/grand-serre')
  assert.ok(near.distance > near.edge.width / 2 + 7)
  assert.ok(depth(e, n) > 0.9)

  const { position } = model(site, false).attributes
  const snow = localGround(ground, e, n, yaw(site))
  // Check the silhouettes above the sloping snow, from the uphill approach.
  function height(x, z, radius) {
    let high = 0
    for (let i = 0; i < position.count; i++) {
      const u = position.getX(i), v = position.getZ(i)
      if (Math.hypot(u - x, v - z) < radius) high = Math.max(high, position.getY(i) - snow(u, v))
    }
    return high
  }
  const prone = height(0, 0, 0.32)
  assert.ok(prone > 0.22 && prone < 0.44)
  const kneeling = height(-0.4, -0.65, 0.4)
  assert.ok(kneeling > 0.75 && kneeling < 1.3)
  for (const x of [-1.5, 1.5]) assert.ok(height(x, -0.1, 0.63) > 1.45)
})

test('real day and night meshes are finite, lit selectively and fit the tile budget', () => {
  const counts = new Map()
  for (const site of sites) {
    const id = site.name ?? site.model
    const day = model(site, false)
    const night = model(site, true)
    assert.deepEqual(day.attributes.position.array, night.attributes.position.array, id)
    for (const g of [day, night]) {
      for (const key of ['position', 'normal', 'pigment']) {
        assert.ok(g.attributes[key].array.every(Number.isFinite), id + ' ' + key)
      }
      assert.ok(g.index.array.every(i => i < g.attributes.position.count), id)
    }
    const { position } = day.attributes
    const count = position.count
    assert.ok(count > 0, id)
    if (site.model !== 'zipCable') {
      for (let i = 0; i < count; i++) {
        assert.ok(Math.hypot(position.getX(i), position.getZ(i)) <= (site.clearance ?? 12), id + ' chalet clearance')
      }
    }
    if (['Le Serre d’Aigle', 'Grand Hôtel', 'Café Soleil', 'Le Refuge'].includes(site.name)) {
      const lamps = night.attributes.pigment.array.filter((v, i) => i % 4 === 3 && v === 29)
      assert.ok(lamps.length > 0 && lamps.length < count / 3, id)
    }
    const key = site.at.map(v => Math.floor(v / 192)).join(',')
    counts.set(key, (counts.get(key) ?? 0) + count)
  }
  for (const [key, count] of counts) assert.ok(count <= 30000, key + ' has ' + count + ' vertices')
})

function footprint(id, geometry, e, n, angle) {
  geometry.computeBoundingBox()
  const { min, max } = geometry.boundingBox
  const c = Math.cos(angle), s = Math.sin(angle)
  return {
    id, min, max,
    world: (x, z) => [e + c * x + s * z, n + s * x - c * z],
    contains(u, v, gap = 1) {
      const x = (u - e) * c + (v - n) * s, z = (u - e) * s - (v - n) * c
      return x > min.x - gap && x < max.x + gap && z > min.z - gap && z < max.z + gap
    },
  }
}

// The long Blétonet canopy and the tram's pitched roof extend beyond a
// simple station radius. Use the actual terminal meshes in their own axes.
function terminals() {
  const result = []
  for (const lift of lifts) {
    if (!['chair_lift', 'gondola', 'cable_car'].includes(lift.type)) continue
    const { points, line, gauge } = spans(lift, ground)
    for (const i of [0, -1]) {
      const { e, n, h, z } = points.at(i)
      const b = createModelBuilder(1)
      terminal(b, lift, () => {}, h - z, gauge, i === -1, false)
      result.push(footprint(lift.name, b.finish().geometry, e, n, line.at(i).angle))
    }
  }
  return result
}

// Sample both ropes, including the first and last support of each span.
function ropes(lift) {
  const samples = []
  for (const { point, d } of spans(lift, ground).line) {
    const steps = Math.ceil(d / 2)
    for (const k of [-1, 1]) for (let i = 0; i <= steps; i++) {
      const [x, y, z] = point(i / steps, k)
      samples.push({ e: x, n: -z, y, k, id: lift.id })
    }
  }
  return samples
}

// A footprint includes the entire overhang and deck. Check a metre grid inside
// the rotated bounds, including both ends so even the thinnest props are tested.
test('the rendered footprints clear pistes, stations, boarding pens and neighbouring buildings', () => {
  const footprints = terminals()
  const cables = lifts.flatMap(ropes)
  const stops = [...graph.lifts.values()].flatMap(l => [l.points[0], l.points.at(-1), l.from.point, l.to.point])
  for (const site of sites) {
    const { name, model: kind, at: [e, n] } = site
    if (kind === 'zipCable') continue
    const id = (name ?? kind) + ' at ' + site.at
    const box = footprint(id, model(site, false), e, n, yaw(site))
    for (const p of cables) assert.ok(!box.contains(p.e, p.n, 2), id + ' under ' + p.id)
    const { min, max } = box
    const cols = Math.ceil(max.x - min.x), rows = Math.ceil(max.z - min.z)
    assert.ok(cols && rows && max.y > 0 && min.y < 0, id)
    for (let i = 0; i <= cols; i++) for (let j = 0; j <= rows; j++) {
      const x = min.x + (max.x - min.x) * i / cols
      const z = min.z + (max.z - min.z) * j / rows
      const [u, v] = box.world(x, z)
      const near = graph.locate(u, v)
      if (near) assert.ok(near.distance - near.edge.width / 2 >= 2.5, id + ' near ' + near.edge.id)
      for (const [a, b] of stops) assert.ok((u - a) ** 2 + (v - b) ** 2 >= 100, id + ' near ' + [a, b])
      for (const other of footprints) assert.ok(!other.contains(u, v), id + ' overlaps ' + other.id)
    }
    footprints.push(box)
  }
})

test('the scenic zipline meets its platforms and clears the Grand Serre chair and pistes', () => {
  const site = sites.find(s => s.model === 'zipCable')
  const mesh = model(site, false)
  const { world } = footprint('zipline', mesh, ...site.at, yaw(site))
  const origin = ground(...site.at)
  const cable = ropes(lifts.find(l => l.id === 'chantemerle/grand-serre'))
  const crossings = new Set()
  const joints = []
  // The rods are over 30 m long. Check the snow and chairlift between joints.
  function rod(a, b) {
    if (joints.length) assert.deepEqual(joints.at(-1), a)
    else joints.push(a)
    joints.push(b)
    const steps = Math.ceil(Math.abs(b[2] - a[2]) / 2)
    for (let i = 0; i <= steps; i++) {
      const [x, h, z] = a.map((v, j) => v + (b[j] - v) * i / steps)
      const [e, n] = world(x, z)
      const y = origin + h
      assert.ok(y > ground(e, n) + 6)
      for (const p of cable) {
        if (Math.hypot(p.e - e, p.n - n) > 10) continue
        assert.ok(y > p.y + 15)
        crossings.add(p.k)
      }
    }
  }
  decorate({ rod }, site, null, false, localGround(ground, ...site.at, yaw(site)))
  assert.equal(crossings.size, 2)
  // Compare the actual ends to the steel headers, including the opposite
  // bearing of the landing and the platforms' different ground elevations.
  for (const [kind, i, depth, height] of [['zipTower', 0, 2.57, 9.56], ['zipLanding', -1, 2.65, 7.59]]) {
    const stop = sites.find(s => s.model === kind)
    const header = footprint(kind, model(stop, false), ...stop.at, yaw(stop))
    const [x, h, z] = joints.at(i)
    const [e, n] = world(x, z)
    const [u, v] = header.world(0, depth)
    assert.ok(Math.hypot(e - u, n - v, origin + h - ground(...stop.at) - height) < 0.1, kind)
  }
})

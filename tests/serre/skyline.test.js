import '../../src/setup.js'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BufferAttribute } from 'three'
import { network, terrain } from './data.js'
import { openCourse } from '@nbonamy/3d-snow-sim/explore/course.js'
import { skyline, visiblePeaks } from '@nbonamy/3d-snow-sim/explore/peaks.js'
import { relief, terrainEnd } from '@nbonamy/3d-engine-snow/terrain.js'

// Capture the actual moving terrain without player geometry or a GPU.
function mesh(course) {
  let geometry
  const setup = relief({ emit(grid) { geometry = grid } }, course, 0)
  const { vertex, first } = terrainEnd(0, course.terrain)
  const { position } = geometry.attributes
  assert.equal(position.count, vertex)
  assert.equal(geometry.index.count, first)
  for (const [name, size] of [['pigment', 4], ['uv', 2]]) {
    geometry.setAttribute(name, new BufferAttribute(new Float32Array(vertex * size), size))
  }
  return { position, faces: geometry.index.array, draw: setup({ geometry }) }
}

test('the rendered lip at Marteau matches the snow under the skis between vertices', () => {
  const graph = network()
  const course = openCourse(graph, terrain, 'hub/depart')
  const { position, faces, draw } = mesh(course)
  const [e, n] = graph.nodes.get('villeneuve/marteau-crossing').point
  draw(e, n)
  let shaped = false, gap = 0
  for (let i = 0; i < faces.length; i += 3) {
    const a = faces[i], b = faces[i + 1], c = faces[i + 2]
    if (Math.abs(position.getX(a) - e) > 24 || Math.abs(position.getZ(a) + n) > 24) continue
    // At a triangle's centroid its rendered height is the mean of its three vertices.
    const x = (position.getX(a) + position.getX(b) + position.getX(c)) / 3
    const s = -(position.getZ(a) + position.getZ(b) + position.getZ(c)) / 3
    const snow = (position.getY(a) + position.getY(b) + position.getY(c)) / 3
    if (Math.abs(snow - terrain.sample(x, s)) > 0.1) shaped = true
    gap = Math.max(gap, Math.abs(snow - course.height(x, s)))
  }
  assert.ok(shaped, 'missing lip in the snow mesh')
  assert.ok(gap < 0.06, 'rendered surface is ' + gap + ' m from ski contact')
})

test('the far mesh follows an unnamed ridge without splitting a shared edge twice', () => {
  // At this distance the mesh uses 64 m cells. The arête is halfway
  // between two grid lines at eastings 2,880 m and 2,944 m.
  const sample = (e, n, land) => land ? 0 : 2400 + 300 * Math.max(0, 1 - Math.abs(e - 2912) / 320)
  const detail = { ...terrain, sample, ridges: skyline(sample).ridges }
  const { draw, faces, position } = mesh({ terrain: detail, ground: sample })
  for (const e of [0, 270, -40]) {
    draw(e, 0)
    const ridge = new Set()
    for (const i of faces) {
      if (position.getX(i) === 2912 && position.getZ(i) === 0) ridge.add(i)
    }
    assert.equal(ridge.size, 1)
    assert.equal(position.getY([...ridge][0]), 2700)
  }
})

// Project each triangle edge into a cylindrical panorama. Compare its
// silhouette with rays through the original elevation data at the same
// bearings. Skip nearby terrain so a ski slope cannot dominate the score.
function profile({ position, faces }, e, n, eye, count) {
  const scale = count / (2 * Math.PI)
  const slope = new Float64Array(count).fill(-Infinity)
  const bearing = new Float64Array(position.count), grade = new Float64Array(position.count)
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i) - e, y = -position.getZ(i) - n, d = Math.hypot(x, y)
    bearing[i] = Math.atan2(x, y) * scale
    grade[i] = d < 120 || d > terrain.sight ? NaN : (position.getY(i) - eye) / d
  }
  function project(i, j) {
    if (!Number.isFinite(grade[i] + grade[j])) return
    let a = bearing[i], b = bearing[j]
    if (b - a > count / 2) a += count
    if (a - b > count / 2) b += count
    if (a === b) return
    for (let k = Math.ceil(Math.min(a, b)); k <= Math.max(a, b); k++) {
      const t = (k - a) / (b - a), column = (k + count) % count
      slope[column] = Math.max(slope[column], grade[i] + t * (grade[j] - grade[i]))
    }
  }
  for (let i = 0; i < faces.length; i += 3) {
    const a = faces[i], b = faces[i + 1], c = faces[i + 2]
    if (a === b && b === c) continue // Unused index capacity.
    const x = position.getX(a), z = position.getZ(a)
    const area = (position.getX(b) - x) * (z - position.getZ(c)) - (position.getX(c) - x) * (z - position.getZ(b))
    if (!(area > 0)) assert.fail('Folded triangle at ' + [x, z])
    project(a, b)
    project(b, c)
    project(c, a)
  }
  const errors = []
  for (let i = 0; i < count; i++) {
    const x = Math.sin(i / scale), y = Math.cos(i / scale)
    let top = -Infinity, distance
    for (let d = 120; d < terrain.sight; d += d < 1200 ? 6 : d < 7500 ? 12 : 24) {
      const gradient = (terrain.sample(e + d * x, n + d * y) - eye) / d
      if (gradient > top) {
        top = gradient
        distance = d
      }
    }
    if (distance > 2300) errors.push(Math.abs(Math.atan(top) - Math.atan(slope[i])) * 180 / Math.PI)
  }
  return errors
}

test('the distant skyline tracks the elevation data on descents across the resort', () => {
  const graph = network()
  const course = openCourse(graph, terrain, 'hub/depart')
  const grid = mesh(course)
  const full = process.argv.includes('--full')
  const views = [
    ['briancon/vauban-middle', 267], ['chantemerle/luc-alphand-high', 102],
    ['villeneuve/casse-du-boeuf-low', 204], ['monetier/rochamout-middle', 230],
  ]
  if (full) views.push(
    ['briancon/chauvet', 644], ['hub/pylones', 88], ['villeneuve/aravet-2-return', 28],
    ['monetier/eychauda-col', 370], ['hub/depart', 3], ['monetier/yret-crest', 5],
    ['briancon/prorel', 12], ['villeneuve/cucumelle-high', 900],
  )
  const errors = []
  for (const [id, metres] of views) {
    const { e, n } = graph.edges.get(id).at(metres)
    grid.draw(e, n)
    const eye = terrain.sample(e, n) + 2.5
    // At full zoom the pin must sit on a drawn vertex, even when the
    // coarse grid cannot move all the way to the survey point.
    const peaks = visiblePeaks(course.terrain, e, n, eye)
    const missing = new Map(peaks.map(p => [p.height, p]))
    for (const i of grid.faces) {
      const p = missing.get(grid.position.getY(i))
      if (p && Math.hypot(p.at[0] - grid.position.getX(i), p.at[1] + grid.position.getZ(i)) < 0.01) missing.delete(p.height)
    }
    assert.deepEqual([...missing.values()].map(p => p.name), [], id)
    errors.push(...profile(grid, e, n, eye, full ? 3600 : 720))
  }
  errors.sort((a, b) => a - b)
  const p95 = errors[Math.floor(errors.length * 0.95)]
  if (full) console.log(views.length, 'views,', errors.length, 'rays, 95th percentile', p95.toFixed(3) + '°')
  assert.ok(errors.length > 1000)
  assert.ok(p95 < 0.20, p95 + '°')
})

import assert from 'node:assert/strict'
import { advance, dt, start } from '../src/run.js'
import { openCourse } from '../src/serre/course.js'
import { search } from '../src/serre/routing.js'
import { catalog, network, terrain } from './serre/data.js'
import { driver } from './serre/driver.js'

const graph = network()
const course = openCourse(graph, terrain, 'hub/depart')
const head = graph.edges.get(course.departure).from

// Pick a new line whenever one is available. If we have skied them all at
// this junction, find a short connection to the next unvisited branch. A
// lift has a small positive cost. End at the original summit.
function itinerary() {
  const todo = new Set([...graph.edges.values(), ...graph.lifts.values()])
  const exits = (node) => [...node.out, ...node.lifts]
  const unused = (node) => exits(node).find((edge) => todo.has(edge))
  const trip = []
  let here = head
  while (todo.size || here !== head) {
    const next = search(here, todo.size ? unused : (node) => node === head, (edge) => edge.length ?? 80)
    assert.ok(next, 'Stranded at ' + here.id)
    trip.push(...next.route)
    if (!todo.size) break
    const branch = unused(next.destination)
    todo.delete(branch)
    trip.push(branch)
    here = branch.to
  }
  assert.equal(trip.at(-1).to, head)
  const legs = []
  let path = []
  for (const segment of trip) {
    if (segment.segments) path.push(segment.id)
    else {
      assert.ok(path.length, 'Consecutive lifts without an approach')
      legs.push({ path, lift: segment })
      path = []
    }
  }
  assert.equal(path.length, 0)
  return legs
}
const trip = itinerary()
const observed = new Set()

function day(ride) {
  const r = start('explore', course, ride)
  const pistes = new Set(),
    boardings = new Set()
  let ticks = 0,
    lastLabel
  for (const [leg, { path, lift }] of trip.entries()) {
    const steer = driver(graph, path)
    const limit = path.reduce((sum, id) => sum + graph.edges.get(id).length, 0) * 1.3 + 90
    const begin = r.travelled
    const [e, n] = lift.from.point
    for (let frame = 0; ; frame++) {
      const input = steer(r)
      const close = Math.hypot(e - r.x, n - r.s) < 6.7 && input.left < 12
      if (close && !r.air && graph.boarding(r.x, r.s, lift.id) === lift) break
      if (frame > 10 * limit || input.deviation > 45 || r.travelled - begin > limit)
        assert.fail(ride + ' missed ' + lift.id + ' on ' + r.line + ' in leg ' + leg)
      // Tuck past a loading area if we want the next lift or piste.
      const keys = {
        turn: input.turn,
        brake: input.brake,
        tuck: input.left > 4 && r.speed < 6 && !input.turn,
      }
      for (let k = 0; k < 12; k++) {
        const { x, s } = r
        advance(r, keys)
        ticks++
        if (r.leg !== leg || r.finished || !(Math.hypot(x - r.x, s - r.s) < 0.4))
          assert.fail(ride + ' lost continuity on ' + r.line)
        if (r.line) observed.add(r.line)
        if (r.label !== lastLabel) {
          lastLabel = r.label
          const sign = course.piste(r)
          if (sign) {
            const id = graph.edges.get(r.label).piste
            const entry = catalog.pistes[id]
            assert.equal(sign[1], entry.name)
            assert.equal(sign[2], entry.colour)
            pistes.add(id)
          }
        }
      }
    }
    const distance = r.travelled
    const time = r.time
    advance(r, { lift: lift.number })
    ticks++
    assert.equal(r.exit, lift.exit.id)
    assert.equal(r.leg, leg + 1)
    assert.equal(r.travelled, distance)
    assert.equal(r.time, time + dt)
    assert.equal(r.course, course)
    assert.equal(r.air, 0)
    assert.equal(r.y, terrain.sample(r.x, r.s))
    assert.deepEqual([r.x, r.s], lift.to.point)
    boardings.add(lift.id)
  }
  assert.equal(graph.edges.get(r.exit).from, head)
  assert.ok(Math.abs(ticks * dt - r.time) < 1e-5)
  assert.ok(r.time >= 14400)
  assert.deepEqual(boardings, new Set(Object.keys(catalog.lifts)))
  assert.deepEqual(pistes, new Set(Object.keys(catalog.pistes)))
  console.log(
    ride,
    Math.floor(r.time / 3600) + 'h ' + Math.floor((r.time % 3600) / 60) + 'm',
    (r.travelled / 1000).toFixed(1) + ' km',
    ticks + ' ticks',
    pistes.size + ' piste labels',
    boardings.size + ' lifts',
    r.leg + ' boardings, back at ' + head.id,
  )
}

for (const ride of ['skis', 'board', 'sled']) day(ride)
assert.deepEqual(
  [...graph.edges.keys()].filter((id) => !observed.has(id)),
  [],
)
console.log('All', observed.size, 'ski sections observed across the three rides')

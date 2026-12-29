import '../../src/setup.js'
import assert from 'node:assert/strict'
import { directions, search } from '@nbonamy/3d-snow-sim/explore/routing.js'

function splitAtLifts(trip, goal) {
  const legs = []
  let path = []
  for (const segment of trip) {
    if (segment.segments) path.push(segment.id)
    else {
      assert.ok(path.length, 'Consecutive lifts without an approach')
      legs.push({ path, lift: segment, goal: goal ?? segment })
      path = []
    }
  }
  assert.equal(path.length, 0)
  return legs
}

// Pick one faraway lift on each side of the valley. Keep the pin across
// all intermediate lifts, following the same directions a player gets.
export function traverse(start, turnaround) {
  const across = (from, goal) => splitAtLifts([...directions(from.exit, goal, true), goal], goal)
  return [...across(start, turnaround), ...across(turnaround, start)]
}

// Pick a new line whenever one is available. If we have skied them all at
// this junction, find a short connection to the next unvisited branch. A
// lift has a small positive cost. End at the original summit.
export function skiDay(graph, head) {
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
  return splitAtLifts(trip)
}

import assert from 'node:assert/strict'
import { search } from '../../src/serre/routing.js'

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

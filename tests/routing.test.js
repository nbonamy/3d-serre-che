import '../src/setup.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import { network } from './serre/data.js'
import { inbound, outbound } from './serre/driver.js'
import { traverse } from './serre/day.js'
import { nextTurn, directions, hint, pisteGoals } from '@nbonamy/3d-snow-sim/explore/routing.js'
import { starts } from '@nbonamy/3d-snow-sim/explore/index.js'

const g = network()
test('one pin each way connects Prorel to Bachas through all four sectors', () => {
  const start = g.lifts.get('briancon/prorel-1')
  const turnaround = g.lifts.get('monetier/bachas')
  const legs = traverse(start, turnaround)
  assert.deepEqual(legs.map(({ lift }) => lift.id), [
    'briancon/prorel-2', 'briancon/rocher-blanc', 'chantemerle/combes', 'villeneuve/vallons', 'monetier/bachas',
    'monetier/eychauda', 'monetier/cucumelle', 'villeneuve/cote-chevalier', 'chantemerle/prorel', 'briancon/prorel-1',
  ])
  let node = start.to
  for (const [i, { path, lift, goal }] of legs.entries()) {
    assert.equal(goal, i < 5 ? turnaround : start)
    for (const id of path) {
      const edge = g.edges.get(id)
      assert.equal(edge.from, node, id)
      node = edge.to
    }
    assert.equal(lift.from, node, lift.id)
    node = lift.to
  }
  assert.equal(node, start.to)
})

test('the three slalom lanes are deliberate choices, and the extra plan labels are skiable', () => {
  const goals = pisteGoals(g)
  const training = goals.filter(p => p.training)
  assert.deepEqual(training.map(p => p.name).sort(), ['Stade Aravet', 'Stade Michel Canac', 'Stade du Monêtier'])
  for (const p of training) {
    const lane = p.from.out.find(e => e.piste === p.id)
    assert.ok(lane.training && lane.sign[2] === 'red')
    assert.ok(p.from.out.some(e => !e.training), p.name)
    assert.ok(lane.length > 300)
  }
  for (const [name, colour] of [['ENSA', 'black'], ['Chambran', 'blue'], ['Traverse Mioumiou', 'blue']]) {
    const line = goals.find(p => p.name === name)
    assert.ok(line, name)
    assert.equal(line.colour, colour)
    assert.ok(line.from.out.some(e => e.piste === line.id))
  }
})
test('the two default legs go through opposite sides of the Draye fork', () => {
  for (const [ids, destination, expected] of [[outbound, 'villeneuve/foret', '↖'], [inbound, 'chantemerle/serre-chevalier', '↑']]) {
    const route = ids.map(id => g.edges.get('hub/' + id))
    const lift = hint(g, route[0])
    assert.equal(lift.id, destination)
    assert.deepEqual(directions(route[0], lift).map(s => s.id), route.map(s => s.id))
    const turn = nextTurn(route.slice(ids.indexOf('approach')), 15)
    assert.equal(turn.arrow, expected)
    assert.equal(turn.name, route[ids.indexOf('approach') + 1].sign[1])
  }
})

test('all starts offer a downhill station without having to take an intervening lift', () => {
  for (const { departure } of Object.values(starts)) {
    const edge = g.edges.get(departure)
    const target = hint(g, edge)
    assert.ok(target, departure)
    const route = directions(edge, target)
    assert.equal(route.at(-1).to.id, target.from.id, departure)
    assert.ok(route.every(e => e.segments), departure)
  }
})

test('route to a distant piste includes every required lift and reaches the actual piste', () => {
  const edge = g.edges.get('briancon/prorel')
  const goals = pisteGoals(g)
  assert.equal(goals.length, Object.keys(g.pistes).length)
  for (const goal of goals) {
    const route = directions(edge, goal)
    assert.equal(route.at(-1).to.id, goal.from.id, goal.id)
    assert.ok(goal.from.out.some(e => e.piste === goal.id))
    for (let i = 1; i < route.length; i++) assert.equal(route[i - 1].to.id, route[i].from.id)
    if (goal.id.startsWith('monetier/')) assert.ok(route.filter(e => !e.segments).length >= 2)
  }
})

test('pinned directions include a choice at the exit itself on shared summits', () => {
  for (const [lift, destination, next] of [
    ['monetier/cucumelle', 'villeneuve/vallons', 'villeneuve/cucumelle-high'],
    ['villeneuve/vallons', 'monetier/bachas', 'monetier/eychauda-col'],
    ['briancon/rocher-blanc', 'chantemerle/prorel', 'chantemerle/'],
    ['chantemerle/prorel', 'briancon/croix-la-nore', 'briancon/'],
  ]) {
    const exit = g.lifts.get(lift).exit
    const route = directions(exit, g.lifts.get(destination), true)
    assert.ok(route[0].id.startsWith(next), lift + ' via ' + route[0].id)
    assert.equal(route[0].from.id, exit.from.id)
  }
})

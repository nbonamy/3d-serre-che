import assert from 'node:assert/strict'
import test from 'node:test'
import { network } from './serre/data.js'
import { inbound, outbound } from './serre/driver.js'
import { nextTurn, directions, hint, pisteGoals } from '../src/serre/routing.js'
import { starts } from '../src/serre/index.js'

const g = network()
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
  assert.equal(goals.length, Object.keys(g.catalog.pistes).length)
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

import '../../src/setup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { network, terrain } from './data.js'
import { openCourse } from '@nbonamy/3d-snow-sim/explore/course.js'
import { descents, traffic } from '@nbonamy/3d-snow-sim/explore/traffic.js'

const graph = network()
const course = openCourse(graph, terrain, 'hub/depart')
const look = (id, d = 0) => {
  const edge = graph.edges.get(id)
  const { e, n, bearing } = edge.at(d)
  return { x: e, s: n, heading: bearing }
}

test('two continuous lines split from Draye into Forêt and lower Draye', () => {
  const routes = descents(graph)
  const fork = routes.filter(path => path.includes(graph.edges.get('hub/approach')))
  assert.equal(fork.length, 2)
  assert.deepEqual(fork.map(path => path[path.indexOf(graph.edges.get('hub/approach')) + 1].id).sort(),
    ['hub/draye-middle', 'hub/foret-high'])
  const visits = new Map()
  for (const path of routes) {
    for (const [i, edge] of path.entries()) {
      if (i) assert.equal(path[i - 1].to.id, edge.from.id)
      assert.ok(edge.sign)
      visits.set(edge, (visits.get(edge) ?? 0) + 1)
    }
  }
  for (const edge of graph.edges.values()) if (edge.sign) {
    assert.ok(visits.get(edge) <= 2, edge.id)
  }
})

test('the same people reach both branches of the fork without jumping or turning in place', () => {
  const crowd = traffic(course, 21)
  const spot = look('hub/approach', 125)
  const prior = new Map(), exits = new Set()
  let skiers = 0, boards = 0
  for (let i = 0; i < 250; i++) {
    const riders = crowd(spot.x, spot.s, i / 10)
    assert.equal(new Set(riders.map(r => r.id)).size, riders.length)
    for (const r of riders) {
      if (r.waiting) continue
      const last = prior.get(r.id)
      if (last && last.i === i - 1 && last.line === 'hub/approach' && last.line !== r.line) {
        exits.add(r.line)
        assert.ok(Math.hypot(last.x - r.x, last.s - r.s) < 3)
        assert.ok(Math.cos(last.heading - r.heading) > 0.96)
      }
      if (r.line === 'hub/approach') {
        if (r.ride === 'skis') skiers++
        else if (r.ride === 'board') boards++
      }
      prior.set(r.id, { ...r, i })
    }
  }
  assert.ok(skiers && boards)
  assert.deepEqual([...exits].sort(), ['hub/draye-middle', 'hub/foret-high'])
})

test('every sector has passing riders, slow turns and friends waiting on a shoulder', () => {
  const crowd = traffic(course, 7)
  for (const sector of Object.keys(graph.catalog.sectors)) {
    const people = new Map()
    for (const edge of graph.edges.values()) {
      if (edge.sector !== sector || !edge.sign) continue
      for (let d = 0; d < edge.length; d += 250) {
        const { e, n } = edge.at(d)
        for (const r of crowd(e, n, 41)) if (graph.edges.get(r.line).sector === sector) people.set(r.id, r)
      }
    }
    const locals = [...people.values()]
    const waiting = locals.filter(r => r.waiting)
    assert.ok(waiting.length > 3, sector)
    assert.ok(waiting.some(r => r.seated))
    for (const r of waiting) {
      const here = graph.locate(r.x, r.s)
      assert.ok(here.distance > here.edge.width * 0.29, r.line)
      assert.ok(!graph.boarding(r.x, r.s))
      assert.equal(r.speed, 0)
    }
    for (const ride of ['skis', 'board']) {
      const moving = locals.filter(r => !r.waiting && r.ride === ride)
      assert.ok(moving.some(r => r.speed > 13), sector + ' fast ' + ride)
      assert.ok(moving.some(r => r.speed < 8), sector + ' slow ' + ride)
      assert.ok(moving.some(r => Math.abs(r.turn) > 0.25), sector + ' turns ' + ride)
    }
    for (const r of locals) {
      assert.equal(r.y, course.terrain.sample(r.x, r.s))
      const here = graph.locate(r.x, r.s)
      assert.ok(here && here.distance <= here.edge.width / 2 + 0.5, r.line)
    }
  }
})

test('traffic follows the ski clock through pause, long rides and distant lift exits', () => {
  const crowd = traffic(course, 4)
  const { x, s } = look('hub/approach', 70)
  const time = 4 * 3600 + 51
  const scene = crowd(x, s, time)
  assert.ok(scene.length > 4)
  crowd(...graph.nodes.get('hub/cucumelle').point, time)
  assert.deepEqual(crowd(x, s, time), scene)
  assert.deepEqual(traffic(course, 4)(x, s, time), scene)
  assert.notDeepEqual(traffic(course, 5)(x, s, time), scene)
  assert.equal(crowd(-30000, 30000, time).length, 0)
})

test('the summit opens with a mixed group within sight and room to set off', () => {
  const pos = look('hub/depart')
  for (const seed of [0, 7, 51, 13502]) {
    const crowd = traffic(course, seed)
    const group = crowd(pos.x, pos.s, 0).filter(r => ['hub/depart', 'hub/eftanis'].includes(r.line))
    assert.ok(group.some(r => r.waiting && r.distance < 30))
    assert.ok(group.some(r => r.ride === 'skis' && r.speed && r.distance < 32))
    assert.ok(group.some(r => r.ride === 'board' && r.speed && r.distance < 48))
  }
})

test('learners follow a single line behind the instructor on an easy piste', () => {
  const crowd = traffic(course, 7)
  const cls = []
  for (const edge of graph.edges.values()) {
    if (edge.sign?.[2] !== 'green') continue
    const riders = crowd(...edge.from.point, 13)
    for (const r of riders) if (r.lesson === 'instructor' && graph.edges.get(r.line).sign) {
      const group = riders.filter(p => p.id.startsWith(r.id.slice(0, -1))).sort((a, b) => b.travelled - a.travelled)
      if (group.length === 4) cls.push(group)
    }
  }
  assert.ok(cls.length)
  for (const [leader, ...pupils] of cls) {
    for (const [i, p] of pupils.entries()) {
      assert.equal(p.lesson, 'pupil')
      assert.equal(p.ride, 'skis')
      assert.ok(Math.abs((i + 1) * 9 - (leader.travelled - p.travelled)) < 0.001)
      assert.ok(Math.hypot(p.x - leader.x, p.s - leader.s) > 2)
    }
  }
})

test('a skier pulls over, waits for a friend on the shoulder and pushes off again', () => {
  const crowd = traffic(course, 21)
  const { x, s } = look('hub/approach', 66)
  let rest
  for (let t = 0; t < 180 && !rest; t++) {
    rest = crowd(x, s, t).find(r => r.waiting && r.travelled && r.line === 'hub/approach')
    if (!rest) continue
    const at = graph.locate(rest.x, rest.s)
    assert.ok(at.distance > at.edge.width * 0.32)
    assert.ok(!graph.boarding(rest.x, rest.s))
    const get = time => crowd(x, s, time).find(r => r.id === rest.id)
    const entering = get(t - 6), leaving = get(t + 6)
    assert.ok(entering.speed && leaving.speed)
    assert.ok(entering.travelled < rest.travelled && leaving.travelled > rest.travelled)
    const partner = crowd(x, s, t + 6).find(r => r.id === rest.id.slice(0, -1) + '1')
    assert.ok(partner && Math.hypot(partner.x - leaving.x, partner.s - leaving.s) < 25)
    for (let i = -59; i <= 60; i++) {
      const a = get(t + (i - 1) / 10), b = get(t + i / 10)
      assert.ok(Math.hypot(b.x - a.x, b.s - a.s) < 2)
      assert.ok(Math.cos(b.heading - a.heading) > 0.9)
    }
  }
  assert.ok(rest)
})

test('practice lifts have slow pupils on their unmarked slopes, clear of the queues', () => {
  const crowd = traffic(course, 71)
  for (const id of ['briancon/pra-long-tow', 'briancon/pitchounets-low', 'chantemerle/pre-ratier-east',
    'chantemerle/ratier-carpet', 'villeneuve/mickey-exit', 'villeneuve/aravet-2-exit', 'monetier/ecole-slope']) {
    const edge = graph.edges.get(id)
    assert.equal(edge.sign, null)
    let lessons = 0
    for (let t = 0; t < 60; t++) {
      const group = crowd(...edge.from.point, t).filter(r => r.line === id)
      for (const r of group) {
        if (r.lesson === 'pupil') lessons++
        assert.ok(r.speed <= 7, id + ' ' + r.speed)
        assert.ok(!graph.boarding(r.x, r.s), id)
      }
    }
    assert.ok(lessons > 0, id)
  }
})

test('the Aravet 2 instructor turns across the slope and stays visible before the pen', () => {
  const local = traffic(course, 71)
  const { x, s } = look('villeneuve/aravet-2-exit')
  const school = local(x, s, 0).filter(r => r.line === 'villeneuve/aravet-2-exit' && r.lesson)
  assert.ok(school.length >= 2)
  let stopped = 0
  for (const { id } of school) {
    for (let frame = 1; frame <= 85; frame++) {
      const skier = local(x, s, frame / 10).find(r => r.id === id)
      assert.ok(skier, 'lost ' + id + ' after ' + frame / 10)
      assert.ok(!graph.boarding(skier.x, skier.s))
      if (skier.waiting) {
        const at = graph.locate(skier.x, skier.s)
        assert.ok(at.distance >= at.edge.width * 0.3)
        stopped++
      }
    }
  }
  assert.ok(stopped > 20)
})

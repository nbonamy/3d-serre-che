import { network, catalog, terrain } from '../../tests/serre/data.js'

const args = process.argv.slice(2)
const full = args.includes('--full')
const sectors = args.filter(a => a !== '--full')
const ids = sectors.length ? sectors : Object.keys(catalog.sectors)
const graph = network(ids)
const issues = []
const covered = new Set([...graph.edges.values()].map(e => e.piste).filter(Boolean))
const shared = ['hub/summit', 'hub/cucumelle', 'hub/prorel', 'hub/chene-aravet', 'hub/fangeas']
function visit(start, reverse) {
  const seen = new Set(start.map(id => graph.nodes.get(id)))
  for (const n of seen) {
    for (const path of reverse ? [...n.in, ...n.arrivals] : [...n.out, ...n.lifts])
      seen.add(reverse ? path.from : path.to)
  }
  return seen
}
const seeds = sectors.length ? shared : ['hub/summit']
const accessible = visit(seeds, false)
const back = visit(seeds, true)
for (const id of ids) {
  for (const [kind, registry, done] of [
    ['pistes', catalog.pistes, covered], ['map extras', catalog.mapPistes, covered], ['lifts', catalog.lifts, graph.lifts],
  ]) {
    const names = Object.keys(registry).filter(name => name.startsWith(id + '/'))
    if (!names.length) continue
    const missing = names.filter(name => !done.has(name))
    console.log(id, names.length - missing.length + '/' + names.length, kind)
    if (missing.length && full) issues.push('Missing ' + missing.join(', '))
  }
}
for (const node of graph.nodes.values()) {
  if (!node.in.length && !node.arrivals.length && !node.out.length && !node.lifts.length && shared.includes(node.id)) continue
  if (!accessible.has(node)) issues.push(node.id + ' cannot be reached')
  if (!back.has(node)) issues.push(node.id + ' cannot return')
}
for (const lift of graph.lifts.values()) {
  if (!lift.from.in.length && !lift.from.arrivals.length) issues.push(lift.id + ' has no approach')
  if (lift.rise <= 0) issues.push(lift.id + ' is not uphill')
  if (lift.exit.drop < -5) issues.push(lift.id + ' climbs too far after unloading')
}
for (const e of graph.edges.values()) {
  if (e.drop < -8) issues.push(e.id + ' climbs ' + Math.round(-e.drop) + ' m')
  for (const [x, y] of e.points) {
    if (x < -5120 || x >= 6656 || y < -2560 || y >= 7168 || terrain.sample(x, y) < 900)
      issues.push(e.id + ' leaves the shared terrain')
  }
}
const printed = [...covered].filter(id => id in catalog.mapPistes).length
console.log(graph.nodes.size, 'nodes,', graph.edges.size, 'ski lines,', covered.size - printed, 'pistes,', printed, 'map extras,', graph.lifts.size, 'lifts')
if (issues.length) {
  console.error([...new Set(issues)].join('\n'))
  process.exitCode = 1
}

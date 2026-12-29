import '../../src/setup.js'
import { writeFileSync, readFileSync } from 'node:fs'
import { network, survey, terrain } from '../../tests/serre/data.js'
import { panorama } from '../../src/serre/projection.js'
import { treasures } from '@nbonamy/3d-snow-sim/explore/adventure/trail.js'

// The setup screen is available before the player downloads any terrain.
const graph = network()
const featured = new Map([
  ['chantemerle/serre-chevalier', 'serre'],
  ['villeneuve/foret', 'foret'],
  ['briancon/prorel-2', 'prorel'],
  ['monetier/yret', 'yret'],
  ['chantemerle/oree-du-bois', 'oree'],
])
const entries = []
const project = ([e, n]) => panorama(e, n, terrain.sample(e, n)).map(k => Math.round(k * 10000))
function entry(id, name, sector, edge, lift) {
  const resort = graph.catalog.sectors[sector]
  const altitude = Math.round(edge.from.height)
  entries.push({
    id, name, resort, altitude, departure: edge.id, piste: edge.sign?.[1],
    at: project(edge.from.point), lift: lift?.id, type: lift?.type, hike: lift?.hike,
  })
}
function add(lift) {
  const id = featured.get(lift.id) ?? lift.id.replace('/', '-')
  const name = lift.name + (lift.id.endsWith('-tapis') ? ' · Tapis' : '')
  entry(id, name, lift.id.split('/')[0], lift.exit, lift)
}
for (const id of featured.keys()) add(graph.lifts.get(id))
entry('aravet', 'Plan de l’Aravet', 'villeneuve', graph.edges.get('hub/queue'))
entry('echaillon', 'L’Échaillon · Fangeas', 'villeneuve', graph.edges.get('villeneuve/restaurant-approach'))
const others = [...graph.lifts.values()].filter(l => !featured.has(l.id))
others.sort((a, b) => a.name.localeCompare(b.name, 'fr'))
for (const lift of others) add(lift)
writeFileSync(new URL('../../src/serre/starts.json', import.meta.url), '[\n' +
  entries.map(s => '  ' + JSON.stringify(s)).join(',\n') + '\n]\n')

const classic = JSON.parse(readFileSync(new URL('../../public/tour/alphand.json', import.meta.url)))
const overview = {
  pistes: [...graph.edges.values()].filter(e => e.piste).map(e => [e.piste, e.sign[2], e.points.map(project)]),
  parks: Object.values(survey.parks).filter(p => p.points).map(p => p.points.map(project)),
  lifts: [...graph.lifts.values()].map(l => [l.id, l.points.map(project)]),
  alphand: classic.line.map(project),
}
writeFileSync(new URL('../../public/serre/overview.json', import.meta.url), JSON.stringify(overview) + '\n')

// Passport clues are available on the start map, before the elevation grid loads.
const hints = treasures(graph).all.map(({ id, edge, x, s }) => {
  const metres = Math.round(terrain.sample(x, s) / 10) * 10
  return '  ' + JSON.stringify(id) + ': ' + JSON.stringify([edge.sign[1], metres])
})
writeFileSync(new URL('../../src/serre/adventure/hints.json', import.meta.url), '{\n' + hints.join(',\n') + '\n}\n')

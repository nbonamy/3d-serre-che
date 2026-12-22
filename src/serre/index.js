import { decode } from '../tour/course.js'
import { buildNetwork } from './graph.js'
import { openCourse } from './course.js'

export const starts = {
  serre: { name: 'Serre Chevalier', resort: 'Chantemerle', altitude: 2479, departure: 'hub/depart' },
  foret: { name: 'Forêt', resort: 'Villeneuve', altitude: 2392, departure: 'hub/return' },
  oree: { name: 'Orée du Bois', resort: 'Chantemerle', altitude: 2293, departure: 'hub/draye-east' },
  aravet: { name: 'Plan de l’Aravet', resort: 'Villeneuve', altitude: 1985, departure: 'hub/queue' },
}
for (const [id, info] of Object.entries(starts)) info.id = id

async function load() {
  const asset = async name => {
    const response = await fetch('serre/' + name)
    if (!response.ok) throw Error('Missing local asset ' + name)
    return response
  }
  const json = async name => (await asset(name + '.json')).json()
  async function grid() {
    const { body } = await asset('terrain.bin')
    const raw = body.pipeThrough(new DecompressionStream('gzip'))
    return decode(new Uint8Array(await new Response(raw).arrayBuffer()))
  }
  async function sectors() {
    const catalog = await json('catalog')
    const entries = await Promise.all(Object.keys(catalog.sectors).map(async id => {
      const path = 'sectors/' + id + '/'
      const [network, scenery] = await Promise.all([json(path + 'network'), json(path + 'scenery')])
      return [id, { ...network, ...scenery }]
    }))
    return { catalog, packs: Object.fromEntries(entries) }
  }
  const [terrain, survey, hub, { catalog, packs }] = await Promise.all([
    grid(), json('survey'), json('foundation'), sectors(),
  ])
  return { terrain, network: buildNetwork(catalog, survey, terrain.sample, { hub, ...packs }) }
}

let cache
export async function explore(id) {
  cache ??= load().catch(error => {
    cache = null
    throw error
  })
  const { network, terrain } = await cache
  return openCourse(network, terrain, starts[id].departure)
}

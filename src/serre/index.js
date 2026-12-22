import { decode } from '../tour/course.js'
import { buildNetwork } from './graph.js'
import { valleyFloor } from './landscape.js'
import { settlements } from './valley.js'
import { openCourse } from './course.js'
import entries from './starts.json' with { type: 'json' }

export const starts = Object.fromEntries(entries.map(s => [s.id, s]))

async function load() {
  const asset = async name => {
    const response = await fetch('serre/' + name)
    if (!response.ok) throw Error('Missing local asset ' + name)
    return response
  }
  const json = async name => (await asset(name + '.json')).json()
  async function grid(name) {
    const { body } = await asset(name + '.bin')
    const raw = body.pipeThrough(new DecompressionStream('gzip'))
    return new Uint8Array(await new Response(raw).arrayBuffer())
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
  const [elevations, floor, survey, hub, footprints, { catalog, packs }] = await Promise.all([
    grid('terrain'), grid('valley-floor'), json('survey'), json('foundation'), json('valley'), sectors(),
  ])
  const terrain = decode(elevations)
  terrain.floor = valleyFloor(floor)
  const network = buildNetwork(catalog, survey, terrain.sample, { hub, ...packs })
  terrain.blocks = settlements(network, terrain.sample, footprints)
  return { terrain, network }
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

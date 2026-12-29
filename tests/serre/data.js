import '../../src/setup.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode } from '@nbonamy/3d-snow-sim/tour/course.js'
import { buildNetwork } from '@nbonamy/3d-snow-sim/explore/graph.js'

const asset = (path) => readFileSync(new URL('../../public/serre/' + path, import.meta.url))
const json = (path) => JSON.parse(asset(path + '.json'))
export const terrain = decode(gunzipSync(asset('terrain.bin')))
export const survey = json('survey')
export const catalog = json('catalog')
export const foundation = json('foundation')
export function sector(id) {
  return { ...json('sectors/' + id + '/network'), ...json('sectors/' + id + '/scenery') }
}
export function network(sectors = Object.keys(catalog.sectors), changes = {}) {
  const packs = { hub: foundation }
  for (const id of sectors) packs[id] = sector(id)
  return buildNetwork(catalog, survey, terrain.sample, { ...packs, ...changes })
}

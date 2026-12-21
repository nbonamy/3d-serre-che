import { buildTour, decode } from './course.js'
import { slopes } from '../courses.js'

// Freestyle kickers are specified in metres down the run, fraction of
// the piste half-width and height above the winter surface.
export const tour = {
  alphand: {
    id: 'alphand',
    name: 'Luc Alphand',
    resort: 'Serre Chevalier',
    country: 'France',
    finish: 4298,
    hint: 'Follow Pylônes down to the wide walls above Chantemerle.',
    signs: [
      [0, 'Grand Serre', 'blue'],
      [288, 'La Draye', 'red'],
      [1050, 'Pylônes', 'black'],
      [2420, 'Luc Alphand', 'black'],
    ],
    finishName: 'Chantemerle',
    nets: [
      [260, 322, -1],
      [1120, 1200, 1],
      [1885, 1945, 1],
      [3050, 3140, 1],
      [3380, 3430, -1],
    ],
    park: [
      [236, 0, 3.8],
      [445, -0.28, 4.2],
      [774, 0, 3],
      [1190, 0, 4],
      [1470, 0.12, 3.8],
      [1700, -0.16, 4.6],
      [2020, 0.18, 4.2],
      [2355, 0, 3.8],
      [2615, -0.17, 4],
      [2860, 0.24, 3.6],
      [3240, -0.14, 3.45],
      [3510, 0, 4.5],
      [3720, 0.31, 4],
      [3950, 0, 5.1],
      [4140, -0.12, 4.5],
    ],
  },
}
export const destinations = { ...slopes, ...tour }

let cached
async function read(id) {
  const response = await fetch(new URL(`./data/${id}.bin`, import.meta.url))
  if (!response.ok) throw Error('Terrain unavailable')
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
  const data = decode(new Uint8Array(await new Response(stream).arrayBuffer()))
  if (data.id !== id || data.finish !== tour[id].finish) throw Error('Unexpected mountain')
  return data
}
export async function courseFor(id, mode) {
  if (slopes[id]) return slopes[id].modes[mode]
  if (cached?.id !== id) cached = await read(id)
  return buildTour(cached, mode, tour[id])
}

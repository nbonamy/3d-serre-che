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
  caron: {
    id: 'caron',
    name: 'Cime Caron',
    resort: 'Val Thorens',
    country: 'France',
    finish: 3530,
    hint: 'Carry speed along the ridge, then drop into Combe de Caron.',
    signs: [
      [0, 'Col de l’Audzin', 'red'],
      [152, 'Cime', 'red'],
      [1230, 'Combe de Caron', 'black'],
      [2820, 'Col de l’Audzin', 'red'],
    ],
    finishName: 'Caron',
    drag: 0.00289,
    nets: [
      [195, 356, -1],
      [415, 575, -1],
      [619, 755, -1],
      [827, 924, -1],
      [1000, 1130, 1],
      [1210, 1325, 1],
      [1400, 1490, -1],
      [2910, 3030, -1],
      [3110, 3180, 1],
    ],
    crags: [
      [72, 124, 1, 4],
      [265, 388, 1, 5.4],
      [440, 811, 1, 5.6],
      [838, 929, 1, 4],
      [943, 1050, -1, 3.8, 4],
      [1080, 1210, 1, 4, 8],
      [1300, 1450, 1, 6.8, 8],
      [1420, 1730, -1, 11, 4],
      [1490, 1680, 1, 7, 9],
      [1770, 1940, -1, 9, 22],
      [2060, 2240, 1, 6.4, 8],
      [2600, 2770, -1, 7],
      [2740, 2850, 1, 8.2, 9],
      [2920, 3050, 1, 5.6],
      [3150, 3260, -1, 5, 8],
    ],
    park: [
      [119, 0, 2.4],
      [351, 0, 2.6],
      [555, 0, 2.7],
      [716, 0.08, 2.65],
      [1084, 0, 2.7],
      [1336, -0.13, 3.8],
      [1604, 0.17, 4.7],
      [1850, -0.26, 4.8],
      [2150, 0.16, 4.75],
      [2380, -0.25, 4.1],
      [2600, 0.17, 4.25],
      [2815, 0, 4.15],
      [2980, 0, 3.3],
      [3240, 0.14, 4.4],
      [3410, -0.14, 3.7],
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

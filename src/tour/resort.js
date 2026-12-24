import { relief } from '@nbonamy/3d-engine-snow/terrain.js'
import { townscape } from '../serre/valley.js'
import { scenery } from '../serre/decor.js'
import { sceneryTiles } from '../serre/tiles.js'
import { outcrops } from './rocks.js'
import { forest } from './forest.js'
import { village } from './village.js'
import { lifts } from './lifts.js'
import { markers as networkMarkers } from '../serre/scenery.js'
import { markers } from './signs.js'

export function resort(b, course, night, panel, tracks = 1, piste) {
  const shape = relief(b, course, tracks, piste)
  outcrops(b, course)
  if (course.fork) outcrops(b, course.fork.loop)
  const tiles = course.network && sceneryTiles(b, course, tracks, piste)
  const props = tiles ? tiles.builder : b
  if (!tiles) forest(b, course)
  if (course.terrain.blocks) townscape(b, course.terrain.blocks)
  else village(props, course, night)
  if (course.network) {
    scenery(props, b, course, panel, night)
    networkMarkers(props, course, panel, night)
  } else markers(b, course, panel, night)
  const move = lifts(props, course, panel, night)
  return (model) => {
    const ground = shape(model)
    const update = tiles?.setup(model)
    return (s, x, eyeE, eyeN, t, path = course) => {
      const { e, n } = path.world(x, s)
      ground(e, n)
      const tiles = update?.(e, n)
      move(model, e, n, t)
      return tiles
    }
  }
}

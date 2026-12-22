import { relief } from './terrain.js'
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
  forest(b, course)
  village(b, course, night)
  if (course.network) networkMarkers(b, course, panel, night)
  else markers(b, course, panel, night)
  const move = lifts(b, course, panel, night)
  return (model) => {
    const ground = shape(model)
    return (s, x, eyeE, eyeN, t, path = course) => {
      const { e, n } = path.world(x, s)
      ground(e, n)
      move(model, e, n, t)
    }
  }
}

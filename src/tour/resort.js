import { relief } from './terrain.js'
import { outcrops } from './rocks.js'
import { forest } from './forest.js'
import { village } from './village.js'
import { lifts } from './lifts.js'
import { landmarks } from './landmarks.js'
import { markers } from './signs.js'

export function resort(b, course, night, panel, tracks = 1) {
  const shape = relief(b, course, tracks)
  outcrops(b, course)
  forest(b, course)
  village(b, course, night)
  landmarks(b, course, panel, night)
  markers(b, course, panel, night)
  const move = lifts(b, course, panel, night)
  return (model) => {
    const ground = shape(model)
    return (s, x, eyeE, eyeN, t) => {
      const { e, n } = course.world(x, s)
      ground(e, n)
      move(model, e, n, t)
    }
  }
}

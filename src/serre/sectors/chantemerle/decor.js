import { fittings } from './alpine.js'
import { skiAssist } from './assist.js'
import * as mountain from './mountain.js'
import * as pistes from './pistes.js'
import * as ratier from './ratier.js'
import * as village from './village.js'

const models = { ...mountain, ...pistes, ...ratier, ...village, skiAssist }

export function decorate(b, site, panel, night, ground) {
  models[site.model](fittings(b, panel, night, ground), site)
}

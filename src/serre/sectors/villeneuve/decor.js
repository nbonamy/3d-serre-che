import { aravet, cabane, school, stoneHut, timing } from './aravet.js'
import { patrol, picnic, service, webcam } from './cucumelle.js'
import { bez, chapel, grange, saintRoch, touron, villeneuve } from './hamlets.js'
import { alpage, bivouac, casse, checkpoint, lacets, mea, pimai } from './mountain.js'
import { chalet, chazelay, pontillas, residence } from './snowfront.js'

const models = {
  aravet, cabane, school, stone: stoneHut, timing,
  patrol, picnic, service, webcam,
  bez, chapel, grange, 'saint-roch': saintRoch, touron, villeneuve,
  alpage, bivouac, casse, checkpoint, lacets, mea, pimai,
  chalet, chazelay, pontillas, residence,
}

export function decorate(b, site, panel, night, ground) {
  models[site.model](b, panel, night, ground, site)
}

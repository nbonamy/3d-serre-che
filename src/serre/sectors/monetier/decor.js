import { annex, booth, cabane, grouse, horsSac, lookout, mast, relay, turbine } from './mountain.js'
import { board, bourg, depot, groomer, sagnes } from './snowfront.js'
import { chapka, flocon, halte, peyra } from './terraces.js'
import { assomption, bains, bridge, chapel, maisons, pierre } from './valley.js'

const models = {
  annex, booth, cabane, grouse, horsSac, lookout, mast, relay, turbine,
  board, bourg, depot, groomer, sagnes, chapka, flocon, halte, peyra,
  assomption, bains, bridge, maisons, andre: chapel, michel: chapel, pierre,
}

export function decorate(b, site, panel, night, ground) {
  models[site.model](b, site, panel, night, ground)
}

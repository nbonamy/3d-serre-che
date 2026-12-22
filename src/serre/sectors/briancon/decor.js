import { accessRoad, approach, parking } from './access.js'
import { belvedere, booth, chairHut, pralong, retainingWall, serreBlanc, shed } from './alpine.js'
import { noreCross, notreDame, saintJean, saintPierre, sainteCatherine } from './churches.js'
import { col, rocherHut, turbine } from './col.js'
import { baseStation, midStation, topStation } from './prorel.js'
import { forecourt, guisane, hillside, octagons, residence, roadBridge } from './town.js'
import { vauban } from './vauban.js'

const models = {
  'col-du-prorel': col, 'rocher-hut': rocherHut, 'wind-turbine': turbine,
  'serre-blanc': serreBlanc, belvedere, booth, 'chair-hut': chairHut, enrochement: retainingWall,
  'prorel-top': topStation, 'prorel-mid': midStation, 'prorel-base': baseStation,
  'nore-cross': noreCross, 'notre-dame': notreDame, 'saint-pierre': saintPierre, 'saint-jean': saintJean,
  'sainte-catherine': sainteCatherine,
  'prorel-access': approach, 'access-road': accessRoad, 'road-bridge': roadBridge,
  parking, pralong, shed, hillside, forecourt, guisane, residence, octagons, vauban,
}

export function decorate(b, site, panel, night, ground) {
  models[site.model](b, site, panel, night, ground)
}

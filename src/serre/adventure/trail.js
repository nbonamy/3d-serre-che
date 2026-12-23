// One star per edge. Its ID stays the same when the line or offset is refined.
// Metres from the junction, then metres to skier's right. Blue stars need air.
const trails = {
  briancon: [
    ['pelvoux', 64, 0], ['chauvet', 196, -6], ['chemin-high', 420, 10],
    ['bergers', 232, -3], ['chemin-traverse', 920, 3], ['chemin-low', 530, -5],
    ['club', 165, -8], ['yeti-low', 376, 1, true], ['dame-des-neiges', 320, -8],
    ['remparts-middle', 420, 12], ['vauban-low', 452, -4], ['crocus-low', 307, 10],
    ['gargouille-low', 222, -13], ['vauban-touron', 193, -7], ['chemin-pelat', 314, -5],
    ['vauban-middle', 144, 5], ['gargouille-michel', 240, -1, true],
    ['gargouille-upper', 208, -10], ['ronde-high', 98, 8], ['remparts-low', 129, -10],
    ['ronde-pelat', 233, 3], ['couloirs-high', 195, -9], ['croix-michel', 146, 4],
    ['condamine', 166, -8], ['couloirs-low', 62, 2],
  ],
  chantemerle: [
    ['hub/eftanis', 42, -2], ['hub/draye-high', 74, 9], ['briance-low', 597, 5],
    ['celvan', 1037, -4], ['chene', 216, 6], ['grand-alpe', 86, 8],
    ['grand-serre', 170, -2], ['hub/lievre-high', 305, 8], ['trois-croix', 590, -4],
    ['combes', 323, -12], ['eftanis-east', 244, -6], ['hub/melezes', 150, 6],
    ['myrtilles-low', 241, -9], ['vallons-summit', 244, 4], ['aiguillette', 492, 0, true],
    ['bois-des-coqs', 358, -15], ['hub/draye-finish', 458, 12], ['eduits', 244, -5],
    ['petit-alpe', 175, 0, true], ['saludes', 510, -8], ['arthur-bauchet', 191, -6],
    ['luc-alphand-forest', 212, 9], ['mur-chevalier', 202, -4], ['hub/pylones-low', 281, 11],
    ['briance-high', 462, -5],
  ],
  villeneuve: [
    ['cucumelle-high', 52, 8], ['hub/foret-high', 103, 1], ['genepi', 237, -4],
    ['barres-middle', 323, 12], ['chameant-low', 356, -9], ['glaize', 360, 0, true],
    ['la-verte-high', 183, 14], ['route-aravet-low', 2897, -5], ['route-frejus-woods', 911, 5],
    ['alpage', 191, 6], ['cabane-middle', 121, -5], ['fangeas-finish', 211, 7],
    ['goulet', 411, -8], ['lacets-low', 255, 7], ['marteau-woods', 655, 3],
    ['pre-de-jeanne-low', 285, -11], ['sellettes-high', 153, 0, true],
    ['traverse-high', 385, -6], ['bez-woods', 255, 7], ['clot-gauthier-east', 317, -7],
    ['echaillon-low', 292, -11], ['rocher-high', 463, 9], ['casse-du-boeuf-high', 844, 11],
    ['isolee', 991, -8], ['super-draye', 185, 7],
  ],
  monetier: [
    ['yret-high', 78, -13], ['combe-rateau-middle', 215, 8], ['eychauda-high', 152, -6],
    ['pas-high', 283, 0, true], ['rochamout-low', 345, -6], ['espagnols-middle', 515, 5],
    ['tetras-low', 278, -7], ['aya-high', 169, 12], ['bretelle-corvaria', 346, -6],
    ['chaume-low', 190, 9], ['clot-low', 482, -7], ['corvaria-middle', 262, 1, true],
    ['jardin-middle', 138, -7], ['cibouit-middle', 373, 12], ['col-du-vent', 396, 5],
    ['noire-cibouit', 373, -8], ['tabuc', 1995, 6], ['eychauda-col', 236, 5],
    ['clot-middle', 284, -11], ['pas-low', 432, 6], ['stade-high', 338, -8],
    ['yret-middle', 241, -11], ['cibouit-high', 173, 9], ['rochamout-home', 196, -11],
    ['corvaria-high', 203, 7],
  ],
}

export const places = [
  { sector: 'briancon', name: 'Briançon', spot: 'Last Post', point: ['bergers', 655, -21.5],
    clue: 'A red letterbox waits on the left near the end of Bergers.' },
  { sector: 'chantemerle', name: 'Chantemerle', spot: 'Snow Council', point: ['grand-alpe', 230, 24],
    clue: 'Halfway down Grand Alpe, look right for a gathering of top hats.' },
  { sector: 'villeneuve', name: 'Villeneuve', spot: 'Crystal Gate', point: ['cucumelle-high', 455, -29.5],
    clue: 'Below the col on Cucumelle, blue ice rises beyond the left poles.' },
  { sector: 'monetier', name: 'Monêtier', spot: 'Polar Express', point: ['eychauda-high', 370, -23],
    clue: 'Above Bachas, look left on Eychauda for a sleigh parked in the snow.' },
]

export const stars = places.flatMap(({ sector }) => trails[sector].map(point => ({
  sector, point, id: point[0].includes('/') ? point[0] : sector + '/' + point[0],
})))

const cache = new WeakMap()
const cell = (x, s) => Math.floor(x / 100) * 65536 + Math.floor(s / 100)
const empty = []
export function treasures(network) {
  if (cache.has(network)) return cache.get(network)
  const bins = new Map(), all = []
  function add(sector, id, [, metre, offset, jump = false], secret) {
    const edge = network.edges.get(id)
    if (!edge) return // Isolated sectors in the validation harness
    const { e, n, bearing } = edge.at(metre)
    const x = e + offset * Math.cos(bearing), s = n - offset * Math.sin(bearing)
    const p = { x, s, bearing, sector, id: secret ? sector : id, edge, metre, offset, jump, secret }
    all.push(p)
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const key = cell(x + i * 100, s + j * 100)
      if (!bins.has(key)) bins.set(key, [])
      bins.get(key).push(p)
    }
  }
  for (const { sector, id, point } of stars) add(sector, id, point)
  for (const place of places) add(place.sector, place.sector + '/' + place.point[0], place.point, place)
  const trail = { all, near: (x, s) => bins.get(cell(x, s)) ?? empty }
  cache.set(network, trail)
  return trail
}

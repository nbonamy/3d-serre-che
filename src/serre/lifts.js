const fixed = new Set(['Rocher Blanc', 'Croix la Nore', 'Aiguillette', 'Cucumelle', 'Yret', 'Cibouït', 'Lauzières', 'Aya'])
const cabins = { Ratier: 'red', Aravet: 'egg', Pontillas: 'graphite' }
const four = new Set(['Bachas', 'Casse du Bœuf', 'Orée du Bois'])

export const installations = {
  fixed: Object.fromEntries([...fixed].map(name => [name, name === 'Yret' ? 3 : 4])),
  detachable: Object.fromEntries([...four].map(name => [name, 4])),
  cabins: { ...cabins, 'Prorel 1': 'white', 'Prorel 2': 'white' },
  custom: ['briancon/prorel-1', 'briancon/prorel-2'],
}

export const liftHints = {
  'hub/depart': 'villeneuve/foret', 'hub/queue': 'villeneuve/foret', 'hub/return': 'chantemerle/serre-chevalier',
}

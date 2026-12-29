export const photoTargets = {
  // Start at the split, while she's still sliding. The seated finish counts too.
  'clot-gauthier': { encounter: 'villeneuve/clot-gauthier-east', from: 0 },
  // The kneeling helper covers the jacket from Grand Serre. Aim at the skier's shins.
  'grand-alpe': { at: [799.61, 212.34], height: 0.32 },
}

export const badges = {
  postcards: { name: 'Four postcards' },
  'double-take': {
    name: 'Double take',
    clue: 'Photograph the fallen skiers at Clot Gauthier and Grand Alpe from within 35 m.',
    icon: 'prints',
    items: [
      {
        set: 'photoTargets', id: 'clot-gauthier', name: 'Clot Gauthier · Villeneuve',
        detail: 'Keep right on the red run. Follow the skier in navy at about 70 km/h. She falls near 2,175 m.',
      },
      {
        set: 'photoTargets', id: 'grand-alpe', name: 'Grand Alpe · Chantemerle',
        detail: 'Look for crossed skis in the dip between Grand Serre and Grand Alpe at 2,213 m.',
      },
    ],
  },
  lunch: { clue: 'Order lunch at L’Échaillon in Villeneuve.' },
  aravet: { name: 'Aravet ace' },
  sprint: { clue: 'Board Forêt, then catch the Serre Chevalier cable car within 4 minutes. No shortcuts.' },
  corneilles: {
    clue: 'Hike up La Cucumelle and ride down to Rochamout. You can rejoin the tracks.',
    approach: 'Start at Cucumelle or Vallons. Select Hike or press E by the chair exit.',
  },
  hideouts: { clue: 'Find the four hidden places.' },
  air: { clue: 'Jump through all eight blue stars.' },
}

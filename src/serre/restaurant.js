const dishes = [
  'Tartiflette', 'Tartare de bœuf', 'Pièce du boucher au poivre',
  'Linguines aux morilles', 'Salade de l’Échaillon', 'Tarte aux myrtilles',
]

export const restaurant = {
  id: 'villeneuve/restaurant', name: 'L’Échaillon', type: 'restaurant',
  exit: 'villeneuve/restaurant-return', approaches: ['villeneuve/restaurant-fork', 'villeneuve/restaurant-approach'],
  at: [-420, 1200], front: 209, clearance: 27, model: 'echaillon', owner: 'resort',
  dishes, links: [
    ['Full menu', 'https://lechaillon2200.com/index.php/menu/'],
    ['Apéro photo', 'https://menu02.restaurantguru.com/m8/menu-LEchaillon.jpg'],
  ],
}

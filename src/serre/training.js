// Metres downhill and signed offset to the turning pole. On Aravet the
// openings alternate entirely across the fall line, with two longer turns
// through the bends and a straighter exit into the runout.
const aravet = [
  [31,-2.5], [56,2.9], [80,-3.3], [109,3.7], [135,-3.2], [158,2.6],
  [182,-3.1], [209,3.9], [236,-3.4], [262,3.1], [285,-2.6], [310,2.8],
]
export const stadium = {
  id: 'aravet', name: 'Stade Aravet', edge: 'villeneuve/stade-aravet',
  poles: ['chantemerle/michel-canac'], gates: aravet,
}

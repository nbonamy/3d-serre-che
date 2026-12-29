// The endpoints come from the summit and the piste network. The intervening
// line is fitted to the snow grid for play and stays outside the piste graph.
const bowl = [
  [-3223, 3082], [-3191, 3169], [-3133, 3241], [-3051, 3324], [-2956, 3397],
  [-2871, 3490], [-2893, 3563], [-2953, 3686], [-2950, 3793], [-2899, 3900],
  [-2904, 4010], [-2889, 4130], [-2882, 4195], [-2932, 4302], [-2985, 4406],
  [-3008, 4482], [-2996, 4565], [-2988, 4640], [-2960, 4714], [-2907, 4814],
  [-2886, 4909], [-2881, 4986], [-2878, 5058], [-2878, 5125], [-2883, 5208],
  [-2891, 5281], [-2888, 5397],
]

// Metres east and north of the pass. Each chair has its own approach to
// the same narrow crest, to the west of the patrol hut.
const west = [[-17, -32], [-10, -30], [-7.3, -26], [-6.1, -22], [-7.1, -17.5], [-9.7, -13.2], [-10, -6], [-10, 7]]
const east = [[25, 2], [20, -6.5], [16, -9.5], [13.5, -10], [10, -7.5], [5.1, -1.1], [3, 3], [-2, 8], [-8, 13]]
const crest = [
  [-10, 20], [-11, 42], [-14, 78], [-18, 110], [-14, 151], [-6, 201], [-3, 245],
  [-7, 285], [-16, 330], [-27, 375], [-43, 434], [-56, 493], [-70, 542],
  [-83, 582], [-90, 603], [-93, 622],
]

export const hike = {
  id: 'monetier/corneilles', name: 'Vallon des Corneilles', summit: 'La Cucumelle', pass: 'hub/cucumelle',
  returnEdge: 'monetier/rochamout-low', home: 'monetier/bachas', finish: 'monetier/rochamout', destination: 'Rochamout',
  bowl, approaches: [west, east], crest, top: [[-4.5, -4], [-4, 4], [-3, 7], [-0.8, 11]],
  exitBearing: 0, forest: 1800, clearing: 990, badge: 'corneilles',
}

// One per piste. The Passport keeps the piste ID if the bank moves.
// at is metres along the edge, side faces downhill and altitude is a clue
// rounded to 10 m so the Passport can open before the terrain loads.
export const sideHits = {
  'briancon/bergers': { edge: 'briancon/bergers', at: 199, side: 'right', altitude: 2380 },
  'briancon/couloirs': { edge: 'briancon/couloirs-high', at: 135, side: 'left', altitude: 2300 },
  'briancon/chemin-de-ronde': { edge: 'briancon/ronde-pelat', at: 295, side: 'left', altitude: 2020 },
  'briancon/yeti': { edge: 'briancon/yeti-low', at: 231, side: 'right', altitude: 1980 },
  'chantemerle/draye': { edge: 'hub/draye-east', at: 105, side: 'left', altitude: 2280 },
  'chantemerle/aiguillette': { edge: 'chantemerle/aiguillette', at: 135, side: 'right', altitude: 2180 },
  'chantemerle/myrtilles': { edge: 'chantemerle/myrtilles-pass', at: 103, side: 'left', altitude: 2390 },
  'chantemerle/grand-alpe': { edge: 'chantemerle/grand-alpe', at: 103, side: 'right', altitude: 2240 },
  'villeneuve/cucumelle': { edge: 'villeneuve/cucumelle-high', at: 327, side: 'right', altitude: 2420 },
  'villeneuve/chameant': { edge: 'villeneuve/chameant-low', at: 167, side: 'left', altitude: 2350 },
  'villeneuve/foret': { edge: 'hub/foret-middle', at: 103, side: 'right', altitude: 2240 },
  'villeneuve/sellettes': { edge: 'villeneuve/sellettes-low', at: 167, side: 'left', altitude: 2330 },
  'monetier/rouge-yret': { edge: 'monetier/yret-middle', at: 103, side: 'right', altitude: 2550 },
  'monetier/eychauda': { edge: 'monetier/eychauda-high', at: 551, side: 'left', altitude: 2360 },
  'monetier/clot-gaillard': { edge: 'monetier/clot-low', at: 263, side: 'right', altitude: 1720 },
  'monetier/pas-de-lane': { edge: 'monetier/pas-high', at: 135, side: 'left', altitude: 2430 },
}

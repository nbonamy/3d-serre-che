const continuation = {
  'briancon/pitchounets-exit': 'briancon/pitchounets-low',
  'villeneuve/aravet-1-exit': 'villeneuve/aravet-school-return',
  'monetier/pre-chabert': 'monetier/pre-chabert-west',
  'monetier/chanteloube': 'monetier/chanteloube-slope',
  'monetier/ecole': 'monetier/ecole-slope',
  'monetier/charmettes': 'monetier/charmettes-lap',
}

export const traffic = {
  continuation,
  routes: ['foret-high', 'draye-middle'].map(branch =>
    ['depart', 'eftanis', 'draye-high', 'merge', 'approach', branch].map(id => 'hub/' + id)),
  pullOff: 'hub/approach', summit: 'hub/depart', quiet: ['cucumelle', 'yret'],
}

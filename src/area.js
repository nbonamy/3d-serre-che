import starts from './serre/starts.json' with { type: 'json' }
import peaks from './serre/peaks.json' with { type: 'json' }
import hints from './serre/adventure/hints.json' with { type: 'json' }
import { places, trails } from './serre/adventure/trail.js'
import { badges, photoTargets } from './serre/adventure/badges.js'
import { hike } from './serre/corneilles.js'
import { restaurant } from './serre/restaurant.js'
import { installations, liftHints } from './serre/lifts.js'
import { villages, prominent } from './serre/map.js'
import { panorama } from './serre/projection.js'
import { sideHits } from './serre/side-hits.js'
import { stadium } from './serre/training.js'
import { traffic } from './serre/traffic.js'
import { tour } from './tour/runs.js'

export default {
  id: 'serre-che', name: 'Serre Chevalier', country: 'France', data: 'serre',
  welcome: 'From Briançon to Le Monêtier, 82 pistes are yours to explore. Pick a starting point on the map and enjoy the ride!',
  firstBadge: 'Follow Eftanis from the Serre Chevalier cable car and ski through the first star.',
  sectors: { briancon: 'Briançon', chantemerle: 'Chantemerle', villeneuve: 'Villeneuve', monetier: 'Monêtier' },
  counts: { pistes: 82, blacks: 13, lifts: 58 },
  defaultStart: 'serre', starts, links: { corneilles: 'monetier-cucumelle' }, tour,
  project: panorama, texture: new URL('./tour/data/serre.webp', import.meta.url).href,
  prominent, villages, peaks, installations, liftHints, traffic,
  restaurant, hike, sideHits, stadium,
  places, trails, hints, badges, photoTargets,
  sprint: {
    first: { id: 'villeneuve/foret', name: 'Forêt', detail: 'Board in Villeneuve to start the clock.' },
    last: { id: 'chantemerle/serre-chevalier', name: 'Serre Chevalier', detail: 'Board the cable car at Serre Ratier.' },
    seconds: 240, destination: 'Serre Ratier',
  },
  sectorByEdge: { 'hub/queue': 'villeneuve' }, hubSector: 'chantemerle',
  retiredRides: ['sled'],
}

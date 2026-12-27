import { SplineCurve, Vector2 } from 'three'
import { track } from '@nbonamy/3d-engine-snow/spray.js'

// Metres down the bank and back towards the piste, relative to the crest.
// Two previous skiers followed slightly different arcs past the poles.
const cuts = [
  [[-49, 8], [-32, 1], [-19, -4], [-12, -5.8], [-6, -4.5], [-1.4, -1]],
  [[-46, 10], [-31, 2.5], [-18, -3], [-11, -4.7], [-5, -4], [0.6, -1]],
]

function trail(bump, points) {
  const { e, n, bearing, side } = bump
  const de = Math.sin(bearing), dn = Math.cos(bearing)
  const path = new SplineCurve(points.map(([a, d]) => new Vector2(a, d)))
  const samples = path.getPoints(36)
  const takeoff = samples.length - 1
  const lip = samples[takeoff]
  for (let i = 0; i <= 10; i++) samples.push(new Vector2(lip.x + 6 + i, 5 + i * 0.9))
  return samples.map(({ x, y }, i) => {
    const angle = i <= takeoff ? path.getTangent(i / takeoff).angle() : Math.atan(0.9)
    const heading = bearing + side * angle
    return {
      x: e + de * x + side * dn * y, s: n + dn * x - side * de * y,
      heading, board: heading, air: i === takeoff, travelled: i + 1,
    }
  })
}

// Reserve the first strips in this scenery tile for the shared ski track
// renderer. Bake them once as the tile loads, with a gap through the jump.
export function bumpTracks(builder, bumps, course, piste, tracks = []) {
  const lines = bumps.flatMap(bump => cuts.map(points => trail(bump, points))).concat(tracks)
  const strokes = lines.map((_, i) => track(builder, i, piste))
  return model => {
    const skier = { course, ride: 'skis', time: 1, leg: 0, lean: 0, slip: 0, pressure: 1 }
    lines.forEach((line, i) => {
      for (const point of line) strokes[i]({ model }, Object.assign(skier, point), 0.25)
    })
  }
}

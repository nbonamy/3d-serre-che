import test from 'node:test'
import assert from 'node:assert/strict'
import { createModelBuilder } from '@nbonamy/3d'
import { centre, courses, start, width } from '../src/run.js'
import { mountain } from '../src/mountain.js'
import { powder } from '../src/spray.js'

test('the frozen cascade stays outside the rideable line and joins across terrain chunks', () => {
  const builder = createModelBuilder(64, { seed: 67 })
  const course = courses.freestyle // no obstacles within the run
  mountain(builder, 0, course)
  const { position, pigment } = builder.finish().geometry.attributes
  const seams = new Map([560, 580, 600, 620, 640].map((s) => [s, new Map()]))
  for (let i = 0; i < position.count; i++) {
    if (pigment.getW(i) !== 27) continue
    const x = position.getX(i)
    const y = position.getY(i)
    const s = -position.getZ(i)
    assert.ok(x > centre(s) + width(s), `ice inside run at ${s} m`)
    const seam = seams.get(s)
    if (!seam) continue
    const point = [x, y].join()
    seam.set(point, (seam.get(point) ?? 0) + 1)
  }
  for (const [s, seam] of seams) {
    // Shared vertices occur twice. The narrow icicles can add isolated points.
    const joined = [...seam.values()].filter((count) => count === 2)
    assert.ok(joined.length >= seam.size * 0.9 && joined.length > 0, `open seam at ${s} m`)
  }
})

test('snow curls away from a loaded edge, disperses and clears on restart', () => {
  let seed = 127
  const spray = powder(() => (seed = (seed * 16807) % 2147483647) / 2147483647)
  let particles
  const scene = { setSprites: (sprites) => (particles = sprites.filter((p) => p.life)) }
  const r = { ...start('freeride'), pressure: 1, lean: 1, slip: 3 }
  for (let i = 1; i <= 30; i++) {
    r.time = i / 60
    r.s = r.speed * r.time
    spray(scene, r, r.time, 1 / 60, false)
  }
  const curl = particles.filter((p) => p.curl)
  const mist = particles.filter((p) => p.textured && !p.curl)
  const mean = (parts, key) => parts.reduce((sum, p) => sum + p[key], 0) / parts.length
  assert.ok(mean(curl, 'vx') < 0 && mean(mist, 'vx') < 0)
  assert.ok(mean(curl, 'life') < mean(mist, 'life'))
  assert.ok(mean(curl, 'size') < mean(mist, 'size'))
  spray(scene, start('freeride'), 0, 0, false)
  assert.equal(particles.length, 0)
})

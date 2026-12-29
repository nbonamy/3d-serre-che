import '../../src/setup.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { terrain, network } from './data.js'
import { openCourse } from '@nbonamy/3d-snow-sim/explore/course.js'
import { selfie, caption } from '@nbonamy/3d-snow-sim/explore/adventure/lens.js'
import { passport } from '@nbonamy/3d-snow-sim/explore/adventure/passport.js'
import { start } from '@nbonamy/3d-snow-sim/run.js'

const g = network(), course = openCourse(g, terrain, 'hub/depart')
test('the selfie camera can orbit every lift exit without going through snow', () => {
  const camera = new PerspectiveCamera(46, 1.5, 0.2, 10000)
  for (const ride of ['skis','board']) {
    const r = start('explore', course, ride)
    for (const lift of g.lifts.values()) {
      course.place(r, lift.exit)
      for (const delta of [0,Math.PI/2,Math.PI]) {
        selfie(camera, r, r.heading+Math.PI+delta, -0.15, 46)
        camera.updateMatrixWorld()
        const {x,y,z} = camera.position
        assert(y > terrain.sample(x,-z) + 0.28)
        const point = new Vector3(r.x, r.y + 0.9, -r.s).project(camera)
        assert(Math.abs(point.x) < 0.1 && Math.abs(point.y) < 0.18)
        for (const h of [0,1.9]) {
          const body = new Vector3(r.x,r.y+h,-r.s).project(camera)
          assert(Math.abs(body.z) <= 1 && Math.abs(body.y) <= 0.94, lift.name)
        }
      }
    }
  }
})

test('photo captions use actual piste names, including when a lift has the same name', () => {
  const r = start('explore', course, 'skis'), book = passport()
  for (const [id, label, sector] of [['hub/depart','Eftanis','Chantemerle'], ['hub/foret-high','Forêt','Villeneuve'],
    ['monetier/yret-high','Rouge Yret','Monêtier'],['briancon/prorel','Pelvoux','Briançon']]) {
    course.place(r, g.edges.get(id))
    book.track(r)
    const shot = caption(book, r)
    assert.equal(shot.piste, label)
    assert.equal(shot.area, sector)
    assert.equal(shot.altitude, Math.round(r.y))
    book.shoot(shot.sector, true, id === 'hub/foret-high')
  }
  assert(book.earned('postcards') && book.earned('portrait') && book.earned('snap'))
  assert(!book.earned('friends'))
})

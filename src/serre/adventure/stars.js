import { BufferGeometry, Float32BufferAttribute, Matrix4 } from 'three'
import { treasures } from './trail.js'

const buried = new Matrix4().makeTranslation(0, -400, 0)
const gold = [[0.56, 0.091, 0.007, 8], [2.4, 0.62, 0.004, 29], [2.25, 1.41, 0.018, 29]]
const blue = [[0.005, 0.036, 0.42, 8], [0.03, 0.4, 2.4, 29], [0.02, 1.32, 2.17, 29]]

// A folded metal star with an enamel edge. The contrasting rim keeps the
// silhouette legible against bright snow without a separate glow pass.
function jewel(b, palette) {
  function fan(radius, z, depth, parity, colour) {
    const points = []
    function point(i) {
      const r = i % 2 ? radius * 0.49 : radius
      const a = i * Math.PI / 5
      points.push(Math.sin(a) * r, Math.cos(a) * r, z)
    }
    for (let i = parity; i < 10; i += 2) {
      points.push(0, 0, depth)
      point(i+1)
      point(i)
    }
    const mesh = new BufferGeometry()
    mesh.setAttribute('position', new Float32BufferAttribute(points, 3))
    mesh.computeVertexNormals()
    b.emit(mesh, colour)
  }
  for (const i of [0, 1]) {
    fan(1, 0, 0.04, i, palette[0])
    fan(0.82, 0.066, 0.32, i, palette[i+1])
  }
  for (const [x, y, size] of [[-0.77,0.64,0.13],[0.92,-0.38,0.092]]) {
    for (const k of [1,-1]) b.cyl(x, y + k*size/2, 0.08, size*0.52, size, palette[2], 0, [0,0,k<0 ? Math.PI : 0], 4)
  }
}

export function starField(b, course, found) {
  const trail = treasures(course.network), matrix = new Matrix4()
  const pool = Array.from({ length: 6 }, (_, index) => {
    const slot = { jump: index >= 4, visible: true }
    b.movable(slot, () => jewel(b, slot.jump ? blue : gold))
    return slot
  })
  return (model, r, t) => {
    let count = 0, jumps = 0
    for (const p of trail.near(r.x, r.s)) {
      if (p.secret || found.has(p.id)) continue
      const dx = r.x - p.x, dz = p.s - r.s
      if (dx*dx + dz*dz > 95*95) continue
      const slot = pool[p.jump ? 4 + jumps++ : count++]
      const h = course.ground(p.x, p.s) + (p.jump ? 2.56 : 1.47) + 0.13 * Math.sin(t*2.7)
      matrix.makeRotationY(Math.atan2(dx, dz) + Math.sin(t*2.1)*0.46)
      matrix.setPosition(p.x, h, -p.s)
      model.updateTransform(slot, matrix)
      slot.visible = true
    }
    for (let i = 0; i < pool.length; i++) {
      const slot = pool[i]
      if (!slot.visible || (slot.jump ? i < 4+jumps : i < count)) continue
      model.updateTransform(slot, buried)
      slot.visible = false
    }
  }
}

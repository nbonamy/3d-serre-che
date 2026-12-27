import { BufferAttribute, BufferGeometry, DynamicDrawUsage } from 'three'
import { createModelBuilder } from '@nbonamy/3d'
import { terrainEnd } from '@nbonamy/3d-engine-snow/terrain.js'
import { forest, patches, clearings } from '../tour/forest.js'
import { hideout } from './adventure/hideouts.js'
import { treasures } from './adventure/trail.js'
import { powderTracks, glade } from './corneilles.js'
import { bootPrints } from './hikers.js'
import { bumpTracks } from './bump-tracks.js'

// Keep the nearby trees, piste furniture and buildings in a fixed region of
// the shared terrain mesh. Rolling into another sector changes no physics,
// renderer, or terrain object. The rider and moving carriers follow this region.
const span = 192
const maxVertices = 220000
const maxIndices = 510000
const attributes = { position: 3, normal: 3, uv: 2, pigment: 4 }
const index = (i, j) => i * 65536 + j

export function sceneryTiles(b, course, tracks, piste) {
  const regions = new Map()
  function region(e, n) {
    const i = Math.floor(e / span), j = Math.floor(n / span)
    const key = index(i, j)
    if (!regions.has(key)) regions.set(key, { key, props: [], trees: [] })
    return regions.get(key)
  }
  const hike = course.network.hike
  if (hike) {
    powderTracks(hike, region)
    for (const p of course.footpath.prints) {
      const tile = region(p.x, p.s)
      tile.steps ??= []
      tile.steps.push(p)
    }
  }
  const open = hike && glade(hike)
  const usual = clearings(course)
  const trail = treasures(course.network)
  function clear(e, n) {
    if (usual(e, n) || open?.(e, n)) return true
    for (const p of trail.near(e, n)) {
      if (p.secret && (e-p.x)**2 + (n-p.s)**2 < 13**2) return true
    }
    return false
  }
  for (const patch of patches(course)) region(patch.x, patch.y).trees.push(patch)
  for (const bump of course.bumps) {
    const tile = region(bump.e, bump.n)
    tile.bumps ??= []
    tile.bumps.push(bump)
  }

  const reserve = new BufferGeometry()
  for (const [name, size] of Object.entries(attributes)) {
    if (name !== 'pigment') reserve.setAttribute(name, new BufferAttribute(new Float32Array(maxVertices * size), size))
  }
  reserve.setIndex(new BufferAttribute(new Uint32Array(maxIndices), 1))
  b.emit(reserve, [1, 1, 1, 8])

  // Only top-level groups and spans are in world space. Nested groups
  // are local coordinates, and movable parts stay on the original builder.
  let local
  function withBuilder(builder, draw) {
    local = builder
    try {
      draw()
    } finally {
      local = null
    }
  }
  const builder = {
    random: () => (local ?? b).random(),
    group(x, y, z, yaw, draw) {
      if (local) return local.group(x, y, z, yaw, draw)
      region(x, -z).props.push(() => local.group(x, y, z, yaw, draw))
    },
    rod(a, end, ...args) {
      if (local) return local.rod(a, end, ...args)
      region(a[0], -a[2]).props.push(() => local.rod(a, end, ...args))
    },
    movable(item, draw) {
      b.movable(item, () => withBuilder(b, draw))
    },
    box: (...args) => local.box(...args),
    cyl: (...args) => local.cyl(...args),
    emit: (...args) => local.emit(...args),
  }

  for (const p of trail.all) if (p.secret) {
    region(p.x, p.s).props.push(() => hideout(local, p, course.ground))
  }

  function build(tile) {
    const chunk = createModelBuilder(1, { seed: tile.key ^ 10942 })
    const traces = (tile.bumps || tile.cuts) && bumpTracks(chunk, tile.bumps ?? [], course, piste, tile.cuts)
    const trees = forest(chunk, course, tile.trees, clear)
    if (!trees && !tile.props.length && !traces && !tile.steps) return null
    if (tile.steps) bootPrints(chunk, tile.steps, course.ground)
    withBuilder(chunk, () => {
      for (const draw of tile.props) draw()
    })
    const model = chunk.finish()
    traces?.(model)
    return model.geometry
  }

  const { vertex, first } = terrainEnd(tracks, course.terrain)
  function setup(model) {
    const { attributes: target, index: indices } = model.geometry
    let visible = new Map(), col, row, lastCount = 0
    for (const name of Object.keys(attributes)) target[name].setUsage(DynamicDrawUsage)
    return (e, n) => {
      const i = Math.floor(e / span), j = Math.floor(n / span)
      if (col === i && row === j) return visible
      col = i
      row = j
      const next = new Map()
      let v = 0, k = 0
      for (const [dx, dy] of neighbourhood) {
        const key = index(i + dx, j + dy)
        const tile = regions.get(key)
        if (!tile) continue
        const part = visible.has(key) ? visible.get(key) : build(tile)
        if (!part) {
          next.set(key, null)
          continue
        }
        const count = part.attributes.position.count, size = part.index.count
        if (v + count > maxVertices || k + size > maxIndices) break
        next.set(key, part)
        for (const [name, stride] of Object.entries(attributes)) {
          target[name].array.set(part.attributes[name].array, (vertex + v) * stride)
        }
        for (let m = 0; m < size; m++) indices.array[first + k++] = vertex + v + part.index.array[m]
        v += count
      }
      visible = next
      for (const [name, stride] of Object.entries(attributes)) {
        if (!v) break
        target[name].addUpdateRange(vertex * stride, v * stride)
        target[name].needsUpdate = true
      }
      if (k < lastCount) indices.array.fill(vertex, first + k, first + lastCount)
      if (k || lastCount) {
        indices.addUpdateRange(first, Math.max(k, lastCount))
        indices.needsUpdate = true
      }
      lastCount = k
      return visible
    }
  }
  return { builder, setup }
}

// Nearest tiles get first choice of space in dense village centres.
const neighbourhood = []
for (let i = -4; i <= 4; i++)
  for (let j = -4; j <= 4; j++)
    if (i * i + j * j <= 17) neighbourhood.push([i, j])
neighbourhood.sort(([a, b], [c, d]) => a * a + b * b - c * c - d * d)

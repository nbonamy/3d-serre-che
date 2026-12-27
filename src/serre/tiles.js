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
const radius = 4
const lookahead = 60 // frames
const batch = 16 // top-level groups
const propBudget = 1 // ms
const maxVertices = 220000
const maxIndices = 510000
const attributes = { position: 3, normal: 3, uv: 2, pigment: 4 }
const index = (i, j) => i * 65536 + j
const ahead = (i, x, dx) => i + Math.sign(Math.floor((x + dx * lookahead) / span) - i)

export function sceneryTiles(b, course, tracks, piste) {
  const regions = new Map()
  function region(e, n) {
    const i = Math.floor(e / span), j = Math.floor(n / span)
    const key = index(i, j)
    if (!regions.has(key)) regions.set(key, { key, i, j, props: [], trees: [] })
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

  function* build(tile) {
    const chunk = createModelBuilder(1, { seed: tile.key ^ 10942 })
    const traces = (tile.bumps || tile.cuts) && bumpTracks(chunk, tile.bumps ?? [], course, piste, tile.cuts)
    const trees = forest(chunk, course, tile.trees, clear)
    if (!trees && !tile.props.length && !traces && !tile.steps) return null
    if (tile.steps) bootPrints(chunk, tile.steps, course.ground)
    // Keep a model's nested groups together. One large chalet can cost
    // more than a batch of piste poles, so yield after either limit.
    if (tile.props.length && (trees || traces)) yield
    let until = performance.now() + propBudget
    for (let i = 0; i < tile.props.length; i++) {
      withBuilder(chunk, tile.props[i])
      if ((i + 1) % batch === 0 || performance.now() >= until) {
        yield
        until = performance.now() + propBudget
      }
    }
    const model = chunk.finish()
    return { geometry: model.geometry, bake: traces && (() => traces(model)) }
  }

  const { vertex, first } = terrainEnd(tracks, course.terrain)
  function setup(model) {
    const { attributes: target, index: indices } = model.geometry
    let visible = new Map(), col, row, lastCount = 0
    for (const name of Object.keys(attributes)) target[name].setUsage(DynamicDrawUsage)

    // A speculative request advances one batch. If a lift, teleport or
    // sudden turn beats the prediction, finish the tile before drawing.
    const cache = new Map()
    function load(tile, show) {
      let entry = cache.get(tile)
      if (!entry) {
        entry = { work: build(tile) }
        cache.set(tile, entry)
      }
      while (entry.work) {
        const step = entry.work.next()
        if (step.done) {
          entry.work = null
          entry.mesh = step.value
        }
        if (!show) return
      }
      const mesh = entry.mesh
      if (show && mesh?.bake) {
        // Cut the tracks in the original order, only on the crossing frame.
        // A later visit gets a fresh strip just as it would on a cold load.
        mesh.bake()
        cache.delete(tile)
      }
      return mesh?.geometry ?? null
    }

    // Both passes use the same nearest-first order and capacity limits.
    function collect(i, j, next) {
      let v = 0, k = 0
      for (const [dx, dy] of neighbourhood) {
        const key = index(i + dx, j + dy)
        const tile = regions.get(key)
        if (!tile) continue
        const part = visible.has(key) ? visible.get(key) : load(tile, !!next)
        if (part === undefined) return false
        if (part) {
          v += part.attributes.position.count
          k += part.index.count
          if (v > maxVertices || k > maxIndices) break
        }
        next?.set(key, part)
      }
      return true
    }

    let lastE = 0, lastN = 0, ready
    return (e, n) => {
      const i = Math.floor(e / span), j = Math.floor(n / span)
      const de = e - lastE, dn = n - lastN
      lastE = e
      lastN = n
      if (col === i && row === j) {
        // At a corner either edge may come first. Cover both neighbours
        // and the diagonal, stopping as soon as one batch has run.
        const x = ahead(i, e, de), y = ahead(j, n, dn)
        if ((x !== i || y !== j) && ready !== index(x, y)) {
          if (x !== i && y !== j && (!collect(x, j) || !collect(i, y))) return visible
          if (collect(x, y)) ready = index(x, y)
        }
        return visible
      }
      col = i
      row = j
      ready = undefined
      // Retain one extra row for reversals. Distant jobs and meshes can go.
      for (const tile of cache.keys()) {
        if (Math.abs(tile.i - i) > radius + 1 || Math.abs(tile.j - j) > radius + 1) cache.delete(tile)
      }
      const next = new Map()
      collect(i, j, next)
      visible = next
      let v = 0, k = 0
      for (const part of visible.values()) {
        if (!part) continue
        const count = part.attributes.position.count, size = part.index.count
        for (const [name, stride] of Object.entries(attributes)) {
          target[name].array.set(part.attributes[name].array, (vertex + v) * stride)
        }
        for (let m = 0; m < size; m++) indices.array[first + k++] = vertex + v + part.index.array[m]
        v += count
      }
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
for (let i = -radius; i <= radius; i++)
  for (let j = -radius; j <= radius; j++)
    if (i * i + j * j <= radius * radius + 1) neighbourhood.push([i, j])
neighbourhood.sort(([a, b], [c, d]) => a * a + b * b - c * c - d * d)

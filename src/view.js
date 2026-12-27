import { Vector3 } from 'three'
import { createEngine, createModelBuilder } from '@nbonamy/3d'
import { track, plume, powder } from '@nbonamy/3d-engine-snow/spray.js'
import { applyWeather, snowRendering } from '@nbonamy/3d-engine-snow/weather.js'
import { cameraModes, followCamera, nextCameraMode } from '@nbonamy/3d-engine-snow/camera.js'
import { alpineSky } from '@nbonamy/3d-engine-snow/terrain.js'
import { grooming } from '@nbonamy/3d-engine-snow/grooming.js'
import { rider } from '@nbonamy/3d-engine-snow/rider.js'
import { starField } from './serre/adventure/stars.js'
import { crowd, crowdTracks } from './serre/crowd.js'
import { tableView } from './serre/echaillon.js'
import { mountainFaces } from './serre/landscape.js'
import { wayfinding } from './directions.js'
import { signage } from './tour/signs.js'
import { resort } from './tour/resort.js'
import { ghostOpacity, ghostPose } from './ghost.js'

export function cameraSelector(select) {
  const key = 'serre-che.camera'
  const labels = { follow: 'Follow', wide: 'Wide', 'first-person': 'First person' }
  for (const id of cameraModes) select.add(new Option(labels[id], id))
  let mode = cameraModes[0]
  try {
    const saved = localStorage.getItem(key)
    if (cameraModes.includes(saved)) mode = saved
  } catch {}
  select.value = mode
  function choose(next) {
    mode = select.value = next
    try { localStorage.setItem(key, mode) } catch {}
  }
  select.onchange = () => choose(select.value)
  return {
    get mode() { return mode },
    cycle: () => choose(nextCameraMode(mode)),
  }
}

export function createView(canvas, book, resolution, rideCamera) {
  const basic = new URLSearchParams(location.search).has('basic')
  const engine = createEngine(canvas, { mode: basic ? 'basic' : 'auto', resolutionKey: 'serre-che.resolution' })
  if (engine.setResolution) {
    const select = resolution.control
    select.value = String(engine.getResolution().mode)
    select.onchange = () => engine.setResolution(select.value === 'auto' ? 'auto' : Number(select.value))
    resolution.hidden = false
  }
  let current
  addEventListener('resize', () => current?.resize())
  return async (
    course,
    onProgress,
    weather = 'sunny',
    night = false,
    ride = 'board',
    multiplayer = false,
  ) => {
    const view = await loadCourse(engine, course, onProgress, weather, night, ride, multiplayer, book, rideCamera)
    current = view
    view.resize()
    return view.draw
  }
}

async function loadCourse(engine, course, onProgress, weather, night, ride, multiplayer, book, rideCamera) {
  const { id, terrain } = course
  const clearValley = course.network && weather === 'sunny' && !night
  const signs = terrain && signage(course, night)
  const piste = grooming(course, weather)
  const spray = powder(Math.random, weather, night, 1, piste)
  const tracks = multiplayer ? 2 : 1
  const rivalSpray = powder(Math.random, weather, night, multiplayer ? 1 : 0.24, piste)
  let player, windowCourse, trace, opponent, rivalTrace, visitors, stars
  const world = {
    build() {
      const b = createModelBuilder(64, { seed: 67 })
      trace = track(b, 0, piste)
      if (multiplayer) rivalTrace = track(b, 1, piste)
      if (course.network) {
        const seed = multiplayer ? 21 : Math.floor(Math.random() * 0x7fffffff)
        visitors = crowd(b, course, weather, night, piste, tracks, seed)
        if (book) stars = starField(b, course, book.data.stars)
      }
      const setup = resort(b, course, night, signs.panel, tracks + (visitors ? crowdTracks : 0), piste)
      if (!course.network) wayfinding(b, course, night, weather === 'fog')
      player = rider(b, ride)
      if (multiplayer) opponent = rider(b, ride, true)
      const model = b.finish()
      windowCourse = setup(model)
      const [e, n] = course.network?.edges.get(course.departure).from.point ?? [0, 0]
      windowCourse(n, e, e, n - 4, 0)
      return model
    },
    sky: alpineSky(terrain.sun, clearValley),
    aperture: 0,
    environment: { center: [0, 2, 0], resolution: 64 },
    lighting: {
      sun: [-0.59, 0.282, -0.76],
      sunlight: [2.97, 2.26, 1.62],
      skyTint: [0.44, 0.68, 1.03],
      ambient: 0.46,
      shadowRadius: 39,
      exposure: 1.04,
    },
    textures: {
      sprite: plume(),
      cutout: course.network ? 'serre/larches.webp' : 'conifers.webp',
      snow: 'powder.webp',
      stone: 'rock.webp',
      cliff: 'cliff.webp',
      nylon: 'nylon.webp',
      ice: 'ice.webp',
    },
    rendering: {
      camera: { near: 0.14, far: 180, fov: 53 },
      // The track mesh carries its own relief. Keep HDR within 16 samplers.
      ...snowRendering({ ride, texturedTracks: false }),
      cliff: { tileSize: 6.1, relief: 1.85 },
      haze: { color: [0.302, 0.4, 0.566], density: 0.00355, sunGlow: 0.82 },
      hemisphere: 0.71,
      shadow: { size: 2048, distance: 76, near: 0.1, far: 155 },
      motionBlur: 0.18,
      temporal: false,
      volumetrics: false,
      occlusion: { strength: 0.91 },
    },
  }
  if (terrain) {
    // Reserve a sampler for glacier ice only on routes with icy crags.
    const { materials } = world.rendering
    if (!course.settings.crags?.some((crag) => crag[5])) delete materials.types.ice
    if (piste) {
      world.textures.corduroy = 'corduroy.webp'
      materials.surfaces.push(piste.surface, { id: 20, roughness: 0.74 })
    }
    world.rendering.basicSky = true
    world.textures.signs = signs.texture
    world.textures.landscape = new URL(`./tour/data/${id}.webp`, import.meta.url).href
    if (clearValley) mountainFaces(materials)
    else materials.surfaces.push({ id: 28, texture: 'landscape', roughness: 0.89 })
    materials.surfaces.push({
      id: 30,
      texture: 'signs',
      roughness: 0.65,
      emission: night ? 0.5 : 0.08,
    })
    Object.assign(world.lighting, {
      sun: terrain.sun,
      sunlight: [3.05, 2.23, 1.55],
      skyTint: [0.46, 0.658, 1.04],
      ambient: 0.44,
    })
    world.rendering.haze = {
      color: course.network ? [0.27, 0.4, 0.62] : [0.41, 0.56, 0.78],
      density: course.network ? 0.000036 : 0.000104,
      sunGlow: 0.27,
    }
    // Keep windows and signs distinct from their backing 13 km down the valley.
    world.rendering.camera = { near: 0.2, far: terrain.sight ?? 10800, fov: 53 }
  }
  applyWeather(world, { weather, night, multiplayer })
  if (course.network) world.rendering.sprites.capacity += 340
  const scene = await engine.load(world, { onProgress })
  const { camera } = scene
  const follow = followCamera({ course, ride, multiplayer, clearValley })
  function resize() {
    if (engine.setResolution) return scene.resize(innerWidth, innerHeight)
    // Older engine pins require an explicit display ratio.
    scene.resize(
      innerWidth,
      innerHeight,
      Math.min(devicePixelRatio, 1.8, Math.sqrt(2350000 / (innerWidth * innerHeight))),
    )
  }
  const point = new Vector3()
  function inFrame(r) {
    const guest = visitors?.guest
    if (!guest || guest.distance > 35 || r.dining) return
    point.set(guest.x, guest.y + 1, -guest.s).project(camera)
    if (Math.abs(point.x) > 0.97 || Math.abs(point.y) > 0.96 || Math.abs(point.z) > 1) return
    if (guest.distance <= 25 && book?.outing?.r === r) book.meet(guest.guest)
    return guest
  }
  let showingGhost = false
  function draw(r, t, delta, brake, ghost, other, lookout, skiTime, playing = false) {
    const mode = r.dining || lookout ? 'follow' : rideCamera.mode
    const pose = follow.begin(scene, r, !!r.dining, mode)
    let extra
    if (multiplayer) {
      const rival = follow.project(other)
      const dx = rival.x - pose.x,
        ds = rival.s - pose.s
      const ahead = dx * Math.sin(pose.heading) + ds * Math.cos(pose.heading)
      const beside = dx * Math.cos(pose.heading) - ds * Math.sin(pose.heading)
      // Passing riders share snow but never collide or block the follow camera.
      const close = ride === 'sled' ? 1.1 : 0.66
      const clear = ahead > close || Math.abs(beside) > close
      const visible = ahead > -3 && ahead < 180 && clear
      const rivalSpread = opponent.animate(scene, visible ? rival : null, t)
      rivalTrace(scene, other, rivalSpread)
      if (visible) extra = rivalSpray(null, other, t, delta, other.braking > 0.3, rivalSpread)
    } else if (ghost || showingGhost) {
      const replay = ghost && !r.finished && ghostPose(ghost.frames, course, r.time, ride)
      const copy = replay && follow.project(replay)
      const opacity = copy ? ghostOpacity(pose, copy) : 0
      if (opacity > 0) {
        scene.setTranslucentCopies(player.ghostParts(copy), { opacity, color: [0.12, 0.83, 1.65] })
        // A faint wake connects the ghost to the snow without cutting tracks.
        extra = rivalSpray(null, replay, t, delta, replay.braking > 0.3).slice(-100)
        for (const p of extra) p.opacity *= opacity
      } else if (showingGhost) scene.setTranslucentCopies([])
      showingGhost = opacity > 0
    }
    if (visitors) extra = visitors(scene, r, other, delta, extra, lookout, skiTime, multiplayer ? skiTime : t)
    stars?.(scene.model, r, t)
    const spread = player.animate(scene, pose, t)
    trace(scene, r, spread)
    if (r.dining || lookout) scene.setSprites([])
    else spray(scene, r, t, delta, brake, spread, extra)
    const tiles = follow.update(scene, r, pose, t, delta, other, windowCourse)
    camera.near = world.rendering.camera.near
    if (r.dining) tableView(course, camera)
    lookout?.aim(camera, tiles, scene.uniforms.cutoutMap?.value?.image)
    camera.updateProjectionMatrix()
    if (night && scene.uniforms.fixtureDirection) follow.aimLamp(scene.uniforms, r, pose)
    if (playing) scene.render(t)
    else scene.render(t, false, false)
    const guest = inFrame(r)
    lookout?.label(camera, guest, tiles)
    return scene.mode
  }
  return { resize, draw }
}

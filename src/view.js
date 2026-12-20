import { track, stripIndices, plume, powder } from './spray.js'
import { createEngine, createModelBuilder } from '@nbonamy/3d'
import { approach, clamp } from './run.js'
import { mountain } from './mountain.js'
import { rider } from './rider.js'

const sky = `
vec3 atmosphere(vec3 d){
  float az=atan(d.x,-d.z);
  float el=asin(clamp(d.y,-1.,1.));
  // Ease into the edges on ultrawide displays and during deep turns.
  float longitude=.72+.298*(1.-exp(-max(0.,abs(az)-.72)/.298));
  vec2 uv=vec2(.5+sign(az)*min(abs(az),longitude)/2.04,.64+el/0.735);
  if(uv.y>.9)uv.y=.9+.099*(1.-exp(-10.*(uv.y-.9)));
  vec3 c=texture(panorama,uv).rgb;
  float glow=length(vec2(az+.64,el-.115));
  // Cold valley air between mountain ranges and warmer scattering around the sun.
  float valley=1.-smoothstep(-.36,.1,el+.07*noise(d.xz*12.));
  c=mix(c,vec3(dot(c,vec3(.24,.68,.08))),.22);
  c=mix(c*(.69+.66*c),vec3(.23,.315,.46),.12+.42*valley);
  c+=vec3(1.,.78,.53)*(.84*exp(-glow*4.3)+2.4*exp(-glow*30.));
  c=mix(vec3(.38,.48,.65),c,smoothstep(.06,.55,uv.y));
  return mix(c,vec3(.18,.32,.56),smoothstep(.22,.39,el));
}`

export function createView(canvas) {
  const engine = createEngine(canvas)
  let current
  addEventListener('resize', () => current?.resize())
  return async (course, onProgress) => {
    const view = await loadCourse(engine, course, onProgress)
    current = view
    view.resize()
    return view.draw
  }
}

async function loadCourse(engine, course, onProgress) {
  const { height } = course
  const spray = powder()
  let animate, windowCourse, trace
  const world = {
    build() {
      const b = createModelBuilder(64, { seed: 67 })
      trace = track(b)
      const setup = mountain(b, stripIndices, course)
      animate = rider(b)
      const model = b.finish()
      windowCourse = setup(model)
      windowCourse(0, 0, 0, -4)
      return model
    },
    sky,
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
      sky: 'peaks.webp',
      cutout: 'conifers.webp',
      snow: 'powder.webp',
      stone: 'rock.webp',
      cliff: 'cliff.webp',
      nylon: 'nylon.webp',
      ice: 'ice.webp',
    },
    rendering: {
      camera: { near: 0.14, far: 180, fov: 53 },
      sections: { nonCasters: [25] },
      materials: {
        types: { cutout: 22, snow: 23, ice: 24, cliff: 31 },
        surfaces: [
          { id: 27, texture: 'ice', roughness: 0.48, relief: 0.022 },
          { id: 26, texture: 'nylon', roughness: 0.72, relief: 0.0035 },
          { id: 25, texture: 'snow', projection: 'xz', tileSize: 1.55, roughness: 0.79, relief: 0.019 },
        ],
      },
      snow: { tileSize: 6.8, relief: 2.65 },
      cliff: { tileSize: 6.1, relief: 1.85 },
      ice: { tileSize: 9, relief: 2.1 },
      groundShadow: { size: [0.57, 1.95], opacity: 0.78 },
      sprites: { sharp: true, capacity: 1800, color: [1.28, 1.44, 1.65] },
      haze: { color: [0.302, 0.4, 0.566], density: 0.00355, sunGlow: 0.82 },
      hemisphere: 0.71,
      shadow: { size: 2048, distance: 76, near: 0.1, far: 155 },
      motionBlur: 0.18,
      temporal: false,
      volumetrics: false,
      occlusion: { strength: 0.91 },
    },
  }
  const scene = await engine.load(world, { onProgress })
  const { camera } = scene
  let lastS = 0,
    pan = 0,
    tilt = 0,
    lift = 0,
    rush = 0
  function resize() {
    scene.resize(
      innerWidth,
      innerHeight,
      Math.min(devicePixelRatio, 1.8, Math.sqrt(2350000 / (innerWidth * innerHeight))),
    )
  }
  function draw(r, t, delta, brake) {
    if (!r.time || r.s < lastS) {
      pan = tilt = lift = rush = 0
      if (lastS > 0) scene.reset()
    }
    lastS = r.s
    animate(scene, r, t)
    trace(scene, r)
    spray(scene, r, t, delta, brake)
    scene.setShadowCenter?.(r.x, r.y - 3, -r.s - 10)
    const speed = r.time ? clamp(r.speed / 31) : 0.18
    rush = approach(rush, r.boost, 12, delta)
    pan = approach(pan, r.heading * 0.57, 5, delta)
    tilt = approach(tilt, r.lean * 0.067 + r.stumble * 0.085 * Math.sin(42 * t), 5, delta)
    lift = approach(lift, (r.y - height(r.x, r.s)) * 0.22, 7, delta)
    const portrait = clamp((1.1 - camera.aspect) * 1.6)
    const moving = clamp(r.time * 1.65)
    const shoulder = moving * (1 - 0.39 * portrait)
    const back = 4.02 + 0.55 * speed + lift + portrait * 1.25
    const x = r.x - back * Math.sin(pan) + shoulder * 0.342,
      z = -r.s + back * Math.cos(pan)
    const y = Math.max(
      height(x, -z) + 0.78,
      r.y +
        2.26 +
        speed * 0.12 +
        moving * 0.3 +
        portrait * 0.38 -
        r.pressure * 0.26 -
        r.tuck * 0.22 -
        lift * 0.64 -
        r.impact * 0.14,
    )
    windowCourse(r.s, r.x, x, -z)
    camera.position.set(x, y, z)
    camera.rotation.set(
      -0.199 -
        0.024 * speed -
        moving * 0.071 +
        r.pressure * 0.036 -
        0.056 * portrait +
        0.011 * Math.sin(t * 1.2) +
        0.027 * Math.sin(r.s * 0.054) +
        0.019 * r.impact,
      -pan + shoulder * 0.078,
      tilt,
      'YXZ',
    )
    camera.fov = 49 + speed * 10 + rush * 3 + portrait * 11
    camera.updateProjectionMatrix()
    scene.render(t)
    return scene.mode
  }
  return { resize, draw }
}

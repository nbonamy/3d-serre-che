import { echaillon } from './echaillon.js'
import { decorate as briancon } from './sectors/briancon/decor.js'
import { decorate as chantemerle } from './sectors/chantemerle/decor.js'
import { decorate as villeneuve } from './sectors/villeneuve/decor.js'
import { decorate as monetier } from './sectors/monetier/decor.js'

const sectors = { resort: echaillon, briancon, chantemerle, villeneuve, monetier }
const fir = [0.17, 0.09, 0.048, 8]
const stone = [0.47, 0.37, 0.29, 8]
const slate = [0.066, 0.086, 0.12, 8]
const snow = [0.94, 1, 1.08, 23]

// In a site group local +z points to the front. World north is -z.
export function localGround(sample, e, n, yaw) {
  const base = sample(e, n), c = Math.cos(yaw), s = Math.sin(yaw)
  return (x, z) => sample(e + x * c + z * s, n + x * s - z * c) - base
}

export function scenery(tiles, fixed, { network, ground }, panel, night) {
  for (const site of network.sites) {
    const [e, n] = site.at
    const yaw = (180 - (site.front ?? 180)) * Math.PI / 180
    const b = site.distant ? fixed : tiles
    b.group(e, ground(e, n), -n, yaw, () => {
      const sign = (...args) => panel(b, 'site/' + site.name, ...args)
      const draw = site.model ? sectors[site.owner] : landmark
      draw(b, site, sign, night, localGround(ground, e, n, yaw))
    })
  }
}

// A simple shared kit for basic sites. A sector can supply a specific model.
function landmark(b, { type }, sign, night) {
  if (type === 'village' || type === 'hut') {
    const tower = type === 'village'
    const h = tower ? 12 : 4
    const window = night ? [1.32, 0.69, 0.21, 29] : slate
    b.box(0, h / 2 - 2, 0, 9, h + 4, 6, stone)
    for (const k of [-1, 1]) {
      b.box(k * 2.45, h + 0.73, 0, 5.48, 0.48, 7.3, fir, 0, [0, 0, -0.34 * k])
      b.box(k * 2.45, h + 1.02, 0, 5.55, 0.23, 7.35, snow, 0, [0, 0, -0.34 * k])
      b.box(k * 2.9, h - 2.43, 3, 1.86, 1.5, 0.1, window)
      b.box(k * 2.9, h - 2.43, 3.08, 0.09, 1.6, 0.12, fir)
    }
    b.box(0, 1, 3, 1.38, 2.6, 0.21, fir)
    if (tower) {
      b.box(0, h + 2, 0, 3, 4, 3, stone)
      b.cyl(0, h + 7, 0, 2.69, 6, slate, 0.1, [0, Math.PI / 4, 0], 4)
    }
    sign(0, h - 0.73, 3.12, 4.7, 1.15)
    return
  }
  b.box(0, 1, 0, 0.19, 3.91, 0.19, fir)
  b.box(0, 2.2, 0, 3.3, 0.97, 0.23, fir)
  sign(0, 2.2, 0.13, 3.15, 0.8)
  if (type !== 'picnic') return
  for (const x of [-3, 3]) {
    b.box(x, 0.84, 0, 2, 0.12, 0.78, fir)
    for (const k of [-1, 1]) {
      b.box(x, 0.47, k * 0.76, 2.14, 0.11, 0.4, fir)
      b.box(x + k * 0.71, 0.23, 0, 0.12, 1.19, 0.78, fir)
    }
  }
}

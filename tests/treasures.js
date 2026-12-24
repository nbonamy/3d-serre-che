import assert from 'node:assert/strict'
import { network, terrain } from './serre/data.js'
import { browserRide } from './serre/browser.js'
import { treasures } from '../src/serre/adventure/trail.js'
import { panorama } from '../src/serre/projection.js'

const g = network()
const basic = process.argv.includes('--basic')
const ride = process.argv.includes('--board') ? 'board' : process.argv.includes('--sled') ? 'sled' : 'skis'
const folder = '.check/treasures-' + ride + (basic ? '-basic' : '')
const { page, url, read, controls, errors, shot, close } = await browserRide(folder)
const tick = (ms = 100) => page.clock.fastForward(ms)
const press = key => page.keyboard.press(key)

// Use the nearest selectable point about 46 m uphill. After zooming, project
// again with the actual pan, since wheel coordinates round to whole pixels.
async function approach({ edge, metre, sector }) {
  await press('l')
  await page.click('#map-teleport')
  await page.click('#show-pistes')
  await page.fill('#lift-search', edge.sign[1] + ' ' + g.catalog.sectors[sector])
  const map = page.locator('#resort-map canvas')
  const rect = await map.boundingBox()
  const { e, n } = edge.at(4 + 8 * Math.max(0, Math.round((metre - 50) / 8)))
  const [u, v] = panorama(e, n, terrain.sample(e, n))
  await page.mouse.move(rect.x + u * rect.width, rect.y + v * rect.height)
  await page.mouse.wheel(0, -900)
  await page.waitForFunction(() => parseFloat(document.querySelector('#resort-map canvas').style.backgroundSize) === 800)
  const [x, y] = await map.evaluate(el => [
    parseFloat(el.style.backgroundPositionX) / el.clientWidth,
    parseFloat(el.style.backgroundPositionY) / el.clientHeight,
  ])
  await page.mouse.click(Math.round(rect.x + (x + 8 * u) * rect.width), Math.round(rect.y + (y + 8 * v) * rect.height))
  await tick()
  assert(!await page.isVisible('#resort-map'), 'Could not select ' + edge.id)
}

async function collect(p) {
  await approach(p)
  let near = Infinity, takeoff, jumped = false
  for (let frame = 0; frame < 180; frame++) {
    const r = await read(), dx = p.x - r.x, ds = p.s - r.s
    const distance = Math.hypot(dx, ds)
    if (frame === 0) assert(distance > (p.secret ? 24 : 8), 'Start too close to ' + p.id + ' at ' + distance + ' m')
    near = Math.min(near, distance)
    if (distance < (p.secret ? 10 : 3.1) || distance > near + 6) break
    const yaw = Math.atan2(dx, ds) - r.heading
    const error = Math.atan2(Math.sin(yaw), Math.cos(yaw)) - 0.123 * r.turn
    await controls({ turn: Math.abs(error) > 0.05 ? Math.sign(error) : 0, brake: r.speed > 12 && distance > 8 })
    if (p.jump && takeoff == null && await page.isVisible('#jump-star')) {
      if (await page.textContent('#jump-star strong') === 'Jump now!') {
        takeoff = frame + 2 // Give the rider 200 ms to react to the cue.
        if (p.sector === 'villeneuve') await shot('jump')
      }
    }
    if (frame === takeoff) {
      await press('Space')
      jumped = true
    }
    await tick()
  }
  await controls({})
  await tick(240) // Allow the batched progress write to run.
  if (p.jump) assert(jumped, 'Missing jump cue for ' + p.id)
  const found = await page.evaluate(({ key, id }) =>
    JSON.parse(localStorage.getItem('serre-che.passport.v1') || '{}')[key]?.includes(id),
    { key: p.secret ? 'secrets' : 'stars', id: p.id })
  assert(found, ride + ' missed ' + p.id + ' by ' + near.toFixed(2) + ' m')
}

try {
  page.setDefaultTimeout(5000)
  await page.setViewportSize({ width: 1250, height: 802 })
  await page.clock.install()
  await page.goto(url + (basic ? '?basic' : ''))
  await page.click('#welcome-map')
  await page.click('[data-ride=' + ride + ']')
  await page.click('#start')
  await page.waitForSelector('body[data-state=riding]')
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 250))
  const { all } = treasures(g)
  for (const [sector, name] of Object.entries(g.catalog.sectors)) {
    for (const p of all) if (p.sector === sector) await collect(p)
    console.log(name, '25 stars and one secret place')
  }
  await page.reload()
  await page.click('#open-passport')
  for (const id of ['air', 'hideouts', 'constellation'])
    assert(await page.isVisible('[data-badge="' + id + '"].earned'), id)
  await page.click('[data-page=secrets]')
  assert.equal(await page.locator('.star-row .found').count(), 100)
  assert.equal(await page.locator('.star-row .jump.found').count(), 8)
  assert.equal(await page.locator('#secret-list .clue.earned').count(), 4)
  await shot('secrets')
  assert.deepEqual([...errors], [])
  console.log(ride, 'all 104 discoveries persisted across reload')
} catch (error) {
  await shot('failure')
  throw error
} finally {
  await close()
}

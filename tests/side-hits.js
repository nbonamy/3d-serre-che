import assert from 'node:assert/strict'
import { network, terrain } from './serre/data.js'
import { browserRide } from './serre/browser.js'
import { teleportOnPiste } from './serre/map.js'
import { openCourse } from '../src/serre/course.js'
import { sideHits } from '../src/serre/side-hits.js'

const graph = network()
const { bumps } = openCourse(graph, terrain, 'hub/depart')
const basic = process.argv.includes('--basic')
const ride = process.argv.includes('--board') ? 'board' : process.argv.includes('--sled') ? 'sled' : 'skis'
const folder = '.check/side-hits-' + ride + (basic ? '-basic' : '')
const { page, url, read, controls, errors, shot, close } = await browserRide(folder)
const tick = (ms = 100) => page.clock.fastForward(ms)

// Start on the centre line via the player map. Aim for the outside of
// the tracks, then turn across the bank. Never touch the jump button.
async function carve(p, count) {
  const { edge, e, n, bearing, side } = p
  await teleportOnPiste(page, edge, sideHits[edge.piste].at - 72)
  let air = 0, outside = 0, landed = false, approach = false
  for (let frame = 0; frame < 110; frame++) {
    const r = await read()
    const hit = graph.locate(r.x, r.s)
    assert.equal(r.stumble, 0)
    outside = Math.max(outside, hit.distance - edge.width / 2)
    if (air && !r.air) {
      assert.equal(r.label, edge.sign[1])
      assert.ok(hit.distance < edge.width / 2, edge.id)
      landed = true
      break
    }
    air = Math.max(air, r.air)
    const along = (r.x - e) * Math.sin(bearing) + (r.s - n) * Math.cos(bearing)
    const inward = side * ((r.x - e) * Math.cos(bearing) - (r.s - n) * Math.sin(bearing))
    if (along > 12) break
    if (!approach && along > -23) {
      approach = true
      await shot(edge.piste.split('/')[1])
    }
    const [a, d] = along < -16 ? [-11, -6] : [3, 2]
    const yaw = bearing + side * Math.atan2(d - inward, a - along) - r.heading
    const error = Math.atan2(Math.sin(yaw), Math.cos(yaw)) - 0.14 * r.turn
    await controls({ turn: r.air || Math.abs(error) < 0.055 ? 0 : Math.sign(error), brake: r.speed > 13 && along < -12 })
    await tick()
  }
  await controls({})
  assert.ok(landed && air > 0.15 && outside > 3, edge.id + ' air ' + air + ' outside ' + outside)
  await tick(240)
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('serre-che.passport.v1')))
  assert.ok(saved.bumps.includes(edge.piste), edge.id)
  assert.equal(saved.bumps.length, count)
  console.log(count, edge.sign[1], air.toFixed(2) + ' s')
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
  assert.equal(await page.getAttribute('body', 'data-mode'), basic ? 'basic' : 'hdr')
  for (const [i, p] of bumps.entries()) {
    await carve(p, i + 1)
    const expected = i + 1 === bumps.length ? 'Side hits' : (i + 1) + ' / ' + bumps.length + ' side hits'
    for (let k = 0; k < 60 && await page.textContent('#reward strong') !== expected; k++) await tick()
    assert.equal(await page.textContent('#reward strong'), expected)
    assert.ok(await page.isVisible('#reward'))
    if (i === 0 || i === bumps.length - 1) {
      await page.locator('#reward').evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)))
      await shot(i ? 'earned' : 'progress')
    }
  }
  await page.reload()
  await page.click('#open-passport')
  const badge = page.locator('[data-badge="bumps"].earned')
  await badge.scrollIntoViewIfNeeded()
  assert.match(await badge.innerText(), /16 \/ 16/)
  await shot('passport')
  assert.deepEqual([...errors], [])
  console.log(ride, 'all side hits earned and persisted')
} catch (error) {
  await shot('failure')
  throw error
} finally {
  await close()
}

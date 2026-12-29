import '../src/setup.js'
import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { browserRide } from './serre/browser.js'
import { network } from './serre/data.js'
import { driver } from './serre/driver.js'
import { directions } from '@nbonamy/3d-snow-sim/explore/routing.js'

const basic = process.argv.includes('--basic')
const touch = process.argv.includes('--touch')
const engine = process.argv.includes('--webkit') ? webkit : chromium
const outDir = '.check/corneilles-' + engine.name() + (basic ? '-basic' : '') + (touch ? '-touch' : '')
const g = network(),
  { hike } = g
const { page, url, errors, events, shot, read, controls, close } = await browserRide(outDir, engine, {
  hasTouch: touch,
})
const tick = () => page.clock.fastForward(100)

async function press(key) {
  if (key === 'e' && touch) await page.tap('#board')
  else await page.keyboard.press(key)
  await tick()
}

async function checkPhone(width) {
  await page.setViewportSize({ width, height: 300 })
  await tick()
  const bounds = id => page.locator('#' + id).boundingBox()
  const [map, guide, jump, board] = await Promise.all(['route-map', 'guide', 'jump', 'board'].map(bounds))
  assert.ok(map.y > guide.y + guide.height)
  assert.ok(map.x + map.width < jump.x)
  assert.ok(board.x + board.width < jump.x)
  await shot('phone-' + width)
}

try {
  await page.clock.install()
  await page.goto(url + (basic ? '?basic' : ''))
  await page.click('#welcome-map')
  await page.fill('#start-search', 'Corneilles')
  assert.equal(await page.locator('#start-results [data-start]').count(), 2)
  const chair = basic ? 'villeneuve-vallons' : 'monetier-cucumelle'
  await page.click('#start-results [data-start="' + chair + '"]')
  if (basic) await page.click('#rides [data-ride=board]')
  await page.click('#start')
  await page.waitForSelector('body[data-state=riding]')
  await page.clock.pauseAt(new Date((await page.evaluate(() => Date.now())) + 250))
  await tick()

  const col = await read()
  assert.equal(await page.getAttribute('body', 'data-mode'), basic ? 'basic' : 'hdr')
  assert.equal(col.label, basic ? 'Cucumelle' : 'Eychauda')
  assert.equal(col.lift, 'Hike to La Cucumelle')
  if (!touch) assert.match(await page.textContent('#objective'), /E Lift.*hike.*lunch/i)
  await shot('01-col')
  if (touch) await checkPhone(320)
  await press('e')
  let pose = await read()
  assert.equal(pose.exit, hike.id)
  assert.ok(pose.y > 2686)
  assert.equal(pose.label, null)
  assert.ok(pose.guide.includes(hike.name))
  if (touch) await page.setViewportSize({ width: 900, height: 600 })
  await tick()
  await shot('02-summit')
  await press('l')
  await shot('03-map')
  // Change the destination from Bachas to Aya while still above Rochamout.
  await page.fill('#lift-search', 'Aya')
  await page.click('#lift-list [data-lift="monetier/aya"]')
  await tick()
  assert.ok(await page.isVisible('#map-feedback'))
  assert.match(await page.textContent('#map-feedback b'), /Aya/)
  assert.equal(await page.textContent('#map-feedback small'), 'Follow the gold dashes to ' + hike.destination)

  // Leave the keys alone through the first bend. Guidance must never steer
  // the player or trigger a recovery without a second deliberate action.
  for (let i = 0; i < 420 && !pose.lift; i++) {
    await tick()
    pose = await read()
  }
  assert.match(pose.guide, /Back to tracks/)
  assert.equal(pose.lift, 'Rejoin tracks')
  assert.equal(pose.leg, 1)
  await shot('04-lost')
  if (touch) await checkPhone(512)
  await press('e')
  pose = await read()
  assert.equal(pose.leg, 2)
  assert.equal(pose.lift, null)
  assert.ok(pose.guide.includes(hike.name))
  if (touch) await page.setViewportSize({ width: 900, height: 600 })
  await tick()
  await shot('05-rejoin')

  // Map search offers both chair tops. The summit still requires the hike.
  await press('l')
  await page.click('#map-teleport')
  await page.fill('#lift-search', hike.name)
  assert.equal(await page.locator('#lift-list [data-lift]').count(), 2)
  await page.click('#lift-list [data-lift="monetier/cucumelle"]')
  await tick()
  assert.equal((await read()).lift, 'Hike to La Cucumelle')
  await press('e')
  await press('r')
  pose = await read()
  assert.equal(pose.leg, 5)
  assert.ok(pose.y > 2686)

  // Steer continuously to the valley using real keys and the same map line.
  const origin = pose.travelled
  const edges = new Map([...g.edges, [hike.id, hike]])
  const steer = driver(
    { edges },
    directions(hike, hike.home).map(s => s.id),
  )
  const photos = [310, 1560, 2100, 2700]
  let joined = false
  for (let i = 0; i < 3200; i++) {
    assert.equal(pose.leg, 5)
    assert.equal(pose.state, 'riding')
    assert.ok(pose.stumble < 0.1)
    if (pose.label && !joined) {
      assert.equal(pose.label, 'Rochamout')
      assert.equal(pose.grade, 'blue')
      assert.match(pose.guide, /Bachas/)
      assert.equal(await page.textContent('#reward:not([hidden]) strong'), hike.name)
      await page.locator('#reward').evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)))
      assert.ok(await page.isVisible('#reward'))
      await shot('corneilles-badge')
      joined = true
    }
    if (pose.travelled - origin >= photos[0]) await shot('skied-' + photos.shift())
    if (pose.lift === 'Take Bachas') break
    const input = steer(pose)
    assert.ok(input.deviation < 32, 'Missed the valley at ' + Math.round(pose.travelled - origin) + ' m')
    await controls(input)
    await tick()
    pose = await read()
  }
  assert.ok(joined)
  assert.equal(pose.lift, 'Take Bachas')
  await shot('06-return')
  await controls({})
  console.log(chair, 'via La Cucumelle and Rochamout to Bachas', Math.round(pose.travelled - origin), 'm')
  await press('e')
  pose = await read()
  assert.equal(pose.exit, hike.home.exit.id)
  assert.equal(pose.leg, 6)
  await shot('07-bachas')
  assert.equal((await events()).filter(x => x.mode).length, 1)
  await page.reload()
  await page.click('#open-passport')
  const badge = page.locator('[data-badge=corneilles].earned')
  assert.equal(await badge.locator('h3').textContent(), hike.name)
  await badge.scrollIntoViewIfNeeded()
  await shot('08-passport')
  assert.deepEqual([...errors], [])
} catch (error) {
  await shot('failure').catch(() => {})
  throw error
} finally {
  await close()
}

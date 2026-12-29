import '../src/setup.js'
import assert from 'node:assert/strict'
import { webkit } from 'playwright'
import { photoTargets } from '../src/serre/adventure/badges.js'
import { network } from './serre/data.js'
import { browserRide } from './serre/browser.js'
import { driver } from './serre/driver.js'
import { teleportOnPiste } from './serre/map.js'

const graph = network()
const basic = process.argv.includes('--basic')
const safari = process.argv.includes('--webkit')
const ride = process.argv.includes('--board') ? 'board' : 'skis'
const folder = '.check/double-take-' + ride + (safari ? '-webkit' : '') + (basic ? '-basic' : '')
const { page, url, read, controls, errors, close, shot } = await browserRide(folder, safari ? webkit : undefined)
const tick = (ms = 100) => page.clock.fastForward(ms)
const press = key => page.keyboard.press(key)
const card = page.locator('[data-badge="double-take"]')

async function begin() {
  await page.click('[data-ride=' + ride + ']')
  await page.click('#start')
  await page.waitForSelector('body[data-state=riding]')
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 250))
  assert.equal(await page.getAttribute('body', 'data-mode'), basic ? 'basic' : 'hdr')
}

async function shoot(expected, name) {
  await press('Space')
  await tick()
  await page.waitForSelector('#download-shot[href]')
  await tick(250)
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('serre-che.passport.v1')))
  assert.deepEqual(saved.photoTargets, expected)
  if (name) {
    const [file] = await Promise.all([page.waitForEvent('download'), page.click('#download-shot')])
    await file.saveAs(folder + '/' + name + '.jpg')
  }
}

async function scenery() {
  await press('x')
  assert.equal(await page.getAttribute('#scenery', 'aria-pressed'), 'true')
  await page.keyboard.down('ArrowDown')
  await tick()
  await tick()
  await page.keyboard.up('ArrowDown')
  await tick()
}

async function followHer() {
  const edge = graph.edges.get(photoTargets['clot-gauthier'].encounter)
  await teleportOnPiste(page, edge, 100)
  const steer = driver(graph, [edge.id, edge.to.out[0].id], 100)
  // Match her pace to follow. A player going flat out can pass her.
  const seated = ride === 'board'
  let early = false
  for (let frame = 0; frame < 300; frame++) {
    const r = await read()
    assert.equal(r.line, edge.id)
    const { s } = graph.locate(r.x, r.s, edge.id)
    if (s >= (seated ? 480 : 470)) break
    if (!early && s >= 170) {
      await controls({})
      await shot('follow')
      await press('f')
      await scenery()
      await shoot([]) // In frame, but still on her skis.
      await press('f')
      early = true
    }
    const command = steer(r)
    if (r.speed > (seated ? 13 : 20)) command.brake = true
    await controls(command)
    await tick()
  }
  await controls({})
  assert.ok(early)
  await shot('fall')
  await press('f')
  await shoot([]) // The selfie camera faces uphill.
  await scenery()
  await shoot(['clot-gauthier'], 'clot-gauthier')
  await press('f')
}

async function findTheHollow() {
  await teleportOnPiste(page, graph.edges.get('chantemerle/grand-alpe'), 212)
  const [x, s] = photoTargets['grand-alpe'].at
  for (let frame = 0; frame < 150; frame++) {
    const r = await read()
    if (Math.hypot(x - r.x, s - r.s) < 11) break
    const yaw = Math.atan2(x - r.x, s - r.s) - r.heading
    const error = Math.atan2(Math.sin(yaw), Math.cos(yaw)) - r.turn * 0.15
    await controls({ turn: Math.abs(error) < 0.043 ? 0 : Math.sign(error), brake: r.speed > 13 })
    await tick()
  }
  await controls({})
  await press('f')
  await scenery()
  await shoot(['clot-gauthier', 'grand-alpe'], 'grand-alpe')
  await press('f')
}

try {
  page.setDefaultTimeout(7500)
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.clock.install()
  await page.goto(url + '?start=villeneuve-clot-gauthier' + (basic ? '&basic' : ''))
  await page.click('#welcome-map')
  await begin()
  await followHer()
  await page.clock.resume()
  await page.reload()
  await page.click('#open-passport')
  assert.match(await card.innerText(), /1 \/ 2/)
  await card.locator('button').click()
  assert.deepEqual(await page.locator('#remaining-list li').evaluateAll(rows => rows.map(row => row.dataset.id)), ['grand-alpe'])
  await shot('missing')
  await press('Escape')
  await press('Escape')
  await begin()
  await findTheHollow()
  const notice = page.locator('#reward').getByText('Double take', { exact: true })
  for (let i = 0; i < 100 && !await notice.isVisible(); i++) await tick()
  assert.ok(await notice.isVisible())
  await page.locator('#reward').evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)))
  await shot('notification')
  await page.clock.resume()
  await page.reload()
  await page.click('#open-passport')
  await card.scrollIntoViewIfNeeded()
  assert.match(await card.innerText(), /2 \/ 2/)
  assert.equal(await card.locator('button').count(), 0)
  await shot('earned')
  assert.deepEqual([...errors], [])
  console.log(ride, 'Double take earned across two outings and saved after reload')
} catch (error) {
  await shot('failure')
  console.error([...errors])
  throw error
} finally {
  await close()
}

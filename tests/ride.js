import '../src/setup.js'
import { driverBuild, localEngine, steerToFinish } from './driving.js'
import { starts } from '@nbonamy/3d-snow-sim/explore/index.js'
import { catalog } from './serre/data.js'
import { gameRequests } from './serre/requests.js'
import { chromium } from 'playwright'
import { build, preview } from 'vite'
import assert from 'node:assert/strict'

const folder = localEngine ? '.check/smoke-local' : '.check/smoke'
const outDir = folder + '/build'
await build({ ...driverBuild, base: './', build: { outDir } })
const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
const url = server.resolvedUrls.local[0]
const browser = await chromium.launch({
  args: process.platform === 'darwin' ? ['--use-angle=metal'] : ['--enable-unsafe-swiftshader'],
})
const errors = new Set()
function watch(page) {
  page.setDefaultTimeout(16000)
  page.on('pageerror', (e) => {
    errors.add(e.message)
    console.error(e.stack)
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.add(r.status() + ' ' + r.url())
  })
  return gameRequests(page, url, target => errors.add(target))
}
const shot = (page, name) => page.screenshot({ path: folder + '/' + name + '.jpg', quality: 90 })
const settle = (page) =>
  page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
async function choose(page, start) {
  await page.fill('#start-search', start.name)
  await page.click('#start-results [data-start="' + start.id + '"]')
  assert.equal(await page.textContent('#selected-start b'), start.name)
  assert.equal(await page.getAttribute('#routes [aria-pressed=true]', 'data-slope'), start.id)
}

async function landing(page) {
  await page.waitForSelector('#slopes[open]')
  await page.waitForFunction(() => document.querySelector('#panorama').naturalWidth > 1000)
  const sizes = [
    [1440, 900],
    [1175, 658],
    [992, 720],
    [810, 570],
    [780, 440],
    [665, 375],
    [570, 344],
    [740, 950],
    [521, 911],
    [390, 844],
    [375, 724],
    [320, 568],
  ]
  const welcome = page.locator('#passport-welcome')
  assert(await welcome.isVisible())
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    await settle(page)
    const fits = await welcome.evaluate(dialog => {
      const art = dialog.querySelector('header').getBoundingClientRect()
      const bounds = dialog.getBoundingClientRect()
      const covered = document.elementFromPoint(innerWidth - 8, innerHeight - 8)
      return dialog.contains(covered) && dialog.scrollWidth <= dialog.clientWidth &&
        dialog.scrollHeight <= dialog.clientHeight && (Math.abs(art.width - bounds.width) < 1 ||
          Math.abs(art.height - bounds.height) < 1)
    })
    assert(fits, 'Welcome layout at ' + width + '×' + height)
    if ([1440, 665, 390, 320].includes(width)) await shot(page, 'welcome-' + width)
  }
  await page.keyboard.press('Escape')
  await welcome.waitFor({ state: 'hidden' })
  assert(await page.isVisible('#slopes[open]'))
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    await settle(page)
    const issue = await page.evaluate(() => {
      const ui = [
        '#start',
        '#selected-start',
        '#modes',
        '#weather',
        '#rides',
        '#multiplayer',
        '#slopes-title',
        '#summit-search',
        '#routes [aria-pressed=true] b',
        '#map-links',
        '#open-passport',
        '#map-tools',
      ]
      const boxes = ui
        .map((id) => ({ ...document.querySelector(id).getBoundingClientRect().toJSON(), id }))
        .filter((a) => a.width > 0)
      const problems = []
      for (const [i, a] of boxes.entries()) {
        if (a.left < 0 || a.top < 0 || a.right > innerWidth || a.bottom > innerHeight)
          problems.push(a.id + ' clipped')
        for (const b of boxes.slice(i + 1)) {
          if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top)
            problems.push([a.id, b.id])
        }
      }
      const selected = document.querySelector('#routes [aria-pressed=true]')
      const multiplayer = document.querySelector('#multiplayer')
      if (!parseFloat(getComputedStyle(multiplayer).fontSize) && !multiplayer.querySelector('svg').clientWidth)
        problems.push('empty multiplayer button')
      const rect = selected.getBoundingClientRect()
      if (!selected.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)))
        problems.push('selected pin covered')
      if (document.querySelector('#domain').clientHeight < innerHeight * 0.63) problems.push('map too short')
      return problems
    })
    assert.deepEqual(issue, [], width + '×' + height + ' ' + issue)
    if ([1440, 665, 390, 320].includes(width)) await shot(page, 'start-' + width)
  }
  await page.setViewportSize({ width: 1180, height: 742 })
  await settle(page)
  const width = await page.locator('#panorama').evaluate((el) => el.clientWidth)
  await page.click('#map-in')
  await settle(page)
  assert.ok((await page.locator('#panorama').evaluate((el) => el.clientWidth)) > width)
  await page.click('#map-fit')
  await page.click('.pin[data-count="+"]:visible >> nth=0')
  await page.waitForSelector('#start-group button')
  assert.ok((await page.locator('#start-group button').count()) > 1)
  await page.locator('#start-group button').last().click()
  for (const start of Object.values(starts)) await choose(page, start)
  await page.fill('#start-search', 'Méa')
  assert.match(await page.textContent('#start-results [data-start="villeneuve-mea"]'), /Platter/)
  assert.match(await page.textContent('#start-results [data-start="villeneuve-mea-tapis"]'), /Carpet/)
  await page.fill('#start-search', 'Echaillon')
  await page.keyboard.press('Enter')
  assert.equal(await page.textContent('#selected-start b'), starts.echaillon.name)
  await choose(page, starts.serre)
  console.log(
    Object.keys(starts).length,
    'starts, group, zoom, accent-insensitive search and 12 layouts passed',
  )
}

async function explore(page, events) {
  // Delay one actual gameplay asset to exercise progress and loading.
  const gate = Promise.withResolvers()
  await page.route('**/serre/terrain.bin', async (route) => {
    await gate.promise
    await route.continue()
  })
  await page.click('#start')
  try {
    await page.waitForSelector('body[data-state=loading]')
    assert.deepEqual(await events(), ['serre-che'])
    assert.ok(await page.getByRole('progressbar', { name: /Serre Chevalier/ }).isVisible())
    await shot(page, 'loading')
  } finally {
    gate.resolve()
  }
  await page.waitForSelector('body[data-state=riding][data-run=explore]')
  assert.deepEqual(await events(), [
    'serre-che', { mode: 'explore', multiplayer: false },
  ])
  assert.equal(await page.locator('#load-progress').evaluate((bar) => bar.position), 1)
  assert.ok(await page.isHidden('#loading'))
  await page.waitForSelector('#piste')
  const label = await page.textContent('#piste')
  assert.match(label, /Eftanis/)
  assert.equal(await page.getAttribute('#piste [role=img]', 'data-colour'), 'blue')
  await page.click('#guide')
  const map = page.locator('#resort-map')
  assert.ok(await map.isVisible())
  const transfers = map.locator('#connections li')
  assert.equal(await transfers.count(), 0, 'Forêt is a downhill run away')
  assert.equal(await page.locator('#lift-list button').count(), Object.keys(catalog.lifts).length)
  const before = await page.evaluate(() => window.readLine())
  await page.click('#show-pistes')
  const runs = { ...catalog.pistes, ...catalog.mapPistes }
  assert.equal(await page.locator('#lift-list button').count(), Object.keys(runs).length)
  // The initial destination is the Forêt chair. Its namesake piste is
  // a separate map entry, even though both IDs are villeneuve/foret.
  assert.equal(await page.getAttribute('[data-piste="villeneuve/foret"]', 'aria-pressed'), 'false')
  await page.focus('#lift-search')
  await page.keyboard.type('Cucumelle')
  assert.equal(await page.inputValue('#lift-search'), 'Cucumelle')
  assert.equal(await page.evaluate(() => localStorage.getItem('serre-che.camera')), null)
  await page.locator('#lift-list [data-piste="villeneuve/cucumelle"]').hover()
  assert.deepEqual(await transfers.allTextContents(), ['Vallons'])
  await page.setViewportSize({ width: 900, height: 600 })
  await settle(page)
  assert.deepEqual(await transfers.allTextContents(), ['Vallons'])
  await page.setViewportSize({ width: 1180, height: 742 })
  await settle(page)
  await shot(page, 'route')
  assert.deepEqual(await page.evaluate(() => window.readLine()), before)
  await page.locator('#lift-list [data-piste="villeneuve/cucumelle"]').click()
  await page.waitForFunction(() => document.querySelector('#guide').textContent.includes('Cucumelle'))
  await page.waitForFunction(() => window.runEvents.at(-1) === 'resume')
  assert.deepEqual((await events()).slice(2), ['pause', 'resume'])
  assert.equal(await page.textContent('#piste'), label)
  await page.keyboard.press('l')
  await page.keyboard.press('l')
  assert.ok(await map.isHidden())
  await page.keyboard.press('l')
  await page.fill('#lift-search', 'Foret')
  assert.equal(await transfers.count(), 0)
  await page.keyboard.press('Enter')
  assert.ok(await map.isHidden())
  assert.equal(await page.textContent('#piste'), label)
  await page.keyboard.press('m')
  assert.equal(await page.getAttribute('#audio', 'aria-label'), 'Unmute')
  await page.keyboard.press('m')
  // The summit piste bends east. Leaving it should drop the name while
  // preserving the navigation target, map and normal physics.
  await page.waitForFunction(() => !window.readLine().line)
  const outside = await page.evaluate(() => window.readLine())
  await page.waitForSelector('#piste', { state: 'hidden' })
  await page.keyboard.press('l')
  assert.ok(await map.isVisible())
  await page.keyboard.press('l')
  await page.waitForFunction((t) => window.readLine().time > t + 0.5, outside.time)
  assert.ok(await page.evaluate((x) => window.readLine().travelled > x, outside.travelled))
  await page.keyboard.down('ArrowLeft')
  await page.waitForFunction(() => window.readLine().turn < -0.5)
  await page.keyboard.up('ArrowLeft')
  await page.keyboard.press('Shift')
  await page.waitForFunction(() => document.querySelector('#stance').textContent.includes('Switch'))
  await shot(page, 'switch')
  await page.keyboard.press('r')
  await page.waitForFunction(() => window.readLine().leg === 1)
  await page.keyboard.press('Space')
  await page.waitForFunction(() => window.readLine().air > 0)
  await page.waitForFunction(() => window.readLine().air === 0)
  const camera = page.getByRole('combobox', { name: 'Camera' })
  const mode = () => page.evaluate(() => localStorage.getItem('serre-che.camera'))
  await page.keyboard.down('c')
  await page.keyboard.down('c')
  await page.keyboard.up('c')
  assert.equal(await mode(), 'wide', 'Holding C cycles once from Follow')
  assert.ok(await page.isHidden('#lookout'))
  for (const modifier of ['Control', 'Alt', 'Meta', 'Shift']) {
    await page.keyboard.press(modifier + '+c')
    assert.equal(await mode(), 'wide')
  }
  for (const next of ['first-person', 'follow', 'wide']) {
    await page.keyboard.press('c')
    assert.equal(await mode(), next)
    await settle(page)
    await shot(page, 'camera-' + next)
  }
  await page.keyboard.press('Escape')
  await page.waitForSelector('body[data-state=paused]')
  const paused = await page.evaluate(() => window.readLine())
  await page.keyboard.press('c')
  assert.equal(await camera.inputValue(), 'wide')
  assert.deepEqual(await camera.locator('option').allTextContents(), ['Follow', 'Wide', 'First person'])
  await camera.selectOption('first-person')
  assert.equal(await mode(), 'first-person')
  const resolution = page.getByRole('combobox', { name: 'Resolution' })
  assert.ok(await resolution.isVisible(), 'Pause must expose resolution settings')
  assert.equal(await resolution.inputValue(), 'auto')
  assert.deepEqual(await resolution.locator('option').allTextContents(), ['Auto', '100%', '85%', '70%', '50%'])
  await resolution.focus()
  await page.keyboard.press('1')
  assert.equal(await resolution.inputValue(), '1')
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.getAttribute('body', 'data-state'), 'paused')
  for (const value of ['0.85', '0.5', '0.7']) {
    await resolution.selectOption(value)
    assert.equal(await page.evaluate(() => localStorage.getItem('serre-che.resolution')), value)
  }
  await shot(page, 'resolution')
  await page.waitForTimeout(125)
  assert.deepEqual(await page.evaluate(() => window.readLine()), paused)
  await page.click('#go')
  await page.waitForFunction((t) => window.readLine().time > t, paused.time)
  assert.equal((await events()).filter(e => e.mode).length, 1)
  assert.ok(await resolution.isHidden())
  assert.ok(await camera.isHidden())
  await page.reload()
  await page.click('#start')
  await page.waitForSelector('body[data-state=riding]')
  await page.click('#pause')
  assert.equal(await camera.inputValue(), 'first-person')
  assert.equal(await resolution.inputValue(), '0.7')
  await resolution.selectOption('auto')
  assert.equal(await page.evaluate(() => localStorage.getItem('serre-che.resolution')), 'auto')
  // The next shortcut may arrive before the first frame after resume.
  await camera.focus()
  await page.keyboard.press('Escape')
  await page.keyboard.press('c')
  assert.equal(await mode(), 'follow')
  await page.keyboard.press('p')
  assert.equal(await camera.inputValue(), 'follow')
  console.log('Camera cycle, pause settings, persistence and return to Follow and Auto passed')
  await page.click('#slope')
  console.log('Loading, lift and piste maps, switch, recovery, jump and pause passed')
}

async function compactPause(page) {
  const portrait = page.viewportSize()
  await page.setViewportSize({ width: 512, height: 300 })
  await choose(page, starts.oree)
  await page.tap('#rides [data-ride=board]')
  await page.tap('#start')
  await page.tap('#pause')
  await page.waitForSelector('body[data-state=paused]')
  // The ski day wraps onto a second row and pushes the piste button up.
  for (const [width, height] of [[320, 300], [390, 300], [480, 270], [512, 300]]) {
    await page.setViewportSize({ width, height })
    await settle(page)
    const slope = await page.locator('#slope').boundingBox()
    const nav = await page.locator('nav').boundingBox()
    for (const name of ['Camera', 'Resolution']) {
      const box = await page.getByRole('combobox', { name }).boundingBox()
      assert.ok(box.height >= 44, name + ' needs a full touch target')
      assert.ok(slope.y - box.y - box.height >= 8, name + ' must clear the piste button at ' + width)
      assert.ok(nav.x - box.x - box.width >= 8, name + ' must clear the toolbar at ' + width)
    }
  }
  await shot(page, 'compact-pause')
  const slope = await page.locator('#slope').boundingBox()
  await page.touchscreen.tap(slope.x + slope.width / 2, slope.y + 1)
  await page.waitForSelector('#slopes[open]')
  await page.setViewportSize(portrait)
}

async function touch(page) {
  await page.goto(url + '?basic')
  await page.tap('#welcome-map')
  assert(!await page.isVisible('#passport-welcome'))
  await compactPause(page)
  for (const [start, weather, night, ride] of [
    [starts.prorel, 'snow', false, 'skis'],
    [starts.yret, 'fog', false, 'board'],
    [starts.foret, 'sunny', true, 'skis'],
  ]) {
    await choose(page, start)
    await page.tap('#rides [data-ride=' + ride + ']')
    await page.tap('#weather [data-weather=' + weather + ']')
    if ((await page.getAttribute('#night', 'aria-pressed')) !== String(night)) await page.tap('#night')
    await page.tap('#start')
    await page.waitForSelector('body[data-state=riding][data-slope="' + start.id + '"]')
    const data = await page.evaluate(() => ({ ...document.body.dataset }))
    assert.equal(data.mode, 'basic')
    assert.equal(data.ride, ride)
    assert.equal(data.weather, weather)
    assert.equal(data.night, String(night))
    assert.ok(await page.isVisible('#jump'))
    assert.ok(await page.isVisible('#guide'))
    assert.ok(await page.isVisible('#piste'))
    await shot(page, 'phone-' + start.id)
    const cdp = await page.context().newCDPSession(page)
    const finger = (type, x, y) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x == null ? [] : [{ x, y }] })
    await finger('touchStart', 150, 320)
    await finger('touchMove', 260, 320)
    await page.waitForFunction(() => window.readLine().turn > 0.5)
    await finger('touchMove', 150, 420)
    const speed = await page.evaluate(() => window.readLine().speed)
    await page.waitForFunction((before) => window.readLine().speed < before - 0.8, speed)
    await finger('touchEnd')
    await page.tap('#restart')
    await page.waitForFunction(() => window.readLine().leg === 1)
    const text = await page.locator('#guide small').boundingBox()
    await page.touchscreen.tap(text.x + text.width / 2, text.y + text.height / 2)
    await page.waitForSelector('#resort-map[open]')
    if (start === starts.prorel) {
      const map = page.locator('#resort-map canvas')
      const frame = await map.boundingBox()
      const pinch = (type, gap) => cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: [-1, 1].map((sign, id) => ({
          id, x: frame.x + frame.width / 2 + sign * gap, y: frame.y + frame.height / 2,
        })),
      })
      await pinch('touchStart', 32)
      await pinch('touchMove', 80)
      await finger('touchEnd')
      assert.ok(await map.isVisible(), 'Pinching must not select a destination')
      assert.ok(await map.evaluate(el => parseFloat(el.style.backgroundSize) > 200))
      await page.tap('#resort-fit')
      await page.fill('#lift-search', 'Bachas')
      assert.deepEqual(await page.locator('#connections li').allTextContents(), ['Rocher Blanc', 'Combes', 'Vallons'])
      const via = await page.locator('#connections').boundingBox()
      const chart = await page.locator('#resort-map canvas').boundingBox()
      assert.ok(via.y >= chart.y + chart.height)
      assert.ok(await page.locator('#connections').evaluate(el => el.scrollWidth <= el.clientWidth))
      await shot(page, 'phone-transfers')
    }
    await cdp.detach()
    assert.ok(!(await page.locator('#unvisited').isChecked()))
    await page.tap('#unvisited')
    assert.ok(await page.locator('#unvisited').isChecked())
    if (start === starts.prorel) {
      await page.tap('#map-teleport')
      await page.tap('[data-lift="monetier/bachas"]')
      await page.waitForFunction(() => window.readLine().exit === 'monetier/bachas-exit')
      assert.equal(await page.textContent('#piste span:last-child'), 'Eychauda')
      assert.equal(await page.getAttribute('body', 'data-weather'), weather)
    } else await page.tap('#map-close')
    await page.tap('#pause')
    assert.equal(await page.getByRole('combobox', { name: 'Resolution' }).inputValue(), 'auto')
    const camera = page.getByRole('combobox', { name: 'Camera' })
    await camera.tap()
    await camera.selectOption(ride === 'skis' ? 'wide' : 'first-person')
    await page.tap('#go')
    await page.waitForSelector('body[data-state=riding]')
    await page.tap('#pause')
    assert.equal(await camera.inputValue(), ride === 'skis' ? 'wide' : 'first-person')
    assert.equal(await page.textContent('#day-lifts'), '0')
    assert.ok(await page.isVisible('#ski-day'))
    await page.tap('#slope')
  }
  console.log('Touch drag, brake and restart in snow, fog and night with both rides passed')
}

async function park(page) {
  await page.clock.install()
  await page.goto(url + '?basic')
  await page.tap('#modes [data-run=freestyle]')
  await page.tap('#start')
  await steerToFinish(page)
  await page.clock.pauseAt(new Date((await page.evaluate(() => Date.now())) + 200))
  const tick = () => page.clock.fastForward(50)
  const cdp = await page.context().newCDPSession(page)
  const hold = async (id) => {
    const b = await page.locator(id).boundingBox()
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }],
    })
  }
  const release = () => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  async function spin(after, grab = false) {
    await hold('#jump')
    for (let i = 0; i < 620; i++) {
      await tick()
      if (
        (await page.textContent('#jump')) === 'Release' &&
        (await page.evaluate(() => window.readLine().s)) > after
      ) break
    }
    assert.equal(await page.textContent('#jump'), 'Release')
    // Hold Shift on the approach. The grab should count as part of this
    // Luc Alphand combo without a second keydown in the air.
    if (grab) await page.keyboard.down('ShiftRight')
    await release()
    for (let i = 0; i < 40 && (await page.isHidden('#spin')); i++) await tick()
    assert.ok(await page.isVisible('#spin'))
    await hold('#spin')
    for (let i = 0; i < 25; i++) {
      await tick()
      if (parseInt(await page.textContent('#move')) >= 160) break
    }
    await release()
    if (grab) await page.keyboard.up('ShiftRight')
    for (let i = 0; i < 50 && (await page.evaluate(() => window.readLine().air)) > 0; i++) await tick()
  }
  await spin(210)
  await shot(page, 'park')
  assert.match(await page.textContent('#move'), /180/)
  assert.notEqual(await page.textContent('time'), '0 pts')
  assert.ok(await page.isHidden('#grab'))
  assert.ok(await page.isHidden('#spin'))
  const score = async (id) => parseInt((await page.textContent(id)).replaceAll(',', ''))
  const first = await score('time')
  // A 150 ms tap on this runout gives about 0.7 s of air between the two kickers.
  for (let i = 0; i < 180 && (await page.evaluate(() => window.readLine().s)) < 360; i++) await tick()
  assert.equal(await page.textContent('#run-stat'), 'Next ×1.25')
  await hold('#jump')
  for (let i = 0; i < 3; i++) await tick()
  await release()
  for (let i = 0; i < 12; i++) await tick()
  assert.equal(await page.textContent('#jump'), 'Tuck')
  for (let i = 0; i < 8 && (await page.textContent('#jump')) === 'Tuck'; i++) await tick()
  assert.equal(await page.textContent('#jump'), 'Jump')
  assert.equal(await page.textContent('#run-stat'), 'Next ×1.25')
  assert.ok(await page.isHidden('#callout.lost'))
  assert.equal(await score('time'), first)
  await spin(420, true)
  const trick = 'Switch 180 + Mute grab'
  assert.equal(await page.textContent('#move'), trick)
  const firstAward = await score('#award')
  // Both awards round independently. Undo the first rounding on a perfect landing.
  const base = (await page.isVisible('#perfect')) ? Math.round(firstAward / 1.5) * 1.5 : firstAward
  for (let i = 0; i < 26; i++) await tick()
  assert.ok(await page.isVisible('#combo'))
  assert.equal(await page.textContent('#combo'), 'Combo ×1.25')
  assert.equal(await page.textContent('#move'), trick)
  const finalAward = await score('#award')
  assert.equal(finalAward, Math.round(base * 1.25))
  assert.equal(await score('time'), first + finalAward)
  await shot(page, 'combo')
  await cdp.detach()
  console.log('Freestyle touch takeoff, rotation, grab and combo scoring on Luc Alphand passed')
}

let page
try {
  page = await browser.newPage()
  const events = await watch(page)
  await page.goto(url)
  assert.match(await page.getAttribute('meta[name="snow-engine"]', 'content'), /^[0-9a-f]{16}$/)
  await landing(page)
  await explore(page, events)
  await page.close()
  page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  await watch(page)
  await touch(page)
  await park(page)
  assert.deepEqual([...errors], [])
} catch (error) {
  if (page && !page.isClosed()) {
    await shot(page, 'failure')
    console.error(
      await page
        .evaluate(() => [
          document.body.dataset,
          document.querySelector('#move').textContent,
          window.readLine?.(),
        ])
        .catch(() => null),
    )
  }
  throw error
} finally {
  await browser.close()
  await server.close()
}

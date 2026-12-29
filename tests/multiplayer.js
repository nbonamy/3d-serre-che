import assert from 'node:assert/strict'
import { build, preview } from 'vite'
import { chromium } from 'playwright'
import { driverBuild } from './driving.js'
import { gameRequests } from './serre/requests.js'

const folder = '.check/multiplayer'
const outDir = folder + '/build'
await build({ ...driverBuild, base: './', build: { outDir } })
const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
const url = server.resolvedUrls.local[0]
const browser = await chromium.launch({
  args: [
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    process.platform === 'darwin' ? '--use-angle=metal' : '--enable-unsafe-swiftshader',
  ],
})
const errors = new Set()
async function pair(staticCopy = false) {
  // With the relay, use independent cookie jars. Without it, simulate a
  // plain static host and connect two tabs in the same browser profile.
  const profile = await browser.newContext()
  const host = await profile.newPage()
  const guest = staticCopy ? await profile.newPage() : await browser.newPage()
  const both = (fn) => Promise.all([host, guest].map(fn))
  const events = page => page.evaluate(() => window.runEvents)
  const state = (name) => both((page) => page.waitForSelector('body[data-state="' + name + '"]'))
  const shot = (page, name) => page.screenshot({ path: folder + '/' + name + '.jpg', quality: 90 })
  const start = async () => {
    const lobby = await both(events)
    await host.click('#start')
    await state('countdown')
    assert.deepEqual(await both(events), lobby)
    await state('riding')
    const mode = await host.getAttribute('body', 'data-run')
    assert.deepEqual(await both(events), lobby.map(log => [...log, { mode, multiplayer: true }]))
  }
  const pause = async () => {
    await guest.keyboard.press('Escape')
    await state('paused')
    assert.ok(await guest.isDisabled('#go'))
  }
  const back = async () => {
    await pause()
    await host.click('#slope')
    await state('welcome')
    await both((page) => page.waitForSelector('#slopes[open]'))
    for (const log of await both(events)) assert.equal(log.at(-1), 'quit')
  }
  const choose = async (term, id) => {
    await host.fill('#start-search', term)
    await host.click('#start-results [data-start="' + id + '"]')
    const name = await host.textContent('#selected-start b')
    await guest.waitForFunction((s) => document.querySelector('#selected-start b').textContent === s, name)
  }
  const read = (page) => page.evaluate(() => window.readLine())
  try {
    await both(async (page) => {
      page.setDefaultTimeout(18000)
      await page.setViewportSize({ width: 980, height: 640 })
      page.on('pageerror', (err) => {
        errors.add(String(err))
        console.error(err)
      })
      await gameRequests(page, url, target => errors.add(target))
      if (staticCopy)
        await page.route(url, (route) =>
          route.request().method() === 'HEAD' ? route.fulfill({ status: 200, body: '' }) : route.continue(),
        )
      await page.addInitScript(() => {
        const WS = window.WebSocket
        window.WebSocket = class extends WS {
          constructor(...args) {
            super(...args)
            if (this.url.endsWith('/serre-che-room')) window.gameSocket = this
          }
        }
      })
      await page.goto(url + (staticCopy ? '' : '?basic'))
      await page.waitForSelector('#slopes[open]')
      if (await page.isVisible('#welcome-map')) await page.click('#welcome-map')
      await page.click('#multiplayer')
    })
    await host.click('#create-game')
    await host.waitForSelector('body[data-room=host]')
    assert.equal(await host.evaluate(() => !!window.gameSocket), !staticCopy)
    assert.ok(await host.isDisabled('#start'))
    const code = await host.textContent('#room-code')
    assert.match(code, /^[A-HJ-NP-Z2-9]{6}$/)
    await guest.fill('#invite-code', code.toLowerCase())
    await guest.click('#join-game button')
    await guest.waitForSelector('body[data-room=guest]')
    await host.waitForSelector('#start:enabled')
    for (const selector of [
      '#start', '#start-search', '[data-ride=board]', '[data-run=freestyle]', '[data-weather=snow]', '#night',
    ])
      assert.ok(await guest.isDisabled(selector), selector)
    await choose('Plan de', 'aravet')
    assert.deepEqual(await both(events), [['serre-che'], ['serre-che']])
    if (!staticCopy) {
      await shot(host, 'room')
      await guest.setViewportSize({ width: 390, height: 844 })
      await shot(guest, 'phone')
      await guest.setViewportSize({ width: 980, height: 640 })
    }
    await start()
    await both((page) => page.waitForSelector('#board:visible'))
    assert.match(await host.textContent('#board'), /Forêt/)
    assert.equal((await read(guest)).leg, 0)
    await host.keyboard.press('e')
    await host.waitForFunction(() => window.readLine().exit === 'hub/return')
    await guest.waitForFunction(() => document.querySelector('#duel-mark').textContent === 'Eftanis')
    assert.equal((await read(guest)).leg, 0)
    assert.ok(await guest.isVisible('#duel-scores'))
    if (!staticCopy) {
      await shot(guest, 'other-lift')
      await guest.keyboard.press('l')
      await guest.waitForSelector('#resort-map[open]')
      await guest.waitForFunction(() => window.readLine().braking > 0.5)
      await guest.waitForFunction(() => {
        for (const selector of ['#route-map', '#resort-map canvas']) {
          const canvas = document.querySelector(selector)
          const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height)
          let blue = 0
          for (let i = 0; i < data.length; i += 4)
            if (data[i] === 38 && data[i + 1] === 173 && data[i + 2] === 255) blue++
          if (blue < 35) return false
        }
        return true
      })
      await shot(guest, 'route')
      await guest.keyboard.press('Escape')
    }
    await guest.click('#board')
    await guest.waitForFunction(() => window.readLine().exit === 'hub/return')
    for (const r of await both(read)) assert.equal(r.leg, 1)
    await guest.keyboard.press('l')
    await guest.click('#map-teleport')
    await guest.fill('#lift-search', 'Yret')
    await guest.click('[data-lift="monetier/yret"]')
    await guest.waitForFunction(() => window.readLine().exit === 'monetier/yret-crest')
    await host.waitForFunction(() => document.querySelector('#duel-mark').textContent === 'Rouge Yret')
    assert.equal((await read(host)).leg, 1)
    assert.equal((await read(guest)).leg, 2)
    if (!staticCopy) {
      // The guest can take a selfie from first person while the host keeps
      // riding in the other sector. Each has their own camera and passport.
      const before = await read(host)
      await guest.keyboard.press('c')
      await guest.keyboard.press('c')
      await guest.keyboard.press('f')
      await guest.waitForSelector('#lookout.photograph[open]')
      await guest.waitForFunction(() => window.readLine().braking > 0.5)
      await guest.keyboard.press('Space')
      await guest.waitForSelector('#download-shot[href]')
      await guest.keyboard.press('b')
      await guest.waitForSelector('#photo-grid button')
      await host.waitForFunction(t => window.readLine().time > t + 0.5, before.time)
      assert.equal(await guest.locator('#photo-grid button').count(), 1)
      await host.keyboard.press('b')
      await host.click('[data-page=photos]')
      await host.waitForSelector('.passport-empty')
      await host.waitForFunction(() => window.readLine().braking > 0.5)
      assert.equal(await host.locator('#photo-grid button').count(), 0)
      await host.keyboard.press('Escape')
      await guest.keyboard.press('Escape')
      await guest.keyboard.press('Escape')
      await state('riding')
      await both(page => page.waitForFunction(() => window.readLine().braking < 0.1))
    }
    console.log(
      staticCopy ? 'SharedWorker' : 'WebSocket',
      'independent boardings, teleport, partner HUD and shared start passed',
    )
    await back()
    if (staticCopy) return
    await choose('Echaillon', 'echaillon')
    await start()
    await guest.waitForSelector('#board:visible', { timeout: 45000 })
    await guest.keyboard.press('e')
    await guest.waitForSelector('#lunch[open]')
    await host.waitForFunction(() => document.querySelector('#duel-mark').textContent === 'L’Échaillon')
    const prior = await both(read)
    await guest.click('#ardoise button:nth-child(3)')
    await host.waitForFunction((t) => window.readLine().time > t + 0.5, prior[0].time)
    assert.equal((await read(guest)).time, prior[1].time)
    await guest.keyboard.press('e')
    await guest.waitForFunction(() => window.readLine().line === 'villeneuve/restaurant-return')
    await guest.evaluate(() => window.gameSocket.close())
    await state('paused')
    await host.waitForSelector('#go:enabled')
    await host.click('#go')
    await state('riding')
    await guest.keyboard.press('r')
    await guest.waitForFunction(() => window.readLine().leg > 0)
    await back()
    for (const log of await both(events)) {
      assert.equal(log.filter(entry => entry.mode).length, 2, 'Reconnect must resume the same outing')
      assert.deepEqual(log.slice(-4), ['pause', 'resume', 'pause', 'quit'])
    }
    console.log('Lunch, disconnect, reconnect, recovery and return to shared lobby passed')
    await choose('Vallons', 'villeneuve-vallons')
    await start()
    await both(page => page.waitForSelector('#board:visible'))
    await guest.keyboard.press('e')
    await guest.waitForFunction(() => window.readLine().exit === 'monetier/corneilles')
    await host.waitForFunction(() => document.querySelector('#duel-mark').textContent === 'Off piste')
    assert.equal((await read(host)).leg, 0)
    await host.keyboard.press('e')
    await host.waitForFunction(() => window.readLine().exit === 'monetier/corneilles')
    await guest.waitForFunction(() => document.querySelector('#duel-mark').textContent === 'Off piste')
    await guest.keyboard.press('r')
    await guest.waitForFunction(() => window.readLine().leg === 2)
    assert.equal((await read(host)).leg, 1)
    assert.equal((await read(guest)).exit, 'monetier/corneilles')
    console.log('Both players hiked and recovered independently at the summit')
    await back()
    for (const log of await both(events))
      assert.equal(log.filter(entry => entry.mode).length, 3, 'Walking and recovery stay in the same outing')
    await host.click('#modes [data-run=race]')
    await host.click('#rides [data-ride=board]')
    await host.click('#weather [data-weather=snow]')
    await host.click('#night')
    await guest.waitForSelector('#night[aria-pressed=true]')
    assert.ok(await guest.isVisible('#weather [data-weather=snow][aria-pressed=true]'))
    await start()
    await both((page) =>
      page.waitForSelector('body[data-slope=alphand][data-ride=board][data-night=true][data-weather=snow][data-run=race]'),
    )
    await host.waitForFunction(() => window.readLine().time > 0.6)
    await host.keyboard.press('c')
    await guest.keyboard.press('f')
    assert.ok(await guest.isHidden('#lookout'))
    await pause()
    assert.deepEqual(await both(page => page.getByRole('combobox', { name: 'Camera' }).inputValue()),
      ['wide', 'first-person'])
    await guest.click('#exit-room')
    await guest.waitForSelector('body:not([data-room]) #multiplayer')
    await host.waitForSelector('body[data-room=host] #start:disabled')
    await host.click('#leave-lobby')
    await host.waitForSelector('body:not([data-room]) #multiplayer')
    console.log('Alphand race, night, board and return to solo passed')
  } catch (error) {
    await both(async (page, i) => {
      await shot(page, 'failure-' + i)
      console.error(
        await page.evaluate(() => {
          const q = (s) => document.querySelector(s)?.textContent.trim()
          return [document.body.dataset, q('#room-error'), q('#room-notice'), q('#duel-mark'), q('#board')]
        }),
      )
    })
    throw error
  } finally {
    await both((page) => page.close())
    await profile.close()
  }
}
try {
  await pair()
  await pair(true)
  assert.deepEqual([...errors], [])
} finally {
  await browser.close()
  await server.close()
}

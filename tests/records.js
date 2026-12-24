import { driverBuild, steerToFinish } from './driving.js'
import { gameRequests } from './serre/requests.js'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { build, preview } from 'vite'

const folder = '.check/arcade'
const outDir = folder + '/build'
await build({ ...driverBuild, base: './', build: { outDir } })
const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({
  args: process.platform === 'darwin' ? ['--use-angle=metal'] : ['--enable-unsafe-swiftshader'],
})
const url = server.resolvedUrls.local[0]
const errors = []
const page = await browser.newPage({ viewport: { width: 940, height: 610 } })
const capture = (name) => page.screenshot({ path: folder + '/' + name + '.jpg', quality: 90 })
const best = () => page.evaluate(() => JSON.parse(localStorage.getItem('serre-che.best.alphand-race-skis')))
page.on('pageerror', (e) => errors.push(e.message))
const events = await gameRequests(page, url, target => errors.push(target))
try {
  await page.clock.install()
  await page.goto(url + '?basic')
  await page.click('#welcome-map')
  await page.click('#modes [data-run=race]')
  await page.click('#records')
  await page.waitForFunction(() => document.querySelector('#board-status').textContent === 'No records yet.')
  await page.click('#done')
  await page.click('#start')
  await steerToFinish(page)
  await page.clock.pauseAt(new Date((await page.evaluate(() => Date.now())) + 250))
  let finished = false
  let pending = false
  for (let frame = 0; frame < 4500; frame++) {
    await page.clock.fastForward(100)
    if (frame % 5 !== 0) continue
    const state = await page.evaluate(() => [
      document.body.dataset.state,
      document.querySelector('#penalty').textContent,
    ])
    if (state[1].endsWith('pending')) pending = true
    if (state[0] === 'finished') {
      finished = true
      break
    }
    if (frame % 400 === 0) console.log(Math.round(await page.evaluate(() => window.readLine().s)), 'm')
  }
  assert.ok(finished)
  assert.ok(pending)
  await page.clock.resume()
  await page.waitForSelector('#arcade.celebrating[open]')
  assert.deepEqual(await events(), [
    'serre-che', { mode: 'race', multiplayer: false }, 'finish',
  ])
  assert.equal(await best(), null)
  assert.equal(await page.evaluate(() => document.activeElement.id), 'initials')
  assert.equal(await page.textContent('#done'), 'Skip')
  const [minutes, seconds] = (await page.textContent('#record-value')).split(':')
  const value = Math.round((Number(minutes) * 60 + Number(seconds)) * 1000)
  assert.ok(value > 30000)
  await page.keyboard.type('x1')
  assert.ok(await page.isDisabled('#post-run button'))
  await page.keyboard.press('Enter')
  assert.equal(await best(), null)
  await page.keyboard.type('r')
  assert.equal(await page.inputValue('#initials'), 'X1R')
  await capture('personal')
  // Refuse the first transaction. A failed save must leave no phantom
  // best and a retry must be able to persist the exact same finish.
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (...args) {
      IDBObjectStore.prototype.put = put
      const req = put.apply(this, args)
      this.transaction.abort()
      return req
    }
  })
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => document.querySelector('#post-run button').textContent === 'Retry')
  assert.equal(await best(), null)
  await page.click('#post-run button')
  await page.waitForSelector('#scores .mine button')
  assert.equal((await events()).length, 3)
  assert.deepEqual(await best(), { name: 'X1R', value })
  assert.equal(await page.locator('#scores li').count(), 1)
  await page.click('[data-scope=mine]')
  const id = await page.locator('#scores .mine button').getAttribute('data-id')
  const ghost = await page.evaluate(
    (id) =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open('serre-che.records')
        req.onerror = () => reject(req.error)
        req.onsuccess = () => {
          const db = req.result
          const read = db.transaction('ghosts').objectStore('ghosts').get(id)
          read.onsuccess = () => {
            resolve(read.result)
            db.close()
          }
        }
      }),
    id,
  )
  assert.ok(ghost.frames.every((frame) => frame.length === 16))
  const [, hits, gates] = (await page.textContent('#result')).match(/(\d+)\/(\d+) gates/)
  assert.ok(Number(hits) < Number(gates))
  assert.equal(value, ghost.frames.at(-1)[0] + (gates - hits) * 2000)
  console.log('Saved', value, 'ms including missed gates and', ghost.frames.length, 'frames')
  await capture('records')
  await page.reload()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.click('#modes [data-run=race]')
  await page.click('#records')
  await page.click('#scores .mine button')
  await page.waitForSelector('#remove-ghost')
  assert.equal(await page.getAttribute('#scores .mine button', 'aria-pressed'), 'true')
  await capture('phone')
  await page.click('#done')
  await page.click('#start')
  await page.waitForSelector('#ghost-gap')
  await page.keyboard.press('r')
  await page.keyboard.down('ArrowDown')
  await page.waitForFunction(() => document.querySelector('#ghost-gap').textContent.includes('X1R · -'))
  await page.keyboard.up('ArrowDown')
  await capture('ghost')
  await page.keyboard.press('Escape')
  const gap = await page.textContent('#ghost-gap')
  assert.deepEqual(await events(), [
    'serre-che', { mode: 'race', multiplayer: false }, { mode: 'race', multiplayer: false }, 'pause',
  ])
  await page.waitForTimeout(140)
  assert.equal(await page.textContent('#ghost-gap'), gap)
  await page.click('#slope')
  await page.click('#records')
  await page.click('#remove-ghost')
  assert.ok(await page.isHidden('#remove-ghost'))
  await page.click('#done')
  await page.click('#modes [data-run=freestyle]')
  await page.click('#records')
  await page.waitForFunction(() => document.querySelector('#board-status').textContent === 'No records yet.')
  assert.deepEqual(errors, [])
  console.log('Reload, phone playback, gap, pause, removal and separate event boards passed')
} catch (error) {
  console.error(errors)
  await capture('failure')
  throw error
} finally {
  await browser.close()
  await server.close()
}

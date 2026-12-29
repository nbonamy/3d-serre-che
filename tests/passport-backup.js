import '../src/setup.js'
// Run with node tests/passport-backup.js. The test only uses disposable browser profiles.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium, webkit } from 'playwright'
import { build, preview } from 'vite'
import { passportKey } from '@nbonamy/3d-snow-sim/explore/adventure/storage.js'
import { gameRequests } from './serre/requests.js'

const outDir = '.check/passport-backup/build'
const site = process.argv[2]
if (!site) await build({ base: './', build: { outDir }, logLevel: 'error' })
const server = site ? null : await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
const root = site || server.resolvedUrls.local[0]
const url = root + 'passport/'
const json = value => ({ name: 'passport.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(value)) })

async function test(agent) {
  const browser = await agent.launch()
  const touch = agent === webkit, errors = []
  async function profile() {
    const page = await browser.newPage({ serviceWorkers: 'block', isMobile: touch, hasTouch: touch,
      viewport: touch ? { width: 375, height: 812 } : { width: 1140, height: 850 } })
    page.setDefaultTimeout(15000)
    page.on('pageerror', e => errors.push(e.message))
    page.on('response', r => { if (r.status() >= 400) errors.push(r.url()) })
    await gameRequests(page, root, target => errors.push(target))
    page.on('request', req => {
      if (req.method() !== 'GET' || (page.url() === url && req.url().includes('/api/'))) errors.push(req.url())
    })
    await page.goto(url)
    await page.waitForSelector('#import:enabled')
    assert.equal(await page.getAttribute('meta[name=robots]', 'content'), 'noindex,nofollow,noarchive')
    assert(await page.isDisabled('#export'))
    return page
  }
  async function download(page) {
    const [file] = await Promise.all([page.waitForEvent('download'), page.click('#export')])
    assert.match(file.suggestedFilename(), /^serre-che-passport-.*\.json$/)
    return JSON.parse(await readFile(await file.path(), 'utf8'))
  }
  async function load(page, data) {
    const [picker] = await Promise.all([page.waitForEvent('filechooser'), page.click('#import')])
    await picker.setFiles(json(data))
  }
  try {
    const page = await profile()
    // Backups from the original tool contain ordinary JPEGs encoded in JSON.
    const photos = await page.evaluate(() => {
      const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d')
      canvas.width = 120
      canvas.height = 80
      return Array.from({ length: 25 }, (_, i) => {
        ctx.fillStyle = 'hsl(' + i * 13 + ' 64% 42%)'
        ctx.fillRect(0, 0, 120, 80)
        const jpeg = canvas.toDataURL('image/jpeg').split(',')[1]
        return { date: 1701000000000 + i, selfie: true, piste: 'Photo ' + i,
          area: 'Villeneuve', sector: 'villeneuve', altitude: 2180, file: jpeg, thumbnail: jpeg }
      })
    })
    const seed = { format: 'serre-che-passport-and-photos/v1', raw: JSON.stringify({ stamps: ['lunch'], rides: ['skis'] }),
      photos: photos.slice(0, 2) }
    const raw = () => page.evaluate(key => localStorage.getItem(key), passportKey)
    await load(page, seed)
    await page.waitForSelector('#apply:enabled')
    assert.equal(await raw(), null)
    await page.click('#cancel')
    assert.equal(await raw(), null)
    assert(!(await page.evaluate(() => indexedDB.databases().then(dbs => dbs.some(db => db.name === 'serre-che.album')))))
    await load(page, seed)
    await page.click('#apply')
    await page.waitForSelector('#export:enabled')
    const first = await download(page)
    assert.deepEqual(first.photos, seed.photos.toReversed())
    const extra = {
      ...seed,
      raw: JSON.stringify({ guests: ['santa', 'yeti'], stamps: ['portrait'], photoTargets: ['grand-alpe'] }),
      photos: [photos[1], photos[2]],
    }
    // Both resorts run the same importer. A file from another mountain must
    // leave every badge and photo here intact, even when some IDs coincide.
    await load(page, { ...extra, format: 'les-arcs-passport-and-photos/v1' })
    await page.waitForSelector('#error:not(:empty)')
    assert.equal(await page.isVisible('#apply:enabled'), false)
    assert.deepEqual(await download(page), first)
    await load(page, extra)
    await page.waitForSelector('#grid img')
    assert.equal(await page.locator('#grid img').count(), 1)
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    // A changed book must cancel the entire import, including all photos.
    await page.evaluate(key => localStorage.setItem(key, JSON.stringify({
      stamps: ['lunch', 'snap'], photoTargets: ['clot-gauthier'],
    })), passportKey)
    await page.click('#apply')
    await page.waitForSelector('#error:not(:empty)')
    assert.match(await page.textContent('#error'), /another|changed/)
    assert.deepEqual((await download(page)).photos, first.photos)
    await load(page, extra)
    await page.click('#apply')
    await page.waitForSelector('#export:enabled')
    const saved = await download(page)
    assert.deepEqual(saved.photos, photos.slice(0, 3).reverse())
    assert.deepEqual(JSON.parse(saved.raw).stamps, ['lunch', 'snap', 'portrait'])
    assert.deepEqual(JSON.parse(saved.raw).photoTargets, ['clot-gauthier', 'grand-alpe'])
    await load(page, saved)
    await page.waitForFunction(() => document.querySelector('#status').textContent.includes('already'))
    assert.deepEqual(await download(page), saved)
    await load(page, { ...extra, photos: [{ ...photos[3], file: '/9j/AAAA/9k=' }] })
    await page.waitForSelector('#error:not(:empty)')
    assert.deepEqual(await download(page), saved)
    // An exported file opens in an independent profile and in the real game.
    const fresh = await profile()
    await load(fresh, saved)
    await fresh.click('#apply')
    await fresh.waitForSelector('#export:enabled')
    const copy = await download(fresh)
    assert.deepEqual(copy.photos, saved.photos)
    assert.deepEqual(JSON.parse(copy.raw), JSON.parse(saved.raw))
    await fresh.goto(root)
    await fresh.click('#discover-passport')
    for (const id of ['santa', 'yeti', 'lunch', 'snap', 'portrait', 'double-take']) {
      assert(await fresh.isVisible('[data-badge="' + id + '"].earned'), id)
    }
    await fresh.click('[data-page=photos]')
    await fresh.waitForSelector('#photo-grid button')
    assert.equal(await fresh.locator('#photo-grid button').count(), 3)
    await fresh.locator('#photo-grid img').evaluateAll(imgs => Promise.all(imgs.map(img => img.decode())))
    await load(page, { ...seed, photos: photos.slice(1) })
    await page.waitForSelector('#grid img')
    assert.equal(await page.locator('#grid input:checked').count(), 21)
    assert.equal(await page.locator('#grid input:disabled').count(), 1)
    await page.click('#apply')
    await page.waitForSelector('#export:enabled')
    const full = await download(page)
    assert.equal(full.photos.length, 24)
    assert.deepEqual(full.photos.slice(-3), saved.photos)
    await load(page, { ...seed, photos: photos.slice(1) })
    await page.waitForSelector('#grid a')
    assert(!await page.isVisible('#apply'))
    assert.deepEqual(errors, [])
    console.log(agent.name(), 'file import, cancel, concurrent save, export, duplicates, game reload and full album passed')
  } finally { await browser.close() }
}

try {
  await test(chromium)
  await test(webkit)
} finally { await server?.close() }

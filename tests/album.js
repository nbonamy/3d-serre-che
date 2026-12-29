import assert from 'node:assert/strict'
import { webkit } from 'playwright'
import { browserRide } from './serre/browser.js'

const safari = process.argv.includes('--webkit')
const folder = '.check/album-limit' + (safari ? '-webkit' : '')
const { page, url, errors, close, shot } = await browserRide(folder, safari ? webkit : undefined)
const click = selector => page.click(selector, { timeout: 5000 })
async function openPhotoMode() {
  await page.goto(url + '?basic')
  await page.waitForSelector('#slopes[open]')
  if (await page.isVisible('#welcome-map')) await click('#welcome-map')
  await click('#start')
  await page.waitForSelector('body[data-state=riding]')
  await page.getByRole('button', { name: 'Photo mode' }).click()
}
async function capture() {
  await click('#shutter')
  await page.waitForSelector('#download-shot[href]', { timeout: 5000 })
  return page.textContent('#photo-result span')
}
async function download() {
  const [file] = await Promise.all([page.waitForEvent('download'), click('#download-shot')])
  assert.equal(await file.failure(), null)
  assert.match(file.suggestedFilename(), /\.jpg$/)
}

try {
  await page.setViewportSize({ width: 375, height: 724 })
  await openPhotoMode()
  for (let i = 0; i < 24; i++) {
    assert.equal(await capture(), 'Saved to passport')
    await page.keyboard.press('ArrowRight')
  }
  assert.match(await capture(), /Album full/)
  assert.equal(await page.textContent('#download-shot'), 'Download to keep')
  await shot('full')
  await download()
  await page.reload()
  await click('#open-passport')
  await click('[data-page=photos]')
  await page.waitForSelector('#photo-grid button')
  assert.equal(await page.locator('#photo-grid button').count(), 24)
  await page.locator('#photo-grid button').last().click()
  await page.locator('#photo-detail img').evaluate(image => image.decode())
  await click('#remove-photo')
  await click('#remove-photo')
  await page.waitForFunction(() => document.querySelectorAll('#photo-grid button').length === 23)
  await click('#close-passport')
  await click('#start')
  await page.waitForSelector('body[data-state=riding]')
  await click('#photo-button')
  assert.equal(await capture(), 'Saved to passport')

  // Even a browser denying both storage APIs can take a photo and keep
  // it in memory long enough to download before the tab is closed.
  await page.addInitScript(() => {
    for (const key of ['localStorage', 'indexedDB']) Object.defineProperty(window, key, {
      get() { throw new DOMException('Storage disabled', 'SecurityError') },
    })
  })
  await openPhotoMode()
  await page.keyboard.press('f')
  await page.keyboard.press('c')
  await page.keyboard.press('p')
  assert.equal(await page.getByRole('combobox', { name: 'Camera' }).inputValue(), 'wide')
  await page.keyboard.press('p')
  await click('#photo-button')
  assert.match(await capture(), /Session only/)
  assert.equal(await page.textContent('#download-shot'), 'Download to keep')
  await download()
  await click('#view-photos')
  await page.waitForSelector('#photo-grid button')
  assert.equal(await page.locator('#photo-grid button').count(), 1)
  assert(await page.isVisible('#passport-storage'))
  await shot('session')
  assert.deepEqual([...errors], [])
  console.log('Album capacity, manual download, reload, deletion, reuse and denied storage passed')
} finally { await close() }

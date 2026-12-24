// Check the game's audible output and controls on Rouge Yret. Keep live checks read-only.
import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import { gameRequests } from './serre/requests.js'

const server = process.env.SITE ? null : await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = new URL(process.env.SITE || server.resolvedUrls.local[0])
if (process.argv.includes('--basic')) url.searchParams.set('basic', '')
const browser = process.argv.includes('--webkit')
  ? await webkit.launch()
  : await chromium.launch({ args: [process.platform === 'darwin' ? '--use-angle=metal' : '--enable-unsafe-swiftshader'] })

async function check(ride) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 720 }, serviceWorkers: 'block' })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await gameRequests(page, new URL('.', url).href, (target) => errors.push(target))
  await page.route('**/*', (route) => {
    const req = route.request()
    if (req.method() === 'GET') return route.fallback()
    errors.push(req.method() + ' ' + req.url())
    return route.abort()
  })

  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect
    const data = new Float32Array(2048)
    let output
    AudioNode.prototype.connect = function (dest, ...args) {
      if (dest === this.context.destination) {
        output ??= this.context.createAnalyser()
        connect.call(this, output)
      }
      return connect.call(this, dest, ...args)
    }
    window.outputLevel = () => {
      if (!output) return 0
      output.getFloatTimeDomainData(data)
      return Math.sqrt(data.reduce((sum, n) => sum + n * n, 0) / data.length)
    }
  })
  await page.goto(url.href)
  await page.click('#welcome-map')
  await page.fill('#start-search', 'Yret')
  await page.click('#start-results [data-start="yret"]')
  await page.click('#rides [data-ride=' + ride + ']')
  await page.click('#start')
  await page.waitForSelector('body[data-state=riding][data-run=explore][data-ride=' + ride + ']')
  assert.equal(await page.textContent('#piste span:last-child'), 'Rouge Yret')
  const audible = () => page.waitForFunction(() => window.outputLevel() > 0.001)
  const silent = () => page.waitForFunction(() => window.outputLevel() < 0.00001)
  const control = page.locator('#audio')
  await audible()
  assert.deepEqual(errors, [])
  for (const key of ['ArrowLeft', 'ArrowRight']) {
    await page.keyboard.down(key)
    await page.waitForTimeout(600)
    await audible()
    await page.keyboard.up(key)
    await page.waitForTimeout(200)
  }
  assert.equal(await control.getAttribute('aria-label'), 'Mute')
  await page.keyboard.press('m')
  await silent()
  assert.equal(await control.getAttribute('aria-label'), 'Unmute')
  await control.click()
  await audible()
  assert.equal(await control.getAttribute('aria-label'), 'Mute')
  await page.keyboard.press('b')
  await page.waitForSelector('#passport[open]')
  await silent()
  await page.keyboard.press('b')
  await page.waitForSelector('#passport[open]', { state: 'hidden' })
  await audible()
  await page.keyboard.press('Escape')
  await page.waitForSelector('body[data-state=paused]')
  await silent()
  await page.keyboard.press('Escape')
  await page.waitForSelector('body[data-state=riding]')
  await audible()
  assert.deepEqual(errors, [])
  console.log(browser.browserType().name(), ride, 'Rouge Yret turns, mute key, sound button, Passport and pause/resume passed')
  await page.close()
}

try {
  await check('skis')
  await check('board')
} finally {
  await browser.close()
  await server?.close()
}

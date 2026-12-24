// Exercise the shipped mix with real turns. Keep checks on the live site read-only.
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
    if (req.method() === 'GET' && !/\.mp3\b/i.test(req.url())) return route.fallback()
    errors.push(req.method() + ' ' + req.url())
    return route.abort()
  })

  await page.addInitScript(() => {
    // Listen to the turn bus separately so wind alone cannot pass the test.
    const connect = AudioNode.prototype.connect
    const start = AudioBufferSourceNode.prototype.start
    const data = new Float32Array(2048)
    let pan, turns, output
    window.buffers = []
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.buffers.push([this.loop, this.buffer.duration])
      return start.apply(this, args)
    }
    AudioNode.prototype.connect = function (dest, ...args) {
      if (dest === this.context.destination) {
        output = this.context.createAnalyser()
        connect.call(this, output)
      } else if (this instanceof StereoPannerNode) {
        pan = this.pan
        turns = this.context.createAnalyser()
        connect.call(this, turns)
      }
      return connect.call(this, dest, ...args)
    }
    function rms(node) {
      node.getFloatTimeDomainData(data)
      return Math.sqrt(data.reduce((sum, n) => sum + n * n, 0) / data.length)
    }
    window.levels = () => ({ pan: pan.value, turn: rms(turns), output: rms(output) })
  })
  await page.goto(url.href)
  await page.click('#welcome-map')
  await page.fill('#start-search', 'Yret')
  await page.click('#start-results [data-start="yret"]')
  await page.click('#rides [data-ride=' + ride + ']')
  await page.click('#start')
  await page.waitForSelector('body[data-state=riding][data-run=explore][data-ride=' + ride + ']')
  assert.equal(await page.textContent('#piste span:last-child'), 'Rouge Yret')
  await page.waitForFunction(() => window.levels().output > 0.001)
  assert.deepEqual(errors, [])
  const levels = []
  for (const key of ['ArrowLeft', 'ArrowRight']) {
    await page.keyboard.down(key)
    await page.waitForTimeout(600)
    levels.push(await page.evaluate(() => window.levels()))
    await page.keyboard.up(key)
    await page.waitForTimeout(200)
  }
  console.log(browser.browserType().name(), ride, levels)
  // Seven continuous bands share the original three-second noise buffer.
  assert.deepEqual(await page.evaluate(() => window.buffers), Array(7).fill([true, 3]))
  assert.ok(levels.every((l) => l.turn > 0.001 && l.output > 0.001))
  assert.ok(levels[0].pan * levels[1].pan < 0)
  await page.keyboard.press('m')
  await page.waitForFunction(() => window.levels().output < 0.00001)
  await page.keyboard.press('m')
  await page.waitForFunction(() => window.levels().output > 0.001)
  await page.keyboard.press('b')
  await page.waitForSelector('#passport[open]')
  await page.waitForFunction(() => window.levels().output < 0.00001)
  await page.keyboard.press('b')
  await page.waitForFunction(() => window.levels().output > 0.001)
  await page.keyboard.press('Escape')
  await page.waitForSelector('body[data-state=paused]')
  await page.waitForFunction(() => window.levels().output < 0.00001)
  await page.keyboard.press('Escape')
  await page.waitForSelector('body[data-state=riding]')
  await page.waitForFunction(() => window.levels().output > 0.001)
  assert.deepEqual(errors, [])
  await page.close()
}

try {
  await check('skis')
  await check('board')
} finally {
  await browser.close()
  await server?.close()
}

// Run node tests/webgpu.js or add --webkit.
// Use a WebGPU-capable browser so a silent fallback fails the native check.
import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { driverBuild } from './driving.js'
import { browserRide } from './serre/browser.js'

// Observe the actual scene even when an HDR load falls back to WebGL.
driverBuild.plugins.push({
  name: 'observe-game-renderer',
  transform(code, id) {
    if (!id.endsWith('/src/view.js')) return
    return code.replace('const { camera } = scene', `
      window.readRenderer = () => ({
        backend: scene.backend, mode: scene.mode, fallback: scene.fallback,
        resolution: engine.getResolution(), connected: engine.canvas?.isConnected,
      })
      const { camera } = scene
    `)
  },
})

const browser = process.argv.includes('--webkit') ? webkit : chromium
const { page, errors, close, read, shot, url } = await browserRide(
  '.check/webgpu-' + browser.name(), browser, { hasTouch: true },
)
const renderer = () => page.evaluate(() => window.readRenderer())
const resolution = page.getByRole('combobox', { name: 'Resolution' })

async function check(backend, mode = 'hdr') {
  const view = await renderer()
  assert.equal(view.backend, backend, view.fallback)
  assert.equal(view.mode, mode)
  assert.equal(view.connected, true)
  assert.equal(await page.locator('body > canvas').count(), 1)
  assert.match(await page.getAttribute('body > canvas', 'aria-label'), /^Descent on /)
  assert.equal(await page.getAttribute('body', 'data-mode'), mode)
  console.log(await page.getAttribute('body', 'data-run'), mode, backend, view.fallback ?? '')
}

async function start(query = '') {
  await page.goto(url + '?corneilles' + query)
  await page.waitForSelector('#slopes[open]')
  if (await page.isVisible('#welcome-map')) await page.tap('#welcome-map')
  await page.tap('#start')
  await page.waitForSelector('body[data-state=riding]')
}

async function photo(name, subject) {
  await page.keyboard.press('f')
  await page.tap(subject)
  await page.tap('#shutter')
  await page.waitForSelector('#download-shot[href]')
  const result = await page.locator('#download-shot').evaluate(async link => {
    const image = new Image()
    image.src = link.href
    await image.decode()
    const sample = document.createElement('canvas').getContext('2d')
    sample.drawImage(image, 0, 0, 64, 40)
    const rgb = sample.getImageData(0, 0, 64, 40).data.filter((_, i) => i % 4 !== 3)
    return { width: image.width, height: image.height, contrast: Math.max(...rgb) - Math.min(...rgb) }
  })
  const { outputWidth, outputHeight } = (await renderer()).resolution
  assert.deepEqual([result.width, result.height], [outputWidth, outputHeight])
  assert.ok(result.contrast > 60, name + ' must contain scenery')
  await shot(name)
  await page.tap('#close-camera')
}

try {
  await page.addInitScript(() => {
    const adapter = new URLSearchParams(location.search).get('adapter')
    if (adapter === 'absent') Object.defineProperty(navigator, 'gpu', { value: undefined })
    if (adapter === 'denied') Object.defineProperty(navigator, 'gpu', {
      value: { requestAdapter: async () => null },
    })
    if (!window.GPUAdapter) return
    const request = GPUAdapter.prototype.requestDevice
    GPUAdapter.prototype.requestDevice = async function (...args) {
      const device = await request.apply(this, args)
      window.loseDevice = () => device.destroy()
      return device
    }
  })
  await start()
  await check('webgpu')
  await page.tap('#pause')
  await resolution.selectOption('0.5')
  await page.waitForFunction(() => window.readRenderer().resolution.scale === 0.5)
  await page.tap('#go')
  await photo('native', '#selfie')

  // Remove the canvas during a drag. A fresh drag must reach the same
  // skier, and a new photo must come from the replacement canvas.
  const before = await read()
  await page.mouse.move(400, 310)
  await page.mouse.down()
  await page.mouse.move(490, 310)
  await page.waitForFunction(() => window.readLine().turn > .1)
  await page.evaluate(() => window.loseDevice())
  await page.waitForFunction(() => window.readRenderer().backend === 'webgl2')
  await page.mouse.up()
  await check('webgl2')
  assert.equal((await renderer()).resolution.mode, 0.5)
  await page.mouse.move(400, 310)
  await page.mouse.down()
  await page.mouse.move(310, 310)
  await page.waitForFunction(() => window.readLine().turn < -.1)
  await page.mouse.up()
  assert.equal((await read()).leg, before.leg)
  assert.ok((await read()).travelled > before.travelled)
  // A stale canvas would still have the original dimensions.
  await page.setViewportSize({ width: 844, height: 480 })
  await page.waitForFunction(() => window.readRenderer().resolution.outputWidth === 844)
  await photo('after-loss', '#scenery')

  await page.tap('#pause')
  await resolution.selectOption('auto')
  await page.tap('#slope')
  await page.tap('#modes [data-run=freestyle]')
  await page.tap('#start')
  await page.waitForSelector('body[data-state=riding][data-run=freestyle]')
  await check('webgpu')
  await page.waitForFunction(() => window.readLine().s > 4)
  for (const query of ['&webgl2', '&basic', '&adapter=absent', '&adapter=denied']) {
    await start(query)
    await check('webgl2', query === '&basic' ? 'basic' : 'hdr')
    assert.equal(await page.evaluate(() => !!window.loseDevice), false)
  }
  assert.deepEqual([...errors], [])
  console.log(browser.name(), 'native Explore, photos, steering after loss, Freestyle and fallback passed')
} finally {
  await close()
}

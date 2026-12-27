import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { build, preview } from 'vite'
import { driverBuild } from '../driving.js'
import { gameRequests } from './requests.js'

export async function browserRide(outDir, engine = chromium, { hasTouch = false } = {}) {
  await mkdir(outDir, { recursive: true })
  await build({ ...driverBuild, base: './', build: { outDir: outDir + '/build' } })
  const server = await preview({
    build: { outDir: outDir + '/build' },
    preview: { host: '127.0.0.1', port: 0 },
  })
  const url = server.resolvedUrls.local[0]
  const browser = await engine.launch({
    args: engine !== chromium ? [] : process.platform === 'darwin' ? ['--use-angle=metal'] : ['--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({ viewport: { width: 900, height: 600 }, hasTouch })
  const errors = new Set()
  page.on('pageerror', (e) => errors.add(String(e)))
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) errors.add(m.text())
  })
  const events = await gameRequests(page, url, target => errors.add(target))
  page.on('response', (r) => {
    if (!r.ok() && r.status() >= 400) errors.add(String(r.status()) + ' ' + r.url())
  })
  const shot = (name) => page.screenshot({ path: outDir + '/' + name + '.jpg', quality: 91 })
  const read = () =>
    page.evaluate(() => ({
      ...window.readLine(),
      state: document.body.dataset.state,
      guide: document.querySelector('#guide').textContent,
      label: document.querySelector('#piste').hidden
        ? null
        : document.querySelector('#piste span:last-child').textContent,
      grade: document.querySelector('#piste [role=img]').dataset.colour,
      lift: document.querySelector('#board').hidden
        ? null
        : document.querySelector('#board span').textContent,
    }))
  const held = new Set()
  async function controls({ turn, brake, tuck }) {
    for (const [key, down] of [
      ['ArrowLeft', turn < 0],
      ['ArrowRight', turn > 0],
      ['ArrowDown', brake],
      ['ArrowUp', tuck],
    ]) {
      if (down && !held.has(key)) {
        await page.keyboard.down(key)
        held.add(key)
      } else if (!down && held.has(key)) {
        await page.keyboard.up(key)
        held.delete(key)
      }
    }
  }

  return {
    page,
    url,
    errors,
    events,
    shot,
    read,
    controls,
    async close() {
      await browser.close()
      await server.close()
    },
  }
}

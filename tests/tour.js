import '../src/setup.js'
// Run against a relative-base release bundle or a deployed copy.
// Only normal game controls. No score submissions or local test hooks.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { tour } from '@nbonamy/3d-snow-sim/tour/index.js'
import { gameRequests } from './serre/requests.js'

const target = process.env.SITE
const server = target ? null : await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = target || server.resolvedUrls.local[0]
const browser = await chromium.launch({
  args: process.platform === 'darwin' ? ['--use-angle=metal'] : ['--enable-unsafe-swiftshader'],
})
const errors = []
const page = await browser.newPage({ viewport: { width: 1180, height: 742 } })
await gameRequests(page, url, target => errors.push(target))
page.on('pageerror', (err) => errors.push(err.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
page.on('response', (r) => {
  if (!r.ok() && r.status() >= 400) errors.push(r.status() + ' ' + r.url())
})
const chosen = process.argv.slice(2)
try {
  await mkdir('.check', { recursive: true })
  await page.goto(url)
  await page.waitForSelector('#slopes[open]')
  if (await page.isVisible('#welcome-map')) await page.click('#welcome-map')
  await page.click('[data-run=freeride]')
  await page.waitForSelector('#routes [data-slope=alphand]:visible')
  const ids = await page
    .locator('#routes button:visible')
    .evaluateAll((nodes) => nodes.map((b) => b.dataset.slope))
  assert.deepEqual(ids, Object.keys(tour))
  for (const [width, height] of [
    [844, 390],
    [390, 844],
    [1180, 742],
  ]) {
    await page.setViewportSize({ width, height })
    await page.locator('#routes button:visible').last().focus()
    await page.keyboard.press('Enter')
    const layout = await page.evaluate(async () => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      const box = (selector) => document.querySelector(selector).getBoundingClientRect()
      const map = box('#domain')
      const pin = document.querySelector('#routes [aria-pressed=true]:not([hidden])')
      const selected = pin.getBoundingClientRect()
      const hit = document.elementFromPoint(selected.x + selected.width / 2, selected.y + selected.height / 2)
      return {
        fits: box('#rides').top >= 0 && box('#start').bottom <= innerHeight,
        visible: selected.top >= map.top && selected.bottom <= map.bottom &&
          selected.left >= map.left && selected.right <= map.right && pin.contains(hit),
      }
    })
    assert.ok(layout.fits && layout.visible, 'Luc Alphand selection clipped at ' + width + '×' + height)
  }
  const credits = await page.request.get(new URL('serre/credits.html', url).href)
  assert.ok(credits.ok())
  const map = page.locator('#route-map')
  const piste = page.locator('#piste')
  for (const id of chosen.length ? chosen : ids) {
    assert.ok((await credits.text()).includes('tour/' + id + '.json'))
    const route = page.locator('button[data-slope=' + id + ']')
    await route.focus()
    await page.keyboard.press('Enter')
    assert.equal(await route.getAttribute('aria-pressed'), 'true')
    await page.click('#start')
    await page.waitForSelector('body[data-state=riding][data-slope=' + id + ']')
    assert.equal(await page.textContent('#slope b'), tour[id].name)
    assert.equal(await page.textContent('#distance'), tour[id].finish.toLocaleString('en-US') + ' m')
    await page.keyboard.down('ArrowLeft')
    await page.waitForTimeout(330)
    await page.keyboard.up('ArrowLeft')
    await page.keyboard.down('ArrowRight')
    await page.waitForTimeout(485)
    await page.keyboard.up('ArrowRight')
    await page.keyboard.down('Space')
    const metres = () =>
      page.evaluate(
        (length) => Number(document.querySelector('#progress').style.transform.slice(7, -1)) * length,
        tour[id].finish,
      )
    await page.waitForTimeout(920)
    const before = await metres()
    const speed = Number(await page.textContent('#pace strong'))
    assert.ok(speed > 5 && before > 3, id + ' did not advance')
    const [, panel, colour, name = panel] = tour[id].signs[0]
    assert.equal(await piste.locator('span:last-child').textContent(), name.replace(/^\d+ /, ''))
    assert.equal(await piste.getByRole('img').getAttribute('data-colour'), colour)
    const box = await piste.boundingBox()
    const viewport = page.viewportSize()
    assert.ok(Math.abs(box.x + box.width / 2 - viewport.width / 2) < 1 && box.y > viewport.height * 0.8)
    assert.ok(await map.isVisible(), id + ' missing route map')
    const drawn = await map.evaluate((canvas) => {
      const { width, height } = canvas
      const pixels = canvas.getContext('2d').getImageData(0, 0, width, height).data
      let arrow = 0,
        line = 0
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i + 3] < 180 || pixels[i] < 240) continue
        if (pixels[i + 1] < 120) arrow++
        if (pixels[i + 1] > 240) line++
      }
      return arrow > 200 && line > 400
    })
    assert.ok(drawn, id + ' route map missing rider or piste')
    await page.keyboard.up('Space')
    await page.screenshot({ path: '.check/' + (target ? 'live-' : 'local-') + id + '.jpg', quality: 90 })
    if (id === 'alphand') {
      await page.setViewportSize({ width: 320, height: 568 })
      const label = await piste.boundingBox()
      assert.ok(label.x > 0 && Math.abs(label.x + label.width / 2 - 160) < 1)
      const pace = await page.locator('#pace').boundingBox()
      const clock = await page.locator('time').boundingBox()
      assert.ok(pace.x + pace.width < label.x && label.x + label.width < clock.x)
      assert.ok(await page.locator('#gates').isHidden())
      assert.equal(await piste.getByRole('img').textContent(), '')
      await page.setViewportSize(viewport)
    }
    await page.click('#restart')
    assert.ok((await metres()) < before)
    await page.click('#pause')
    assert.ok(await map.isHidden())
    assert.ok(await piste.isHidden())
    await page.click('#slope')
    await page.waitForSelector('#slopes[open]')
    assert.equal(await route.getAttribute('aria-pressed'), 'true')
    console.log(
      id,
      await page.getAttribute('body', 'data-mode'),
      Math.round(before) + 'm',
      speed + 'km/h, restart and pause OK',
    )
  }
  assert.deepEqual(errors, [])
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
  await server?.close()
}

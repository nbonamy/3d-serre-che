import assert from 'node:assert/strict'
import { panorama } from '../../src/serre/projection.js'
import { catalog, terrain } from './data.js'

// Pick a spot through the public piste map. After zooming, project again
// with the actual pan, since wheel coordinates round to whole pixels.
export async function teleportOnPiste(page, edge, metre) {
  await page.keyboard.press('l')
  await page.click('#map-teleport')
  await page.click('#show-pistes')
  await page.fill('#lift-search', edge.sign[1] + ' ' + catalog.sectors[edge.sector])
  const map = page.locator('#resort-map canvas')
  const rect = await map.boundingBox()
  const { e, n } = edge.at(4 + 8 * Math.max(0, Math.round((metre - 4) / 8)))
  const [u, v] = panorama(e, n, terrain.sample(e, n))
  await page.mouse.move(rect.x + u * rect.width, rect.y + v * rect.height)
  await page.mouse.wheel(0, -900)
  await page.waitForFunction(() => parseFloat(document.querySelector('#resort-map canvas').style.backgroundSize) === 800)
  const [x, y] = await map.evaluate(el => [
    parseFloat(el.style.backgroundPositionX) / el.clientWidth,
    parseFloat(el.style.backgroundPositionY) / el.clientHeight,
  ])
  await page.mouse.click(Math.round(rect.x + (x + 8 * u) * rect.width), Math.round(rect.y + (y + 8 * v) * rect.height))
  await page.clock.fastForward(100)
  assert(!await page.isVisible('#resort-map'), 'Could not select ' + edge.id)
}

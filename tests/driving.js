import { resolve } from 'node:path'
import { clamp } from '../src/run.js'

// Reference input for tests that need a completed run (coast, records,
// trail encoding). A released key now carries straight into the bank.
export function follow(r) {
  if (r.blocked) return -r.blocked
  const gap = Math.max(9, r.speed * 0.6)
  const angle = Math.atan2(r.course.centre(r.s + gap) - r.x, gap)
  return clamp(4 * (angle - r.heading) - 0.35 * r.turn, -1, 1)
}

// Test a sibling engine without changing the installed Git pin or the production build.
export const localEngine = process.argv.includes('--local-engine')

// This read-only observation point is confined to the browser test bundle.
// The regular production build has no driver, controls or test globals.
export const driverBuild = {
  logLevel: 'warn',
  resolve: localEngine ? { alias: { '@nbonamy/3d': resolve('../3d/engine/index.js') } } : {},
  plugins: [
    {
      name: 'observe-line',
      transform(code, id) {
        if (!id.endsWith('/src/main.js')) return
        return (
          code +
          `
        window.readLine = () => ({
          x: r.x, s: r.s, y: r.y, leg: r.leg, line: r.line, time: r.time, travelled: r.travelled,
          snow: r.course.height(r.x, r.s), exit: r.exit, labelled: r.label,
          air: r.air, offset: r.course.centre(r.s + 13) - r.x,
          speed: r.speed, heading: r.heading, turn: r.turn, blocked: r.blocked,
          spin: r.spin, flip: r.flip, stumble: r.stumble
        })
      `
        )
      },
    },
  ],
  build: { outDir: '.check/driving' },
}

export async function steerToFinish(page) {
  await page.waitForSelector('body[data-state=riding]')
  await page.evaluate(() => {
    let last = 0
    const key = (type, which) =>
      window.dispatchEvent(
        new KeyboardEvent(type, {
          code: which < 0 ? 'ArrowLeft' : 'ArrowRight',
        }),
      )
    function frame() {
      const active = document.body.dataset.state === 'riding'
      const { offset, air, heading, speed, turn, blocked } = window.readLine()
      const aim = offset - Math.max(speed, 12) * (heading * 0.65 + turn * 0.12)
      const input = !active || air ? 0 : -blocked || (Math.abs(aim) > 1.65 ? Math.sign(aim) : 0)
      if (last !== input) {
        if (last) key('keyup', last)
        if (input) key('keydown', input)
        last = input
      }
      if (active) requestAnimationFrame(frame)
    }
    frame()
  })
}

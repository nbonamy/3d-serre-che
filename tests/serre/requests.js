import { mockAnalytics } from '../mock-analytics.js'

// Only the same-origin analytics module can reach the mock. Block other
// API calls, including any accidental uploads of arcade scores or replays.
export async function gameRequests(page, url, unexpected) {
  const client = new URL('/api/analytics.js', url).href
  const events = await mockAnalytics(page)
  await page.route('**/*', route => {
    const request = route.request()
    const target = request.url()
    // The linked simulator's dynamic import gets a query suffix in Vite dev.
    if (request.method() === 'GET' && (target === client || target === client + '?import')) return route.fallback()
    if (target.includes('/api/') || (/^https?:/.test(target) && !target.startsWith(url))) {
      unexpected(target)
      return route.abort()
    }
    return route.continue()
  })
  return events
}

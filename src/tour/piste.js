// The two routes share their approach and valley signs. The scenic loop's
// extra distance only counts once it rejoins the shared piste.
export function pisteAt(course, s) {
  if (course.direct && (s < course.branch.from || s >= course.branch.to)) {
    if (s >= course.branch.to) s -= course.finish - course.direct.finish
    course = course.direct
  }
  return course.settings?.signs?.findLast(([start, , , piste]) => s >= start && piste !== null)
}

export function pisteLabel(settings, sign) {
  const [, panel, colour, piste = panel] = sign
  const number = piste.match(/^\d+(?= )/)?.[0] ?? ''
  const name = number ? piste.slice(number.length + 1) : piste
  let symbol = 'circle'
  if (['USA', 'Canada', 'New Zealand'].includes(settings.country)) {
    if (colour === 'blue') symbol = 'square'
    if (colour === 'black') symbol = settings.doubleBlack?.includes(name) ? 'double' : 'diamond'
  }
  return { name, colour, symbol, number }
}

export function pisteDisplay(element) {
  const [marker, title] = element.children
  let current
  return (r) => {
    const { course, s } = r
    const sign = course.piste ? course.piste(r) : pisteAt(course, s)
    if (sign === current) return
    current = sign
    element.hidden = !sign
    if (!sign) return
    const { name, colour, symbol, number } = pisteLabel(course.settings, sign)
    marker.dataset.colour = colour
    marker.dataset.symbol = symbol
    const grade = symbol === 'double' ? 'Double black diamond' : colour + ' ' + symbol
    marker.setAttribute('aria-label', number ? grade + ' ' + number : grade)
    marker.textContent = number
    title.textContent = name
  }
}

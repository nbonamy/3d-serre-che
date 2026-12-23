export function selfie(camera, r, heading, tilt, fov) {
  // Orbit the actual rider, including a grab or a mid-air trick. Tilt moves
  // the lens on the same sphere and the terrain sets its lower limit.
  const close = Math.max(0, 1 - (fov - 14) / 32)
  const reach = (r.ride === 'sled' ? 4.65 : 3.55) * Math.max(1, 0.61 / camera.aspect)
  const distance = reach * Math.cos(tilt)
  const x = r.x - Math.sin(heading) * distance, s = r.s - Math.cos(heading) * distance
  const centre = r.y + 0.93 + 0.46 * close - 0.22 * r.tuck
  const eye = Math.max(centre - reach * Math.sin(tilt), r.course.ground(x, s) + 0.38)
  camera.position.set(x, eye, -s)
  camera.lookAt(r.x, centre, -r.s)
  camera.fov = fov
}

export function caption(book, r) {
  const sector = book.sector(r)
  const area = r.course.network.catalog.sectors[sector] ?? 'Serre Chevalier'
  const piste = r.course.piste(r)?.[1] ?? (r.line ? 'Liaison' : 'Off piste')
  return { sector, area, piste, altitude: Math.round(r.y) }
}

const rail = [0.42, 0.53, 0.62, 9]
const belt = [0.057, 0.075, 0.103, 8]
const blue = [0.014, 0.18, 0.57, 8]
const pad = [1.32, 0.21, 0.023, 8]

// Beginner belts and rope tows follow the actual terrain all the way up.
// They share the same boarding action as the aerial installations.
export function groundLift(b, lift, sample, panel) {
  const carpet = lift.type === 'magic_carpet'
  const { points } = lift
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], end = points[i]
    const de = end.e - a.e, dn = end.n - a.n
    const bearing = -Math.atan2(de, dn)
    const length = Math.hypot(de, dn)
    const count = Math.ceil(length / (carpet ? 4 : 7))
    let previous = a.z
    for (let j = 0; j < count; j++) {
      const t = (j + 0.5) / count
      const x = a.e + t * de, y = a.n + t * dn
      const h = sample(a.e + de * (j + 1) / count, a.n + dn * (j + 1) / count)
      const dh = h - previous
      const d = Math.hypot(length / count, dh) + 0.06
      const slope = [Math.atan2(dh, length / count), 0, 0]
      b.group(x, (previous + h) * 0.5, -y, bearing, () => {
        if (carpet) {
          b.box(0, 0.12, 0, 1.24, 0.23, d, belt, 0, slope)
          for (const k of [-1, 1]) {
            b.box(k * 0.71, 0.21, 0, 0.18, 0.36, d, blue, 0, slope)
            b.box(k * 0.71, 0.42, 0, 0.2, 0.06, d, rail, 0, slope)
          }
        } else {
          b.box(0, 0.41, 0, 0.14, 1.82, 0.14, rail)
          b.box(0, 0.32, 0, 0.24, 1.04, 0.24, pad)
          for (const k of [-1, 1]) b.box(k * 0.23, 1.13, 0, 0.052, 0.052, d, belt, 0, slope)
        }
      })
      previous = h
    }
    if (i !== 1) continue
    b.group(a.e, a.z, -a.n, bearing, () => {
      b.box(1.38, 0.98, 0, 0.64, 2.58, 0.67, blue)
      b.box(1.38, 2.21, 0, 3.7, 1, 0.2, blue)
      panel(b, lift.name, 1.38, 2.21, 0.115, 3.6, 0.9)
    })
  }
}

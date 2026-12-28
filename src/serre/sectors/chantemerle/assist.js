import { SphereGeometry } from 'three'

const ink = [0.012, 0.02, 0.04, 8]
const navy = [0.025, 0.05, 0.12, 26]
const white = [0.98, 0.98, 0.92, 8]
const red = [1.32, 0.018, 0.036, 26]
const orange = [1.55, 0.2, 0.012, 26]
const gold = [1.45, 0.83, 0.015, 26]
const teal = [0.01, 0.62, 0.51, 26]
const blue = [0.014, 0.18, 0.96, 26]
const ice = [0.034, 0.53, 0.97, 3]
const amber = [1.13, 0.29, 0.012, 3]

// One static group in the Grand Alpe hollow. Local +Z faces the shaded bank.
export function skiAssist({ b, ground }) {
  const sides = [-1, 1]
  const point = (x, h, z) => [x, ground(x, z) + h, z]
  function oval(at, w, h, d, colour, pitch = 0, roll = 0) {
    b.emit(new SphereGeometry(1, 8, 5).scale(w, h, d).rotateX(pitch).rotateZ(roll).translate(...at), colour)
  }
  function head(at, pitch, helmet, lens, yaw = 0) {
    b.group(...at, yaw, () => {
      const offset = (h, z) => [0, h * Math.cos(pitch) - z * Math.sin(pitch), h * Math.sin(pitch) + z * Math.cos(pitch)]
      oval(offset(-0.06, 0), 0.115, 0.132, 0.12, ink, pitch)
      oval(offset(0.048, 0), 0.148, 0.132, 0.16, helmet, pitch)
      oval(offset(0, 0.025), 0.15, 0.066, 0.157, ink, pitch)
      oval(offset(0, 0.117), 0.133, 0.051, 0.077, lens, pitch)
    })
  }
  function arm(shoulder, elbow, hand, coat, stripe) {
    oval(shoulder, 0.088, 0.095, 0.09, coat)
    b.rod(shoulder, elbow, 0.09, coat, 0.075, 7)
    const along = t => shoulder.map((v, i) => v + (elbow[i] - v) * t)
    b.rod(along(0.33), along(0.54), 0.09, stripe, 0.087, 7)
    oval(elbow, 0.078, 0.08, 0.078, coat)
    b.rod(elbow, hand, 0.08, coat, 0.055, 7)
    oval(hand, 0.069, 0.08, 0.072, ink)
  }
  function leg(hip, knee, ankle) {
    b.rod(hip, knee, 0.114, navy, 0.097, 8)
    oval(knee, 0.1, 0.11, 0.1, navy)
    b.rod(knee, ankle, 0.098, navy, 0.084, 8)
  }

  // Skier on their back with one knee turned out. Rest the jacket on the slope.
  const slope = Math.atan(ground(0.25, 0) - ground(-0.75, 0))
  oval(point(-0.25, 0.145, 0), 0.38, 0.172, 0.23, orange, 0, slope)
  head(point(-0.705, 0.149, 0), -1.42, white, ice, 1.36)
  arm(point(-0.435, 0.13, 0.173), point(-0.22, 0.084, 0.36), point(0.071, 0.058, 0.49), orange, gold)
  arm(point(-0.435, 0.13, -0.173), point(-0.19, 0.084, -0.275), point(0.1, 0.063, -0.3), orange, gold)
  for (const k of sides) {
    const x = k > 0 ? 0.81 : 0.91, z = k * 0.172
    leg(point(0, 0.118, k * 0.087), point(0.41, k > 0 ? 0.225 : 0.114, 1.28 * z), point(x, 0.081, z))
    b.box(...point(x, 0.143, z), 0.156, 0.276, 0.135, ink, 0, [0.28 * k, 0, 0])
    b.box(...point(x - 0.05, 0.207, z), 0.076, 0.026, 0.143, gold)
  }

  // A dropped pole alongside the outstretched glove.
  b.rod(point(-0.74, 0.035, 0.847), point(0.44, 0.033, 0.65), 0.012, ink)
  b.rod(point(-0.74, 0.035, 0.847), point(-0.56, 0.035, 0.817), 0.024, orange)
  b.rod(point(0.34, 0.034, 0.666), point(0.36, 0.034, 0.663), 0.057, ink)

  // One helper kneels behind the skier and leans forward to their shoulder.
  for (const k of sides) {
    const x = -0.44 + 0.195 * k
    leg(point(-0.44 + 0.105 * k, 0.48, -0.92), point(x, 0.09, -0.61), point(x, 0.086, -1.08))
    b.box(...point(x, 0.116, -1.14), 0.145, 0.2, 0.247, ink)
    arm(point(x, 0.824, -0.56), point(x + k * 0.055, 0.56, -0.397), point(x, 0.265, -0.12), red, white)
  }
  oval(point(-0.44, 0.66, -0.74), 0.233, 0.375, 0.176, red, 0.68)
  head(point(-0.44, 1.023, -0.432), 1.04, white, amber, -0.21)

  // Both onlookers face into the hollow. Plant each boot on its own patch of snow.
  function onlooker(x, z, yaw, coat, helmet, lean, calling) {
    const c = Math.cos(yaw), s = Math.sin(yaw)
    const p = (u, h, v) => [u, ground(x + c * u + s * v, z - s * u + c * v) + h, v]
    b.group(x, 0, z, yaw, () => {
      for (const k of sides) {
        const u = k * 0.171, v = k * 0.087
        const heel = p(u, 0, v - 0.11), toe = p(u, 0, v + 0.2)
        const pitch = Math.atan2(heel[1] - toe[1], toe[2] - heel[2])
        b.box(...p(u, 0.049, v + 0.045), 0.145, 0.116, 0.315, ink, 0, [pitch, 0, 0])
        b.box(...p(u, 0.125, v), 0.146, 0.144, 0.177, ink)
        b.box(...p(u, 0.137, v + 0.082), 0.151, 0.025, 0.042, white)
        leg(p(k * 0.105, 0.9 - lean / 2, -0.11), p(u, 0.48, v + lean * 0.5), p(u, 0.133, v))
        const shoulder = p(k * 0.19, 1.315 - lean, lean)
        if (calling && k === -1) {
          b.box(...p(-0.15, 1.485, 0.18), 0.03, 0.169, 0.084, ink)
          arm(shoulder, p(-0.26, 1.175, 0.32), p(-0.191, 1.442, 0.19), coat, white)
        } else {
          arm(shoulder, p(k * 0.26, 1.03 - lean, 0.09), p(k * 0.206, 0.799 - lean, 0.254 + v), coat, white)
        }
      }
      oval(p(0, 1.096 - lean * 0.75, (lean - 0.11) / 2), 0.237, 0.37, 0.18, coat, lean + 0.31)
      oval(p(0, 1.19 - lean / 2, lean * 0.6 - 0.193), 0.177, 0.258, 0.117, navy, lean + 0.31)
      head(p(0, 1.54 - lean, lean + 0.131), 0.756 + lean, helmet, amber)
    })
  }
  onlooker(-1.54, -0.23, 1.381, teal, ink, 0.04, true)
  onlooker(1.59, -0.08, -1.485, blue, gold, 0.204, false)

  // Crossed skis beside the group, with the bindings facing the approach.
  for (const k of sides) {
    const blade = t => [2.78 + k * 0.51 * t, ground(2.78, 0.24) + 0.61 + t, 0.24 + 0.049 * k]
    const tilt = [0, 0, -0.47 * k]
    b.box(...blade(0), 0.112, 1.76, 0.031, ink, 0, tilt)
    b.box(...blade(0.548), 0.115, 0.55, 0.037, orange, 0, tilt)
    oval(blade(0.79), 0.056, 0.058, 0.021, orange)
    b.box(...blade(0.44), 0.117, 0.075, 0.04, white, 0, tilt)
    for (const t of [-0.13, 0.185]) b.box(...blade(t), 0.084, 0.115, 0.125, ink, 0, tilt)
  }
}

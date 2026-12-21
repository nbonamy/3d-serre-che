// Local axes for both pairs of runners: nose toward -Z, centre underfoot.
const charcoal = [0.015, 0.023, 0.039, 8]
const rubber = [0.006, 0.009, 0.014, 8]
const alloy = [0.4, 0.48, 0.58, 9]
const enamel = [0.012, 0.51, 0.65, 8]
const flame = [1.32, 0.125, 0.02, 8]
const ivory = [0.93, 0.94, 1, 8]
const reflector = [4, 0.032, 0.012, 29]
const { sin, cos, PI } = Math

function runner(b, width, length, curve, color) {
  function surface(u, t, y) {
    const x = 2 * u - 1,
      z = 2 * t - 1
    const round = 1 - (1 - Math.sqrt(1 - x * x)) * 0.075
    return [width * x * (0.81 + 0.19 * z * z), y + curve * (z < 0 ? 1 : 0.38) * z ** 10, length * z * round]
  }
  for (const [y, m] of [
    [0, charcoal],
    [0.031, color],
  ])
    b.patch(10, 36, (u, t) => surface(u, t, y), m)
  for (const k of [0, 1]) {
    b.patch(36, 1, (t, h) => surface(k, t, 0.031 * h), charcoal)
    b.patch(10, 1, (u, h) => surface(u, k, 0.031 * h), charcoal)
  }
  for (const t of [0.09, 0.84, 0.9])
    b.patch(10, 4, (u, v) => surface(u, t + 0.026 * v + 0.014 * u, 0.033), ivory)
}

function boot(b) {
  b.round(0, 0.098, -0.035, 0.133, 0.125, 0.318, 0.04, charcoal)
  b.round(0, 0.18, 0.018, 0.14, 0.238, 0.162, 0.04, rubber, [-0.14, 0, 0])
  for (const y of [0.137, 0.196, 0.248]) b.round(0, y, -0.007, 0.152, 0.025, 0.175, 0.012, alloy)
}

export function ski(b) {
  runner(b, 0.072, 0.91, 0.128, enamel)
  for (const z of [-0.21, 0.154]) {
    b.round(0, 0.068, z, 0.105, 0.083, 0.101, 0.02, rubber)
    b.box(0, 0.1, z, 0.088, 0.025, 0.073, flame)
  }
  boot(b)
}

// Pivot at the glove. The downhill basket trails the hand.
export function pole(b) {
  b.cyl(0, 0, 0, 0.022, 0.18, rubber)
  b.cyl(0, -0.565, 0, 0.009, 1.02, alloy)
  b.cyl(0, -0.25, 0, 0.011, 0.32, flame)
  b.cyl(0, -1, 0, 0.054, 0.013, charcoal)
  b.cyl(0, -1.082, 0, 0.007, 0.084, charcoal)
}

export function sledSki(b) {
  runner(b, 0.096, 0.63, 0.162, charcoal)
  b.rod([0, 0.17, -0.55], [0, 0.24, -0.38], 0.019, flame)
  b.rod([0, 0.24, -0.38], [0, 0.032, -0.24], 0.019, flame)
  b.round(0, 0.092, 0, 0.105, 0.14, 0.175, 0.035, alloy)
}

export function snowmobile(b) {
  // Track, slide rails, idlers and raised crossbars around the tail.
  b.round(0, 0.197, 0.49, 0.39, 0.39, 1.57, 0.18, rubber)
  for (let i = 0; i < 13; i++) {
    const a = (PI * i) / 12
    b.box(0, 0.2 + 0.198 * cos(a), 1.08 + 0.198 * sin(a), 0.429, 0.043, 0.028, charcoal, [a, 0, 0])
  }
  b.round(0, 0.436, 0.455, 0.54, 0.105, 1.64, 0.04, alloy)
  b.round(0, 0.514, 0.69, 0.49, 0.1, 0.97, 0.028, charcoal)
  b.round(0, 0.634, 0.24, 0.31, 0.215, 0.87, 0.084, rubber, [-0.075, 0, 0])
  b.round(0, 0.706, 0.25, 0.325, 0.104, 0.75, 0.05, charcoal)
  b.box(0, 0.465, 1.284, 0.39, 0.068, 0.035, reflector)
  b.box(0, 0.332, 1.312, 0.434, 0.23, 0.033, rubber, [-0.18, 0, 0])
  for (const k of [-1, 1]) {
    for (const z of [-0.06, 0.25, 0.56, 0.84, 1.072]) {
      const r = z > 1 ? 0.145 : 0.104
      b.cyl(k * 0.198, 0.17, z, r, 0.038, rubber, r, [0, 0, PI / 2], 20)
      b.cyl(k * 0.222, 0.17, z, r * 0.72, 0.018, alloy, r * 0.72, [0, 0, PI / 2], 20)
      b.cyl(k * 0.239, 0.17, z, 0.035, 0.02, charcoal, 0.036, [0, 0, PI / 2])
    }
    b.rod([k * 0.21, 0.48, 1.14], [k * 0.21, 0.63, 0.88], 0.021, alloy)
    b.rod([k * 0.21, 0.63, 0.88], [k * 0.21, 0.63, 0.7], 0.021, alloy)
    b.rod([k * 0.21, 0.63, 0.7], [k * 0.21, 0.48, 0.67], 0.021, alloy)
    b.round(k * 0.3, 0.314, 0.087, 0.195, 0.054, 0.896, 0.022, charcoal)
    for (let i = 0; i < 9; i++) b.box(k * 0.3, 0.346, i * 0.081 - 0.28, 0.194, 0.014, 0.026, alloy)
    b.group(k * 0.284, 0.32, 0.035, 0, () => boot(b))
    // Wishbones and sprung damper on each steerable spindle.
    for (const z of [-0.41, -0.98]) b.rod([k * 0.218, 0.35, z], [k * 0.475, 0.15, -0.82], 0.022, alloy)
    b.rod([k * 0.24, 0.65, -0.79], [k * 0.475, 0.15, -0.82], 0.042, rubber)
    b.rod([k * 0.24, 0.65, -0.79], [k * 0.414, 0.28, -0.812], 0.058, flame)
  }
  b.rod([-0.21, 0.63, 0.88], [0.21, 0.63, 0.88], 0.023, alloy)
  // Layered fairing, windshield, running lights and hand guards.
  b.round(0, 0.384, -0.666, 0.74, 0.404, 1.18, 0.138, charcoal)
  b.round(0, 0.61, -0.645, 0.78, 0.374, 1.04, 0.138, enamel, [-0.22, 0, 0])
  b.round(0, 0.76, -0.631, 0.44, 0.302, 0.913, 0.117, charcoal, [-0.29, 0, 0])
  b.round(0, 0.991, -0.546, 0.52, 0.314, 0.071, 0.032, [0.067, 0.142, 0.222, 9], [0.51, 0, 0])
  for (const k of [-1, 1]) {
    b.round(k * 0.252, 0.608, -1.096, 0.221, 0.084, 0.085, 0.035, [2.8, 3.8, 4.6, 29], [0, k * -0.35, 0])
    for (let i = 0; i < 5; i++)
      b.box(k * 0.391, 0.605 + i * 0.013, -0.67 + i * 0.066, 0.017, 0.155, 0.03, charcoal, [0.49, 0, 0])
    b.rod([0, 0.828, -0.37], [k * 0.272, 1.032, -0.31], 0.021, alloy)
    b.rod([k * 0.24, 1.032, -0.31], [k * 0.421, 1.032, -0.31], 0.021, rubber)
    b.round(k * 0.347, 1.032, -0.405, 0.235, 0.106, 0.056, 0.025, enamel)
  }
}

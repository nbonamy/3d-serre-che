// Metres, seconds. Distance s increases down the mountain along world -Z.
export const finish = 1020,
  dt = 1 / 120
export const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n))
export const mix = (a, b, t) => a + (b - a) * t
export const approach = (a, b, rate, seconds) => mix(a, b, 1 - Math.exp(-rate * seconds))
const { sin, cos, abs } = Math
export const centre = (s) => 7 * sin(s * 0.022) + 4 * sin(s * 0.043) - 3 * sin(s * 0.013)
// Smooth transitions keep the bank normals continuous as the run opens up.
export function zone(s, from, to, ramp) {
  const t = clamp(Math.min(s - from, to - s) / ramp)
  return t * t * (3 - 2 * t)
}
export const chute = (s) => zone(s, 115, 352, 72)
export const glacier = (s) => zone(s, 503, 698, 55)
export const glade = (s) => zone(s, 307, 548, 49) + zone(s, 711, 1030, 60)
export const width = (s) =>
  14 +
  1.4 * cos(s * 0.046) -
  6 * chute(s) +
  3.6 * glade(s) -
  3 * glacier(s) +
  3 * zone(s, 40, 129, 35) -
  4.8 * zone(s, 677, 765, 38)
export const iceCentre = (s) => 3.5 - 2 * sin(s * 0.105)
export const iceWidth = (s) => Math.min(7.7 + 1.5 * sin(s * 0.081), (s - 542) * 0.43, (665 - s) * 0.4)
export const icy = (x, s) => abs(x - centre(s) - iceCentre(s)) < iceWidth(s)
export const lips = [108, 245, 423, 515, 716, 849, 951]

const kickers = [55, 151, 257, 371, 479, 582, 681, 795, 910]
export function height(x, s, park = false) {
  const u = x - centre(s),
    side = abs(u)
  const bank = Math.max(0, side - width(s) * 0.61)
  let y = -s * 0.302 + 1.65 * sin(s * 0.043) - 1.1 * sin(s * 0.072) + 0.32 * sin(s * 0.126)
  y += 0.15 * sin(x * 0.45 + s * 0.057) + 0.08 * cos(x * 0.74 - s * 0.2) + u * 0.042 * sin(s * 0.043)
  y += 0.039 * bank * bank
  // Exposed spine, steep headwall, rolling runout and a banked ice channel.
  y += zone(s, 47, 150, 48) * (2.9 - 0.012 * u * u)
  y -= 4.4 * zone(s, 154, 354, 84)
  y += glacier(s) * (0.014 * u * u - u * 0.077)
  y += glade(s) * (0.54 * cos(u * 0.38 + s * 0.087) + 0.61 * sin(s * 0.114))
  y += zone(s, 620, 808, 77) * (4.4 - 0.007 * u * u)
  for (const lip of park ? kickers : lips) {
    const t = s - lip
    if (park && t > -15 && t < 5) {
      // A long upward transition and a steep drop to the landing.
      const rise = t < 0 ? (1 + t / 15) ** 2 : (1 - t / 5) ** 2
      y += rise * (3.45 + 0.32 * sin(lip)) * (1 - clamp((side - 5) / 4))
    } else if (!park && t > -11 && t < 6) {
      const shape = t < 0 ? (1 + t / 11) ** 2 : (1 - t / 6) ** 2
      y += shape * (1.35 + 0.28 * sin(lip)) * (1 - clamp((side - 4) / 9))
    }
  }
  return y
}

export const gateRadius = 3.6
export const gates = [55, 128, 190, 268, 331, 395, 462, 527, 590, 650, 738, 807, 883, 970].map((s, i) => ({
  s,
  x: centre(s) + (i % 2 ? -1 : 1) * (3.5 + 1.6 * sin(s)),
}))

// Short obstacles can be ollied. A spruce calls for a line around it.
export const hazards = [
  [33, 0, 'rock'],
  [77, 7, 'tree'],
  [155, -6, 'rock'],
  [204, 0, 'tree'],
  [229, -4, 'log'],
  [298, 4, 'tree'],
  [352, 8, 'log'],
  [381, 1, 'tree'],
  [475, 0, 'rock'],
  [498, -8, 'tree'],
  [558, -3, 'ice'],
  [615, 5, 'ice'],
  [680, 1, 'tree'],
  [701, 2, 'log'],
  [782, -5, 'tree'],
  [822, 1, 'log'],
  [908, 6, 'tree'],
  [932, 0, 'rock'],
  [994, -2, 'tree'],
].map(([s, x, type]) => ({
  s,
  x,
  type,
  radius: type === 'tree' ? 0.9 : type === 'log' ? 3 : 1.55,
  top: type === 'tree' ? 7 : type === 'log' ? 0.52 : 1.04,
}))

// Pocket glades. The narrow inside lines reward precision. Out wide there
// is room to bank around the entire stand or pop off its windward drift.
const stands = [
  [66, -9, 'rock'],
  [88, 5, 'rock'],
  [153, -4, 'rock'],
  [199, 3, 'rock'],
  [235, -3, 'rock'],
  [290, 4, 'rock'],
  [324, -6],
  [341, 9],
  [360, -9],
  [364, -5],
  [369, -6],
  [385, 3],
  [389, 7],
  [398, 11],
  [419, -3],
  [423, -7],
  [431, -12],
  [451, 8],
  [465, 5],
  [477, -8],
  [492, -4],
  [495, -8],
  [501, -10],
  [515, 8],
  [556, 6, 'ice'],
  [604, 4, 'ice'],
  [643, -5, 'ice'],
  [683, 6, 'rock'],
  [713, -4, 'rock'],
  [751, -6],
  [775, 7],
  [780, 4],
  [787, 9],
  [807, -5],
  [810, -9],
  [822, -11],
  [845, 5],
  [853, 9],
  [861, -10],
  [875, -4],
  [880, -7],
  [884, -10],
  [906, 3],
  [911, 7],
  [915, 11],
  [938, -4],
  [948, -7],
  [972, 6],
  [990, -9],
].map(([s, u, type = 'tree']) => ({
  s,
  x: centre(s) + u,
  type,
  radius: type === 'tree' ? 1 : 1.55,
  top: type === 'tree' ? 8.8 + 3.4 * sin(s) : 1.24,
}))
export const courses = {
  freeride: {
    height,
    launch: 18,
    gates: [],
    hazards: stands,
  },
  freestyle: { height: (x, s) => height(x, s, true), launch: 19, gates: [], hazards: [] },
  race: { height, launch: 11, gates, hazards },
}

// A course owns both the rideable surface and its markers. Coordinates of
// features are [distance, signed offset from centre, rise, optional type].
const dry = () => false
const packed = () => 0
const modes = ['freeride', 'freestyle', 'race']
for (const mode of modes) {
  const park = mode === 'freestyle'
  Object.assign(courses[mode], {
    id: 'ambre',
    finish,
    centre,
    width,
    icy,
    depth: packed,
    limit: park ? 26 : 31,
    drag: mode === 'freeride' ? 0.0034 : 0.0043,
    jumps: (park ? kickers : lips).map((s) => ({ s, x: centre(s), radius: park ? 9 : 13 })),
    park,
  })
}

function channels(u, s) {
  const split = zone(s, 208, 482, 70) + zone(s, 710, 973, 66) + zone(s, 1128, 1390, 60)
  const spine = u - 2 * sin(s * 0.039)
  return split * Math.exp(-(((abs(spine) - 8) / 4) ** 2))
}

const cape = {
  id: 'cape',
  name: 'Black Cape',
  terrain: 'Volcanic ridge',
  finish: 1540,
  centre: (s) => 9 * sin(s * 0.018) - 5 * sin(s * 0.028),
  width: (s) => 15 + 3 * sin(s * 0.024),
  launch: 21,
  grade: 0.355,
  limit: 36,
  drag: 0.0028,
  depth: (x, s) => 0.7 * channels(x - cape.centre(s), s),
  // Wind-packed spine, flanked by two lower channels. Rejoin before
  // each group of rollers so the rider can switch lines at speed.
  profile(u, s) {
    return 2.4 * sin(s * 0.032) - 2.6 * channels(u, s)
  },
  jumps: [
    [83, 0, 1.32, 'roller'],
    [129, 0, 1.48, 'roller'],
    [187, 0, 2.35],
    [333, -6, 1.8],
    [475, 4, 2.1],
    [552, 0, 1.32, 'roller'],
    [599, 0, 1.48, 'roller'],
    [657, 0, 2.35],
    [816, 6, 1.8],
    [940, -4, 2.1],
    [1018, 0, 1.32, 'roller'],
    [1066, 0, 1.48, 'roller'],
    [1123, 0, 2.35],
    [1268, -6, 1.8],
    [1438, 3, 2.1],
  ],
  radius: 8,
  gates: [53, 117, 170, 258, 351, 429, 505, 581, 640, 726, 804, 905, 978, 1045, 1108, 1197, 1292, 1395, 1500],
  slalom: 4.8,
  obstacles: [
    [64, 9],
    [220, -8],
    [260, 10],
    [302, 7],
    [367, -10],
    [402, -7],
    [506, 8],
    [695, -8],
    [772, -6],
    [853, 7],
    [880, 6],
    [953, -8],
    [1149, 8],
    [1223, 6],
    [1314, -7],
    [1470, 7],
  ],
}

const birch = {
  id: 'birch',
  name: 'Silver Birch',
  terrain: 'Powder forest',
  finish: 1180,
  centre: (s) => 8 * sin(s * 0.021) + 2.4 * sin(s * 0.047),
  width: (s) => 16.8 + 1.9 * cos(s * 0.035),
  launch: 16,
  grade: 0.255,
  limit: 28,
  drag: 0.0036,
  depth: (x, s) =>
    (1 - zone(s, 1070, 1340, 30)) *
    (0.32 + 0.68 * zone(s, 70, 1020, 140) * zone(abs(x - 6 * sin(s * 0.026)), -5, 10, 5)),
  icy: (_, s) => s > 1100,
  profile(u, s) {
    return (
      1.65 * cos(Math.min(s, 1090) * 0.035) +
      zone(s, 40, 1095, 65) * (0.37 * cos(s * 0.15 + u * 0.38) + 0.36 * sin(u * 0.51 - s * 0.09)) +
      Math.max(0, s - 1090) * 0.25
    )
  },
  jumps: [
    [75, 0, 0.96],
    [186, 4, 1.24],
    [273, -4, 1.09],
    [378, 0, 0.96],
    [472, 3, 1.24],
    [584, -4, 1.09],
    [677, -3, 0.96],
    [765, 3, 1.24],
    [858, 0, 1.09],
    [970, 4, 0.96],
    [1060, -3, 1.24],
  ],
  radius: 6,
  gates: [56, 131, 215, 308, 393, 466, 556, 652, 732, 812, 905, 989, 1066, 1146],
  slalom: 4,
  obstacles: [88, 147, 212, 243, 318, 410, 447, 534, 620, 711, 800, 900, 943, 1012].flatMap((s, i) => {
    const side = i % 2 ? -1 : 1
    return [
      [s, 6 * side, 'tree'],
      [s + 4, 10 * side, 'tree'],
      [s + 11, 8 * side, 'tree'],
      [s + 16, -9 * side, i % 3 ? 'tree' : 'log'],
    ]
  }),
}

const gorge = {
  id: 'gorge',
  name: 'Echo Gorge',
  terrain: 'Sandstone canyon',
  finish: 940,
  centre: (s) => 7.6 * sin(s * 0.032) - 3 * sin(s * 0.054),
  width: (s) => 12.3 + 1.6 * sin(s * 0.047),
  launch: 18,
  grade: 0.303,
  limit: 31,
  drag: 0.0037,
  profile(u, s) {
    // The higher wall switches at each bend. A shallow trough remains
    // between the two transitions for riders who prefer to stay low.
    const transition = Math.max(0, abs(u) - 2.8)
    return (
      1.3 * sin(s * 0.048) +
      zone(s, -35, 935, 60) * transition ** 2 * (0.042 + Math.sign(u) * 0.021 * sin(s * 0.045))
    )
  },
  jumps: [
    [68, 2, 1.6],
    [153, -6, 2],
    [241, 6, 1.8],
    [331, -6, 1.6],
    [427, 5, 2],
    [520, -6, 1.8],
    [610, 6, 1.6],
    [700, -6, 2],
    [793, 5, 1.8],
    [870, 0, 1.6],
  ],
  radius: 5.5,
  gates: [43, 115, 184, 255, 325, 395, 470, 546, 623, 698, 770, 844, 913],
  slalom: 5.5,
  obstacles: [
    [94, -7],
    [200, 8],
    [285, -7],
    [378, 7],
    [489, -8],
    [583, 7],
    [661, -7],
    [751, 7],
    [842, -7],
  ],
}

const bell = {
  id: 'bell',
  name: 'Bellfall',
  terrain: 'Village at dusk',
  finish: 860,
  centre: (s) => 5 * sin(s * 0.038) + 3.25 * sin(s * 0.02),
  width: (s) => 13.4 + 1.2 * cos(s * 0.039),
  launch: 16,
  grade: 0.285,
  limit: 29,
  drag: 0.0041,
  profile: (u, s) => 1.35 * sin(s * 0.068) + 0.4 * sin(s * 0.136) + 0.09 * u * sin(s * 0.037),
  jumps: [
    [61, 0, 1.2],
    [124, -7, 2.95, 'roof'],
    [189, 2, 1.2],
    [252, 7, 2.95, 'roof'],
    [320, -3, 1.2],
    [387, -7, 2.95, 'roof'],
    [451, 3, 1.2],
    [522, 7, 2.95, 'roof'],
    [593, -3, 1.2],
    [660, -7, 2.95, 'roof'],
    [728, 3, 1.2],
    [799, 0, 2.95],
  ],
  radius: 5,
  gates: [40, 109, 178, 240, 304, 371, 439, 506, 575, 644, 711, 784, 837],
  slalom: 4.2,
  obstacles: [
    [96, 7, 'tree'],
    [164, -8, 'log'],
    [223, 8, 'tree'],
    [292, -8, 'tree'],
    [360, 7, 'log'],
    [419, -8, 'tree'],
    [491, 8, 'tree'],
    [564, -8, 'log'],
    [630, 8, 'tree'],
    [694, -7, 'tree'],
    [765, 8, 'log'],
  ],
}

function buildCourse(slope, mode) {
  const { id, centre, width, finish, grade, profile, radius } = slope
  const park = mode === 'freestyle'
  const race = mode === 'race'
  const jumps = slope.jumps.map(([s, offset, rise, type]) => {
    const roof = type === 'roof'
    // Keep low rollers skimmable even in Freestyle.
    const roller = type === 'roller'
    const kicker = park && !roller
    return { s, x: centre(s) + offset, radius, roof, roller, rise: kicker ? Math.max(3, rise + 1.65) : rise }
  })
  const gates = race
    ? slope.gates.map((s, i) => ({
        s,
        x: centre(s) + (i % 2 ? -1 : 1) * (slope.slalom + sin(i * 3.7)),
      }))
    : []
  const hazards = slope.obstacles
    .map(([s, u, type = 'rock']) => ({
      s,
      x: centre(s) + u,
      type,
      radius: type === 'tree' ? 0.9 : type === 'log' ? 2.7 : 1.45,
      top: type === 'tree' ? 9.5 + 2 * sin(s) : type === 'log' ? 0.46 : 1.18,
    }))
    .filter(
      (h) =>
        !gates.some((g) => abs(g.s - h.s) < 26 && abs(g.x - h.x) < h.radius + gateRadius) &&
        !jumps.some((j) => h.s > j.s - 18 && h.s < j.s + (park ? 60 : 35) && abs(j.x - h.x) < h.radius + 3),
    )
  function height(x, s) {
    const u = x - centre(s)
    const shoulder = id === 'birch' ? 1 - zone(s, 1050, 1440, 50) : 1
    let y = -s * grade + profile(u, s) + shoulder * 0.046 * Math.max(0, abs(u) - width(s) * 0.69) ** 2
    for (const jump of jumps) {
      const t = s - jump.s
      if (t <= -16 || t >= 6) continue
      const side = abs(x - jump.x)
      if (side >= radius) continue
      const face = t < 0 ? (1 + t / 16) ** 2 : (1 - t / 6) ** 2
      y += jump.rise * face * zone(side, -radius, radius, radius * 0.53)
    }
    return y
  }
  return {
    id,
    centre,
    width,
    finish,
    height,
    jumps,
    gates,
    hazards,
    park,
    depth: slope.depth ?? packed,
    icy: slope.icy ?? dry,
    launch: race ? 14 : slope.launch,
    limit: park ? 26 : slope.limit,
    drag: slope.drag,
  }
}

export const slopes = {
  ambre: { id: 'ambre', name: 'Col d’Ambre', terrain: 'Alpine pass', finish, modes: courses },
}
for (const slope of [cape, birch, gorge, bell]) {
  const { id, name, terrain, finish } = slope
  slopes[id] = {
    id,
    name,
    terrain,
    finish,
    modes: Object.fromEntries(modes.map((mode) => [mode, buildCourse(slope, mode)])),
  }
}

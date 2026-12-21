import { BufferGeometry, Float32BufferAttribute, Matrix4, Vector3, Euler, Quaternion } from 'three'
import { ski, pole, snowmobile, sledSki, sledDrive } from './equipment.js'
import { clamp, ridingYaw } from './run.js'

const { sin, cos, abs } = Math
const black = [0.009, 0.014, 0.026, 8],
  rubber = [0.025, 0.032, 0.047, 8],
  pants = [0.076, 0.134, 0.178, 26]
const shell = [2.58, 0.16, 0.022, 26],
  dark = [0.85, 0.029, 0.006, 8],
  gold = [1.45, 0.49, 0.032, 8]
const pack = [0.038, 0.064, 0.084, 26],
  white = [0.96, 0.965, 0.9, 9],
  trim = [0.34, 0.4, 0.43, 9]
const v = (...p) => new Vector3(...p)
function pose(p, pitch = 0, yaw = 0, roll = 0) {
  return new Matrix4().makeRotationFromEuler(new Euler(pitch, yaw, roll, 'YXZ')).setPosition(p)
}

// Each cloth ring describes height, transverse radius and depth.
// Offset the folds around the circumference so the cuffs bunch unevenly.
function garment(b, rings, m, fold = 0.004, length = 1) {
  b.patch(
    32,
    rings.length - 1,
    (u, t) => {
      const a = 6.2831853 * u,
        j = Math.round(t * (rings.length - 1))
      const [y, rx, rz = rx] = rings[j]
      const f = fold * (sin(4 * a + j) + 0.52 * sin(9 * a - j * 2) + 0.25 * sin(14 * a + j * 2.7))
      return [(rx + f) * cos(a), y * length + fold * 2 * sin(2 * a + j * 0.45), (rz + f) * sin(a)]
    },
    m,
  )
}

function deck(b) {
  // Rounded nose and tail, camber and a narrow waist between bindings.
  for (const [dy, m] of [
    [0.013, black],
    [-0.006, gold],
  ]) {
    b.patch(
      10,
      36,
      (u, t) => {
        const x = u * 2 - 1,
          z = t * 2 - 1
        return [
          x * (0.129 + 0.023 * z * z),
          dy + 0.105 * Math.pow(z, 12),
          z * (0.84 - 0.117 * (1 - Math.sqrt(1 - x * x))),
        ]
      },
      m,
    )
  }
  for (const side of [-1, 1]) {
    b.patch(
      36,
      1,
      (u, t) => {
        const z = 2 * u - 1
        return [side * (0.129 + 0.023 * z * z), -0.006 + 0.019 * t + 0.105 * z ** 12, 0.723 * z]
      },
      gold,
    )
    b.group(0, 0.02, side * 0.286, side * 0.29, () => {
      b.round(0, 0.023, 0, 0.26, 0.048, 0.15, 0.016, trim)
      b.round(0.023, 0.08, 0, 0.311, 0.119, 0.135, 0.046, black)
      b.round(-0.058, 0.159, 0, 0.163, 0.208, 0.136, 0.04, rubber, [0, 0, -0.17])
      b.round(-0.127, 0.121, 0, 0.038, 0.193, 0.165, 0.018, black, [0, 0, -0.1])
      for (const x of [0.088, -0.005])
        b.round(x, x > 0 ? 0.104 : 0.142, 0, 0.059, 0.067, 0.164, 0.02, trim, [0, 0, -0.39])
    })
  }
  // Contrasting mountain chevrons on the base, visible in flips.
  for (const [z, len, m] of [
    [-0.48, 0.16, black],
    [-0.25, 0.04, white],
    [-0.11, 0.48, pack],
    [0.445, 0.065, shell],
  ]) {
    b.patch(
      8,
      10,
      (u, t) => {
        const x = u * 2 - 1
        const d = z + len * t - 0.11 * (1 - abs(x))
        return [x * (0.128 + 0.022 * (d / 0.84) ** 2), -0.008 + 0.105 * (d / 0.84) ** 12, d]
      },
      m,
    )
  }
  b.box(0, 0.029, 0.55, 0.175, 0.008, 0.036, gold)
  b.box(0, 0.032, 0.61, 0.175, 0.008, 0.022, white)
}

function core(b) {
  // A continuous seat bridges the two independently flexing thighs.
  // The bib slips under the hip belt as the rider folds over the board.
  garment(
    b,
    [
      [-0.108, 0],
      [-0.086, 0.126, 0.1],
      [-0.055, 0.176, 0.143],
      [0.002, 0.194, 0.163],
      [0.06, 0.193, 0.15],
      [0.13, 0.176, 0.137],
      [0.17, 0.17, 0.13],
      [0.18, 0],
    ],
    pants,
  )
  garment(
    b,
    [
      [0.073, 0.195, 0.15],
      [0.104, 0.205, 0.154],
      [0.125, 0.204, 0.15],
    ],
    black,
  )

  garment(
    b,
    [
      [0.093, 0],
      [0.096, 0.194, 0.137],
      [0.114, 0.201, 0.143],
      [0.143, 0.193, 0.138],
      [0.17, 0.202, 0.152],
      [0.205, 0.195, 0.143],
      [0.33, 0.235, 0.159],
      [0.406, 0.218, 0.15],
      [0.475, 0.152, 0.108],
      [0.48, 0],
    ],
    shell,
    0.008,
  )
  b.oval(0, 0.46, 0.042, 0.203, 0.127, 0.158, dark, [0.26, 0, 0])
  b.oval(0, 0.485, 0.063, 0.177, 0.121, 0.156, shell)
  b.oval(0, 0.503, 0, 0.129, 0.125, 0.129, black)
  // Avalanche backpack with a roll top, compression straps and rescue tab.
  b.round(0, 0.279, 0.169, 0.31, 0.388, 0.183, 0.081, pack)
  b.round(0, 0.319, 0.242, 0.226, 0.255, 0.084, 0.039, rubber)
  b.round(0, 0.429, 0.2, 0.292, 0.103, 0.155, 0.05, pack)
  for (const side of [-1, 1]) {
    b.tube(
      [
        [side * 0.133, 0.15, 0.2],
        [side * 0.174, 0.39, 0.117],
        [side * 0.14, 0.458, -0.034],
        [side * 0.151, 0.39, -0.114],
        [side * 0.16, 0.159, -0.095],
      ],
      0.024,
      black,
      false,
      12,
    )
    b.box(side * 0.092, 0.291, 0.283, 0.024, 0.283, 0.013, black)
    b.round(side * 0.092, 0.236, 0.297, 0.036, 0.049, 0.016, 0.005, trim)
    b.rod([side * 0.052, 0.33, 0.287], [0, 0.391, 0.287], 0.007, white)
  }
  // Back panel, rescue whistle, cord loops and a webbing waist belt.
  for (const k of [-1, 1]) {
    b.tube(
      [
        [k * 0.13, 0.189, 0.246],
        [k * 0.127, 0.35, 0.252],
        [k * 0.09, 0.447, 0.27],
        [0, 0.453, 0.274],
      ],
      0.006,
      trim,
      false,
      10,
    )
    b.rod([k * 0.135, 0.157, 0.252], [k * 0.164, 0.31, 0.16], 0.013, rubber)
    b.round(k * 0.086, 0.191, 0.29, 0.031, 0.067, 0.02, 0.005, pack, [0, 0, k * 0.16])
    b.tube(
      [
        [k * 0.12, 0.147, 0.206],
        [k * 0.186, 0.135, 0.11],
        [k * 0.2, 0.122, 0],
        [k * 0.15, 0.129, -0.128],
        [0, 0.134, -0.16],
      ],
      0.021,
      black,
      false,
      10,
    )
    b.rod([k * 0.116, 0.385, 0.274], [k * 0.135, 0.335, 0.261], 0.007, gold)
    b.rod([k * 0.088, 0.264, 0.291], [0, 0.211, 0.292], 0.004, trim)
    b.rod([k * 0.091, 0.427, 0.282], [k * 0.101, 0.392, 0.28], 0.009, rubber)
  }
  b.round(0, 0.134, -0.16, 0.06, 0.048, 0.03, 0.008, trim)
  b.rod([0, 0.146, -0.147], [0, 0.401, -0.16], 0.008, black)
  b.round(0.132, 0.34, 0.244, 0.019, 0.082, 0.018, 0.006, gold)
  b.round(0, 0.164, 0.238, 0.246, 0.111, 0.094, 0.035, black)
}

function helmet(b) {
  b.oval(0, 0.016, -0.009, 0.139, 0.151, 0.157, black)
  b.oval(0, 0.076, -0.015, 0.15, 0.133, 0.168, white, null, 28)
  b.oval(0, 0.043, 0, 0.153, 0.045, 0.163, black)
  b.round(0, 0.047, 0.162, 0.055, 0.046, 0.023, 0.009, rubber)
  b.box(0, 0.048, 0.177, 0.034, 0.008, 0.006, white)
  for (const k of [-1, 1]) {
    b.rod([k * 0.03, 0.114, 0.145], [k * 0.07, 0.106, 0.133], 0.008, rubber)
    b.rod([k * 0.03, 0.138, 0.133], [k * 0.067, 0.131, 0.122], 0.007, rubber)
    b.rod([k * 0.074, 0.042, 0.14], [k * 0.114, 0.042, 0.109], 0.01, gold)
  }
  b.oval(0, 0.039, -0.111, 0.149, 0.063, 0.076, rubber)
  b.oval(0, 0.04, -0.126, 0.14, 0.054, 0.072, [1, 0.27, 0.03, 3])
  for (const side of [-1, 1]) {
    b.oval(side * 0.132, -0.016, 0, 0.022, 0.065, 0.059, rubber)
    b.box(side * 0.15, 0.045, 0.009, 0.011, 0.036, 0.043, gold)
    for (let i = 0; i < 3; i++)
      b.oval(side * 0.059, 0.191 - i * 0.015, 0.028 + i * 0.026, 0.013, 0.008, 0.021, black, [0.56, 0, 0])
  }
}

const upperArm = 0.333,
  forearm = 0.307,
  legSegment = 0.407

function limb(b, leg, upper) {
  const length = leg ? legSegment : upper ? upperArm : forearm
  const cloth = (rings, m, fold) => garment(b, rings, m, fold, length)
  const r = leg ? (upper ? 0.111 : 0.094) : 0.089
  const m = leg ? pants : shell
  cloth(
    [
      [-0.04, 0],
      [-0.016, r * 0.87],
      [0.03, r],
      [0.11, r * 1.04],
      [0.18, r * 0.93],
      [0.26, r * 1.02],
      [0.38, r * 0.94],
      [0.52, r],
      [0.64, r * 0.92],
      [0.74, r * 1.05],
      [0.79, r * 0.96],
      [0.86, r * 1.06],
      [0.94, r],
      [1, r * 0.84],
      [1.04, 0],
    ],
    m,
    0.006,
  )
  const seam = leg ? rubber : dark
  for (const k of [-1, 1])
    b.tube(
      [
        [k * r, 0.1 * length, 0],
        [k * (r - 0.004), 0.34 * length, 0.013],
        [k * r, 0.5 * length, 0],
        [k * r, 0.8 * length, -0.024],
        [k * r, 0.92 * length, 0],
      ],
      0.0045,
      seam,
      false,
      8,
    )
  if (leg) {
    if (upper) {
      b.round(0, 0.51 * length, r * 0.85, 0.141, 0.36 * length, 0.039, 0.018, pants)
      b.box(0, 0.43 * length, r * 1.05, 0.132, 0.011, 0.008, black)
      b.box(0.044, 0.447 * length, r * 1.1, 0.008, 0.028, 0.009, trim)
    } else
      cloth(
        [
          [0.68, r * 0.97],
          [0.75, r * 1.08],
          [0.79, r * 0.96],
          [0.87, r * 1.08],
          [0.98, r * 1.02],
        ],
        rubber,
      )
  } else if (upper) {
    cloth(
      [
        [0.38, 0.096],
        [0.48, 0.094],
      ],
      gold,
    )
    cloth(
      [
        [0.5, 0.094],
        [0.55, 0.094],
      ],
      dark,
    )
  } else {
    cloth(
      [
        [0.69, 0.09],
        [0.86, 0.099],
        [0.98, 0.077],
        [1.05, 0.069],
      ],
      black,
    )
    cloth(
      [
        [0.61, 0.086],
        [0.68, 0.092],
        [0.75, 0.096],
      ],
      dark,
    )
    cloth(
      [
        [0.93, 0.085],
        [0.995, 0.078],
      ],
      rubber,
    )
    b.oval(0, 1.1 * length, 0, 0.061, 0.32 * length, 0.052, rubber)
    b.oval(0.044, 1.04 * length, 0, 0.032, 0.18 * length, 0.036, black)
  }
}

// Pick points on the actual clothing and bindings in their local space.
// Small clusters adhere to that part through every grab, spin and landing.
function frost(b, key, patches) {
  const rand = b.random
  const buried = pose(v(0, -400, 0))
  const layers = Array.from({ length: 7 }, (_, i) => {
    const points = [],
      idx = []
    for (const [count, radius, sample] of patches) {
      for (let j = 0; j < count / 7; j++) {
        const [x, y, z] = sample(rand)
        const r = radius * (0.37 + rand() * 0.83)
        const n = points.length / 3
        points.push(
          x + r,
          y,
          z,
          x - r,
          y,
          z,
          x,
          y + r * 0.73,
          z,
          x,
          y - r * 0.87,
          z,
          x,
          y,
          z + r,
          x,
          y,
          z - r,
        )
        for (let l = 0; l < 4; l++) {
          const a = n + [0, 2, 1, 3][l],
            c = n + [2, 1, 3, 0][l]
          idx.push(a, c, n + 4, c, a, n + 5)
        }
      }
    }
    const layer = {}
    b.movable(layer, () => {
      const mesh = new BufferGeometry()
      mesh.setAttribute('position', new Float32BufferAttribute(points, 3))
      mesh.setIndex(idx)
      b.emit(mesh, [0.64, 0.77, 0.89, 8])
    })
    return { layer, threshold: 0.03 + i * 0.11 }
  })
  return (put, matrix, snow) => {
    put(key, matrix)
    for (const { layer, threshold } of layers) put(layer, snow > threshold ? matrix : buried)
  }
}

export function rider(b, ride = 'board') {
  const skis = ride === 'skis',
    sled = ride === 'sled',
    forward = skis || sled
  const part = (fn, patches = []) => {
    const key = {}
    b.movable(key, () => fn(b))
    return patches.length ? frost(b, key, patches) : (put, matrix) => put(key, matrix)
  }
  const board = skis
      ? null
      : sled
        ? part(snowmobile, [
            [130, 0.013, (rand) => [(rand() - 0.5) * 0.345, 0.683, 0.686 + rand() * 0.298]],
            [75, 0.012, (rand) => [(rand() - 0.5) * 0.367, 0.526, 1.073 + rand() * 0.087]],
            [68, 0.009, (rand) => [(rand() - 0.5) * 0.332, 0.464, 1.344 + 0.013 * rand()]],
          ])
        : part(deck, [
            [190, 0.013, (rand) => [(rand() - 0.5) * 0.242, 0.014 + 0.01 * rand(), (rand() - 0.5) * 1.32]],
            [
              140,
              0.014,
              (rand) => [
                (rand() - 0.5) * 0.24,
                0.14 + rand() * 0.02,
                (rand() > 0.5 ? 1 : -1) * 0.29 + rand() * 0.075,
              ],
            ],
          ]),
    jacket = part(core, [
      [75, 0.009, (rand) => [(rand() - 0.5) * 0.164, 0.202 + 0.213 * rand(), 0.284]],
      [95, 0.012, (rand) => [(rand() - 0.5) * 0.2, 0.11 + 0.083 * rand(), 0.283]],
      [55, 0.012, (rand) => [(rand() - 0.5) * 0.21, 0.477, 0.183 + 0.065 * rand()]],
      [
        84,
        0.011,
        (rand) => {
          const a = rand() * Math.PI
          return [0.19 * cos(a), rand() * 0.095, 0.156 * sin(a)]
        },
      ],
    ]),
    head = part(helmet)
  const drive = sled && sledDrive(part)
  const limbs = [-1, 1].map((side) => ({
    side,
    runner: forward ? part(skis ? ski : sledSki) : null,
    pole: skis ? part(pole) : null,
    parts: [0, 1, 2, 3].map((i) =>
      part(
        () => limb(b, i < 2, i % 2 === 0),
        [
          [
            [156, 270, 49, 94][i],
            i < 2 ? 0.013 : 0.009,
            (rand) => {
              const a = rand() * Math.PI * 2,
                r = [0.109, 0.096, 0.088, 0.09][i]
              return [
                r * cos(a),
                (0.06 + 0.88 * rand()) * [legSegment, legSegment, upperArm, forearm][i],
                r * sin(a),
              ]
            },
          ],
        ],
      ),
    ),
  }))
  return (scene, r, t) => {
    const { height } = r.course
    const { x, s, y, turn, heading, air, impact } = r
    // Rotate the entire articulated pose around the rider's centre
    // of mass about the transverse axis of flight, even during a spin.
    const flip =
      r.flipDir &&
      new Matrix4()
        .makeTranslation(x, y + 0.69, -s)
        .multiply(new Matrix4().makeRotationY(-heading))
        .multiply(
          new Matrix4().makeRotationX(r.flipDir * 2 * Math.PI * (r.flip - 0.052 * sin(2 * Math.PI * r.flip))),
        )
        .multiply(new Matrix4().makeRotationY(heading))
        .multiply(new Matrix4().makeTranslation(-x, -y - 0.69, s))
    const put = (part, matrix) =>
      part(scene.model.updateTransform, flip ? matrix.clone().premultiply(flip) : matrix, r.snow)
    const fly = clamp(air * 4) * clamp((y - height(x, s)) * 2)
    const rotation = ridingYaw(r)
    // Keep weight on the downhill edge in either stance. Open the shoulders
    // and look over the new leading shoulder as the snow comes into reach.
    const facing = cos(rotation)
    const lookBack = (1 - facing) * 0.5 * (1 - fly)
    const lean = r.lean * facing * (1 - 0.45 * fly) + 0.059 * sin(t * 2.35)
    const yaw =
      rotation -
      (sled ? heading + (r.board - heading) * (0.25 + 0.4 * r.drift) : r.board) +
      (sled ? 0 : r.braking * 0.67 - fly * (skis ? 0.14 : 0.45))
    const slope =
      height(x - 0.5 * sin(yaw), s + 0.5 * cos(yaw)) - height(x + 0.5 * sin(yaw), s - 0.5 * cos(yaw))
    const pitch = Math.atan(slope) * (1 - fly) + fly * facing * clamp(r.vy * 0.035, -0.4, 0.31)
    const crossSlope =
      height(x + 0.5 * cos(yaw), s + 0.5 * sin(yaw)) - height(x - 0.5 * cos(yaw), s - 0.5 * sin(yaw))
    const roll = sled
      ? Math.atan(crossSlope) * (1 - fly) - 0.14 * lean
      : (Math.atan(crossSlope) - lean * (0.4 + 0.22 * r.pressure)) * (1 - fly) + 0.09 * fly - 0.49 * r.grab
    const base = pose(v(x, y + 0.012 + abs(sin(roll)) * 0.115, -s), pitch, yaw, roll)
    if (board) put(board, base)
    if (drive) drive(put, base, r, t)
    scene.uniforms.groundTransform.value.copy(pose(v(x, height(x, s), -s), Math.atan(slope), yaw))
    const flex =
      0.06 * r.stumble +
      0.046 * abs(lean) +
      0.056 * r.pressure +
      0.07 * r.drift +
      0.162 * fly +
      0.177 * r.tuck * (1 - fly) +
      0.103 * r.grab +
      0.123 * impact +
      0.023 * sin(t * 4) +
      0.015 * sin(s * 0.82)
    const root = pose(v(x, y, -s), 0, yaw)
    const local = (x, y, z) => v(x, y, z).applyMatrix4(root)
    // Set the hips over the active edge. The lead knee drives into the
    // turn while the upper body keeps facing the line through the exit.
    const heel = Math.max(0, -lean)
    const hip = sled
      ? v(0.15 * lean, 0.864 - 0.041 * r.tuck - 0.046 * impact + 0.08 * fly, 0.18).applyMatrix4(base)
      : skis
        ? local(0.32 * lean, 0.857 - flex, 0.165 + flex * 0.29)
        : local(-0.104 + lean * 0.28, 0.816 - flex, 0.043 + fly * 0.08 - 0.105 * r.pressure)
    const torso = forward
      ? pose(
          hip,
          -0.36 - flex * 0.59 - (sled ? 0.13 : 0.34) * r.tuck,
          yaw + lean * 0.12 - lookBack * (sled ? 0.26 : 0.73),
          -lean * 0.39 - r.grab * (skis ? 0.66 : 0),
        )
      : pose(
          hip,
          -0.35 - flex * 0.69 - r.tuck * 0.33 - heel * 0.14,
          yaw - 0.67 - 1.65 * lookBack + lean * 0.14 + (r.board - heading) * 0.56 + 0.076 * sin(t * 2.7),
          -0.19 - lean * 0.48 - 0.64 * r.grab,
        )
    put(jacket, torso)
    put(
      head,
      pose(
        v(0, 0.601, -0.055).applyMatrix4(torso),
        -0.092,
        forward
          ? yaw - 0.18 * turn - lookBack * (sled ? 1.34 : 1.94)
          : rotation + (yaw - rotation) * 0.37 - 0.16 - 2.82 * lookBack - 0.15 * turn,
        -lean * 0.19,
      ),
    )
    for (const { side: k, parts, runner, pole } of limbs) {
      const segment = (i, a, b) => {
        const dir = b.clone().sub(a)
        const q = new Quaternion().setFromUnitVectors(v(0, 1, 0), dir.clone().normalize())
        put(parts[i], new Matrix4().makeRotationFromQuaternion(q).setPosition(a))
      }
      let ankle
      if (skis) {
        const offset = k * (0.202 + 0.04 * r.braking + 0.06 * fly)
        const skiPose = pose(
          v(offset, 0.042, -k * lean * 0.153).applyMatrix4(
            pose(v(x, y, -s), pitch, yaw, Math.atan(crossSlope) * (1 - fly)),
          ),
          pitch + k * fly * 0.08,
          yaw - k * r.grab * 0.24,
          roll,
        )
        put(runner, skiPose)
        ankle = v(0, 0.202, 0.015).applyMatrix4(skiPose)
      } else if (sled) {
        put(runner, base.clone().multiply(pose(v(k * 0.475, 0, -0.82), 0, -turn * 0.37 * facing)))
        ankle = v(k * 0.284, 0.517, 0.049).applyMatrix4(base)
      } else ankle = v(-0.042, 0.177, k * 0.286).applyMatrix4(base)
      const socket = hip
        .clone()
        .add((forward ? local(k * 0.097, 0, 0) : local(0, 0, 0.091 * k)).sub(local(0, 0, 0)))
      const axis = ankle.clone().sub(socket)
      // Equal thigh and shin lengths put the knee on the perpendicular
      // bisector. Project the toe direction onto it to choose the bend.
      const knee = (
        forward
          ? local(k * (sled ? 0.42 : 0.11) + lean * 0.23, 0, -1)
          : local(1, 0, k * 0.47 - 0.21 * r.pressure)
      )
        .sub(local(0, 0, 0))
        .projectOnPlane(axis.clone().normalize())
        .normalize()
        .multiplyScalar(Math.sqrt(Math.max(0, legSegment ** 2 - axis.lengthSq() * 0.25)))
        .add(socket)
      knee.addScaledVector(axis, 0.5)
      segment(0, socket, knee)
      segment(1, knee, ankle)
      const shoulder = v(k * 0.203, 0.387, 0).applyMatrix4(torso)
      const arm = (p, dx, dy, dz, len) =>
        p.clone().add(
          local(dx, dy, dz)
            .sub(local(0, 0, 0))
            .setLength(len),
        )
      if (forward) {
        // Elbows bend outwards while hands follow the grips. Release
        // both bars for a no-hander, or reach across to the opposite ski.
        const hand = sled
          ? v(k * 0.338, 1.04, -0.31).applyMatrix4(base)
          : local(
              k * (0.51 - 0.25 * r.tuck) + lean * 0.24,
              hip.y - y + 0.06 - k * 0.15 * lean,
              -0.385 - 0.14 * r.tuck + lookBack * (0.32 - k * 0.32),
            )
        if (sled) hand.lerp(local(k * 0.81, 1.48, -0.17), r.grab)
        else if (k === 1) hand.lerp(v(-0.146, 0.089, -0.178).applyMatrix4(base), r.grab)
        const axis = hand.clone().sub(shoulder)
        const d = clamp(axis.length(), 0.04, upperArm + forearm)
        axis.normalize()
        hand.copy(shoulder).addScaledVector(axis, d)
        const along = (d * d + upperArm ** 2 - forearm ** 2) / (2 * d)
        const bend = local(k, -0.55, 0.62)
          .sub(local(0, 0, 0))
          .projectOnPlane(axis)
          .normalize()
        const elbow = shoulder
          .clone()
          .addScaledVector(axis, along)
          .addScaledVector(bend, Math.sqrt(Math.max(0, upperArm ** 2 - along ** 2)))
        segment(2, shoulder, elbow)
        segment(3, elbow, hand)
        if (pole) {
          const trail = (-0.52 - 0.76 * r.tuck) * facing - 0.73 * fly + 0.13 * k * lean
          put(pole, pose(hand, trail, yaw, k * 0.29))
        }
        continue
      }
      const reach = 0.73 - r.tuck * 0.46 + fly * (r.direction || r.flipDir ? -0.42 : 0.8) + 0.28 * abs(lean)
      const leading = k * (1 - 2 * lookBack)
      const elbow = arm(
        shoulder,
        leading * reach - 0.12 + 0.15 * lean,
        -0.76 - leading * lean * 0.35 + 0.11 * sin(t * 3),
        k * 0.54 + facing * (r.tuck * 0.62 + 0.22 * sin(t * 2.4 + k) + r.yawRate * 0.04),
        upperArm,
      )
      const hand = arm(
        elbow,
        leading * reach * 0.52 + 0.18,
        -0.84 - leading * lean * 0.36 + 0.78 * fly,
        k * 0.32 + facing * (-0.73 + r.tuck * 1.12 - 0.068 * r.yawRate),
        forearm,
      )
      if (k === 1 && r.grab > 0) {
        const edge = v(0.13, 0.04, 0.16).applyMatrix4(base)
        hand.lerp(edge, r.grab)
        const axis = edge.clone().sub(shoulder)
        const bend = local(1, 0, 1)
          .sub(local(0, 0, 0))
          .projectOnPlane(axis.clone().normalize())
          .normalize()
        bend.multiplyScalar(Math.sqrt(Math.max(0, upperArm ** 2 - axis.lengthSq() * 0.25)))
        elbow.lerp(shoulder.clone().lerp(edge, 0.5).add(bend), r.grab)
      }
      segment(2, shoulder, elbow)
      segment(3, elbow, hand)
    }
  }
}

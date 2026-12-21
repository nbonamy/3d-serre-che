import { clamp, mix, zone } from './run.js'
import { edgeMotion, fitLegs, pose, v, hinge, segment, upperArm, forearm, legSegment } from './rig.js'

const { abs, sin, cos, sqrt } = Math
const poleLength = 1.124

// A wrist flick swings the basket across the slope. Project the pole onto
// the local snow plane so it can touch down without shortening the shaft.
function poleSwing(normal, back, out, plant, tuck, fly, clearance) {
  const swing = 0.32 + 1.86 * plant + 0.25 * fly
  const trail = back.multiplyScalar(cos(swing)).addScaledVector(out, sin(swing))
  trail.projectOnPlane(normal).normalize()
  const above = 0.135 * (1 - plant) + tuck * 0.31 + fly * 0.52
  const drop = clamp(clearance * normal.y - above, 0.14, poleLength)
  return trail.multiplyScalar(sqrt(poleLength ** 2 - drop ** 2)).addScaledVector(normal, -drop)
}

export function skier() {
  const motion = edgeMotion()
  let lead = 0,
    plantAt = -10
  return (r, t) => {
    const {
      y,
      heading,
      braking,
      tuck,
      drift,
      course: { height },
    } = r
    const {
      reset,
      speed,
      turn,
      edge,
      shift,
      chest,
      shock,
      load,
      compression,
      flight,
      switchSide,
      airPull,
      tuckIn,
      yaw,
      pitch,
      cross,
      right,
      back,
      stance,
      ground,
      surface,
      normal,
      counter,
    } = motion(r, t)
    if (reset) {
      lead = 0
      plantAt = -10
    }
    if (!r.air && abs(turn) > 0.22 && Math.sign(turn) !== lead) {
      lead = Math.sign(turn)
      plantAt = t
    }
    if (abs(turn) < 0.09 && t - plantAt > 0.57) lead = 0

    const grab = r.grab * flight
    // Fold the elbows and sweep the poles back before bringing the grips in.
    const fold = 1 - (1 - tuckIn) ** 2
    const hipsYaw = yaw + counter * 0.32 - 0.28 * switchSide
    const angulation = shift * (0.39 + 0.195 * load) * (1 - 0.31 * tuckIn)
    const spread = 0.17 + 0.105 * load * abs(shift) + 0.04 * braking + 0.052 * flight - 0.04 * tuckIn
    const flex =
      compression +
      0.05 * drift +
      0.204 * tuckIn +
      0.155 * shock +
      0.12 * airPull +
      0.225 * grab +
      0.075 * r.stumble
    const center = stance(
      angulation * (1 - grab) - clamp(cross, -0.5, 0.5) * 0.16,
      0.94 - flex,
      0.097 + flex * 0.29 + 0.04 * braking,
    )
    const hips = pose(v(), -0.21 - 0.28 * tuckIn, hipsYaw, -0.22 * shift - 0.31 * grab)
    const limbs = [-1, 1].map((side) => {
      // Stagger the skis and draw the inside boot up under the hip.
      const offset = side * spread
      const lead = side * (shift * 0.148 * (1 - grab) + grab * 0.112)
      const foot = v(offset, 0, -lead).applyMatrix4(surface)
      // For a mute grab the left ski comes up as the right shoulder
      // reaches across the body. Clear the snow before crossing the tips.
      foot.y += (0.06 - side * 0.115) * grab
      const sidecut = -edge * (0.5 + 0.32 * load) * (1 - 0.33 * drift) * (1 - side * edge * 0.22)
      const roll = cross + sidecut - 0.56 * grab + 0.06 * side * flight
      foot.y = mix(height(foot.x, -foot.z), foot.y, flight) + 0.014 + 0.06 * abs(sin(roll - cross))
      const ski = pose(foot, pitch + side * (0.064 * flight + 0.21 * grab), yaw - side * grab * 0.24, roll)
      const ankle = v(0, 0.202, 0.015).applyMatrix4(ski)
      const hip = v(side * 0.098, 0, 0).applyMatrix4(hips)
      return { side, hip, ankle, ski }
    })
    fitLegs(center, limbs, shift)
    const pelvis = hips.setPosition(center)
    const torso = pose(
      center,
      -0.29 - 0.46 * compression - 0.065 * speed - 0.57 * tuckIn - 0.69 * grab - 0.18 * shock,
      yaw + (counter + shift * 0.16) * (1 - grab) - 0.74 * switchSide * (1 - tuckIn) + 1.08 * grab,
      -0.14 * chest - 0.52 * grab - 0.07 * drift * shift,
    )
    const head = pose(
      v(0, 0.601, -0.055).applyMatrix4(torso),
      -0.077 - 0.135 * tuckIn + 0.32 * pitch,
      yaw + counter - 0.24 * turn - 1.95 * switchSide,
      -0.085 * chest - 0.3 * grab,
    )
    for (const l of limbs) {
      const k = l.side
      l.hip.add(center)
      l.knee = hinge(
        l.hip,
        l.ankle,
        v(k * 0.09 + edge * 0.15, 0, -1).transformDirection(surface),
        legSegment,
        legSegment,
      )
      const inside = k * shift
      const plant = k === lead ? zone(t - plantAt, 0, 0.46, 0.2) * (1 - tuck) * (1 - flight) * speed : 0
      const out = right.clone().multiplyScalar(k)
      const shoulder = v(k * 0.203, 0.387, 0).applyMatrix4(torso)
      const hand = shoulder
        .clone()
        .addScaledVector(out, 0.117 + 0.125 * load + 0.135 * plant + 0.156 * flight)
        .addScaledVector(
          back,
          -0.221 + 0.12 * inside - 0.142 * plant + 0.09 * flight + 0.25 * switchSide * (1 - k),
        )
      hand.y += -0.408 - 0.088 * inside + 0.034 * plant + 0.266 * flight
      // Follow the hips across the skis. On a bank the boot can stick out
      // farther than the knee, so keep the tucked grip outside both.
      const mid = center.dot(out)
      const knee = l.knee.dot(out) - mid
      const ankle = l.ankle.dot(out) - mid
      const open = Math.max(0.29, knee + 0.15)
      hand.addScaledVector(out, Math.max(0, mid + open - hand.dot(out)))
      const reach = Math.max(0.18, knee + 0.04, ankle + 0.04) + 0.035 * load
      const tucked = center.clone().addScaledVector(out, reach).addScaledVector(back, -0.78)
      tucked.y += 0.18
      hand.lerp(tucked, tuckIn)
      if (k === 1) hand.lerp(v(0.02, 0.11, -0.19).applyMatrix4(limbs[0].ski), grab)
      const elbow = hinge(
        shoulder,
        hand,
        back
          .clone()
          .multiplyScalar(0.78)
          .addScaledVector(out, mix(0.38 + 0.48 * load, -0.29, fold))
          .setY(-1),
        upperArm,
        forearm,
      )
      const tail = r.air ? back.clone() : v(-sin(heading), 0, cos(heading))
      const clearance = hand.y - mix(height(hand.x, -hand.z), y, flight)
      const shaft = poleSwing(normal, tail, out, plant, tuckIn, flight, clearance)
      // Once lifted, follow the skis' pitch without the bank pushing a basket into a leg.
      if (tuckIn) {
        const trail = back
          .clone()
          .addScaledVector(out, 0.32)
          .setY(-0.37 - 0.45 * Math.min(0, sin(pitch)))
        shaft.lerp(trail.setLength(poleLength), fold)
      }
      shaft.addScaledVector(out, (1 - plant) * Math.max(0, 0.21 - shaft.dot(out)))
      Object.assign(l, { shoulder, elbow, hand, pole: segment(hand, shaft.add(hand), -1) })
    }
    return { pelvis, torso, head, limbs, ground, spread }
  }
}

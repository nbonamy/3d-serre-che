import { BufferGeometry, Float32BufferAttribute } from 'three'
import { boards, directionsFor, nets } from './wayfinding.js'
import { stadiums } from './stadium.js'
import { loadingSigns } from './lift-signs.js'

const timber = [0.19, 0.092, 0.052, 8]
const dark = [0.035, 0.051, 0.07, 8]
const white = [1.05, 1.08, 1.18, 8]
const orange = [1.2, 0.17, 0.014, 8]
const grades = {
  blue: [0.016, 0.16, 0.87, 8], red: [1, 0.028, 0.018, 8], green: [0.014, 0.61, 0.2, 8], black: dark,
}

// Atlas keys are separate from the live label. Forêt is both a piste and a lift.
export function labels(network, label) {
  label('ARRIVÉE')
  for (const lift of network.lifts.values()) label(lift.name, null, lift.type, 'lift/' + lift.id)
  for (const [id, { name, colour }] of Object.entries(network.pistes)) label(name, colour, 'round', id)
  for (const edge of network.edges.values()) {
    for (const b of directionsFor(edge, network)) label(b.name, b.colour, b.arrow, b.key)
  }
  for (const { name } of network.sites) if (name) label(name, null, null, 'site/' + name)
}
export function markers(b, course, panel, night) {
  const { network, ground } = course
  const post = (x, h) => {
    b.box(x, h / 2 - 0.5, 0, 0.12, h + 1, 0.12, dark)
    b.box(x, 0.52, 0, 0.3, 1.3, 0.32, orange)
  }
  for (const edge of network.edges.values()) {
    if (!edge.sign) continue
    const paint = grades[edge.sign[2]]
    const w = edge.width / 2
    for (let d = 23; d < edge.length - 9; d += 32) {
      const { e, n, bearing } = edge.at(d)
      for (const side of [-1, 1]) {
        const x = e + side * w * Math.cos(bearing)
        const y = n - side * w * Math.sin(bearing)
        const here = network.locate(x, y)
        if (here && here.edge !== edge && here.distance < here.edge.width / 2 - 1) continue
        b.group(x, ground(x, y), -y, -bearing, () => {
          b.box(0, 0.7, 0, 0.076, 2.2, 0.076, paint)
          b.box(0, 1.66, 0, 0.092, 0.35, 0.092, side === 1 ? orange : white)
          if (night) b.box(0, 1.9, 0, 0.12, 0.1, 0.12, [1.2, 0.62, 0.18, 29])
          if (side > 0 || (d - 23) % 160 !== 0) return
          b.cyl(0, 1.91, 0, 0.72, 0.09, paint, 0.72, [Math.PI / 2, 0, 0], 18)
          panel(b, edge.piste, 0, 1.91, 0.056, 1.41, 1.41)
        })
      }
    }
  }
  for (const sign of boards(network, ground)) {
    const { e, n, h, face, bases, blades } = sign
    b.group(e, h, -n, -face, () => {
      const bottom = Math.max(...bases) + 1.35
      const top = bottom + 1.31 * blades.length
      for (const [i, x] of [-1.88, 1.88].entries()) {
        const lo = bases[i] - 0.73
        b.box(x, (top+lo)/2, 0, 0.21, top-lo, 0.23, timber)
        b.box(x, bases[i]+0.43, 0, 0.38, 1.53, 0.39, orange)
        b.box(x, bases[i]+1.07, 0, 0.39, 0.1, 0.4, white)
        b.rod([x, top-0.8, 0], [x*0.62,top,0], 0.088, timber, 0.088, 4)
      }
      b.box(0, top, 0, 5.84, 0.23, 0.68, timber)
      b.box(0, top+0.19, 0, 5.88, 0.19, 0.7, white)
      blades.forEach((blade, index) => {
        const y = top - 0.8 - index * 1.31
        b.box(0, y, 0.18, 5.23, 1.23, 0.14, timber)
        panel(b, blade.key, 0, y, 0.264, 5.13, 1.17)
      })
    })
  }
  for (const line of nets(network,ground)) safetyNet(b,line)
  stadiums(b, course, panel)
  if (network.restaurant) {
    for (const id of ['villeneuve/restaurant-fork','villeneuve/restaurant-approach']) {
      const edge = network.edges.get(id)
      for (let d=15;d<edge.length-16;d+=43) {
        const { e,n,bearing } = edge.at(d)
        const x = e + 11 * Math.cos(bearing), y = n - 11 * Math.sin(bearing)
        const here = network.locate(x,y)
        if (here && here.distance < here.edge.width/2) continue
        b.group(x,ground(x,y),-y,-bearing,() => {
          b.box(0,1.29,0,0.11,4.27,0.11,timber)
          b.box(0,2.4,0,3.8,0.97,0.13,dark)
          panel(b,'site/' + network.restaurant.name,0,2.4,0.08,3.74,0.91)
          b.box(0,2.94,0,3.89,0.12,0.22,white)
        })
      }
    }
  }
  for (const { lift, e, n, h, face } of loadingSigns(network, ground)) {
    b.group(e, h, -n, -face, () => {
      post(0, 2.8)
      b.box(0, 2.46, 0, 5.13, 1.38, 0.21, orange)
      b.box(0, 3.2, 0, 5.18, 0.14, 0.28, white)
      for (const yaw of [0, Math.PI]) {
        b.group(0, 2.46, 0, yaw, () => panel(b, 'lift/' + lift.id, 0, 0, 0.12, 5, 1.25))
      }
    })
  }
}

// A whole stretch of netting shares one mesh. Use open strands so snow
// and trees are visible behind the net, including in the basic renderer.
function safetyNet(b, line) {
  const [x,y,n] = line[0]
  b.group(x,y,-n,0,() => {
    const positions = [], indices = []
    function strip(a, b, d) {
      const i = positions.length / 3
      positions.push(...a, ...b)
      for (const p of [a,b]) positions.push(p[0]+d[0],p[1]+d[1],p[2]+d[2])
      indices.push(i,i+1,i+2,i+1,i+3,i+2)
    }
    let previous
    for (const [e,h,north] of line) {
      const p = [e-x,h-y,n-north]
      b.box(p[0],p[1]+0.65,p[2],0.074,1.97,0.074,grades.red)
      if (previous) {
        const point = (t,d) => previous.map((v,k) => v + (p[k]-v)*t + (k === 1 ? d : 0))
        for (const d of [0.18,0.43,0.68,0.93,1.18,1.43]) {
          strip(point(0,d),point(1,d),[0,d === 1.43 ? 0.062 : 0.023,0])
        }
        const offset = [(p[0]-previous[0])*0.006,0,(p[2]-previous[2])*0.006]
        for (let j=1;j<12;j++) strip(point(j/12,0.18),point(j/12,1.45),offset)
      }
      previous = p
    }
    const mesh = new BufferGeometry()
    mesh.setAttribute('position',new Float32BufferAttribute(positions,3))
    mesh.setIndex(indices)
    b.emit(mesh,[1.34,0.043,0.012,8])
  })
}

// The same centre lines grade the snow and determine where tracks cut into it.
export function networkGrooming(network, surface) {
  function map(e, n, mask, uv, index) {
    const hit = network.locate(e, n)
    if (!hit) return false
    uv?.setXY(index, 0.5 + hit.offset / 15.36, Math.hypot(e, n) / 38.4)
    return hit.distance < hit.edge.width / 2
  }
  return { surface, map, contains: map }
}

import { localGround } from '../decor.js'

const snow = [1.01, 1.1, 1.25, 23], coal = [0.016, 0.025, 0.044, 8]
const pine = [0.024, 0.3, 0.173, 8], blue = [0.011, 0.31, 0.94, 8]
const red = [1.14, 0.014, 0.032, 8], brass = [1.08, 0.48, 0.031, 3], glow = [1.84, 0.82, 0.19, 29]
const fir = [0.31, 0.118, 0.047, 8], bark = [0.106, 0.043, 0.024, 8]
const sides = [-1, 1]

function postOffice(b, ground) {
  b.box(0, 0.9, 0, 6, 4.65, 4.8, fir)
  for (const k of sides) {
    b.box(k*1.76, 4.05, 0, 4.14, 0.38, 6.7, bark, 0, [0,0,-0.48*k])
    b.box(k*1.76, 4.36, 0, 4.16, 0.32, 6.72, snow, 0, [0,0,-0.48*k])
    for (let i=0; i<10; i++) {
      b.cyl(k*2.89, 0.21+i*0.31, 0, 0.2, 5.34, bark, 0.2, [Math.PI/2,0,0], 7)
    }
    b.box(k*1.86, 1.84, 2.43, 1.19, 1.42, 0.13, glow)
    for (const w of [-1, 0, 1]) {
      b.box(k*1.86, 1.84+w*0.69, 2.54, 1.38, 0.09, 0.2, bark)
      b.box(k*1.86+w*0.61, 1.84, 2.54, 0.08, 1.44, 0.2, bark)
    }
  }
  b.box(0, 3.64, 0, 3.52, 1.2, 4.73, fir)
  b.box(0, 4.45, 0, 1.9, 0.7, 4.72, fir)
  b.box(1.46, 4.85, -1.3, 0.67, 2.38, 0.77, bark)
  b.box(1.46, 6.1, -1.3, 0.87, 0.2, 0.95, snow)
  b.box(0, 1.05, 2.45, 1.38, 2.79, 0.25, pine)
  b.box(0, 1.38, 2.59, 0.79, 0.14, 0.08, brass)
  // Large red enamel mailbox and a sealed white envelope on the gable.
  b.box(0, 3.34, 2.52, 1.53, 0.97, 0.2, red)
  for (const k of sides) b.box(k*0.35, 3.48, 2.64, 0.9, 0.095, 0.055, snow, 0, [0,0,0.65*k])
  b.group(-1.68, ground(-1.68,4.2), 4.2, 0, () => {
    b.cyl(0, 0.67, 0, 0.42, 1.6, red, 0.42, null, 12)
    b.cyl(0, 0.17, 0, 0.46, 0.36, coal, 0.46, null, 12)
    b.cyl(0, 1.56, 0, 0.51, 0.22, red, 0.35, null, 12)
    b.oval(0, 1.69, 0, 0.44, 0.13, 0.44, snow, null, 9)
    b.box(0, 1.23, 0.41, 0.53, 0.13, 0.07, coal)
    b.box(0, 0.85, 0.42, 0.38, 0.32, 0.06, brass)
  })
}

function council(b, ground) {
  for (const [x,z,k,colour] of [[0,0,1.46,red],[-3.4,1.6,1,pine],[3.3,1.5,0.84,blue]]) {
    b.group(x, ground(x,z), z, -x/6, () => {
      function ball(y, r) { b.oval(0, y*k, 0, r*k, r*k, r*k, snow, null, 10) }
      ball(0.58,0.84)
      ball(1.58,0.68)
      ball(2.42,0.54)
      b.cyl(0, 2.82*k, 0, 0.68*k, 0.084*k, coal, 0.68*k, null, 12)
      b.cyl(0, 3.16*k, 0, 0.427*k, 0.64*k, coal, 0.448*k, null, 12)
      b.cyl(0, 2.97*k, 0, 0.445*k, 0.14*k, colour, 0.445*k, null, 12)
      b.cyl(0, 2.38*k, 0.68*k, 0.115*k, 0.52*k, [1.4,0.2,0.015,8], 0, [Math.PI/2,0,0], 8)
      for (const t of sides) {
        b.oval(t*0.18*k, 2.52*k, 0.501*k, 0.065*k, 0.066*k, 0.064*k, coal, null, 6)
        b.rod([t*0.5*k,1.66*k,0], [t*1.26*k,(2.14+t*0.33)*k,0.19], 0.061*k, bark, 0.031*k, 6)
        b.oval(t*1.26*k,(2.14+t*0.33)*k,0.19, 0.15*k, 0.2*k, 0.17*k, colour, null, 6)
      }
      b.cyl(0, 2*k, 0, 0.601*k, 0.23*k, colour, 0.563*k, null, 10)
      b.box(0.316*k, 1.71*k, 0.6*k, 0.234*k, 0.72*k, 0.13*k, colour, 0, [0,0,0.24])
      for (const y of [1.42, 1.73]) b.oval(0, y*k, 0.67*k, 0.084*k, 0.084*k, 0.084*k, coal, null, 6)
    })
  }
}

function crystal(b, ground) {
  const ice = [[0.06,0.48,1.43,24],[0.095,0.72,1.26,8],[0.1,0.29,1.28,24]]
  for (const k of sides) {
    for (let i=0; i<5; i++) {
      const x = k*(3.46 + i%3*0.73), z = (i-2)*1.13
      const y = ground(x,z), h = 4.74-i%3*1.11
      b.rod([x,y-1.6,z], [x+k*(i%3)*0.43,h,z], 1.38, ice[i%3], 0.44, 5)
      b.rod([x+k*(i%3)*0.43,h-0.2,z], [x+k*(i%3)*0.67,h+1.3,z], 0.5, ice[(i+1)%3], 0, 5)
    }
    b.rod([k*3.4,4.46,0], [0,5.32,0], 1.21, ice[0], 0.95, 6)
    b.rod([k*3.6,5.54,0], [0,6.17,0], 0.46, snow, 0.34, 7)
    for (let i=0; i<5; i++) {
      const x = k*(0.26+0.417*i)
      b.rod([x,5,0.46], [x,3.98-i%3*0.42,0.46], 0.22, ice[1], 0, 5)
    }
  }
}

function sleigh(b, ground) {
  for (const side of sides) {
    const x = 1.21 * side
    b.rod([x,0.2,-2.6], [x,0.2,1.75], 0.083, brass)
    b.rod([x,0.2,1.75], [x,0.79,2.4], 0.083, brass)
    b.rod([x,0.79,2.4], [x,1.02,2.1], 0.083, brass)
    for (const z of [-1.4,1.18]) b.box(x,0.49,z,0.11,0.61,0.12,brass)
    b.box(x,1.11,-0.14,0.23,0.96,3.71,red)
    b.box(x,1.61,-0.14,0.26,0.104,3.75,brass)
    b.rod([x,1.7,-0.92], [x,2.47,-2.17], 0.26, red, 0.38)
  }
  b.box(0,0.78,-0.14,2.46,0.4,3.72,red)
  b.box(0,1.66,-1.92,2.51,1.85,0.3,red,0,[-0.22,0,0])
  b.box(0,2.64,-2.13,2.74,0.18,0.38,snow)
  b.box(0,1.21,1.61,2.54,0.81,0.2,red)
  for (const [x,y,z,colour] of [[0.64,1.44,-1,blue],[-0.41,1.44,-1,pine],[0,2.4,-1,red],[-2.65,ground(-2.65,0)+0.4,0,pine]]) {
    b.box(x,y,z,1,1,1,colour)
    b.box(x,y,z,1.02,0.14,1.02,glow)
    b.box(x,y,z,0.14,1.02,1.02,glow)
  }
  // Antlers, harness and a red nose beside the runners.
  b.group(2.91,ground(2.91,1.7),1.7,-0.32,() => {
    b.oval(0,1.29,0,0.49,0.53,1.21,fir,null,9)
    b.rod([0,1.31,0.71],[0,2.32,1.05],0.44,fir,0.28)
    b.oval(0,2.28,1.24,0.31,0.36,0.63,fir,null,8)
    b.oval(0,2.27,1.83,0.16,0.139,0.142,[2.41,0.026,0.02,29],null,7)
    b.cyl(0,1.94,0.94,0.392,0.19,pine,0.36, [0.3,0,0], 9)
    for (const k of sides) {
      for (const z of [-0.73,0.62]) b.rod([k*0.29,1.24,z],[k*0.38,-0.37,z],0.137,fir,0.061)
      b.oval(k*0.281,2.4,1.38,0.069,0.069,0.069,coal,null,6)
      b.rod([k*0.15,2.5,1.08],[k*0.94,3.26,0.68],0.073,bark,0.039)
      for (const x of [0.46,0.71]) b.rod([k*x,2.37+x,1.12-x*0.46],[k*x,2.92+x,1],0.047,bark,0.012)
    }
  })
}

const models = { briancon: postOffice, chantemerle: council, villeneuve: crystal, monetier: sleigh }
export function hideout(b, p, sample) {
  const yaw = -p.bearing + (p.sector === 'villeneuve' ? 0 : -Math.sign(p.offset)*0.79)
  b.group(p.x, sample(p.x,p.s), -p.s, yaw, () => {
    models[p.sector](b, localGround(sample, p.x, p.s, yaw))
  })
}

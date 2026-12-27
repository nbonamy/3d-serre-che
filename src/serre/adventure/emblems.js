// Enamel pins. Each has a silhouette that remains legible before it is earned.
const art = {
  star: 'M12 2l3 6 6.7 1-4.9 4.8 1.1 6.9L12 17.4l-6 3.3 1.2-6.9L2.3 9 9 8z',
  camera: 'M2 7h5l2-3h6l2 3h5v13H2z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M18.8 10h.2',
  lunch: 'M2 14h20l-3 5H5z M3 21h18 M7 11Q4 9 7 7t0-4 M12 11q-3-2 0-4t0-4 M17 11q-3-2 0-4t0-4',
  peaks: 'M1 19 10 4l5 8 3-5 5 12ZM6 11l3 1 2-2 2 1m2 1 2 3',
  clock: 'M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M10 2h4 M12 6V2 M18 8l2-2 M12 14l4-4',
  snow: 'M12 2v20 M3.34 7l17.32 10 M3.34 17l17.32-10 M9 4l3 3 3-3 M9 20l3-3 3 3 M4 11l4-1-1-4 M17 18l-1-4 4-1 M4 13l4 1-1 4 M17 6l-1 4 4 1',
  pine: 'M12 2 6 10h3l-5 8h16l-5-8h3z M12 18v4 M9 22h6',
  drop: 'M3 19V5l3 3 M3 5 1 8 M8 18l6-12 8 12H8 M9 21h13 M12 11l3 1 1-2',
  diamond: 'M12 2 22 12 12 22 2 12z M12 7l5 5-5 5-5-5z',
  pistes: 'M11 22V2 M4 4h14l4 3-4 3H4z M20 13H6l-4 3 4 3h14z',
  lift: 'M2 6 22 2 M12 4v5 M6 9h12l2 4v6l-2 2H6l-2-2v-6z M4 16h16 M12 9v7',
  postcard: 'M2 5h20v15H2z M2 17l6-7 5 6 3-3 6 6 M18 9a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  santa: 'M4 13c1-5 3-10 8-10 4 0 6 2 7 5l-4-1 3 6z M3 13h16v4H3z M4 17q8 10 14 0 M22 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  yeti: 'M6 9Q1 8 2 3l6 3 4-2 4 2 6-3q1 5-4 6l3 7-3-1-2 5-2-1-2 3-2-3-2 1-2-5-3 1z M8 10l2 1 M16 10l-2 1 M10 15h4',
  disco: 'M8 16V6l12-3v13 M8 17a3 3 0 1 1-3-3h3z M20 15a3 3 0 1 1-3-3h3z M8 9l12-3 M2 6h3 M3.5 4v4',
  rex: 'M4 21l2-6-3-2 4-2-2-4 5 1V4l3 1 2-3 2 4 5 3v4h-9l2 3h4l-2 4h-5l-2 2 M14 8h.2 M17 13v1 M20 13v1',
  people: 'M10 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0 M21 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0 M1 19q5-11 11 0 6-11 11 0z',
  focus: 'M3 8V3h5 M16 3h5v5 M21 16v5h-5 M8 21H3v-5 M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  briancon: 'M2 6h20v13H2z M2 6l10 8L22 6 M2 19l7-7 M22 19l-7-7',
  chantemerle: 'M3 10h18 M6 10V3h12v7 M5 10c-7 17 21 17 14 0 M8 13h.2 M15 13h.2 M11 16l4 1-4 1',
  villeneuve: 'M12 2l5 6v10l-5 4-5-4V8z M7 8h10 M12 22V8 M6 12 2 9l1 9 7 3 M18 12l4-3-1 9-7 3',
  monetier: 'M2 5h4l2 7h9l3-4h2l-2 8H5z M4 20h15l3-2 M8 16v4 M16 16v4 M10 9V5h7v4 M13.5 5V3',
  compass: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M17 7l-3 7-7 3 3-7z',
  jump: 'M3 18q6-1 11-7 M2 22q6-1 12-7 M11 3h7v7 M18 3l-7 7 M19 15v6 M16 18h6',
  moon: 'M17 19A9 9 0 0 1 7 4q-3 13 10 15z M16 3l1.5 4.5L22 9l-4.5 1.5L16 15l-1.5-4.5L10 9l4.5-1.5z',
  gates: 'M3 21V4h7v5H3 M14 21V7h7v5h-7 M2 21h3 M13 21h3',
  sky: 'M3 8l7 3 4-6 7 9-12 6-6-12 M3 6v4 M1 8h4 M14 3v4 M12 5h4 M9 18v4 M7 20h4 M19 14h4 M21 12v4',
  bank: 'M2 19q5 0 8-5l4 5h8 M2 14l3-1 M8 10l2-2 M13 6l2-1 M18 5l4 3-1-5 M22 8l-5 1',
  boots: 'M4 16C2 12 2 8 5 7s5 2 5 8z M5 19l5-1 .4 1.6a2.6 2.6 0 0 1-5 1z M14 10c0-6 2-9 5-8s3 5 1 9z M14 13l5 1-.4 1.6a2.6 2.6 0 0 1-5-1z',
}

export function glyph(name) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${art[name]}"/></svg>`
}
const colours = ['#b74622','#227a8b','#c77c17','#425f9f','#237163','#914063']
export function emblem(name) {
  const index = Object.keys(art).indexOf(name)
  const fill = name === 'jump' ? '#086bc3' : name === 'star' ? '#b97109' : colours[index % colours.length]
  const shape = [
    'M32 2a30 30 0 1 0 .01 0z',
    'M32 2 57 11v22Q57 50 32 62 7 50 7 33V11Z',
    'M32 2 58 17v30L32 62 6 47V17Z',
  ][index%3]
  return `<svg class="pin-art" viewBox="0 0 64 64" aria-hidden="true">
    <path d="${shape}" fill="#142b44" stroke="#142b44" stroke-width="2.5"/>
    <path d="${shape}" fill="${fill}" stroke="#ffdc8d" stroke-width="2" transform="translate(3.2 3.2)scale(.9)"/>
    <path d="${shape}" stroke="#fff4cc" stroke-width="1.25" opacity=".8" stroke-dasharray="2 4" transform="translate(6.4 6.4)scale(.8)"/>
    <path d="${art[name]}" stroke="#fffbec" stroke-width="1.85" transform="translate(16.4 16.4)scale(1.3)"/>
  </svg>`
}

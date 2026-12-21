const sweep = 0.52

// Sample the lost number once. Each flake leaves the stroke it came from
// as the wind peels the text away from right to left.
function flakes(ctx, font, text) {
  const { width, height } = ctx.canvas
  const em = height / 5
  ctx.font = 'italic 800 ' + em + 'px ' + font
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, width / 2, em / 2)
  const span = ctx.measureText(text).width
  const mask = ctx.getImageData(0, 0, width, em).data
  const snow = []
  for (let y = 0; y < em; y += 2) {
    for (let x = 0; x < width; x += 2) {
      if (mask[(y * width + x) * 4 + 3] < 100) continue
      const fromRight = 0.5 - (x - width / 2) / span
      snow.push({
        x,
        y: y + height - 1.5 * em,
        delay: fromRight * sweep + (Math.random() - 0.5) * 0.12,
        life: 0.46 + Math.random() * 0.45,
        drift: 38 + Math.random() * 138,
        lift: 16 + Math.random() * 110,
        size: 1 + Math.random() ** 3 * 2.4,
      })
    }
  }
  return snow
}

// Two fans of ice crystals burst out from behind the gold lettering.
// Evaluate them from the run clock so a pause freezes the whole effect.
function crystals(ctx, age) {
  const { width, height } = ctx.canvas
  for (let i = 0; i < 56; i++) {
    const t = (age - 0.035 * (i % 6)) / (0.52 + 0.055 * (i % 9))
    if (t <= 0 || t >= 1) continue
    const spread = 1 - (1 - t) ** 3
    const side = i % 2 ? 1 : -1
    const x = width / 2 + side * (64 + spread * (64 + ((i * 73) % 138)))
    const y = height / 2 + spread * (((i * 37) % 168) - 97) + 32 * t * t
    const size = (i % 5 ? 2 + (i % 3) : 11) * (1 - t * t)
    ctx.globalAlpha = Math.min(1, t * 9) * (1 - t ** 3)
    ctx.fillStyle = i % 3 ? '#ffdc72' : '#fff'
    ctx.beginPath()
    ctx.moveTo(x, y - size)
    for (let k = 1; k < 8; k++) {
      const a = (k * Math.PI) / 4
      const radius = k % 2 ? size * 0.27 : size
      ctx.lineTo(x + radius * Math.sin(a), y - radius * Math.cos(a))
    }
    ctx.fill()
  }
}

export function scoreSnow(canvas, callout) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let ctx, snow, label
  return (age, perfect, value) => {
    const time = age - 0.8
    const burst = perfect && age < 1.15
    const dissolve = value && time >= -0.1 && time <= 1.5
    if (label && (!dissolve || reduced.matches)) {
      callout.style.removeProperty('--score-edge')
      label = snow = null
    }
    if (reduced.matches || (!burst && !dissolve)) {
      if (!canvas.hidden) canvas.hidden = true
      return
    }
    ctx ??= canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    canvas.hidden = false
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    if (burst) {
      crystals(ctx, age)
      ctx.globalAlpha = 1
      return
    }
    if (value !== label) {
      label = value
      snow = flakes(ctx, getComputedStyle(callout).fontFamily, value.toUpperCase())
      ctx.clearRect(0, 0, canvas.width, canvas.height)
    }
    // The mask extends half a text width past both ends to include the shadow and strike.
    callout.style.setProperty('--score-edge', 75 - (50 * time) / sweep + '%')
    ctx.fillStyle = '#f3fcff'
    for (const f of snow) {
      const t = (time - f.delay) / f.life
      if (t <= 0 || t >= 1) continue
      const x = f.x + f.drift * t + 10 * t * Math.sin(9 * t + f.y)
      const y = f.y - f.lift * t + 13 * t * Math.sin(7 * t + f.x)
      ctx.globalAlpha = 1 - t * t
      ctx.beginPath()
      ctx.arc(x, y, f.size * (1 - 0.65 * t), 0, 2 * Math.PI)
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }
}

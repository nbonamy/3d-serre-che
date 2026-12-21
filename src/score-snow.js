const sweep = 0.52

// Sample the lost number once. Each flake leaves the stroke it came from
// as the wind peels the text away from right to left.
function flakes(ctx, font, text) {
  const { width, height } = ctx.canvas
  const em = height / 5
  ctx.clearRect(0, 0, width, height)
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

export function scoreSnow(canvas, callout) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let ctx, snow, label
  return (value, age) => {
    const time = age - 0.8
    if (!value || reduced.matches || time < -0.1 || time > 1.5) {
      if (label) {
        canvas.hidden = true
        callout.style.removeProperty('--score-edge')
        label = snow = null
      }
      return
    }
    if (value !== label) {
      ctx ??= canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) return
      label = value
      snow = flakes(ctx, getComputedStyle(callout).fontFamily, value.toUpperCase())
      canvas.hidden = false
    }
    // The mask extends half a text width past both ends to include the shadow and strike.
    callout.style.setProperty('--score-edge', 75 - (50 * time) / sweep + '%')
    ctx.clearRect(0, 0, canvas.width, canvas.height)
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

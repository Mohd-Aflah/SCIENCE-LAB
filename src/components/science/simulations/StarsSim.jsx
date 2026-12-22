import React, { useState, useRef, useEffect } from 'react'
import { setupCanvas, canvasStyle, font, pointerToCanvas } from './canvasUtils'

const W = 460
const H = 280

// H-R Diagram data (temperatures in K, luminosities in L☉)
const STARS = [
  // Main sequence
  { name: 'Sun', temp: 5778, lum: 1, type: 'MS', color: '#ffd93d', size: 5 },
  { name: 'Sirius A', temp: 9940, lum: 25, type: 'MS', color: '#aad4ff', size: 5 },
  { name: 'Vega', temp: 9600, lum: 40, type: 'MS', color: '#c0e0ff', size: 5 },
  { name: 'Proxima Cen', temp: 3042, lum: 0.0017, type: 'MS', color: '#ff6b6b', size: 3 },
  { name: 'Alpha Cen A', temp: 5790, lum: 1.5, type: 'MS', color: '#ffe066', size: 5 },
  // Supergiants
  { name: 'Rigel', temp: 12100, lum: 120000, type: 'SG', color: '#aaddff', size: 8 },
  { name: 'Betelgeuse', temp: 3500, lum: 126000, type: 'SG', color: '#ff4444', size: 10 },
  { name: 'Antares', temp: 3400, lum: 75000, type: 'SG', color: '#ff3333', size: 9 },
  // Giants
  { name: 'Arcturus', temp: 4286, lum: 170, type: 'RG', color: '#ff9944', size: 7 },
  { name: 'Aldebaran', temp: 3910, lum: 518, type: 'RG', color: '#ff7733', size: 7 },
  { name: 'Pollux', temp: 4666, lum: 32, type: 'RG', color: '#ffaa55', size: 6 },
  // White dwarfs
  { name: 'Sirius B', temp: 25200, lum: 0.026, type: 'WD', color: '#eeeeff', size: 3 },
  { name: 'Procyon B', temp: 7740, lum: 0.00049, type: 'WD', color: '#ddddff', size: 3 },
]

// Axis ranges (log scales). Luminosity spans 10⁻⁴…10⁶ L☉ so every star fits.
const T_MIN = 2500, T_MAX = 35000
const LOG_T_MIN = Math.log10(T_MIN), LOG_T_SPAN = Math.log10(T_MAX) - LOG_T_MIN
const LOG_L_MIN = -4, LOG_L_SPAN = 10

const PAD_L = 55, PAD_T = 25, PAD_R = 25, PAD_B = 45

const layout = (w, h) => ({ gx: PAD_L, gy: PAD_T, gw: w - PAD_L - PAD_R, gh: h - PAD_T - PAD_B })

// Temperature DEcreases left → right on an H-R diagram
const xOfT = (g, T) => g.gx + (1 - (Math.log10(T) - LOG_T_MIN) / LOG_T_SPAN) * g.gw
const yOfL = (g, L) => g.gy + g.gh - ((Math.log10(L) - LOG_L_MIN) / LOG_L_SPAN) * g.gh

// Approximate main-sequence ridge (T, L)
const MS_RIDGE = [[33000, 8e4], [20000, 5e3], [10000, 40], [7000, 5], [5800, 1], [4500, 0.2], [3500, 0.02], [2700, 5e-4]]

const LUM_TICKS = [[1e-4, '10⁻⁴'], [1e-2, '10⁻²'], [1, '1'], [1e2, '10²'], [1e4, '10⁴'], [1e6, '10⁶']]
const TEMP_TICKS = [30000, 10000, 7000, 5000, 3000]

const StarsSim = ({ color = '#ff8c42' }) => {
  const canvasRef = useRef(null)
  const [hovered, setHovered] = useState(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)
    const w = W, h = H
    const g = layout(w, h)

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.5)'
    ctx.fillRect(0, 0, w, h)

    // Axes
    ctx.strokeStyle = '#475569'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(g.gx, g.gy)
    ctx.lineTo(g.gx, g.gy + g.gh)
    ctx.lineTo(g.gx + g.gw, g.gy + g.gh)
    ctx.stroke()

    // Temperature ticks + grid
    ctx.fillStyle = '#94a3b8'
    ctx.font = font(10)
    ctx.textAlign = 'center'
    ctx.strokeStyle = '#33415544'
    TEMP_TICKS.forEach(t => {
      const x = xOfT(g, t)
      ctx.fillText(`${t >= 10000 ? (t / 1000) + 'k' : t}`, x, g.gy + g.gh + 12)
      ctx.beginPath()
      ctx.moveTo(x, g.gy)
      ctx.lineTo(x, g.gy + g.gh)
      ctx.stroke()
    })
    ctx.fillText('← hotter     Temperature (K)     cooler →', g.gx + g.gw / 2, g.gy + g.gh + 27)

    ctx.save()
    ctx.translate(g.gx - 38, g.gy + g.gh / 2)
    ctx.rotate(-Math.PI / 2)
    ctx.fillText('Luminosity (L☉) ↑', 0, 0)
    ctx.restore()

    // Luminosity ticks + grid
    ctx.textAlign = 'right'
    LUM_TICKS.forEach(([l, label]) => {
      const y = yOfL(g, l)
      ctx.fillText(label, g.gx - 5, y + 4)
      ctx.beginPath()
      ctx.moveTo(g.gx, y)
      ctx.lineTo(g.gx + g.gw, y)
      ctx.stroke()
    })

    // Main sequence band (ridge ± ~0.6 dex)
    ctx.save()
    ctx.beginPath()
    ctx.rect(g.gx, g.gy, g.gw, g.gh)
    ctx.clip()
    ctx.fillStyle = 'rgba(255,255,255,0.04)'
    ctx.beginPath()
    MS_RIDGE.forEach(([T, L], i) => {
      const x = xOfT(g, T), y = yOfL(g, L * 4)
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    for (let i = MS_RIDGE.length - 1; i >= 0; i--) {
      const [T, L] = MS_RIDGE[i]
      ctx.lineTo(xOfT(g, T), yOfL(g, L / 4))
    }
    ctx.closePath()
    ctx.fill()
    ctx.restore()

    // Region labels
    ctx.fillStyle = 'rgba(226,232,240,0.38)'
    ctx.font = font(10, 'italic')
    ctx.textAlign = 'center'
    ctx.fillText('Supergiants', xOfT(g, 7000), yOfL(g, 4e5))
    ctx.fillText('Main Sequence', xOfT(g, 8000), yOfL(g, 0.3))
    ctx.fillText('Giants', xOfT(g, 4600), yOfL(g, 2.5e3))
    ctx.fillText('White Dwarfs', xOfT(g, 14000), yOfL(g, 2e-4))

    // Plot stars
    STARS.forEach((s, i) => {
      const x = xOfT(g, s.temp)
      const y = yOfL(g, s.lum)
      const isHov = hovered === i

      ctx.beginPath()
      ctx.arc(x, y, isHov ? s.size + 3 : s.size, 0, Math.PI * 2)
      ctx.fillStyle = s.color
      ctx.shadowColor = s.color
      ctx.shadowBlur = isHov ? 15 : 6
      ctx.fill()
      ctx.shadowBlur = 0
    })

    // Hover label drawn last (on top), flipped to the left near the right edge
    if (hovered !== null && STARS[hovered]) {
      const s = STARS[hovered]
      const x = xOfT(g, s.temp)
      const y = Math.max(g.gy + 14, yOfL(g, s.lum))
      const line2 = `T = ${s.temp.toLocaleString('en-US')} K, L = ${s.lum.toLocaleString('en-US', { maximumSignificantDigits: 3 })} L☉`
      ctx.font = font(10)
      const line2W = ctx.measureText(line2).width
      ctx.font = font(10, 'bold')
      const labelW = Math.max(line2W, ctx.measureText(s.name).width)
      const onLeft = x + s.size + 6 + labelW > w - 4
      const lx = onLeft ? x - s.size - 6 : x + s.size + 6
      ctx.textAlign = onLeft ? 'right' : 'left'
      ctx.fillStyle = '#fff'
      ctx.font = font(10, 'bold')
      ctx.fillText(s.name, lx, y - 4)
      ctx.font = font(10)
      ctx.fillStyle = '#cbd5e1'
      ctx.fillText(line2, lx, y + 9)
    }

    // Title
    ctx.fillStyle = '#e2e8f0'
    ctx.font = font(12, 'bold')
    ctx.textAlign = 'left'
    ctx.fillText('Hertzsprung-Russell Diagram', g.gx, g.gy - 8)
  }, [hovered, color])

  const handleMouseMove = (e) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const { x: mx, y: my } = pointerToCanvas(e, canvas, W, H)
    const g = layout(W, H)

    // Nearest star within its hit radius
    let found = null
    let best = Infinity
    STARS.forEach((s, i) => {
      const dist = Math.hypot(mx - xOfT(g, s.temp), my - yOfL(g, s.lum))
      if (dist < s.size + 8 && dist < best) { best = dist; found = i }
    })
    setHovered(found)
  }

  return (
    <div>
      <canvas ref={canvasRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHovered(null)}
        style={canvasStyle(W, H, { cursor: 'pointer' })}
      />
      <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '0.4rem', textAlign: 'center' }}>
        Hover over stars to see their properties
      </div>
    </div>
  )
}

export default StarsSim

import React, { useState, useRef, useEffect } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

const W = 460
const H = 260

// Screen scale candidates (metres per pixel on the screen). The largest one that keeps the
// fringe spacing ≥ MIN_FRINGE_PX is used, so the pattern never aliases into sub-pixel fringes.
const SCALES = [0.002, 0.001, 0.0005, 0.0002, 0.0001, 0.00005, 0.00002]
const MIN_FRINGE_PX = 14

const nmToColor = (nm) => {
  if (nm < 380) return '#7700ff'
  if (nm < 440) return `rgb(${Math.floor(255 * (440 - nm) / 60)}, 0, 255)`
  if (nm < 490) return `rgb(0, ${Math.floor(255 * (nm - 440) / 50)}, 255)`
  if (nm < 510) return `rgb(0, 255, ${Math.floor(255 * (510 - nm) / 20)})`
  if (nm < 580) return `rgb(${Math.floor(255 * (nm - 510) / 70)}, 255, 0)`
  if (nm < 645) return `rgb(255, ${Math.floor(255 * (645 - nm) / 65)}, 0)`
  return 'rgb(255, 0, 0)'
}

const InterferenceSim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)

  const [wavelength, setWavelength] = useState(600)
  const [slitDist, setSlitDist] = useState(0.1)
  const [screenDist, setScreenDist] = useState(2)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)
    const w = W, h = H

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.5)'
    ctx.fillRect(0, 0, w, h)

    const lightColor = nmToColor(wavelength)

    // Layout
    const sourceX = 30
    const slitX = 120
    const screenX = w - 60
    const centerY = h / 2

    // Light source
    ctx.beginPath()
    ctx.arc(sourceX, centerY, 6, 0, Math.PI * 2)
    ctx.fillStyle = lightColor
    ctx.shadowColor = lightColor
    ctx.shadowBlur = 15
    ctx.fill()
    ctx.shadowBlur = 0

    // Barrier with slits (schematic separation)
    const slitSep = slitDist * 400
    const s1 = centerY - slitSep / 2, s2 = centerY + slitSep / 2
    ctx.fillStyle = '#334155'
    ctx.fillRect(slitX - 3, 0, 6, s1 - 4)
    ctx.fillRect(slitX - 3, s1 + 4, 6, slitSep - 8)
    ctx.fillRect(slitX - 3, s2 + 4, 6, h - s2 - 4)

    // Slit markers
    ctx.fillStyle = lightColor
    ctx.fillRect(slitX - 2, s1 - 4, 4, 8)
    ctx.fillRect(slitX - 2, s2 - 4, 4, 8)

    // Labels
    ctx.fillStyle = '#94a3b8'
    ctx.font = font(10)
    ctx.textAlign = 'center'
    ctx.fillText('Source', sourceX, centerY + 20)
    ctx.fillText('Slits', slitX, 12)
    ctx.fillText('Screen', screenX + 15, 12)

    // Interference pattern on the screen: I = cos²(π d sinθ / λ), sinθ = y/√(y² + D²)
    const lambda = wavelength * 1e-9
    const d = slitDist * 1e-3
    const D = screenDist
    const fringeSpacing = lambda * D / d // small-angle Δy = λD/d (m)
    const mPerPx = SCALES.find(sc => fringeSpacing / sc >= MIN_FRINGE_PX) ?? SCALES[SCALES.length - 1]
    const top = 20, bottom = h - 20
    const intensity = new Float32Array(bottom - top)
    for (let py = top; py < bottom; py++) {
      const y = (py - centerY) * mPerPx
      const sinTheta = y / Math.hypot(y, D)
      intensity[py - top] = Math.cos((Math.PI * d * sinTheta) / lambda) ** 2
    }

    // Rays from both slits to points on the screen, brightness ∝ the intensity there
    const numRays = 12
    ctx.strokeStyle = lightColor
    ctx.lineWidth = 0.5
    for (let i = -numRays; i <= numRays; i++) {
      const screenY = centerY + i * 8
      const k = Math.round(screenY) - top
      if (k < 0 || k >= intensity.length) continue
      ctx.globalAlpha = intensity[k] * 0.3
      ctx.beginPath()
      ctx.moveTo(slitX, s1)
      ctx.lineTo(screenX, screenY)
      ctx.moveTo(slitX, s2)
      ctx.lineTo(screenX, screenY)
      ctx.stroke()
    }
    ctx.globalAlpha = 1

    ctx.fillStyle = '#111'
    ctx.fillRect(screenX - 5, top, 40, bottom - top)
    ctx.fillStyle = lightColor
    for (let i = 0; i < intensity.length; i++) {
      ctx.globalAlpha = intensity[i] * 0.9
      ctx.fillRect(screenX - 3, top + i, 35, 1)
    }
    ctx.globalAlpha = 1

    // Intensity graph overlay
    ctx.strokeStyle = '#ffffff66'
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let i = 0; i < intensity.length; i++) {
      const gx = screenX + 5 + intensity[i] * 25
      if (i === 0) ctx.moveTo(gx, top + i)
      else ctx.lineTo(gx, top + i)
    }
    ctx.stroke()

    ctx.fillStyle = '#e2e8f0'
    ctx.font = font(11)
    ctx.textAlign = 'left'
    ctx.fillText(`d·sin(θ) = mλ`, 10, 20)
    ctx.fillText(`λ = ${wavelength} nm`, 10, 36)
    ctx.fillText(`d = ${slitDist} mm, D = ${screenDist} m`, 10, 52)
    ctx.fillText(`Fringe spacing Δy = λD/d ≈ ${(fringeSpacing * 1000).toFixed(2)} mm`, 10, 68)
    ctx.fillStyle = '#64748b'
    ctx.font = font(10)
    ctx.fillText(`Screen scale: 10 px = ${(mPerPx * 10 * 1000).toFixed(1)} mm (slits not to scale)`, 10, h - 8)

    // Order labels at the exact maxima: sinθ_m = mλ/d, y_m = D·tanθ_m
    ctx.textAlign = 'right'
    ctx.textBaseline = 'middle'
    for (let m = -2; m <= 2; m++) {
      const sinM = m * lambda / d
      if (Math.abs(sinM) >= 1) continue
      const yM = D * sinM / Math.sqrt(1 - sinM * sinM)
      const py = centerY - yM / mPerPx // +m above the axis
      if (py < top + 6 || py > bottom - 6) continue
      // Tick from the label to the bright fringe
      ctx.strokeStyle = '#94a3b8'
      ctx.beginPath()
      ctx.moveTo(screenX - 9, py)
      ctx.lineTo(screenX - 4, py)
      ctx.stroke()
      ctx.font = font(10, m === 0 ? 'bold' : '')
      const label = m === 0 ? 'm = 0' : `m = ${m > 0 ? '+' : '−'}${Math.abs(m)}  (${(Math.abs(yM) * 1000).toFixed(1)} mm)`
      const tw = ctx.measureText(label).width
      ctx.fillStyle = 'rgba(0,0,0,0.65)'
      ctx.fillRect(screenX - 14 - tw, py - 6, tw + 4, 12)
      ctx.fillStyle = m === 0 ? '#e2e8f0' : '#cbd5e1'
      ctx.fillText(label, screenX - 12, py)
    }
    ctx.textBaseline = 'alphabetic'
  }, [wavelength, slitDist, screenDist])

  return (
    <div>
      <canvas ref={canvasRef} style={canvasStyle(W, H)} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>λ: {wavelength} nm</label>
          <input type="range" min={380} max={750} step={10} value={wavelength} onChange={e => setWavelength(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>d: {slitDist} mm</label>
          <input type="range" min={0.05} max={0.3} step={0.01} value={slitDist} onChange={e => setSlitDist(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>D: {screenDist} m</label>
          <input type="range" min={0.5} max={5} step={0.1} value={screenDist} onChange={e => setScreenDist(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
      </div>
    </div>
  )
}

export default InterferenceSim

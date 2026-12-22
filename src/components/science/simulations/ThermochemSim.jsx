import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

const W = 460, H = 280
const R = 8.314e-3 // kJ·mol⁻¹·K⁻¹
const E_MAX = 50 // kJ/mol shown on the x-axis
const F_MAX = 0.3 // (kJ/mol)⁻¹ shown on the y-axis
const EA_COLOR = '#00ff88'

// Complementary error function (Numerical Recipes erfcc, fractional error < 1.2e-7 everywhere).
const erfc = (x) => {
  const z = Math.abs(x)
  const t = 1 / (1 + 0.5 * z)
  const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 +
    t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 +
    t * (-0.82215223 + t * 0.17087277)))))))))
  return x >= 0 ? r : 2 - r
}

// Fraction of molecules with E ≥ Ea for f(E) = 2√(E/π)·(RT)^(−3/2)·e^(−E/RT):
// erfc(√x) + 2√(x/π)·e^(−x), with x = Ea/RT.
const fractionAbove = (Ea, RT) => {
  const x = Ea / RT
  return erfc(Math.sqrt(x)) + 2 * Math.sqrt(x / Math.PI) * Math.exp(-x)
}

const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }
const formatFraction = (f) => {
  if (f >= 0.001) return `${(f * 100).toFixed(f >= 0.1 ? 1 : 2)} %`
  const e = Math.floor(Math.log10(f))
  return `${(f / Math.pow(10, e)).toFixed(2)} × 10${String(e).split('').map(c => SUP[c]).join('')}`
}

const ThermochemSim = ({ color = '#ff5500' }) => {
  const canvasRef = useRef(null)
  const [temp, setTemp] = useState(300)
  const [ea, setEa] = useState(20) // kJ/mol

  const RT = R * temp
  const frac = fractionAbove(ea, RT)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)

    ctx.clearRect(0, 0, W, H)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, W, H)

    // Header readouts
    ctx.textBaseline = 'alphabetic'
    ctx.textAlign = 'left'
    ctx.font = font(12, 600)
    ctx.fillStyle = color
    ctx.fillText(`T = ${temp} K`, 12, 20)
    ctx.fillStyle = EA_COLOR
    ctx.fillText(`Eₐ = ${ea} kJ/mol`, 92, 20)
    ctx.fillStyle = '#ffd400'
    ctx.fillText(`Fraction E ≥ Eₐ:${formatFraction(frac)}`, 222, 20)
    ctx.fillStyle = 'rgba(226,232,240,0.6)'
    ctx.font = font(10)
    ctx.fillText(`RT = ${RT.toFixed(2)} kJ/mol    Eₐ/RT = ${(ea / RT).toFixed(1)}    most probable E = ½RT`, 12, 36)

    // Plot frame
    const ox = 50, oy = H - 38, top = 50, right = W - 14
    const toX = (E) => ox + (E / E_MAX) * (right - ox)
    const toY = (f) => oy - Math.min(f / F_MAX, 1.02) * (oy - top)

    ctx.strokeStyle = 'rgba(255,255,255,0.5)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(ox, top)
    ctx.lineTo(ox, oy)
    ctx.lineTo(right, oy)
    ctx.stroke()

    // Ticks
    ctx.font = font(9)
    ctx.fillStyle = 'rgba(226,232,240,0.75)'
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'
    ctx.lineWidth = 1
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    for (let E = 0; E <= E_MAX; E += 10) {
      ctx.beginPath(); ctx.moveTo(toX(E), oy); ctx.lineTo(toX(E), oy + 4); ctx.stroke()
      ctx.fillText(String(E), toX(E), oy + 6)
    }
    ctx.textAlign = 'right'
    ctx.textBaseline = 'middle'
    for (let f = 0; f <= F_MAX + 1e-9; f += 0.1) {
      ctx.beginPath(); ctx.moveTo(ox - 4, toY(f)); ctx.lineTo(ox, toY(f)); ctx.stroke()
      ctx.fillText(f.toFixed(1), ox - 6, toY(f))
    }
    ctx.font = font(10)
    ctx.fillStyle = '#e2e8f0'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    ctx.fillText('Kinetic energy E (kJ/mol)', (ox + right) / 2, oy + 20)
    ctx.save()
    ctx.translate(14, (top + oy) / 2)
    ctx.rotate(-Math.PI / 2)
    ctx.textBaseline = 'middle'
    ctx.fillText('Fraction per kJ/mol', 0, 0)
    ctx.restore()

    // Maxwell–Boltzmann energy distribution (normalised: total area = 1 at every T)
    const norm = 2 / Math.sqrt(Math.PI) / Math.pow(RT, 1.5)
    const f = (E) => norm * Math.sqrt(E) * Math.exp(-E / RT)
    const curvePath = (E0, E1) => {
      ctx.beginPath()
      ctx.moveTo(toX(E0), oy)
      const step = E_MAX / 400
      for (let E = E0; E <= E1 + 1e-9; E += step) ctx.lineTo(toX(E), toY(f(E)))
      ctx.lineTo(toX(E1), oy)
      ctx.closePath()
    }

    ctx.save()
    ctx.beginPath()
    ctx.rect(ox, top - 4, right - ox, oy - top + 4)
    ctx.clip()

    // Fill under the whole curve
    curvePath(0, E_MAX)
    ctx.globalAlpha = 0.22
    ctx.fillStyle = color
    ctx.fill()
    // Shade the area beyond Ea (molecules able to react)
    curvePath(ea, E_MAX)
    ctx.globalAlpha = 0.75
    ctx.fillStyle = '#ffd400'
    ctx.fill()
    ctx.globalAlpha = 1

    // Magnified tail beyond Ea when the shaded area is too small to see
    const fEa = f(ea)
    if (frac < 0.05 && fEa > 0) {
      const target = 0.35 * F_MAX
      const mag = Math.pow(10, Math.max(1, Math.floor(Math.log10(target / fEa))))
      ctx.beginPath()
      const step = E_MAX / 400
      for (let E = ea; E <= E_MAX + 1e-9; E += step) {
        const y = toY(Math.min(f(E) * mag, F_MAX))
        if (E === ea) ctx.moveTo(toX(E), y); else ctx.lineTo(toX(E), y)
      }
      ctx.setLineDash([4, 3])
      ctx.strokeStyle = '#ffd400'
      ctx.lineWidth = 1.5
      ctx.stroke()
      ctx.setLineDash([])
      ctx.fillStyle = '#ffd400'
      ctx.font = font(10)
      ctx.textAlign = 'left'
      ctx.textBaseline = 'bottom'
      const magLabel = mag >= 1e4 ? `10${String(Math.round(Math.log10(mag))).split('').map(c => SUP[c]).join('')}` : String(mag)
      ctx.fillText(`tail × ${magLabel}`, Math.min(toX(ea) + 8, right - 70), toY(Math.min(fEa * mag, F_MAX)) - 2)
    }

    // Curve outline
    ctx.beginPath()
    for (let px = 0; px <= right - ox; px += 1) {
      const E = (px / (right - ox)) * E_MAX
      const y = toY(f(E))
      if (px === 0) ctx.moveTo(ox, y); else ctx.lineTo(ox + px, y)
    }
    ctx.strokeStyle = color
    ctx.lineWidth = 2.5
    ctx.stroke()
    ctx.restore()

    // Activation-energy line
    const eaX = toX(ea)
    ctx.strokeStyle = EA_COLOR
    ctx.lineWidth = 2
    ctx.setLineDash([5, 5])
    ctx.beginPath()
    ctx.moveTo(eaX, oy)
    ctx.lineTo(eaX, top)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = EA_COLOR
    ctx.font = font(11, 600)
    ctx.textAlign = eaX > right - 60 ? 'right' : 'left'
    ctx.textBaseline = 'top'
    ctx.fillText('Eₐ', eaX + (eaX > right - 60 ? -5 : 5), top + 2)
    ctx.fillStyle = '#ffd400'
    ctx.font = font(10)
    ctx.fillText('can react', eaX + (eaX > right - 60 ? -5 : 5), top + 16)
  }, [temp, ea, color, RT, frac])

  return (
    <div>
      <canvas ref={canvasRef} style={canvasStyle(W, H, { background: '#020205' })} />
      <div style={{ marginTop: '1rem' }}>
        <label style={{ fontSize: '0.8rem', color, display: 'block', marginBottom: '0.2rem' }}>Temperature: {temp} K</label>
        <input type="range" min={200} max={1000} step={10} value={temp} onChange={e => setTemp(+e.target.value)} style={{ width: '100%', accentColor: color }} />
      </div>
      <div style={{ marginTop: '0.6rem' }}>
        <label style={{ fontSize: '0.8rem', color: EA_COLOR, display: 'block', marginBottom: '0.2rem' }}>Activation energy (Eₐ): {ea} kJ/mol</label>
        <input type="range" min={5} max={45} step={1} value={ea} onChange={e => setEa(+e.target.value)} style={{ width: '100%', accentColor: EA_COLOR }} />
      </div>
      <div style={{ fontSize: '0.75rem', opacity: 0.7, marginTop: '0.5rem' }}>
        The total area under the curve is always 1. Heating flattens and spreads the distribution, so the shaded fraction with E ≥ Eₐ grows rapidly — which is why reaction rates rise steeply with temperature.
      </div>
    </div>
  )
}

export default ThermochemSim

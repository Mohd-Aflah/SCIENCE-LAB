import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

const W = 460, H = 290
const AVOGADRO = 6.022e23 // particles per mole
const DOTS_PER_MOLE = 50 // each drawn dot represents N_A / 50 ≈ 1.2 × 10²² particles

const SUBSTANCES = [
  { id: 'H2O', label: 'H₂O (water)', formula: 'H₂O', M: 18.015, unit: 'molecules' },
  { id: 'NaCl', label: 'NaCl (salt)', formula: 'NaCl', M: 58.44, unit: 'formula units' },
  { id: 'CO2', label: 'CO₂ (carbon dioxide)', formula: 'CO₂', M: 44.01, unit: 'molecules' },
  { id: 'C6H12O6', label: 'C₆H₁₂O₆ (glucose)', formula: 'C₆H₁₂O₆', M: 180.16, unit: 'molecules' },
]

const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }
const sci = (x, digits = 2) => {
  const e = Math.floor(Math.log10(x))
  const m = x / Math.pow(10, e)
  return `${m.toFixed(digits)} × 10${String(e).split('').map(c => SUP[c]).join('')}`
}

const HEADER_H = 64
const BEAKER = { x0: 40, x1: W - 40, y0: HEADER_H + 14, y1: H - 14 }

const MoleSim = ({ color = '#ff0055' }) => {
  const canvasRef = useRef(null)
  const simTimeRef = useRef(0) // accumulated animation time (s), frozen while paused
  const [moles, setMoles] = useState(1.0)
  const [substanceId, setSubstanceId] = useState('H2O')
  const [running, setRunning] = useState(true)

  const substance = SUBSTANCES.find(s => s.id === substanceId) || SUBSTANCES[0]
  const mass = moles * substance.M // m = n·M
  const particles = moles * AVOGADRO // N = n·N_A

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)
    const numParticles = Math.round(moles * DOTS_PER_MOLE)
    const { x0, x1, y0, y1 } = BEAKER
    const bcx = (x0 + x1) / 2, bcy = (y0 + y1) / 2
    const rx = (x1 - x0) / 2 - 12, ry = (y1 - y0) / 2 - 12

    const drawBox = (x, y, w, label, value, accent) => {
      ctx.fillStyle = 'rgba(255,255,255,0.05)'
      ctx.strokeStyle = 'rgba(255,255,255,0.15)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.roundRect ? ctx.roundRect(x, y, w, 36, 6) : ctx.rect(x, y, w, 36)
      ctx.fill()
      ctx.stroke()
      ctx.textAlign = 'left'
      ctx.fillStyle = 'rgba(226,232,240,0.7)'
      ctx.font = font(10)
      ctx.fillText(label, x + 8, y + 13)
      ctx.fillStyle = accent
      ctx.font = font(13, 600)
      ctx.fillText(value, x + 8, y + 29)
    }

    const render = () => {
      const time = simTimeRef.current

      ctx.clearRect(0, 0, W, H)
      ctx.fillStyle = 'rgba(0,0,0,0.4)'
      ctx.fillRect(0, 0, W, H)

      // Header strip (outside the beaker)
      ctx.textBaseline = 'alphabetic'
      ctx.textAlign = 'left'
      ctx.fillStyle = '#e2e8f0'
      ctx.font = font(12, 600)
      ctx.fillText(`${substance.formula}   M = ${substance.M} g/mol`, 12, 16)
      ctx.textAlign = 'right'
      ctx.fillStyle = 'rgba(226,232,240,0.6)'
      ctx.font = font(10)
      ctx.fillText('1 dot ≈ 1.2 × 10²² particles', W - 12, 16)

      const boxW = (W - 24 - 16) / 3
      drawBox(12, 24, boxW, 'Mass  m = n·M', `${mass.toFixed(2)} g`, '#e2e8f0')
      drawBox(12 + boxW + 8, 24, boxW, 'Amount  n = m / M', `${moles.toFixed(2)} mol`, color)
      drawBox(12 + 2 * (boxW + 8), 24, boxW, 'Particles  N = n·Nₐ', sci(particles), '#00e5ff')

      // Beaker
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(x0, y0)
      ctx.lineTo(x0, y1)
      ctx.lineTo(x1, y1)
      ctx.lineTo(x1, y0)
      ctx.stroke()

      // Particles (deterministic Lissajous motion, confined inside the beaker)
      ctx.fillStyle = color
      ctx.beginPath()
      for (let i = 0; i < numParticles; i++) {
        const px = bcx + Math.sin(time * (0.6 + (i % 7) * 0.13) + i * 1.7) * rx
        const py = bcy + Math.cos(time * (0.7 + (i % 5) * 0.11) + i * 2.3) * ry
        ctx.moveTo(px + 4, py)
        ctx.arc(px, py, 4, 0, Math.PI * 2)
      }
      ctx.fill()
    }

    if (!running) {
      render()
      return
    }

    let raf = 0
    let last = performance.now()
    const loop = (now) => {
      const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05)
      last = now
      simTimeRef.current += dt
      render()
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [moles, running, color, substance, mass, particles])

  return (
    <div>
      <canvas ref={canvasRef} style={canvasStyle(W, H, { background: '#020205' })} />
      <div style={{ marginTop: '1rem', display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
        {SUBSTANCES.map(s => (
          <button key={s.id} onClick={() => setSubstanceId(s.id)} style={{ flex: '1 1 45%', padding: '0.3rem 0.5rem', borderRadius: 12, cursor: 'pointer', border: '1px solid ' + color, background: s.id === substanceId ? color : 'transparent', color: s.id === substanceId ? '#020205' : color, fontWeight: 600, fontSize: '0.75rem' }}>
            {s.label}
          </button>
        ))}
      </div>
      <div style={{ marginTop: '0.8rem' }}>
        <label style={{ fontSize: '0.8rem', color, display: 'block', marginBottom: '0.2rem' }}>
          Amount (n): {moles.toFixed(2)} mol → mass {mass.toFixed(2)} g of {substance.formula}
        </label>
        <input type="range" min={0.1} max={5.0} step={0.1} value={moles} onChange={e => setMoles(+e.target.value)} style={{ width: '100%', accentColor: color }} />
      </div>
      <button onClick={() => setRunning(r => !r)} style={{ marginTop: '0.5rem', padding: '0.4rem 1rem', borderRadius: 16, cursor: 'pointer', border: '1px solid ' + color, background: 'transparent', color, fontWeight: 600, fontSize: '0.8rem', width: '100%' }}>
        {running ? '⏸ Pause Simulation' : '▶ Resume Simulation'}
      </button>
    </div>
  )
}

export default MoleSim

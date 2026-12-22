import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font, pointerToCanvas } from './canvasUtils'

const CHARGE_R = 12
const GRID = 25
const W = 460, H = 250

const renderField = (ctx, charges, selected, color) => {
  const w = W, h = H

  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = 'rgba(0,0,0,0.4)'
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = `${color}22`
  ctx.lineWidth = 1
  ctx.strokeRect(0.5, 0.5, w - 1, h - 1)

  // Field vectors (Coulomb: E ∝ q/r², directed away from + charges)
  for (let x = GRID / 2; x < w; x += GRID) {
    for (let y = GRID / 2; y < h; y += GRID) {
      let Ex = 0, Ey = 0
      for (const c of charges) {
        const dx = x - c.x
        const dy = y - c.y
        const r2 = dx * dx + dy * dy
        if (r2 < 100) continue // avoid the singularity
        const r = Math.sqrt(r2)
        const E = c.q / r2
        Ex += E * (dx / r)
        Ey += E * (dy / r)
      }

      const Emag = Math.sqrt(Ex * Ex + Ey * Ey)
      if (Emag > 0.0001) {
        // Fixed-length arrows centred on the grid point; brightness encodes |E| (log scale)
        const len = 16
        const alpha = Math.min(1, Math.max(0.12, 0.25 * Math.log10(Emag * 1e6)))
        const ux = Ex / Emag, uy = Ey / Emag
        const sx = x - ux * len / 2, sy = y - uy * len / 2
        const tx = x + ux * len / 2, ty = y + uy * len / 2

        ctx.strokeStyle = `rgba(255,255,255,${alpha * 0.75})`
        ctx.beginPath()
        ctx.moveTo(sx, sy)
        ctx.lineTo(tx, ty)
        ctx.stroke()

        // arrowhead
        ctx.fillStyle = `rgba(255,255,255,${alpha * 0.9})`
        ctx.beginPath()
        ctx.moveTo(tx, ty)
        ctx.lineTo(tx - 5 * ux + 3 * uy, ty - 5 * uy - 3 * ux)
        ctx.lineTo(tx - 5 * ux - 3 * uy, ty - 5 * uy + 3 * ux)
        ctx.closePath()
        ctx.fill()
      }
    }
  }

  // Charges
  ctx.font = font(14, 'bold')
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  charges.forEach((c, i) => {
    ctx.beginPath()
    ctx.arc(c.x, c.y, CHARGE_R, 0, Math.PI * 2)
    ctx.fillStyle = c.q > 0 ? '#ef4444' : '#3b82f6'
    if (selected === i) {
      ctx.shadowColor = '#fff'
      ctx.shadowBlur = 15
    }
    ctx.fill()
    ctx.shadowBlur = 0

    ctx.fillStyle = '#fff'
    ctx.fillText(c.q > 0 ? '+' : '−', c.x, c.y + 1)
  })
  ctx.textBaseline = 'alphabetic'

  // Legend
  ctx.font = font(10)
  ctx.fillStyle = '#94a3b8'
  ctx.textAlign = 'right'
  ctx.fillText('Arrows: direction of E (+ → −); brighter = stronger |E| ∝ q/r²', w - 8, h - 8)
}

const EFieldSim = ({ color = '#ffd93d' }) => {
  const canvasRef = useRef(null)
  const [charges, setCharges] = useState([
    { x: 150, y: 100, q: 1 },
    { x: 300, y: 100, q: -1 }
  ])
  const [selectedCharge, setSelectedCharge] = useState(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    renderField(setupCanvas(canvas, W, H), charges, selectedCharge, color)
  }, [charges, selectedCharge, color])

  // Pointer position in logical canvas coordinates, clamped to the canvas
  const toCanvas = e => {
    const { x, y } = pointerToCanvas(e, canvasRef.current, W, H)
    return {
      x: Math.min(Math.max(x, CHARGE_R), W - CHARGE_R),
      y: Math.min(Math.max(y, CHARGE_R), H - CHARGE_R),
    }
  }

  const handlePointerDown = e => {
    const { x, y } = toCanvas(e)
    // Pick the top-most (last drawn) charge under the pointer
    let clicked = -1
    for (let i = charges.length - 1; i >= 0; i--) {
      if (Math.hypot(charges[i].x - x, charges[i].y - y) < 20) { clicked = i; break }
    }
    if (clicked !== -1) {
      setSelectedCharge(clicked)
      e.currentTarget.setPointerCapture?.(e.pointerId)
    }
  }

  const handlePointerMove = e => {
    if (selectedCharge === null) return
    const { x, y } = toCanvas(e)
    setCharges(cs => cs.map((c, i) => (i === selectedCharge ? { ...c, x, y } : c)))
  }

  const handlePointerUp = () => setSelectedCharge(null)

  const addCharge = q => {
    setCharges(cs => [...cs, { x: 50 + Math.random() * (W - 100), y: 50 + Math.random() * (H - 100), q }])
  }

  return (
    <div>
      <div style={{ position: 'relative' }}>
        <canvas
          ref={canvasRef}
          style={canvasStyle(W, H, { cursor: selectedCharge !== null ? 'grabbing' : 'grab', touchAction: 'none' })}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />
        <div style={{ position: 'absolute', top: 10, left: 10, background: 'rgba(0,0,0,0.5)', padding: '4px 8px', borderRadius: 4, fontSize: '0.7rem', pointerEvents: 'none' }}>
          Drag charges to move them
        </div>
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
        <button onClick={() => addCharge(1)}
          style={{ flex: 1, padding: '0.35rem', borderRadius: 16, border: 'none', background: 'rgba(239, 68, 68, 0.2)', color: '#ef4444', cursor: 'pointer', fontSize: '0.8rem' }}>
          + Add Positive
        </button>
        <button onClick={() => addCharge(-1)}
          style={{ flex: 1, padding: '0.35rem', borderRadius: 16, border: 'none', background: 'rgba(59, 130, 246, 0.2)', color: '#3b82f6', cursor: 'pointer', fontSize: '0.8rem' }}>
          - Add Negative
        </button>
        <button onClick={() => { setSelectedCharge(null); setCharges([]) }}
          style={{ padding: '0.35rem 1rem', borderRadius: 16, border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: '#e2e8f0', cursor: 'pointer', fontSize: '0.8rem' }}>
          Clear
        </button>
      </div>
    </div>
  )
}

export default EFieldSim

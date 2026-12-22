import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

const W = 460
const H = 210

const MAX_DT = 0.05
const OMEGA_1 = 1.2 // rad/s for the ground state; E_n ∝ n² so ω_n = n²·ω₁

const QuantumSim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)

  const [n, setN] = useState(1)
  const [running, setRunning] = useState(true)

  // Time-dependent phase ω_n·t, kept continuous when n changes
  const phaseRef = useRef(0)

  const step = (dt) => {
    phaseRef.current = (phaseRef.current + OMEGA_1 * n * n * dt) % (Math.PI * 2)
  }

  const render = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)
    const w = W, h = H

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)

    // Box sized so the energy-level diagram fits inside the 460px canvas
    const boxX = 50, boxY = 40, boxW = 310, boxH = 120

    // Box walls
    ctx.fillStyle = '#1a2332'
    ctx.fillRect(boxX - 5, boxY, 5, boxH)
    ctx.fillRect(boxX + boxW, boxY, 5, boxH)
    ctx.fillStyle = '#475569'
    ctx.fillRect(boxX, boxY + boxH, boxW, 2)

    // Labels
    ctx.fillStyle = '#94a3b8'
    ctx.font = font(10)
    ctx.textAlign = 'center'
    ctx.fillText('0', boxX, boxY + boxH + 15)
    ctx.fillText('L', boxX + boxW, boxY + boxH + 15)
    ctx.fillText('x →', boxX + boxW / 2, boxY + boxH + 15)

    // ψ_n(x) = √(2/L)·sin(nπx/L),  |ψ|² = (2/L)·sin²(nπx/L)
    // Both curves share the zero line at mid-height; the √(2/L) normalisation is shown as a
    // fixed display amplitude so ψ reaches its full height at t = 0 (cos 0 = 1).
    const L = boxW
    const baseY = boxY + boxH / 2
    const amplitude = boxH * 0.42
    const k = n * Math.PI / L

    // Zero line (shared baseline)
    ctx.strokeStyle = 'rgba(148,163,184,0.35)'
    ctx.lineWidth = 1
    ctx.setLineDash([2, 4])
    ctx.beginPath()
    ctx.moveTo(boxX, baseY)
    ctx.lineTo(boxX + L, baseY)
    ctx.stroke()
    ctx.setLineDash([])

    // Probability density (filled) + dashed outline share one path shape
    const density = new Path2D()
    density.moveTo(boxX, baseY)
    for (let px = 0; px <= L; px++) {
      density.lineTo(boxX + px, baseY - Math.sin(k * px) ** 2 * amplitude)
    }
    ctx.fillStyle = color + '20'
    const filled = new Path2D(density)
    filled.lineTo(boxX + L, baseY)
    filled.closePath()
    ctx.fill(filled)

    // Real part of Ψ(x,t) = ψ(x)·cos(E_n t/ℏ)
    const c = Math.cos(phaseRef.current)
    ctx.strokeStyle = color
    ctx.lineWidth = 2
    ctx.beginPath()
    for (let px = 0; px <= L; px++) {
      const py = baseY - Math.sin(k * px) * c * amplitude
      if (px === 0) ctx.moveTo(boxX, py)
      else ctx.lineTo(boxX + px, py)
    }
    ctx.stroke()

    ctx.strokeStyle = '#ff6b6b'
    ctx.lineWidth = 1.5
    ctx.setLineDash([4, 4])
    ctx.stroke(density)
    ctx.setLineDash([])

    // Node markers
    ctx.fillStyle = '#ffd93d'
    ctx.font = font(10)
    ctx.textAlign = 'center'
    for (let i = 1; i < n; i++) {
      const nodeX = boxX + (i / n) * L
      ctx.beginPath()
      ctx.arc(nodeX, baseY, 3.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillText('node', nodeX, boxY + boxH - 4)
    }

    // Energy levels diagram (right side), E_n ∝ n²
    const elX = boxX + boxW + 25, elW = 35
    ctx.fillStyle = '#e2e8f0'
    ctx.font = font(10)
    ctx.textAlign = 'center'
    ctx.fillText('Energy (∝ n²)', elX + elW / 2 + 8, boxY - 8)

    for (let i = 1; i <= 5; i++) {
      const ey = boxY + boxH - (i * i / 25) * boxH * 0.9
      const isSelected = i === n
      ctx.strokeStyle = isSelected ? color : '#475569'
      ctx.lineWidth = isSelected ? 2 : 1
      ctx.beginPath()
      ctx.moveTo(elX, ey)
      ctx.lineTo(elX + elW, ey)
      ctx.stroke()
      ctx.fillStyle = isSelected ? color : '#94a3b8'
      ctx.font = font(10, isSelected ? 'bold' : '')
      ctx.textAlign = 'left'
      ctx.fillText(`n=${i}`, elX + elW + 5, ey + 3)
    }

    // Info
    ctx.fillStyle = '#e2e8f0'
    ctx.font = font(11)
    ctx.textAlign = 'left'
    ctx.fillText(`ψₙ(x) = √(2/L) · sin(nπx/L)`, 10, 20)
    ctx.fillText(`E_n = n²π²ℏ²/(2mL²)`, 10, 36)
    ctx.fillText(`n = ${n}, Nodes = ${n - 1}`, 10, boxY + boxH + 35)

    // Legend
    ctx.fillStyle = color
    ctx.fillRect(200, boxY + boxH + 27, 8, 8)
    ctx.fillStyle = '#e2e8f0'
    ctx.font = font(10)
    ctx.fillText('Re ψ(x,t)', 212, boxY + boxH + 35)
    ctx.fillStyle = '#ff6b6b'
    ctx.fillRect(272, boxY + boxH + 27, 8, 8)
    ctx.fillStyle = '#e2e8f0'
    ctx.fillText('|ψ|²', 284, boxY + boxH + 35)
  }

  const stepRef = useRef(step)
  const renderRef = useRef(render)
  stepRef.current = step
  renderRef.current = render

  useEffect(() => {
    if (!running) return undefined
    let raf = 0
    let last = performance.now()
    const loop = (now) => {
      const dt = Math.min(MAX_DT, Math.max(0, (now - last) / 1000))
      last = now
      stepRef.current(dt)
      renderRef.current()
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [running])

  useEffect(() => { if (!running) renderRef.current() })

  return (
    <div>
      <canvas ref={canvasRef} style={canvasStyle(W, H)} />
      <div style={{ marginTop: '0.5rem' }}>
        <label style={{ fontSize: '0.72rem', color, display: 'block' }}>Quantum Number n = {n}</label>
        <input type="range" min={1} max={5} step={1} value={n} onChange={e => { phaseRef.current = 0; setN(+e.target.value) }} style={{ width: '100%', accentColor: color }} />
      </div>
      <button onClick={() => setRunning(r => !r)}
        style={{ marginTop: '0.5rem', padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#050811', fontWeight: 700, fontSize: '0.8rem', width: '100%' }}>
        {running ? '⏹ Pause' : '▶ Animate'}
      </button>
    </div>
  )
}

export default QuantumSim

import React, { useState, useEffect, useRef, useCallback } from 'react'

const QuantumSim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)
  const aniRef = useRef(null)

  const [n, setN] = useState(1)
  const [running, setRunning] = useState(true)

  const tRef = useRef(0)

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)

    if (running) tRef.current += 0.03

    const boxX = 60, boxY = 40, boxW = 340, boxH = 120

    // Box walls
    ctx.fillStyle = '#1a2332'
    ctx.fillRect(boxX - 5, boxY, 5, boxH)
    ctx.fillRect(boxX + boxW, boxY, 5, boxH)
    ctx.fillStyle = '#475569'
    ctx.fillRect(boxX, boxY + boxH, boxW, 2)

    // Labels
    ctx.fillStyle = '#94a3b8'
    ctx.font = '10px Inter'
    ctx.textAlign = 'center'
    ctx.fillText('0', boxX, boxY + boxH + 15)
    ctx.fillText('L', boxX + boxW, boxY + boxH + 15)
    ctx.fillText('x →', boxX + boxW / 2, boxY + boxH + 15)

    // Wave function ψ_n(x) = sqrt(2/L) * sin(nπx/L)
    // Probability density |ψ|² = (2/L) * sin²(nπx/L)
    const L = boxW
    const amplitude = boxH * 0.4

    // Draw probability density (filled)
    ctx.beginPath()
    ctx.moveTo(boxX, boxY + boxH)
    for (let px = 0; px <= L; px++) {
      const x = px / L
      const psi2 = Math.sin(n * Math.PI * x) ** 2
      const val = psi2 * amplitude
      ctx.lineTo(boxX + px, boxY + boxH - val)
    }
    ctx.lineTo(boxX + L, boxY + boxH)
    ctx.closePath()
    ctx.fillStyle = color + '20'
    ctx.fill()

    // Draw wave function (animated oscillation)
    const phase = tRef.current * 3
    ctx.strokeStyle = color
    ctx.lineWidth = 2
    ctx.beginPath()
    for (let px = 0; px <= L; px++) {
      const x = px / L
      const psi = Math.sin(n * Math.PI * x) * Math.cos(phase) * amplitude * 0.8
      const py = boxY + boxH / 2 - psi
      if (px === 0) ctx.moveTo(boxX + px, py)
      else ctx.lineTo(boxX + px, py)
    }
    ctx.stroke()

    // Draw probability density envelope
    ctx.strokeStyle = '#ff6b6b'
    ctx.lineWidth = 1.5
    ctx.setLineDash([4, 4])
    ctx.beginPath()
    for (let px = 0; px <= L; px++) {
      const x = px / L
      const psi2 = Math.sin(n * Math.PI * x) ** 2
      const val = psi2 * amplitude
      if (px === 0) ctx.moveTo(boxX + px, boxY + boxH - val)
      else ctx.lineTo(boxX + px, boxY + boxH - val)
    }
    ctx.stroke()
    ctx.setLineDash([])

    // Node markers
    for (let i = 1; i < n; i++) {
      const nodeX = boxX + (i / n) * L
      ctx.beginPath()
      ctx.arc(nodeX, boxY + boxH / 2, 4, 0, Math.PI * 2)
      ctx.fillStyle = '#ffd93d'
      ctx.fill()
      ctx.fillStyle = '#ffd93d'
      ctx.font = '8px Inter'
      ctx.textAlign = 'center'
      ctx.fillText('node', nodeX, boxY + boxH / 2 + 14)
    }

    // Energy levels diagram (right side)
    const elX = boxX + boxW + 40, elW = 40
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '10px Inter'
    ctx.textAlign = 'center'
    ctx.fillText('Energy', elX + elW / 2, boxY - 5)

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
      ctx.font = isSelected ? 'bold 9px Inter' : '9px Inter'
      ctx.textAlign = 'left'
      ctx.fillText(`n=${i}`, elX + elW + 5, ey + 3)
    }

    // Info
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '11px Inter'
    ctx.textAlign = 'left'
    ctx.fillText(`ψₙ(x) = √(2/L) · sin(nπx/L)`, 10, 20)
    ctx.fillText(`E_n = n²π²ℏ²/(2mL²)`, 10, 36)
    ctx.fillText(`n = ${n}, Nodes = ${n - 1}`, 10, boxY + boxH + 35)

    // Legend
    ctx.fillStyle = color
    ctx.fillRect(200, boxY + boxH + 27, 8, 8)
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '9px Inter'
    ctx.fillText('ψ(x,t)', 212, boxY + boxH + 35)
    ctx.fillStyle = '#ff6b6b'
    ctx.fillRect(260, boxY + boxH + 27, 8, 8)
    ctx.fillStyle = '#e2e8f0'
    ctx.fillText('|ψ|²', 272, boxY + boxH + 35)

    if (running) aniRef.current = requestAnimationFrame(draw)
  }, [n, running, color])

  useEffect(() => { draw() }, [draw])
  useEffect(() => { if (running) draw() }, [running, draw])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={210} style={{ width: '100%', height: 'auto', borderRadius: 8 }} />
      <div style={{ marginTop: '0.5rem' }}>
        <label style={{ fontSize: '0.72rem', color, display: 'block' }}>Quantum Number n = {n}</label>
        <input type="range" min={1} max={5} step={1} value={n} onChange={e => setN(+e.target.value)} style={{ width: '100%', accentColor: color }} />
      </div>
      <button onClick={() => setRunning(r => !r)}
        style={{ marginTop: '0.5rem', padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#050811', fontWeight: 700, fontSize: '0.8rem', width: '100%' }}>
        {running ? '⏹ Pause' : '▶ Animate'}
      </button>
    </div>
  )
}

export default QuantumSim

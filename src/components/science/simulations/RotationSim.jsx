import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

const OMEGA_MAX = 30 // rad/s, display cap so the disk stays readable
const W = 460, H = 220

const renderRotation = (ctx, s, { torque, radius, mass, color }) => {
  const w = W, h = H

  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = 'rgba(0,0,0,0.4)'
  ctx.fillRect(0, 0, w, h)

  const I = 0.5 * mass * radius * radius // solid disk
  const alpha = torque / I
  // Disk sits right of the info text; size scaled so r = 1.5 m (+ torque arrow) fits the canvas
  const cx = w / 2 + 50, cy = h / 2
  const displayR = 30 + radius * 42

  // Disk outline + fill
  ctx.beginPath()
  ctx.arc(cx, cy, displayR, 0, Math.PI * 2)
  ctx.fillStyle = color + '15'
  ctx.fill()
  ctx.strokeStyle = color + '66'
  ctx.lineWidth = 3
  ctx.stroke()

  // Rotating markers (4 dots)
  for (let i = 0; i < 4; i++) {
    const a = s.angle + (i * Math.PI) / 2
    ctx.beginPath()
    ctx.arc(cx + displayR * 0.75 * Math.cos(a), cy + displayR * 0.75 * Math.sin(a), 5, 0, Math.PI * 2)
    ctx.fillStyle = i === 0 ? '#ff6b6b' : color
    ctx.fill()
  }

  // Radius dimension line (fixed, along the bottom-left)
  const ra = Math.PI * 0.75
  const ex = cx + displayR * Math.cos(ra), ey = cy + displayR * Math.sin(ra)
  ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1
  ctx.setLineDash([3, 3])
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ex, ey); ctx.stroke()
  ctx.setLineDash([])
  ctx.fillStyle = '#cbd5e1'; ctx.font = font(10); ctx.textAlign = 'right'
  ctx.fillText(`r = ${radius.toFixed(2)} m`, (cx + ex) / 2 - 6, (cy + ey) / 2 + 4)

  // Rotation direction arrow (ω, with arrowhead)
  if (s.omega > 0) {
    const ar = displayR + 12, a1 = s.angle + 0.8
    ctx.strokeStyle = '#00ff88'; ctx.fillStyle = '#00ff88'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(cx, cy, ar, s.angle, a1)
    ctx.stroke()
    const tx = cx + ar * Math.cos(a1), ty = cy + ar * Math.sin(a1)
    const dx = -Math.sin(a1), dy = Math.cos(a1) // tangent (clockwise on screen)
    ctx.beginPath()
    ctx.moveTo(tx + dx * 6, ty + dy * 6)
    ctx.lineTo(tx - 4 * Math.cos(a1), ty - 4 * Math.sin(a1))
    ctx.lineTo(tx + 4 * Math.cos(a1), ty + 4 * Math.sin(a1))
    ctx.fill()
  }

  // Center dot
  ctx.beginPath()
  ctx.arc(cx, cy, 4, 0, Math.PI * 2)
  ctx.fillStyle = '#fff'
  ctx.fill()

  // Torque arrow (curved)
  const tr = displayR + 25
  ctx.strokeStyle = '#ffd93d'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(cx, cy, tr, -0.5, 0.5)
  ctx.stroke()
  const tipA = 0.5
  ctx.fillStyle = '#ffd93d'
  ctx.beginPath()
  ctx.moveTo(cx + tr * Math.cos(tipA), cy + tr * Math.sin(tipA))
  ctx.lineTo(cx + (tr - 5) * Math.cos(tipA + 0.15), cy + (tr - 5) * Math.sin(tipA + 0.15))
  ctx.lineTo(cx + (tr + 5) * Math.cos(tipA + 0.15), cy + (tr + 5) * Math.sin(tipA + 0.15))
  ctx.fill()
  ctx.font = font(11, 'bold'); ctx.textAlign = 'left'
  ctx.fillText('τ', cx + tr + 6, cy + 4)

  // Info
  ctx.fillStyle = '#e2e8f0'
  ctx.font = font(11)
  ctx.textAlign = 'left'
  ctx.fillText(`τ = ${torque.toFixed(1)} N·m`, 10, 20)
  ctx.fillText(`I = ½mr² = ${I.toFixed(3)} kg·m²`, 10, 36)
  ctx.fillText(`α = τ/I = ${alpha.toFixed(1)} rad/s²`, 10, 52)
  ctx.fillText(`ω = ${s.omega.toFixed(2)} rad/s (${(s.omega / (2 * Math.PI)).toFixed(2)} rev/s)${s.omega >= OMEGA_MAX ? ' max' : ''}`, 10, 68)
  ctx.fillText(`KE = ½Iω² = ${(0.5 * I * s.omega ** 2).toFixed(1)} J`, 10, 84)
  ctx.fillText(`L = Iω = ${(I * s.omega).toFixed(2)} kg·m²/s`, 10, 100)
  ctx.fillStyle = '#94a3b8'; ctx.font = font(10)
  ctx.fillText('Solid disk about its axis', 10, h - 12)
  ctx.fillStyle = '#ff6b6b'
  ctx.fillText('● reference marker', 10, h - 26)
}

const RotationSim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)

  const [torque, setTorque] = useState(5)
  const [radius, setRadius] = useState(0.5)
  const [mass, setMass] = useState(2)
  const [running, setRunning] = useState(false)
  const [resetCount, setResetCount] = useState(0)

  const simRef = useRef({ angle: 0, omega: 0 })

  useEffect(() => {
    simRef.current = { angle: 0, omega: 0 }
    setRunning(false)
  }, [torque, radius, mass, resetCount])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)
    const params = { torque, radius, mass, color }
    renderRotation(ctx, simRef.current, params)
    if (!running) return

    const alpha = torque / (0.5 * mass * radius * radius)
    let raf
    let last = performance.now()
    const frame = now => {
      const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05)
      last = now
      const s = simRef.current
      s.omega = Math.min(s.omega + alpha * dt, OMEGA_MAX)
      s.angle = (s.angle + s.omega * dt) % (Math.PI * 2)
      renderRotation(ctx, s, params)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [running, torque, radius, mass, color, resetCount])

  return (
    <div>
      <canvas ref={canvasRef} style={canvasStyle(W, H)} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>τ: {torque.toFixed(1)} N·m</label>
          <input type="range" min={0.5} max={20} step={0.5} value={torque} onChange={e => setTorque(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>r: {radius.toFixed(2)} m</label>
          <input type="range" min={0.1} max={1.5} step={0.05} value={radius} onChange={e => setRadius(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>m: {mass} kg</label>
          <input type="range" min={1} max={10} step={0.5} value={mass} onChange={e => setMass(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
        <button onClick={() => setRunning(r => !r)}
          style={{ flex: 1, padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#050811', fontWeight: 700, fontSize: '0.8rem' }}>
          {running ? '⏸ Pause' : '▶ Apply Torque'}
        </button>
        <button onClick={() => setResetCount(c => c + 1)}
          style={{ padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: `1px solid ${color}`, background: 'transparent', color, fontWeight: 700, fontSize: '0.8rem' }}>
          ↺ Reset
        </button>
      </div>
    </div>
  )
}

export default RotationSim

import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

const G = 9.81
const PX_PER_M = 66.7 // drawing scale
const TIME_SCALE = 1.8 // simulated seconds per real second
const START_X = 50
const BLOCK_W = 60
const W = 460, H = 210
const PX_PER_N = 1.5 // force-arrow scale

// Friction actually acting on the block (static friction matches the applied force
// up to μN; kinetic friction is μN once sliding). Forces only push to the right.
const forcesFor = (appliedForce, mass, friction, v) => {
  const fMax = friction * mass * G
  const fFriction = v > 0 || appliedForce > fMax ? fMax : appliedForce
  const netForce = appliedForce - fFriction
  return { fFriction, netForce, acc: netForce / mass }
}

const renderForces = (ctx, s, { appliedForce, mass, friction, color }) => {
  const w = W, h = H
  const { fFriction, netForce, acc } = forcesFor(appliedForce, mass, friction, s.v)

  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = 'rgba(0,0,0,0.4)'
  ctx.fillRect(0, 0, w, h)

  // Ground
  ctx.fillStyle = '#1a2332'
  ctx.fillRect(0, h - 30, w, 30)
  ctx.strokeStyle = '#334155'
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let x = 0; x < w + 8; x += 15) {
    ctx.moveTo(x, h - 30)
    ctx.lineTo(x - 8, h - 18)
  }
  ctx.stroke()

  // Metre ticks along the ground
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'
  ctx.beginPath()
  for (let x = START_X % PX_PER_M; x < w; x += PX_PER_M) {
    ctx.moveTo(x, h - 30); ctx.lineTo(x, h - 24)
  }
  ctx.stroke()

  // 1 m scale bar
  const sbX = w - 20 - PX_PER_M, sbY = h - 8
  ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(sbX, sbY - 4); ctx.lineTo(sbX, sbY); ctx.lineTo(w - 20, sbY); ctx.lineTo(w - 20, sbY - 4)
  ctx.stroke()
  ctx.fillStyle = '#cbd5e1'; ctx.font = font(9); ctx.textAlign = 'center'
  ctx.fillText('1 m', sbX + PX_PER_M / 2, sbY - 5)

  const bx = s.x, by = h - 70, bw = BLOCK_W, bh = 40

  // Block
  ctx.fillStyle = color + '99'
  ctx.strokeStyle = color
  ctx.lineWidth = 2
  ctx.fillRect(bx, by, bw, bh)
  ctx.strokeRect(bx, by, bw, bh)

  ctx.fillStyle = '#fff'
  ctx.font = font(12, 'bold')
  ctx.textAlign = 'center'
  ctx.fillText(`${mass} kg`, bx + bw / 2, by + bh / 2 + 4)

  // Applied force arrow
  const arrowLen = Math.abs(appliedForce) * PX_PER_N
  if (appliedForce > 0) {
    ctx.strokeStyle = '#00ff88'
    ctx.lineWidth = 3
    ctx.beginPath()
    // Arrow starts at the block's edge so it doesn't cross the mass label
    ctx.moveTo(bx + bw, by + bh / 2)
    ctx.lineTo(bx + bw + arrowLen, by + bh / 2)
    ctx.stroke()
    ctx.fillStyle = '#00ff88'
    ctx.beginPath()
    ctx.moveTo(bx + bw + arrowLen + 8, by + bh / 2)
    ctx.lineTo(bx + bw + arrowLen - 4, by + bh / 2 - 6)
    ctx.lineTo(bx + bw + arrowLen - 4, by + bh / 2 + 6)
    ctx.fill()
    ctx.font = font(10, 'bold'); ctx.textAlign = 'left'
    ctx.fillText(`F = ${appliedForce.toFixed(0)} N`, bx + bw + 4, by + bh / 2 - 8)
  }

  // Friction arrow (opposing motion / attempted motion)
  if (fFriction > 0) {
    const fLen = fFriction * PX_PER_N
    ctx.strokeStyle = '#ff6b6b'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(bx + bw / 2, by + bh + 5)
    ctx.lineTo(bx + bw / 2 - fLen, by + bh + 5)
    ctx.stroke()
    ctx.fillStyle = '#ff6b6b'
    ctx.beginPath()
    ctx.moveTo(bx + bw / 2 - fLen - 8, by + bh + 5)
    ctx.lineTo(bx + bw / 2 - fLen + 4, by + bh - 1)
    ctx.lineTo(bx + bw / 2 - fLen + 4, by + bh + 11)
    ctx.fill()
    ctx.font = font(10, 'bold'); ctx.textAlign = 'left'
    ctx.fillText(`f = ${fFriction.toFixed(1)} N`, Math.max(4, bx + bw / 2 - fLen - 8), by + bh + 21)
  }

  // Net force arrow above the block
  if (netForce > 0) {
    const nLen = netForce * PX_PER_N, ay = by - 10, x0 = bx + bw / 2
    ctx.strokeStyle = '#ffd700'; ctx.fillStyle = '#ffd700'; ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(x0, ay); ctx.lineTo(x0 + nLen, ay); ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(x0 + nLen + 7, ay); ctx.lineTo(x0 + nLen - 3, ay - 5); ctx.lineTo(x0 + nLen - 3, ay + 5)
    ctx.fill()
    ctx.font = font(10, 'bold'); ctx.textAlign = 'left'
    ctx.fillText(`F_net = ${netForce.toFixed(1)} N`, x0, ay - 7)
  }

  // Info
  ctx.fillStyle = '#e2e8f0'
  ctx.font = font(11)
  ctx.textAlign = 'left'
  ctx.fillText(`Applied: ${appliedForce.toFixed(1)} N`, 10, 20)
  ctx.fillText(`Friction: ${fFriction.toFixed(1)} N${netForce === 0 && s.v === 0 && fFriction > 0 ? ' (static)' : ''}`, 10, 36)
  ctx.fillText(`Net Force: ${netForce.toFixed(1)} N`, 10, 52)
  ctx.fillText(`a = F/m = ${acc.toFixed(2)} m/s²`, 10, 68)
  ctx.fillText(`v = ${s.v.toFixed(2)} m/s   d = ${(s.worldX ?? 0).toFixed(1)} m`, 10, 84)

  // Legend
  ctx.fillStyle = '#00ff88'
  ctx.fillRect(w - 130, 12, 10, 10)
  ctx.fillStyle = '#e2e8f0'
  ctx.fillText('Applied F', w - 116, 21)
  ctx.fillStyle = '#ff6b6b'
  ctx.fillRect(w - 130, 28, 10, 10)
  ctx.fillStyle = '#e2e8f0'
  ctx.fillText('Friction f', w - 116, 37)
  ctx.fillStyle = '#ffd700'
  ctx.fillRect(w - 130, 44, 10, 10)
  ctx.fillStyle = '#e2e8f0'
  ctx.fillText('Net F_net', w - 116, 53)
  ctx.fillStyle = '#94a3b8'; ctx.font = font(9)
  ctx.fillText(`arrows: ${PX_PER_N} px per N`, w - 130, 68)
}

const ForcesSim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)

  const [appliedForce, setAppliedForce] = useState(20)
  const [mass, setMass] = useState(5)
  const [friction, setFriction] = useState(0.3)
  const [running, setRunning] = useState(false)
  const [resetCount, setResetCount] = useState(0)

  const simRef = useRef({ x: START_X, v: 0, worldX: 0 })

  // New parameters: stop and put the block back at the start
  useEffect(() => {
    simRef.current = { x: START_X, v: 0, worldX: 0 }
    setRunning(false)
  }, [appliedForce, mass, friction, resetCount])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)
    const params = { appliedForce, mass, friction, color }
    renderForces(ctx, simRef.current, params)
    if (!running) return

    let raf
    let last = performance.now()
    const frame = now => {
      const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05) * TIME_SCALE
      last = now
      const s = simRef.current
      const { acc } = forcesFor(appliedForce, mass, friction, s.v)
      s.v = Math.max(0, s.v + acc * dt) // friction can stop the block but never reverse it
      s.x += s.v * dt * PX_PER_M
      s.worldX += s.v * dt
      // Wrap around the screen
      const span = W + 120
      while (s.x > W + 60) s.x -= span
      renderForces(ctx, s, params)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [running, appliedForce, mass, friction, color, resetCount])

  return (
    <div>
      <canvas ref={canvasRef} style={canvasStyle(W, H)} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>Force: {appliedForce.toFixed(0)} N</label>
          <input type="range" min={0} max={100} step={1} value={appliedForce} onChange={e => setAppliedForce(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>Mass: {mass.toFixed(1)} kg</label>
          <input type="range" min={1} max={20} step={0.5} value={mass} onChange={e => setMass(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>μ: {friction.toFixed(2)}</label>
          <input type="range" min={0} max={1} step={0.05} value={friction} onChange={e => setFriction(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
        <button onClick={() => setRunning(r => !r)}
          style={{ flex: 1, padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#050811', fontWeight: 700, fontSize: '0.8rem' }}>
          {running ? '⏸ Pause' : '▶ Apply Force'}
        </button>
        <button onClick={() => setResetCount(c => c + 1)}
          style={{ padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: `1px solid ${color}`, background: 'transparent', color, fontWeight: 700, fontSize: '0.8rem' }}>
          ↺ Reset
        </button>
      </div>
    </div>
  )
}

export default ForcesSim

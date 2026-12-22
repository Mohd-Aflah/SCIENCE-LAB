import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

const PX_PER_M = 48 // drawing scale (px per metre)
const B1_X0 = 80, B2_X0 = 300
const W = 460, H = 200

const radiusFor = m => 12 + m * 2

const initialState = v1 => ({
  b1: { x: B1_X0, v: v1 },
  b2: { x: B2_X0, v: 0 },
  collided: false,
})

const renderCollision = (ctx, s, { m1, m2, v1, elastic, color }) => {
  const w = W, h = H
  const { b1, b2 } = s

  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = 'rgba(0,0,0,0.4)'
  ctx.fillRect(0, 0, w, h)

  const r1 = radiusFor(m1), r2 = radiusFor(m2)
  const floorY = h - 36

  // Ground
  ctx.fillStyle = '#1a2332'
  ctx.fillRect(0, floorY, w, h - floorY)
  ctx.strokeStyle = '#334155'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0, floorY)
  ctx.lineTo(w, floorY)
  ctx.stroke()

  // 1 m scale bar
  const sbX = w - 14 - PX_PER_M, sbY = h - 7
  ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(sbX, sbY - 4); ctx.lineTo(sbX, sbY); ctx.lineTo(sbX + PX_PER_M, sbY); ctx.lineTo(sbX + PX_PER_M, sbY - 4)
  ctx.stroke()
  ctx.fillStyle = '#94a3b8'; ctx.font = font(9); ctx.textAlign = 'center'
  ctx.fillText('1 m', sbX + PX_PER_M / 2, sbY - 5)

  const near = b2.x - b1.x < 90, mid = (b1.x + b2.x) / 2
  const drawBall = (b, r, m, fill, text, sub, side) => {
    ctx.beginPath()
    ctx.arc(b.x, floorY - r, r, 0, Math.PI * 2)
    ctx.fillStyle = fill
    ctx.shadowColor = fill
    ctx.shadowBlur = 10
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.fillStyle = text
    ctx.font = font(10, 'bold'); ctx.textAlign = 'center'
    ctx.fillText(`${m} kg`, b.x, floorY - r + 4)

    // Velocity arrow (8 px per m/s) + value on the ground
    if (Math.abs(b.v) > 1e-9) {
      const y = floorY - 2 * r - 8, x1 = b.x + b.v * 8, dir = Math.sign(b.v)
      ctx.strokeStyle = fill; ctx.fillStyle = fill; ctx.lineWidth = 2
      ctx.beginPath(); ctx.moveTo(b.x, y); ctx.lineTo(x1, y); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(x1 + 6 * dir, y); ctx.lineTo(x1 - 2 * dir, y - 4); ctx.lineTo(x1 - 2 * dir, y + 4); ctx.fill()
    }
    ctx.fillStyle = fill; ctx.font = font(10)
    if (near) ctx.textAlign = side < 0 ? 'right' : 'left'
    ctx.fillText(`v${sub} = ${b.v.toFixed(2)} m/s`, near ? mid + side * 6 : b.x, floorY + 14)
  }
  drawBall(b1, r1, m1, '#ff6b6b', '#fff', '₁', -1)
  drawBall(b2, r2, m2, '#00ff88', '#050811', '₂', 1)

  // Signed momentum bars (horizontal, zero line in the middle)
  const p1 = m1 * b1.v
  const p2 = m2 * b2.v
  const totalP = p1 + p2
  const maxP = Math.max(m1 * v1, (2 * m1 * m2 * v1) / (m1 + m2), Math.abs(((m1 - m2) * m1 * v1) / (m1 + m2))) || 1
  const zeroX = 92, halfW = 56
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1
  ctx.beginPath(); ctx.moveTo(zeroX + 0.5, 8); ctx.lineTo(zeroX + 0.5, 56); ctx.stroke()
  const rows = [['p₁', p1, '#ff6b6b'], ['p₂', p2, '#00ff88'], ['Σp', totalP, color]]
  rows.forEach(([name, p, c], i) => {
    const y = 10 + i * 16
    const len = Math.max(-1, Math.min(1, p / maxP)) * halfW
    ctx.fillStyle = c
    ctx.fillRect(len >= 0 ? zeroX : zeroX + len, y, Math.abs(len), 11)
    ctx.font = font(10, 'bold'); ctx.textAlign = 'left'
    ctx.fillText(name, 8, y + 9)
    ctx.font = font(10)
    ctx.fillText(`${p.toFixed(1)} kg·m/s`, zeroX + halfW + 6, y + 9)
  })

  // Info
  const KE = 0.5 * m1 * b1.v ** 2 + 0.5 * m2 * b2.v ** 2
  const KE0 = 0.5 * m1 * v1 * v1
  ctx.fillStyle = '#e2e8f0'
  ctx.textAlign = 'left'
  ctx.font = font(11, 'bold')
  ctx.fillText(elastic ? 'Elastic (KE conserved)' : 'Perfectly inelastic', w - 160, 20)
  ctx.font = font(11)
  ctx.fillText(`Σp = ${totalP.toFixed(1)} kg·m/s`, w - 160, 36)
  ctx.fillText(`ΣKE = ${KE.toFixed(1)} J`, w - 160, 52)
  if (!elastic && s.collided) {
    ctx.fillStyle = '#ff6b6b'
    ctx.fillText(`KE lost = ${(KE0 - KE).toFixed(1)} J`, w - 160, 68)
  }
}

const CollisionSim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)

  const [m1, setM1] = useState(3)
  const [m2, setM2] = useState(1)
  const [v1, setV1] = useState(4)
  const [elastic, setElastic] = useState(true)
  const [running, setRunning] = useState(false)
  const [resetCount, setResetCount] = useState(0)

  const simRef = useRef(initialState(v1))

  // Any parameter change: stop and reset (uses the new v1, not a stale one)
  useEffect(() => {
    simRef.current = initialState(v1)
    setRunning(false)
  }, [m1, m2, v1, elastic])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)
    const params = { m1, m2, v1, elastic, color }
    renderCollision(ctx, simRef.current, params)
    if (!running) return

    const r1 = radiusFor(m1), r2 = radiusFor(m2)
    const w = W
    let raf
    let last = performance.now()
    const frame = now => {
      const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05)
      last = now
      const s = simRef.current
      const { b1, b2 } = s
      b1.x += b1.v * dt * PX_PER_M
      b2.x += b2.v * dt * PX_PER_M

      if (!s.collided && b1.x + r1 >= b2.x - r2) {
        s.collided = true
        b1.x = b2.x - r2 - r1 // remove overlap
        const u1 = b1.v, u2 = b2.v, M = m1 + m2
        if (elastic) {
          b1.v = ((m1 - m2) * u1 + 2 * m2 * u2) / M
          b2.v = ((m2 - m1) * u2 + 2 * m1 * u1) / M
        } else {
          b1.v = b2.v = (m1 * u1 + m2 * u2) / M
        }
      }

      renderCollision(ctx, s, params)
      const out = b => b.x < -40 || b.x > w + 40
      if (out(b1) || out(b2)) { s.done = true; setRunning(false); return }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [running, m1, m2, v1, elastic, color, resetCount])

  const launch = () => {
    if (running) { setRunning(false); return } // pause
    if (simRef.current.done) simRef.current = initialState(v1)
    setRunning(true)
  }
  const reset = () => { simRef.current = initialState(v1); setRunning(false); setResetCount(c => c + 1) }
  const s0 = simRef.current
  const paused = !running && !s0.done && s0.b1.x !== B1_X0

  return (
    <div>
      <canvas ref={canvasRef} style={canvasStyle(W, H)} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>m₁: {m1} kg</label>
          <input type="range" min={1} max={10} step={1} value={m1} onChange={e => setM1(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>m₂: {m2} kg</label>
          <input type="range" min={1} max={10} step={1} value={m2} onChange={e => setM2(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>v₁: {v1} m/s</label>
          <input type="range" min={1} max={10} step={0.5} value={v1} onChange={e => setV1(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
        <button onClick={() => setElastic(true)}
          style={{ flex: 1, padding: '0.3rem', borderRadius: 10, cursor: 'pointer', border: elastic ? `2px solid ${color}` : '1px solid var(--border)', background: elastic ? color + '22' : 'var(--panel)', color: elastic ? color : 'var(--text)', fontSize: '0.75rem', fontWeight: 600 }}>
          Elastic
        </button>
        <button onClick={() => setElastic(false)}
          style={{ flex: 1, padding: '0.3rem', borderRadius: 10, cursor: 'pointer', border: !elastic ? `2px solid ${color}` : '1px solid var(--border)', background: !elastic ? color + '22' : 'var(--panel)', color: !elastic ? color : 'var(--text)', fontSize: '0.75rem', fontWeight: 600 }}>
          Inelastic
        </button>
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
        <button onClick={launch}
          style={{ flex: 1, padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#050811', fontWeight: 700, fontSize: '0.8rem' }}>
          {running ? '⏸ Pause' : paused ? '▶ Resume' : '▶ Launch Collision'}
        </button>
        <button onClick={reset}
          style={{ padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: `1px solid ${color}`, background: 'transparent', color, fontWeight: 700, fontSize: '0.8rem' }}>
          ↺ Reset
        </button>
      </div>
    </div>
  )
}

export default CollisionSim

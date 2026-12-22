import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

const MAX_DT = 0.05
const W = 460, H = 240
const Q_E = 1.602e-19 // elementary charge (C)
const M_P = 1.673e-27 // proton mass (kg)
const OMEGA_PER_TESLA = 3  // animation rad/s per tesla; real ω = qB/m is independent of v
const NATIVE_PX_PER_CM = 13.4 // preferred drawing scale; zooms out when the orbit is too big
const TRAIL_DT = 1 / 60
const TRAIL_LEN = 150

const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }
const sci = (x, d = 2) => {
  const e = Math.floor(Math.log10(Math.abs(x)))
  return `${(x / 10 ** e).toFixed(d)}×10${String(e).split('').map(c => SUP[c]).join('')}`
}
const niceLen = raw => {
  const mag = 10 ** Math.floor(Math.log10(raw))
  const n = raw / mag
  return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * mag
}

const arrow = (ctx, x0, y0, x1, y1, col) => {
  const a = Math.atan2(y1 - y0, x1 - x0)
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 2
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x1 - 7 * Math.cos(a - 0.45), y1 - 7 * Math.sin(a - 0.45))
  ctx.lineTo(x1 - 7 * Math.cos(a + 0.45), y1 - 7 * Math.sin(a + 0.45))
  ctx.closePath(); ctx.fill()
}

const MagnetismSim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)

  const [B, setB] = useState(0.5)
  const [velocity, setVelocity] = useState(3)
  const [running, setRunning] = useState(true)

  const angleRef = useRef(0)
  const trailRef = useRef([])
  const trailAccRef = useRef(0)

  const omega = OMEGA_PER_TESLA * B // rad/s (animation)
  const v = velocity * 1e6 // m/s
  const rM = (M_P * v) / (Q_E * B) // gyroradius (m)
  const periodS = (2 * Math.PI * M_P) / (Q_E * B) // cyclotron period (s)

  const step = (dt) => {
    angleRef.current = (angleRef.current - omega * dt) % (Math.PI * 2) // q > 0, B into screen: counter-clockwise
    trailAccRef.current += dt
    if (trailAccRef.current >= TRAIL_DT) {
      trailAccRef.current %= TRAIL_DT
      trailRef.current.push(angleRef.current)
      if (trailRef.current.length > TRAIL_LEN) trailRef.current.shift()
    }
  }

  const render = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)
    const w = W, h = H

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)

    const cx = w / 2 + 60, cy = h / 2
    const maxR = h / 2 - 22
    const rCm = rM * 100
    const pxPerCm = Math.min(NATIVE_PX_PER_CM, maxR / rCm)
    const radius = rCm * pxPerCm

    // B field indicator (into screen)
    ctx.strokeStyle = 'rgba(100,150,200,0.2)'
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let x = 30; x < w; x += 40) {
      for (let y = 30; y < h - 30; y += 40) {
        ctx.moveTo(x - 4, y - 4)
        ctx.lineTo(x + 4, y + 4)
        ctx.moveTo(x + 4, y - 4)
        ctx.lineTo(x - 4, y + 4)
      }
    }
    ctx.stroke()

    // Circular orbit path + radius line
    ctx.beginPath()
    ctx.arc(cx, cy, radius, 0, Math.PI * 2)
    ctx.strokeStyle = color + '40'
    ctx.setLineDash([4, 4])
    ctx.stroke()
    ctx.setLineDash([])
    ctx.strokeStyle = 'rgba(255,255,255,0.3)'
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx - radius, cy); ctx.stroke()
    ctx.fillStyle = '#fff'
    ctx.beginPath(); ctx.arc(cx, cy, 2, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#cbd5e1'; ctx.font = font(10); ctx.textAlign = 'center'
    ctx.fillText('r', cx - radius / 2, cy - 5)

    // Trail
    const trail = trailRef.current
    trail.forEach((a, i) => {
      const alpha = i / trail.length
      ctx.beginPath()
      ctx.arc(cx + radius * Math.cos(a), cy + radius * Math.sin(a), 1.5, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(0, 255, 136, ${alpha * 0.6})`
      ctx.fill()
    })

    // Particle (proton)
    const px = cx + radius * Math.cos(angleRef.current)
    const py = cy + radius * Math.sin(angleRef.current)

    ctx.beginPath()
    ctx.arc(px, py, 7, 0, Math.PI * 2)
    ctx.fillStyle = '#ff6b6b'
    ctx.shadowColor = '#ff6b6b'
    ctx.shadowBlur = 10
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.fillStyle = '#fff'
    ctx.font = font(10, 'bold')
    ctx.fillText('+', px, py + 3.5)

    // Velocity (tangential, counter-clockwise) and Lorentz force (toward centre)
    const vAngle = angleRef.current - Math.PI / 2
    const vLen = 14 + velocity * 5
    arrow(ctx, px, py, px + vLen * Math.cos(vAngle), py + vLen * Math.sin(vAngle), '#00ff88')
    const fAngle = angleRef.current + Math.PI
    const fLen = Math.min(28, radius - 4)
    if (fLen > 8) arrow(ctx, px, py, px + fLen * Math.cos(fAngle), py + fLen * Math.sin(fAngle), '#ffd93d')

    // Scale bar
    const barCm = niceLen(70 / pxPerCm)
    const barPx = barCm * pxPerCm
    const sbX = w - 14 - barPx, sbY = h - 10
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(sbX, sbY - 4); ctx.lineTo(sbX, sbY); ctx.lineTo(sbX + barPx, sbY); ctx.lineTo(sbX + barPx, sbY - 4)
    ctx.stroke()
    ctx.fillStyle = '#cbd5e1'; ctx.font = font(10); ctx.textAlign = 'center'
    ctx.fillText(`${barCm >= 1 ? barCm : barCm.toFixed(1)} cm`, sbX + barPx / 2, sbY - 5)

    // Info (proton, m = 1.67×10⁻²⁷ kg, q = +e)
    const force = Q_E * v * B // N
    ctx.fillStyle = 'rgba(5,8,17,0.6)'
    ctx.fillRect(4, 4, 196, 98)
    ctx.textAlign = 'left'
    ctx.fillStyle = '#e2e8f0'
    ctx.font = font(11, 'bold')
    ctx.fillText('Proton in uniform B', 10, 19)
    ctx.font = font(11)
    ctx.fillText(`F = qvB = ${sci(force)} N`, 10, 36)
    ctx.fillText(`r = mv/(qB) = ${rCm >= 10 ? rCm.toFixed(0) : rCm.toFixed(1)} cm`, 10, 52)
    ctx.fillText(`T = 2πm/(qB) = ${(periodS * 1e9).toFixed(0)} ns`, 10, 68)
    ctx.fillStyle = '#94a3b8'
    ctx.font = font(10)
    ctx.fillText('T is independent of v', 10, 83)
    ctx.fillText('(animation slowed ~3×10⁷×)', 10, 96)
    ctx.fillText('B ⊗ into screen', 10, h - 10)

    // Legend
    ctx.fillStyle = '#00ff88'
    ctx.fillRect(w - 92, 12, 8, 8)
    ctx.fillStyle = '#e2e8f0'
    ctx.font = font(10)
    ctx.fillText('Velocity v', w - 80, 20)
    ctx.fillStyle = '#ffd93d'
    ctx.fillRect(w - 92, 27, 8, 8)
    ctx.fillStyle = '#e2e8f0'
    ctx.fillText('Lorentz F', w - 80, 35)
  }

  const stepRef = useRef(step)
  const renderRef = useRef(render)
  stepRef.current = step
  renderRef.current = render

  // Orbit radius changes with B and v → old trail no longer lies on the orbit
  useEffect(() => { trailRef.current = []; trailAccRef.current = 0 }, [B, velocity])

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
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>B: {B} T</label>
          <input type="range" min={0.1} max={2} step={0.1} value={B} onChange={e => setB(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>v: {velocity}×10⁶ m/s</label>
          <input type="range" min={1} max={8} step={0.5} value={velocity} onChange={e => setVelocity(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
      </div>
      <button onClick={() => setRunning(r => !r)}
        style={{ marginTop: '0.5rem', padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#050811', fontWeight: 700, fontSize: '0.8rem', width: '100%' }}>
        {running ? '⏸ Pause' : '▶ Resume'}
      </button>
    </div>
  )
}

export default MagnetismSim

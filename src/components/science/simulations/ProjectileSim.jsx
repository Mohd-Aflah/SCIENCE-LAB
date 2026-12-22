import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

const G = 9.81
const TIME_SCALE = 1.2 // simulated seconds per real second
const CW = 460, CH = 220

// Pick a "nice" grid step (1, 2, 5 × 10^n) giving roughly `target` divisions over `range`.
const niceStep = (range, target) => {
  const raw = range / target
  const mag = 10 ** Math.floor(Math.log10(raw))
  const n = raw / mag
  return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * mag
}

const renderProjectile = (ctx, t, running, { v0, rad, R, H, T, color }) => {
  const w = CW, h = CH
  const ox = 40, oy = h - 34
  const pxPerM = Math.min((w - ox - 20) / Math.max(R, 1), (oy - 40) / Math.max(H, 1)) * 0.92

  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = 'rgba(0,0,0,0.4)'
  ctx.fillRect(0, 0, w, h)

  // Metre grid with tick labels
  const step = niceStep((w - ox - 10) / pxPerM, 6)
  ctx.font = font(9); ctx.lineWidth = 1
  for (let m = 0; ox + m * pxPerM < w - 10; m += step) {
    const x = ox + m * pxPerM
    ctx.strokeStyle = 'rgba(255,255,255,0.07)'
    ctx.beginPath(); ctx.moveTo(x, 30); ctx.lineTo(x, oy); ctx.stroke()
    ctx.fillStyle = '#94a3b8'; ctx.textAlign = 'center'
    ctx.fillText(`${+m.toFixed(1)}`, x, oy + 12)
  }
  for (let m = step; oy - m * pxPerM > 30; m += step) {
    const y = oy - m * pxPerM
    ctx.strokeStyle = 'rgba(255,255,255,0.07)'
    ctx.beginPath(); ctx.moveTo(ox, y); ctx.lineTo(w - 10, y); ctx.stroke()
    ctx.fillStyle = '#94a3b8'; ctx.textAlign = 'right'
    ctx.fillText(`${+m.toFixed(1)}`, ox - 4, y + 3)
  }
  ctx.fillStyle = '#94a3b8'; ctx.textAlign = 'right'
  ctx.fillText('x (m)', w - 10, oy + 26)
  ctx.textAlign = 'left'
  ctx.fillText('y (m)', 4, 40)

  // Ground
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 2
  ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(w - 10, oy); ctx.stroke()

  const vx = v0 * Math.cos(rad)
  const vy0 = v0 * Math.sin(rad)
  const pos = ti => [ox + vx * ti * pxPerM, oy - (vy0 * ti - 0.5 * G * ti * ti) * pxPerM]

  // Predicted path (dashed)
  ctx.strokeStyle = color + '55'; ctx.lineWidth = 1.2
  ctx.setLineDash([4, 4])
  ctx.beginPath()
  const N = 100
  for (let i = 0; i <= N; i++) {
    const [x, y] = pos((T * i) / N)
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y)
  }
  ctx.stroke()
  ctx.setLineDash([])

  // Trail travelled so far (solid)
  if (t > 0) {
    ctx.strokeStyle = color; ctx.lineWidth = 2
    ctx.beginPath()
    const n = Math.max(2, Math.ceil((t / T) * N))
    for (let i = 0; i <= n; i++) {
      const [x, y] = pos((t * i) / n)
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y)
    }
    ctx.stroke()
  }

  // Apex marker
  const [ax, ay] = pos(T / 2)
  ctx.strokeStyle = 'rgba(255,215,0,0.5)'; ctx.lineWidth = 1
  ctx.setLineDash([2, 3])
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax, oy); ctx.stroke()
  ctx.setLineDash([])
  ctx.fillStyle = '#ffd700'
  ctx.beginPath(); ctx.arc(ax, ay, 3, 0, Math.PI * 2); ctx.fill()
  ctx.font = font(10); ctx.textAlign = 'center'
  ctx.fillText(`apex ${H.toFixed(1)} m`, ax, ay - 7)

  const [px, py] = pos(t)
  const vy = vy0 - G * t

  // Velocity vector (0.15 s of travel)
  if (t > 0 && t < T) {
    const ex = px + vx * pxPerM * 0.15, ey = py - vy * pxPerM * 0.15
    ctx.strokeStyle = '#00ff88'; ctx.fillStyle = '#00ff88'; ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(ex, ey); ctx.stroke()
    const a = Math.atan2(ey - py, ex - px)
    ctx.beginPath()
    ctx.moveTo(ex, ey)
    ctx.lineTo(ex - 7 * Math.cos(a - 0.4), ey - 7 * Math.sin(a - 0.4))
    ctx.lineTo(ex - 7 * Math.cos(a + 0.4), ey - 7 * Math.sin(a + 0.4))
    ctx.closePath(); ctx.fill()
  }

  // Projectile
  ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2)
  ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 10; ctx.fill(); ctx.shadowBlur = 0

  // Labels
  ctx.fillStyle = '#e2e8f0'; ctx.font = font(11); ctx.textAlign = 'left'
  ctx.fillText(`Range R = ${R.toFixed(1)} m`, 10, 16)
  ctx.fillText(`Max height H = ${H.toFixed(1)} m`, 150, 16)
  ctx.fillText(`Flight T = ${T.toFixed(2)} s`, 330, 16)
  if (t > 0) {
    ctx.fillStyle = '#00ff88'; ctx.font = font(10); ctx.textAlign = 'right'
    ctx.fillText(`t = ${t.toFixed(2)} s   vₓ = ${vx.toFixed(1)} m/s   v_y = ${vy.toFixed(1)} m/s`, w - 10, 32)
  }
  if (!running && t >= T) {
    ctx.fillStyle = '#ffd700'; ctx.font = font(10, 'bold'); ctx.textAlign = 'right'
    ctx.fillText('Landed', px - 10, oy - 6)
  }
}

const ProjectileSim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)
  const [angle, setAngle] = useState(45)
  const [v0, setV0] = useState(30)
  const [running, setRunning] = useState(false)
  const [tick, setTick] = useState(0) // forces a redraw after Reset
  const tRef = useRef(0) // simulated flight time (s)

  const rad = angle * Math.PI / 180
  const R = (v0 * v0 * Math.sin(2 * rad)) / G
  const H = (v0 * v0 * Math.sin(rad) * Math.sin(rad)) / (2 * G)
  const T = 2 * v0 * Math.sin(rad) / G

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, CW, CH)
    const params = { v0, rad, R, H, T, color }
    renderProjectile(ctx, tRef.current, running, params)
    if (!running) return

    let raf
    let last = performance.now()
    const frame = now => {
      const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05)
      last = now
      tRef.current = Math.min(tRef.current + dt * TIME_SCALE, T)
      renderProjectile(ctx, tRef.current, true, params)
      if (tRef.current >= T) { setRunning(false); return } // landed; stays on the ground
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [running, v0, angle, color, tick])

  const launch = () => {
    if (running) { setRunning(false); return } // pause
    if (tRef.current >= T) tRef.current = 0 // relaunch after landing
    setRunning(true)
  }
  const reset = () => { setRunning(false); tRef.current = 0; setTick(n => n + 1) }

  const label = running ? '⏸ Pause' : tRef.current > 0 && tRef.current < T ? '▶ Resume' : '▶ Launch Projectile'
  const btn = { marginTop: '0.5rem', padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', fontWeight: 700, fontSize: '0.8rem' }

  return (
    <div>
      <canvas ref={canvasRef} style={canvasStyle(CW, CH)} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div>
          <label style={{ fontSize: '0.75rem', color, display: 'block', marginBottom: '0.1rem' }}>Angle: {angle}°</label>
          <input type="range" min={5} max={85} value={angle} onChange={e => { setAngle(+e.target.value); setRunning(false); tRef.current = 0 }} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.75rem', color, display: 'block', marginBottom: '0.1rem' }}>Initial Speed: {v0} m/s</label>
          <input type="range" min={10} max={60} value={v0} onChange={e => { setV0(+e.target.value); setRunning(false); tRef.current = 0 }} style={{ width: '100%', accentColor: color }} />
        </div>
      </div>
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button onClick={launch} style={{ ...btn, flex: 1, border: 'none', background: color, color: '#050811' }}>{label}</button>
        <button onClick={reset} style={{ ...btn, border: `1px solid ${color}`, background: 'transparent', color }}>↺ Reset</button>
      </div>
    </div>
  )
}

export default ProjectileSim

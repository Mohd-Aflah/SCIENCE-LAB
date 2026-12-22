import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

const THETA0 = Math.PI / 4 // 45 degrees initial
const L_MAX = 1.5 // matches slider max
const MAX_SUBSTEP = 0.005 // s, keeps Euler-Cromer accurate
const W = 460, H = 220

const renderPendulum = (ctx, s, { L, g, color }) => {
  const w = W, h = H
  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = 'rgba(0,0,0,0.4)'
  ctx.fillRect(0, 0, w, h)

  const ox = w / 2, oy = 20
  // Scale so the longest pendulum's bob (r = 15) stays inside the canvas
  const pxPerM = Math.min(120, (h - oy - 18) / L_MAX)

  // Ceiling + vertical reference
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2
  ctx.beginPath(); ctx.moveTo(ox - 40, oy); ctx.lineTo(ox + 40, oy); ctx.stroke()
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1
  ctx.setLineDash([3, 4])
  ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox, oy + L * pxPerM + 18); ctx.stroke()
  ctx.setLineDash([])

  // Pivot
  ctx.beginPath()
  ctx.arc(ox, oy, 4, 0, Math.PI * 2)
  ctx.fillStyle = '#fff'
  ctx.fill()

  const bobX = ox + L * pxPerM * Math.sin(s.angle)
  const bobY = oy + L * pxPerM * Math.cos(s.angle)

  // String
  ctx.beginPath()
  ctx.moveTo(ox, oy)
  ctx.lineTo(bobX, bobY)
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'
  ctx.lineWidth = 2
  ctx.stroke()

  // Bob
  ctx.beginPath()
  ctx.arc(bobX, bobY, 15, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.shadowColor = color
  ctx.shadowBlur = 10
  ctx.fill()
  ctx.shadowBlur = 0

  // Angle arc + readout
  ctx.strokeStyle = 'rgba(255,215,0,0.6)'; ctx.lineWidth = 1
  ctx.beginPath()
  ctx.arc(ox, oy, 28, Math.PI / 2, Math.PI / 2 - s.angle, s.angle > 0)
  ctx.stroke()
  ctx.fillStyle = '#ffd700'; ctx.font = font(10); ctx.textAlign = 'left'
  ctx.fillText(`θ = ${(s.angle * 180 / Math.PI).toFixed(0)}°`, ox + 46, oy + 14)

  // Scale bar (0.5 m)
  const sbX = w - 20 - 0.5 * pxPerM, sbY = h - 14
  ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(sbX, sbY - 4); ctx.lineTo(sbX, sbY); ctx.lineTo(w - 20, sbY); ctx.lineTo(w - 20, sbY - 4)
  ctx.stroke()
  ctx.fillStyle = '#94a3b8'; ctx.font = font(10); ctx.textAlign = 'center'
  ctx.fillText('0.5 m', (sbX + w - 20) / 2, sbY - 6)

  // Energy bars (m = 1 kg)
  const m = 1
  const PE = m * g * L * (1 - Math.cos(s.angle))
  const KE = 0.5 * m * (L * s.omega) ** 2
  const totalE = m * g * L * (1 - Math.cos(THETA0))
  const frac = e => (totalE > 0 ? Math.min(Math.max(e / totalE, 0), 1) : 0)

  const chartX = 14, chartY = h - 30, barW = 18, maxBarH = 70, step = 26
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1
  ctx.beginPath(); ctx.moveTo(chartX - 2, chartY + 0.5); ctx.lineTo(chartX + 2 * step + barW + 2, chartY + 0.5); ctx.stroke()
  const bars = [['PE', PE, '#ff6b6b'], ['KE', KE, '#00ff88'], ['E', PE + KE, '#e2e8f0']]
  bars.forEach(([name, e, c], i) => {
    const x = chartX + i * step
    ctx.fillStyle = c
    ctx.fillRect(x, chartY, barW, -frac(e) * maxBarH)
    ctx.font = font(10, 'bold'); ctx.textAlign = 'center'
    ctx.fillText(name, x + barW / 2, chartY + 12)
    ctx.font = font(9)
    ctx.fillText(`${e.toFixed(2)} J`, x + barW / 2, chartY + 23)
  })
  ctx.fillStyle = '#94a3b8'; ctx.font = font(9); ctx.textAlign = 'left'
  ctx.fillText('Energy (m = 1 kg)', chartX, chartY - maxBarH - 5)

  // Small-angle period
  ctx.fillStyle = '#e2e8f0'
  ctx.font = font(11)
  ctx.textAlign = 'right'
  ctx.fillText(`Period (T) ≈ ${(2 * Math.PI * Math.sqrt(L / g)).toFixed(2)} s`, w - 10, 20)
}

const PendulumSim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)

  const [L, setL] = useState(1.0)
  const [g, setG] = useState(9.81)
  const [running, setRunning] = useState(false)

  const simRef = useRef({ angle: THETA0, omega: 0 })
  const [resetCount, setResetCount] = useState(0)
  const reset = () => { simRef.current = { angle: THETA0, omega: 0 }; setRunning(false); setResetCount(c => c + 1) }

  // Reset when the physical parameters change (not when pausing/starting)
  useEffect(() => {
    simRef.current = { angle: THETA0, omega: 0 }
  }, [L, g])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)
    const params = { L, g, color }
    renderPendulum(ctx, simRef.current, params)
    if (!running) return

    let raf
    let last = performance.now()
    const frame = now => {
      const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05)
      last = now
      const s = simRef.current
      const n = Math.max(1, Math.ceil(dt / MAX_SUBSTEP))
      const h = dt / n
      for (let i = 0; i < n; i++) {
        // Euler-Cromer
        s.omega += -(g / L) * Math.sin(s.angle) * h
        s.angle += s.omega * h
      }
      renderPendulum(ctx, s, params)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [running, L, g, color, resetCount])

  return (
    <div>
      <canvas ref={canvasRef} style={canvasStyle(W, H)} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div>
          <label style={{ fontSize: '0.75rem', color, display: 'block', marginBottom: '0.1rem' }}>Length (L): {L.toFixed(2)} m</label>
          <input type="range" min={0.2} max={1.5} step={0.1} value={L} onChange={e => { setL(+e.target.value); setRunning(false) }} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.75rem', color, display: 'block', marginBottom: '0.1rem' }}>Gravity (g): {g.toFixed(1)} m/s²</label>
          <input type="range" min={1.6} max={25} step={0.1} value={g} onChange={e => { setG(+e.target.value); setRunning(false) }} style={{ width: '100%', accentColor: color }} />
        </div>
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
        <button onClick={() => setRunning(r => !r)}
          style={{ flex: 1, padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#050811', fontWeight: 700, fontSize: '0.8rem' }}>
          {running ? '⏸ Pause' : '▶ Start Oscillation'}
        </button>
        <button onClick={reset}
          style={{ padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: `1px solid ${color}`, background: 'transparent', color, fontWeight: 700, fontSize: '0.8rem' }}>
          ↺ Reset
        </button>
      </div>
    </div>
  )
}

export default PendulumSim

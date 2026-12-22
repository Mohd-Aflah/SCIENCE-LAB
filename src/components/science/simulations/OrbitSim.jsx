import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

const SQUASH = 0.6 // vertical squash of the orbit (perspective)
const TRAIL_LEN = 120
const TRAIL_INTERVAL = 1 / 60 // s between trail samples (frame-rate independent)
const N_STARS = 40
const W = 460, H = 240
const PX_PER_AU = 120 // drawing scale: slider value (px) / 120 = orbital radius in AU
const V_EARTH = 29.78 // km/s, circular speed at 1 AU around 1 M☉

// Physical values in solar-system units (circular orbit): a in AU, M in M☉, T in years.
// Kepler III: T² = a³ / M  →  T²/a³ = 1/M is the same for every orbit around one star.
const physical = (orbitRadius, M) => {
  const a = orbitRadius / PX_PER_AU
  return { a, T: Math.sqrt(a ** 3 / M), v: V_EARTH * Math.sqrt(M / a) }
}

const arrow = (ctx, x0, y0, x1, y1, col) => {
  const ang = Math.atan2(y1 - y0, x1 - x0)
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 2
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x1 - 6 * Math.cos(ang - 0.45), y1 - 6 * Math.sin(ang - 0.45))
  ctx.lineTo(x1 - 6 * Math.cos(ang + 0.45), y1 - 6 * Math.sin(ang + 0.45))
  ctx.closePath(); ctx.fill()
}

// Animation rate: ω ∝ sqrt(M / r³) (Kepler), scaled for a comfortable on-screen speed.
const orbitValues = (orbitRadius, planetMass) => {
  const omegaUnit = Math.sqrt(planetMass / (orbitRadius / 40) ** 3) * 0.02
  const omega = omegaUnit * 60 // rad per real second
  return { omegaUnit, omega, period: (2 * Math.PI) / omega, vUnit: omegaUnit * orbitRadius }
}

const renderOrbit = (ctx, s, { orbitRadius, planetMass, color }) => {
  const w = W, h = H
  const cx = w / 2, cy = h / 2
  const { period, vUnit } = orbitValues(orbitRadius, planetMass)
  const { a, T, v } = physical(orbitRadius, planetMass)

  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = 'rgba(0,0,0,0.4)'
  ctx.fillRect(0, 0, w, h)

  // Stars background
  ctx.fillStyle = '#ffffff'
  for (let i = 0; i < N_STARS; i++) ctx.fillRect((i * 137.5) % w, (i * 89.3) % h, 1, 1)

  // Orbit path
  ctx.beginPath()
  ctx.ellipse(cx, cy, orbitRadius, orbitRadius * SQUASH, 0, 0, Math.PI * 2)
  ctx.strokeStyle = color + '30'
  ctx.lineWidth = 1
  ctx.setLineDash([4, 4])
  ctx.stroke()
  ctx.setLineDash([])

  // Trail (fading)
  const trail = s.trail
  ctx.fillStyle = color
  trail.forEach((p, i) => {
    ctx.globalAlpha = (i / trail.length) * (200 / 255)
    ctx.beginPath()
    ctx.arc(p.x, p.y, 2, 0, Math.PI * 2)
    ctx.fill()
  })
  ctx.globalAlpha = 1

  // Star (center)
  const pR = 12 + planetMass * 2
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, pR)
  grad.addColorStop(0, '#ffd93d')
  grad.addColorStop(0.7, '#ff8c42')
  grad.addColorStop(1, '#ff6b6b')
  ctx.beginPath()
  ctx.arc(cx, cy, pR, 0, Math.PI * 2)
  ctx.fillStyle = grad
  ctx.shadowColor = '#ffd93d'
  ctx.shadowBlur = 20
  ctx.fill()
  ctx.shadowBlur = 0

  // Satellite
  const satX = cx + orbitRadius * Math.cos(s.angle)
  const satY = cy + orbitRadius * SQUASH * Math.sin(s.angle)
  ctx.beginPath()
  ctx.arc(satX, satY, 6, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.shadowColor = color
  ctx.shadowBlur = 8
  ctx.fill()
  ctx.shadowBlur = 0

  // Velocity arrow (tangential, length ∝ orbital speed v = ωr)
  const vLen = vUnit * 25
  const vAngle = s.angle + Math.PI / 2
  arrow(ctx, satX, satY, satX + vLen * Math.cos(vAngle), satY + vLen * SQUASH * Math.sin(vAngle), '#00ff88')

  // Gravity arrow (toward center)
  const gAngle = Math.atan2(cy - satY, cx - satX)
  arrow(ctx, satX, satY, satX + 25 * Math.cos(gAngle), satY + 25 * Math.sin(gAngle), '#ff6b6b')

  // Info panel (backed so the orbit line never makes it unreadable)
  const lines = [
    [`a = ${a.toFixed(2)} AU    M = ${planetMass.toFixed(1)} M☉`, '#e2e8f0'],
    [`v = √(GM/a) = ${v.toFixed(1)} km/s`, '#00ff88'],
    [`T = √(a³/M) = ${T.toFixed(2)} yr`, '#e2e8f0'],
    [`T²/a³ = ${(T * T / a ** 3).toFixed(3)} yr²/AU³ = 1/M`, '#ffd93d'],
  ]
  ctx.fillStyle = 'rgba(5,8,17,0.65)'
  ctx.fillRect(4, 4, 222, 70)
  ctx.font = font(11)
  ctx.textAlign = 'left'
  lines.forEach(([t, c], i) => { ctx.fillStyle = c; ctx.fillText(t, 10, 20 + i * 16) })
  ctx.fillStyle = '#94a3b8'; ctx.font = font(10)
  ctx.fillText(`Kepler III: T² ∝ a³ (same star)  ·  animation: 1 orbit = ${period.toFixed(1)} s`, 10, h - 10)

  // Legend
  ctx.fillStyle = '#00ff88'
  ctx.fillRect(w - 110, 12, 8, 8)
  ctx.fillStyle = '#e2e8f0'
  ctx.font = font(10)
  ctx.fillText('Velocity v', w - 98, 20)
  ctx.fillStyle = '#ff6b6b'
  ctx.fillRect(w - 110, 26, 8, 8)
  ctx.fillStyle = '#e2e8f0'
  ctx.fillText('Gravity (to star)', w - 98, 34)
}

const OrbitSim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)

  const [orbitRadius, setOrbitRadius] = useState(120)
  const [planetMass, setPlanetMass] = useState(5)
  const [running, setRunning] = useState(true)

  const simRef = useRef({ angle: 0, trail: [], trailAcc: 0 })

  // New orbit: restart from angle 0 with an empty trail (keeps running/paused state)
  useEffect(() => {
    simRef.current = { angle: 0, trail: [], trailAcc: 0 }
  }, [orbitRadius, planetMass])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)
    const params = { orbitRadius, planetMass, color }
    renderOrbit(ctx, simRef.current, params)
    if (!running) return

    const { omega } = orbitValues(orbitRadius, planetMass)
    const cx = W / 2, cy = H / 2
    let raf
    let last = performance.now()
    const frame = now => {
      const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05)
      last = now
      const s = simRef.current
      s.angle = (s.angle + omega * dt) % (Math.PI * 2)
      s.trailAcc += dt
      if (s.trailAcc >= TRAIL_INTERVAL) {
        s.trailAcc %= TRAIL_INTERVAL
        s.trail.push({ x: cx + orbitRadius * Math.cos(s.angle), y: cy + orbitRadius * SQUASH * Math.sin(s.angle) })
        if (s.trail.length > TRAIL_LEN) s.trail.shift()
      }
      renderOrbit(ctx, s, params)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [running, orbitRadius, planetMass, color])

  return (
    <div>
      <canvas ref={canvasRef} style={canvasStyle(W, H)} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>Orbit radius a: {(orbitRadius / PX_PER_AU).toFixed(2)} AU</label>
          <input type="range" min={60} max={180} step={5} value={orbitRadius} onChange={e => setOrbitRadius(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>Central mass M: {planetMass.toFixed(1)} M☉</label>
          <input type="range" min={1} max={10} step={0.5} value={planetMass} onChange={e => setPlanetMass(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
      </div>
      <button onClick={() => setRunning(r => !r)}
        style={{ marginTop: '0.5rem', padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#050811', fontWeight: 700, fontSize: '0.8rem', width: '100%' }}>
        {running ? '⏸ Pause' : '▶ Resume Orbit'}
      </button>
    </div>
  )
}

export default OrbitSim

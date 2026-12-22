import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

const PLANET_R = 20 // Planet radius in px
const GM = 1000 // Gravitational parameter (scaled units)
const TIME_SCALE = 30 // sim time units per real second
const SUBSTEP = 0.05 // sim time units per integration step
const MAX_PATH = 200
const PATH_INTERVAL = 0.5 // sim time units between path samples (frame-rate independent)
const ESCAPE_DIST = 1500 // stop once the satellite is clearly gone
const W = 460, H = 220

// Display scale: the planet is Earth-sized. Distances: 1 px = R⊕ / PLANET_R.
// Speeds: chosen so the surface circular speed √(GM/R) maps to Earth's 7.91 km/s.
const R_EARTH_KM = 6371
const KM_PER_PX = R_EARTH_KM / PLANET_R
const KMS_PER_UNIT = 7.91 / Math.sqrt(GM / PLANET_R)
const toKms = v => v * KMS_PER_UNIT

const arrow = (ctx, x0, y0, x1, y1, col, lw = 1.5) => {
  const a = Math.atan2(y1 - y0, x1 - x0)
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x1 - 6 * Math.cos(a - 0.45), y1 - 6 * Math.sin(a - 0.45))
  ctx.lineTo(x1 - 6 * Math.cos(a + 0.45), y1 - 6 * Math.sin(a + 0.45))
  ctx.closePath(); ctx.fill()
}

const initialState = (alt, v0) => ({
  pos: { x: 0, y: -(PLANET_R * alt) },
  vel: { x: v0, y: 0 },
  path: [],
  pathAcc: 0,
})

const renderGravity = (ctx, s, running, color) => {
  const w = W, h = H
  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = 'rgba(0,0,0,0.4)'
  ctx.fillRect(0, 0, w, h)

  const cx = w / 2 + 40, cy = h / 2 + 4
  const r = Math.hypot(s.pos.x, s.pos.y)
  const v = Math.hypot(s.vel.x, s.vel.y)
  const vCirc = Math.sqrt(GM / Math.max(r, PLANET_R))
  const vEsc = Math.SQRT2 * vCirc

  // Planet
  ctx.beginPath()
  ctx.arc(cx, cy, PLANET_R, 0, Math.PI * 2)
  ctx.fillStyle = '#4ade80'
  ctx.fill()
  ctx.strokeStyle = '#22c55e'
  ctx.lineWidth = 2
  ctx.stroke()

  // Path
  const path = s.path
  if (path.length > 0) {
    ctx.beginPath()
    ctx.moveTo(cx + path[0].x, cy + path[0].y)
    for (let i = 1; i < path.length; i++) ctx.lineTo(cx + path[i].x, cy + path[i].y)
    ctx.lineTo(cx + s.pos.x, cy + s.pos.y)
    ctx.strokeStyle = color + '66'
    ctx.lineWidth = 1.5
    ctx.stroke()
  }

  // Satellite
  const satX = cx + s.pos.x
  const satY = cy + s.pos.y
  ctx.beginPath()
  ctx.arc(satX, satY, 4, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.shadowColor = color
  ctx.shadowBlur = 8
  ctx.fill()
  ctx.shadowBlur = 0

  // Velocity vector (length ∝ speed)
  if (v > 0) {
    const k = 6
    arrow(ctx, satX, satY, satX + s.vel.x * k, satY + s.vel.y * k, '#00ff88')
    ctx.fillStyle = '#00ff88'; ctx.font = font(10); ctx.textAlign = 'left'
    ctx.fillText('v', satX + s.vel.x * k + 4, satY + s.vel.y * k - 4)
  }

  const E = 0.5 * v * v - GM / Math.max(r, PLANET_R) // specific orbital energy
  const hAng = s.pos.x * s.vel.y - s.pos.y * s.vel.x // specific angular momentum
  const ecc = Math.sqrt(Math.max(0, 1 + (2 * E * hAng * hAng) / (GM * GM)))
  const lines = [
    ['Altitude', `${(Math.max(0, r - PLANET_R) * KM_PER_PX).toFixed(0)} km`, '#e2e8f0'],
    ['Speed v', `${toKms(v).toFixed(2)} km/s`, '#00ff88'],
    ['Circular v_c = √(GM/r)', `${toKms(vCirc).toFixed(2)} km/s`, '#94a3b8'],
    ['Escape v_esc = √2·v_c', `${toKms(vEsc).toFixed(2)} km/s`, '#ffd700'],
  ]
  ctx.fillStyle = 'rgba(5,8,17,0.6)'
  ctx.fillRect(4, 4, 204, 80)
  ctx.textAlign = 'left'
  lines.forEach(([k, val, c], i) => {
    ctx.fillStyle = c; ctx.font = font(10)
    ctx.fillText(k, 10, 18 + i * 15)
    ctx.font = font(10, 'bold')
    ctx.fillText(val, 140, 18 + i * 15)
  })
  ctx.font = font(10, 'bold')
  ctx.fillStyle = E < 0 ? '#4ade80' : '#ff6b6b'
  ctx.fillText(E < 0 ? (ecc < 0.02 ? 'Bound: ~circular orbit (E < 0)' : `Bound: ellipse, e = ${ecc.toFixed(2)} (E < 0)`) : 'Unbound: escapes (E ≥ 0)', 10, 18 + 4 * 15 + 2)
  ctx.fillStyle = '#64748b'; ctx.font = font(9)
  ctx.fillText(`Earth-scaled: R⊕ = ${R_EARTH_KM} km`, 10, h - 10)
  ctx.fillText('v > v_esc ⇒ escape', 10, h - 23)
}

// Advances the state; returns false when the satellite crashed or escaped.
const stepGravity = (s, dt) => {
  const simT = dt * TIME_SCALE
  const n = Math.max(1, Math.ceil(simT / SUBSTEP))
  const h = simT / n
  const { pos, vel } = s
  for (let i = 0; i < n; i++) {
    const r2 = pos.x * pos.x + pos.y * pos.y
    const r = Math.sqrt(r2)
    if (r <= PLANET_R) {
      // Crashed: place on the surface
      const k = PLANET_R / Math.max(r, 1e-6)
      pos.x *= k; pos.y *= k
      s.path.push({ x: pos.x, y: pos.y })
      return false
    }
    const a = -GM / r2
    // Semi-implicit (symplectic) Euler
    vel.x += a * (pos.x / r) * h
    vel.y += a * (pos.y / r) * h
    pos.x += vel.x * h
    pos.y += vel.y * h
    s.pathAcc += h
    if (s.pathAcc >= PATH_INTERVAL) {
      s.pathAcc -= PATH_INTERVAL
      s.path.push({ x: pos.x, y: pos.y })
    }
  }
  if (s.path.length > MAX_PATH) s.path.splice(0, s.path.length - MAX_PATH)
  return Math.hypot(pos.x, pos.y) < ESCAPE_DIST
}

const GravitySim = ({ color = '#ff8c42' }) => {
  const canvasRef = useRef(null)

  const [running, setRunning] = useState(false)
  const [v0, setV0] = useState(4.5)
  const [alt, setAlt] = useState(1.5) // Multiple of planet radius
  const [resetCount, setResetCount] = useState(0)

  const simRef = useRef(initialState(alt, v0))

  // Re-initialise when the launch parameters change or Reset is pressed
  useEffect(() => {
    simRef.current = initialState(alt, v0)
    setRunning(false)
  }, [alt, v0, resetCount])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)
    renderGravity(ctx, simRef.current, running, color)
    if (!running) return

    let raf
    let last = performance.now()
    const frame = now => {
      const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05)
      last = now
      const alive = stepGravity(simRef.current, dt)
      renderGravity(ctx, simRef.current, alive, color)
      if (!alive) { setRunning(false); return }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [running, color, alt, v0, resetCount])

  return (
    <div>
      <canvas ref={canvasRef} style={canvasStyle(W, H)} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div>
          <label style={{ fontSize: '0.75rem', color, display: 'block', marginBottom: '0.1rem' }}>Start radius: {alt.toFixed(1)} R⊕ ({((alt - 1) * R_EARTH_KM).toFixed(0)} km alt.)</label>
          <input type="range" min={1.1} max={4.0} step={0.1} value={alt} onChange={e => setAlt(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.75rem', color, display: 'block', marginBottom: '0.1rem' }}>Launch speed v₀: {toKms(v0).toFixed(2)} km/s</label>
          <input type="range" min={1.0} max={8.0} step={0.1} value={v0} onChange={e => setV0(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
        <button onClick={() => setRunning(r => !r)}
          style={{ flex: 1, padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#050811', fontWeight: 700, fontSize: '0.8rem' }}>
          {running ? '⏸ Pause' : '▶ Launch Satellite'}
        </button>
        <button onClick={() => setResetCount(c => c + 1)}
          style={{ padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: `1px solid ${color}40`, background: 'rgba(255,255,255,0.05)', color, fontWeight: 700, fontSize: '0.8rem' }}>
          Reset
        </button>
      </div>
    </div>
  )
}

export default GravitySim

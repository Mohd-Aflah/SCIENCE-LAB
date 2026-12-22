import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

const N_PARTICLES = 80
const TIME_SCALE = 30 // sim time units per real second
const SUBSTEP = 0.5 // sim time units per integration step
const RESPAWN_DIST = 400 // particles flung this far out are recycled
const W = 460, H = 260
const RS_KM_PER_MSUN = 2.953 // Schwarzschild radius of 1 M☉ (km)
const T_HAWKING_MSUN = 6.17e-8 // Hawking temperature of 1 M☉ (K)

// Format x as "a.b×10ⁿ" with superscript exponent
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }
const sci = x => {
  const e = Math.floor(Math.log10(x))
  return `${(x / 10 ** e).toFixed(1)}×10${String(e).split('').map(c => SUP[c]).join('')}`
}

const spawn = (p = {}) => {
  const angle = Math.random() * Math.PI * 2
  const d = 80 + Math.random() * 120
  const speed = 1 + Math.random()
  p.x = d * Math.cos(angle)
  p.y = d * Math.sin(angle)
  p.vx = -Math.sin(angle) * speed
  p.vy = Math.cos(angle) * speed
  return p
}

const makeParticles = () => {
  const ps = []
  for (let i = 0; i < N_PARTICLES; i++) {
    ps.push(spawn({ alpha: 0.5 + Math.random() * 0.5, size: 1 + Math.random() * 2 }))
  }
  return ps
}

const schwarzschildPx = bhMass => 8 + bhMass * 3 // visual radius ∝ M

const stepParticles = (particles, bhMass, dt) => {
  const rs = schwarzschildPx(bhMass)
  const simT = dt * TIME_SCALE
  const n = Math.max(1, Math.ceil(simT / SUBSTEP))
  const h = simT / n
  for (const p of particles) {
    for (let i = 0; i < n; i++) {
      const dist = Math.hypot(p.x, p.y)
      if (dist < rs || dist > RESPAWN_DIST) { spawn(p); break }
      const a = (bhMass * 50) / (dist * dist) // inverse-square pull
      p.vx -= (p.x / dist) * a * h
      p.vy -= (p.y / dist) * a * h
      p.x += p.vx * h
      p.y += p.vy * h
    }
  }
}

const renderBlackhole = (ctx, particles, bhMass) => {
  const w = W, h = H

  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, w, h)

  const cx = w / 2, cy = h / 2
  const rs = schwarzschildPx(bhMass)

  // Accretion disk glow
  ctx.lineWidth = 2
  for (let r = rs + 40; r > rs + 5; r -= 2) {
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.strokeStyle = `rgba(255, 140, 66, ${((r - rs) / 40) * 0.15})`
    ctx.stroke()
  }

  // Gravitational lensing rings
  ctx.lineWidth = 1
  for (let r = rs + 2; r < rs + 8; r += 2) {
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.strokeStyle = `rgba(255, 200, 100, ${0.3 - (r - rs) * 0.04})`
    ctx.stroke()
  }

  // Particles (accretion disk), hotter/whiter when faster
  ctx.shadowBlur = 4
  for (const p of particles) {
    const speed = Math.hypot(p.vx, p.vy)
    const hue = Math.max(0, Math.min(60, 60 - speed * 5))
    const brightness = Math.min(1, speed * 0.3)
    ctx.beginPath()
    ctx.arc(cx + p.x, cy + p.y, p.size, 0, Math.PI * 2)
    ctx.fillStyle = `hsla(${hue}, 100%, ${50 + brightness * 30}%, ${p.alpha})`
    ctx.shadowColor = `hsl(${hue}, 100%, 70%)`
    ctx.fill()
  }
  ctx.shadowBlur = 0

  // Event horizon
  ctx.beginPath()
  ctx.arc(cx, cy, rs, 0, Math.PI * 2)
  ctx.fillStyle = '#000'
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.1)'
  ctx.lineWidth = 1
  ctx.stroke()

  // Photon sphere (r = 1.5 rs)
  ctx.beginPath()
  ctx.arc(cx, cy, rs * 1.5, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'
  ctx.setLineDash([3, 3])
  ctx.stroke()
  ctx.setLineDash([])

  // Info
  const rsKm = RS_KM_PER_MSUN * bhMass
  ctx.fillStyle = '#e2e8f0'
  ctx.font = font(11)
  ctx.textAlign = 'left'
  ctx.fillText(`M = ${bhMass} M☉`, 10, 20)
  ctx.fillText(`r_s = 2GM/c² = ${rsKm.toFixed(1)} km`, 10, 36)
  ctx.fillText(`Photon sphere: 1.5 r_s = ${(1.5 * rsKm).toFixed(1)} km`, 10, 52)
  ctx.fillText(`T_Hawking ∝ 1/M = ${sci(T_HAWKING_MSUN / bhMass)} K`, 10, 68)
  ctx.fillStyle = '#94a3b8'; ctx.font = font(10)
  ctx.fillText('Disk particles: Newtonian 1/r² pull, not to scale', 10, h - 10)

  // Labels: horizon below the hole, photon sphere above, so they never overlap
  ctx.textAlign = 'center'
  ctx.fillStyle = 'rgba(255,255,255,0.6)'
  ctx.font = font(10)
  ctx.fillText('Event horizon', cx, cy + rs + 13)
  ctx.fillText('Photon sphere', cx, cy - rs * 1.5 - 6)
}

const BlackholeSim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)

  const [bhMass, setBhMass] = useState(5)
  const [running, setRunning] = useState(true)
  const [resetCount, setResetCount] = useState(0)

  const particlesRef = useRef(null)
  if (particlesRef.current === null) particlesRef.current = makeParticles()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)
    renderBlackhole(ctx, particlesRef.current, bhMass)
    if (!running) return

    let raf
    let last = performance.now()
    const frame = now => {
      const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05)
      last = now
      stepParticles(particlesRef.current, bhMass, dt)
      renderBlackhole(ctx, particlesRef.current, bhMass)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [running, bhMass, resetCount])

  return (
    <div>
      <canvas ref={canvasRef} style={canvasStyle(W, H)} />
      <div style={{ marginTop: '0.5rem' }}>
        <label style={{ fontSize: '0.72rem', color, display: 'block' }}>Black Hole Mass: {bhMass} M☉</label>
        <input type="range" min={1} max={10} step={0.5} value={bhMass} onChange={e => setBhMass(+e.target.value)} style={{ width: '100%', accentColor: color }} />
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
        <button onClick={() => setRunning(r => !r)}
          style={{ flex: 1, padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#050811', fontWeight: 700, fontSize: '0.8rem' }}>
          {running ? '⏸ Pause' : '▶ Resume'}
        </button>
        <button onClick={() => { particlesRef.current = makeParticles(); setResetCount(c => c + 1) }}
          style={{ padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: `1px solid ${color}`, background: 'transparent', color, fontWeight: 700, fontSize: '0.8rem' }}>
          ↺ Reset
        </button>
      </div>
    </div>
  )
}

export default BlackholeSim

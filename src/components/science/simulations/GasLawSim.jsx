import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

const N_PARTICLES = 80
const W = 460, H = 220
const BASE_SPEED = 120 // px/s at 300 K
const R_GAS = 0.082057 // L·atm/(mol·K)
const N_MOL = 4 // amount of gas shown (≈1 atm at 300 K, 100 L)
const P_SMOOTH_TAU = 0.3 // s, display smoothing for the pressure readout

const makeParticles = (w, h) => {
  const ps = []
  for (let i = 0; i < N_PARTICLES; i++) {
    const a = Math.random() * Math.PI * 2
    ps.push({
      x: 20 + Math.random() * (w - 40),
      y: 20 + Math.random() * (h - 40),
      dx: Math.cos(a), // unit direction; speed comes from T
      dy: Math.sin(a),
      r: 3,
    })
  }
  return ps
}

const GasLawSim = ({ color = '#ff6b6b' }) => {
  const canvasRef = useRef(null)

  const [T, setT] = useState(300) // Temperature (K)
  const [V, setV] = useState(100) // Volume (L)

  const paramsRef = useRef({ T, V, color })
  paramsRef.current = { T, V, color }

  // Single animation loop for the lifetime of the component; reads params from a ref
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)
    const w = W, h = H
    const particles = makeParticles(w, h)
    let pDisplay = (N_MOL * R_GAS * paramsRef.current.T) / paramsRef.current.V

    let raf
    let last = performance.now()
    const frame = now => {
      const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05)
      last = now
      const { T, V, color } = paramsRef.current

      ctx.clearRect(0, 0, w, h)

      // Container sizing based on volume
      const maxContainerW = w - 40
      const containerW = (V / 100) * maxContainerW
      const cx = 20, cy = 26
      const ch = h - 52
      const right = cx + containerW, bottom = cy + ch

      ctx.fillStyle = 'rgba(255,255,255,0.02)'
      ctx.fillRect(cx, cy, containerW, ch)
      ctx.strokeStyle = color
      ctx.lineWidth = 2
      ctx.strokeRect(cx, cy, containerW, ch)

      // Kinetic theory: v_rms ∝ sqrt(T)
      const step = BASE_SPEED * Math.sqrt(T / 300) * dt

      ctx.fillStyle = color
      ctx.beginPath()
      for (const p of particles) {
        p.x += p.dx * step
        p.y += p.dy * step

        // Wall collisions: force the velocity to point back inside so particles
        // left outside by a moving piston don't jitter against the wall
        if (p.x - p.r < cx) { p.x = cx + p.r; p.dx = Math.abs(p.dx) }
        if (p.x + p.r > right) { p.x = right - p.r; p.dx = -Math.abs(p.dx) }
        if (p.y - p.r < cy) { p.y = cy + p.r; p.dy = Math.abs(p.dy) }
        if (p.y + p.r > bottom) { p.y = bottom - p.r; p.dy = -Math.abs(p.dy) }

        ctx.moveTo(p.x + p.r, p.y)
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
      }
      ctx.fill()

      // Ideal gas law: P = nRT/V (smoothed for display, frame-rate independent)
      const pTarget = (N_MOL * R_GAS * T) / V
      pDisplay += (pTarget - pDisplay) * (1 - Math.exp(-dt / P_SMOOTH_TAU))

      ctx.fillStyle = '#e2e8f0'
      ctx.font = font(11, 'bold')
      ctx.textAlign = 'left'
      ctx.fillText(`P = nRT/V = ${pDisplay.toFixed(2)} atm`, cx, 17)
      ctx.font = font(10)
      ctx.fillStyle = '#94a3b8'
      ctx.textAlign = 'right'
      ctx.fillText(`n = ${N_MOL} mol   T = ${T} K   V = ${V} L`, w - 20, 17)

      // Volume ruler under the container (full width = 100 L)
      ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1
      ctx.font = font(9); ctx.textAlign = 'center'; ctx.fillStyle = '#94a3b8'
      ctx.beginPath(); ctx.moveTo(cx, bottom + 8); ctx.lineTo(cx + maxContainerW, bottom + 8); ctx.stroke()
      for (let L = 0; L <= 100; L += 20) {
        const x = cx + (L / 100) * maxContainerW
        ctx.beginPath(); ctx.moveTo(x, bottom + 5); ctx.lineTo(x, bottom + 11); ctx.stroke()
        ctx.fillText(`${L} L`, x, bottom + 21)
      }

      // Relative molecular speed: v_rms ∝ √T
      ctx.textAlign = 'left'; ctx.fillStyle = color
      ctx.fillText(`v_rms ×${Math.sqrt(T / 300).toFixed(2)} vs 300 K`, cx + 6, cy + 14)

      // Piston
      ctx.fillStyle = 'rgba(255,255,255,0.2)'
      ctx.fillRect(right, cy - 3, 10, ch + 6)

      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <div>
      <canvas ref={canvasRef} style={canvasStyle(W, H)} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div>
          <label style={{ fontSize: '0.75rem', color, display: 'block', marginBottom: '0.1rem' }}>Temperature (T): {T} K</label>
          <input type="range" min={100} max={1000} step={10} value={T} onChange={e => setT(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.75rem', color, display: 'block', marginBottom: '0.1rem' }}>Volume (V): {V} L</label>
          <input type="range" min={30} max={100} step={1} value={V} onChange={e => setV(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
      </div>
      <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.5rem', textAlign: 'center' }}>
        P ∝ T/V (Ideal Gas Law). Increase T to speed up particles. Decrease V to increase collision frequency.
      </div>
    </div>
  )
}

export default GasLawSim

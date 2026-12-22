import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

const W = 460
const H = 260

const MAX_DT = 0.05
const TIME_RATE = 0.18        // model time units per real second
const H_TO_RATE = 2e-3        // converts H₀ (km/s/Mpc) into the model's expansion rate
const MAX_SCALE = 2.5           // restart the expansion once galaxies leave the view
const MPC_PER_PX = 2            // proper distance represented by one pixel (Mpc)
const C_KMS = 299792.458

const makeGalaxies = () => {
  const gs = []
  for (let i = 0; i < 30; i++) {
    const angle = Math.random() * Math.PI * 2
    const dist = 30 + Math.random() * 150
    gs.push({
      x: dist * Math.cos(angle),
      y: dist * Math.sin(angle),
      size: 2 + Math.random() * 4,
      brightness: 0.5 + Math.random() * 0.5,
    })
  }
  return gs
}

const UniverseSim = ({ color = '#ff8c42' }) => {
  const canvasRef = useRef(null)

  const [H0, setH0] = useState(67.4)
  const [running, setRunning] = useState(true)

  const tRef = useRef(0)       // elapsed model time (drives background twinkle)
  const scaleRef = useRef(1)   // cosmic scale factor a(t)
  const galaxiesRef = useRef(null)
  if (galaxiesRef.current === null) galaxiesRef.current = makeGalaxies()

  const step = (dt) => {
    const dT = dt * TIME_RATE
    tRef.current += dT
    // Hubble expansion: da/dt = H·a
    scaleRef.current *= Math.exp(H0 * H_TO_RATE * dT)
    if (scaleRef.current > MAX_SCALE) scaleRef.current = 1
  }

  const render = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)
    const w = W, h = H

    ctx.fillStyle = '#020510'
    ctx.fillRect(0, 0, w, h)

    const cx = w / 2, cy = h / 2
    const t = tRef.current
    const scaleFactor = scaleRef.current

    // Background stars
    for (let i = 0; i < 60; i++) {
      const sx = (i * 173.5 + t * i * 0.1) % w
      const sy = (i * 97.3) % h
      ctx.fillStyle = `rgba(255,255,255,${0.2 + Math.sin(t + i) * 0.15})`
      ctx.fillRect(sx, sy, 1, 1)
    }

    // Observer (center)
    ctx.beginPath()
    ctx.arc(cx, cy, 4, 0, Math.PI * 2)
    ctx.fillStyle = '#ffd93d'
    ctx.shadowColor = '#ffd93d'
    ctx.shadowBlur = 8
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.font = font(10)
    ctx.textAlign = 'center'
    ctx.fillText('Observer', cx, cy + 17)

    // Galaxies
    ctx.lineWidth = 1
    galaxiesRef.current.forEach((g) => {
      const gx = cx + g.x * scaleFactor
      const gy = cy + g.y * scaleFactor
      if (gx < -20 || gx > w + 20 || gy < -20 || gy > h + 20) return
      const dist = Math.hypot(g.x, g.y) * scaleFactor

      // Recession velocity v = H₀·d, with d the proper distance in Mpc (low-z Hubble law)
      const v = H0 * dist * MPC_PER_PX

      // Redshift colour: z ≈ v/c (valid for v ≪ c); full red at z ≈ 0.12
      const redshift = Math.min(1, (v / C_KMS) / 0.12)
      const r = Math.round(150 + redshift * 105)
      const gc = Math.round(150 - redshift * 100)
      const b = Math.round(255 - redshift * 200)

      ctx.beginPath()
      ctx.arc(gx, gy, g.size * (1 - redshift * 0.3), 0, Math.PI * 2)
      ctx.fillStyle = `rgba(${r}, ${gc}, ${b}, ${g.brightness})`
      ctx.shadowColor = `rgba(${r}, ${gc}, ${b}, 0.5)`
      ctx.shadowBlur = 4
      ctx.fill()
      ctx.shadowBlur = 0

      // Velocity arrow (radially outward, length ∝ v)
      if (dist > 20) {
        const angle = Math.atan2(g.y, g.x)
        const arrowLen = Math.min(v / 1500, 20)
        ctx.strokeStyle = `rgba(${r}, ${gc}, ${b}, 0.4)`
        ctx.beginPath()
        ctx.moveTo(gx, gy)
        ctx.lineTo(gx + arrowLen * Math.cos(angle), gy + arrowLen * Math.sin(angle))
        ctx.stroke()
      }
    })

    // Expansion rings (comoving circles)
    ctx.strokeStyle = 'rgba(255,255,255,0.05)'
    ctx.setLineDash([2, 6])
    ctx.beginPath()
    for (let r = 40; r < 200; r += 50) {
      ctx.moveTo(cx + r * scaleFactor, cy)
      ctx.arc(cx, cy, r * scaleFactor, 0, Math.PI * 2)
    }
    ctx.stroke()
    ctx.setLineDash([])

    // Info (on a backing panel so galaxies don't run through the text)
    ctx.fillStyle = 'rgba(2,5,16,0.75)'
    ctx.fillRect(4, 6, 196, 68)
    ctx.fillStyle = '#e2e8f0'
    ctx.font = font(11)
    ctx.textAlign = 'left'
    ctx.fillText(`Hubble's Law: v = H₀ × d`, 10, 20)
    ctx.fillText(`H₀ = ${H0} km/s/Mpc`, 10, 36)
    ctx.fillText(`Hubble time 1/H₀ ≈ ${(977.8 / H0).toFixed(1)} Gyr`, 10, 52)
    ctx.fillText(`Scale factor a: ${scaleFactor.toFixed(3)}`, 10, 68)

    // Redshift legend
    ctx.fillStyle = 'rgba(2,5,16,0.75)'
    ctx.fillRect(w - 150, 6, 146, 36)
    ctx.textAlign = 'right'
    ctx.font = font(10)
    ctx.fillStyle = 'rgba(150,150,255,0.9)'
    ctx.fillText('● Blue = nearby (low z)', w - 10, 20)
    ctx.fillStyle = 'rgba(255,100,100,0.9)'
    ctx.fillText('● Red = far (redshifted)', w - 10, 35)

    // Distance scale bar (proper distance) + velocity at that distance
    const barPx = 50
    const bx = 12, by = h - 14
    ctx.fillStyle = 'rgba(2,5,16,0.75)'
    ctx.fillRect(4, by - 20, 200, 30)
    ctx.strokeStyle = '#cbd5e1'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(bx, by - 4); ctx.lineTo(bx, by); ctx.lineTo(bx + barPx, by); ctx.lineTo(bx + barPx, by - 4)
    ctx.stroke()
    ctx.fillStyle = '#cbd5e1'
    ctx.font = font(10)
    ctx.textAlign = 'left'
    ctx.fillText(`${barPx * MPC_PER_PX} Mpc`, bx, by - 8)
    ctx.fillStyle = '#94a3b8'
    ctx.fillText(`→ v = ${(H0 * barPx * MPC_PER_PX).toLocaleString('en-US')} km/s`, bx + barPx + 8, by)

    ctx.textAlign = 'right'
    ctx.fillText('arrows ∝ recession speed', w - 10, h - 10)
  }

  const stepRef = useRef(step)
  const renderRef = useRef(render)
  stepRef.current = step
  renderRef.current = render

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
      <div style={{ marginTop: '0.5rem' }}>
        <label style={{ fontSize: '0.72rem', color, display: 'block' }}>H₀: {H0} km/s/Mpc</label>
        <input type="range" min={50} max={100} step={1} value={H0} onChange={e => setH0(+e.target.value)} style={{ width: '100%', accentColor: color }} />
      </div>
      <button onClick={() => setRunning(r => !r)}
        style={{ marginTop: '0.5rem', padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#050811', fontWeight: 700, fontSize: '0.8rem', width: '100%' }}>
        {running ? '⏹ Pause Expansion' : '▶ Expand Universe'}
      </button>
    </div>
  )
}

export default UniverseSim

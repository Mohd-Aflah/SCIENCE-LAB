import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

const W = 460
const H = 240

// Fixed 60 Hz physics step: trails, damping and noise are per-step quantities,
// so stepping at a fixed rate keeps the look identical on 60/120/144 Hz screens.
const STEP = 1 / 60
const MAX_STEPS = 4
const NUM_PARTICLES = 120
const WALL = 24

// Reynolds number Re = ρvD/μ for a D = 5 cm cylinder in each fluid.
// Cylinder wakes stay steady/laminar only below Re ≈ 50 (vortex shedding starts at ≈ 47)
// and are fully turbulent by Re ~ 10³, so the laminar case uses a very viscous fluid.
const FLUIDS = {
  laminar: { name: 'honey', rho: 1420, mu: 12, regime: 'laminar wake (Re ≲ 50)' },
  turbulent: { name: 'water', rho: 1000, mu: 1e-3, regime: 'turbulent wake (Re ≳ 10³)' },
}
const CYL_D = 0.05 // m

const FluidSim = ({ color = '#3498db' }) => {
  const canvasRef = useRef(null)
  const [flowType, setFlowType] = useState('laminar')
  const [speed, setSpeed] = useState(3)
  const [running, setRunning] = useState(true)
  const particlesRef = useRef([])
  const tRef = useRef(0)

  const step = (w, h) => {
    tRef.current += 0.04
    const obsX = w / 2, obsY = h / 2, obsR = 28
    const vx = speed * 0.8

    particlesRef.current.forEach(p => {
      const dx = p.x - obsX, dy = p.y - obsY
      const dist = Math.sqrt(dx * dx + dy * dy)

      // Deflect around obstacle
      if (dist < obsR + 20) {
        const deflect = (obsR + 20 - dist) / 20
        p.vy += dy * deflect * 0.1
      }

      if (flowType === 'turbulent') {
        p.vy += (Math.random() - 0.5) * speed * 2 * 0.3
        p.vy += Math.sin(p.x * 0.05 + tRef.current * 2) * 0.2
      } else {
        // Laminar: smooth streamlines, damp vertical motion
        p.vy *= 0.88
        const streamline = (p.y - h / 2) / (h / 2)
        p.vy += Math.sin(tRef.current + streamline * 3) * 0.05
      }

      p.vy = Math.max(-3, Math.min(3, p.vy))
      p.x += vx
      p.y += p.vy

      // Push particles out of the obstacle
      const ndx = p.x - obsX, ndy = p.y - obsY
      const nd = Math.sqrt(ndx * ndx + ndy * ndy)
      if (nd < obsR + 2) {
        const angle = nd > 0 ? Math.atan2(ndy, ndx) : -Math.PI / 2
        p.x = obsX + (obsR + 2) * Math.cos(angle)
        p.y = obsY + (obsR + 2) * Math.sin(angle)
        p.vy = ndy * 0.3
      }

      // Wrap at the outlet; restart trail so it doesn't streak across the screen
      if (p.x > w + 5) {
        p.x = -5
        p.y = WALL + 6 + Math.random() * (h - 2 * WALL - 12)
        p.vy = 0
        p.trail.length = 0
      }
      if (p.y < WALL + 1) p.y = WALL + 1
      if (p.y > h - WALL - 1) p.y = h - WALL - 1

      p.trail.push(p.x, p.y)
      if (p.trail.length > 40) p.trail.splice(0, 2)
    })
  }

  const render = (fade = 0.15) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)
    const w = W, h = H

    ctx.fillStyle = `rgba(0,0,0,${fade})`
    ctx.fillRect(0, 0, w, h)

    const obsX = w / 2, obsY = h / 2, obsR = 28

    // Trails (all share one style → single stroke)
    ctx.strokeStyle = `hsla(${200 + speed * 20}, 80%, 60%, ${flowType === 'laminar' ? 0.5 : 0.35})`
    ctx.lineWidth = 1.5
    ctx.beginPath()
    particlesRef.current.forEach(p => {
      const tr = p.trail
      if (tr.length < 6) return
      ctx.moveTo(tr[0], tr[1])
      for (let i = 2; i < tr.length; i += 2) ctx.lineTo(tr[i], tr[i + 1])
    })
    ctx.stroke()

    // Obstacle
    ctx.beginPath()
    ctx.arc(obsX, obsY, obsR, 0, Math.PI * 2)
    ctx.fillStyle = '#1e293b'
    ctx.strokeStyle = '#64748b'
    ctx.lineWidth = 2
    ctx.fill()
    ctx.stroke()

    // Walls
    ctx.fillStyle = '#1e293b'
    ctx.fillRect(0, 0, w, WALL)
    ctx.fillRect(0, h - WALL, w, WALL)
    ctx.strokeStyle = '#334155'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(0, WALL)
    ctx.lineTo(w, WALL)
    ctx.moveTo(0, h - WALL)
    ctx.lineTo(w, h - WALL)
    ctx.stroke()

    // Flow direction + cylinder size
    ctx.fillStyle = '#94a3b8'
    ctx.font = font(10)
    ctx.textAlign = 'center'
    ctx.fillText(`D = ${CYL_D * 100} cm`, obsX, obsY + 4)
    ctx.textAlign = 'right'
    ctx.fillText('flow →', w - 8, h - 8)

    // Reynolds number for the selected fluid (top wall); other info on the bottom wall
    const fl = FLUIDS[flowType]
    const Re = fl.rho * speed * CYL_D / fl.mu
    ctx.fillStyle = '#e2e8f0'
    ctx.font = font(11)
    ctx.textAlign = 'left'
    ctx.fillText(`Re = ρvD/μ ≈ ${Math.round(Re).toLocaleString('en-US')} (${fl.name}) — ${fl.regime}`, 10, 16)
    ctx.font = font(10)
    ctx.fillStyle = '#cbd5e1'
    ctx.fillText(`v = ${speed.toFixed(1)} m/s   ·   Bernoulli: P + ½ρv² + ρgh = const`, 10, h - 8)
  }

  const stepRef = useRef(step)
  const renderRef = useRef(render)
  stepRef.current = step
  renderRef.current = render

  // (Re)seed particles when the flow regime changes
  useEffect(() => {
    const canvas = canvasRef.current
    const w = W, h = H
    const ps = []
    for (let i = 0; i < NUM_PARTICLES; i++) {
      ps.push({ x: Math.random() * w, y: WALL + 6 + Math.random() * (h - 2 * WALL - 12), vy: 0, trail: [] })
    }
    particlesRef.current = ps
    tRef.current = 0
    if (canvas) setupCanvas(canvas, W, H).clearRect(0, 0, w, h)
  }, [flowType])

  useEffect(() => {
    if (!running) return undefined
    let raf = 0
    let last = performance.now()
    let acc = 0
    const loop = (now) => {
      acc += Math.max(0, (now - last) / 1000)
      last = now
      let steps = 0
      while (acc >= STEP && steps < MAX_STEPS) {
        stepRef.current(W, H)
        acc -= STEP
        steps++
      }
      if (steps === MAX_STEPS) acc = 0 // drop backlog after a stall
      // Repaint only when the simulation advanced so the trail fade stays rate-independent
      if (steps > 0) renderRef.current(1 - Math.pow(0.85, steps))
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [running])

  useEffect(() => { if (!running) renderRef.current(1) })

  return (
    <div>
      <canvas ref={canvasRef} style={canvasStyle(W, H, { background: '#020510' })} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>Flow Speed: {speed.toFixed(1)} m/s</label>
          <input type="range" min={1} max={8} step={0.5} value={speed} onChange={e => setSpeed(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
        <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'flex-end' }}>
          {['laminar', 'turbulent'].map(t => (
            <button key={t} onClick={() => setFlowType(t)}
              style={{ flex: 1, padding: '0.3rem', borderRadius: 8, cursor: 'pointer', fontSize: '0.72rem', fontWeight: 600,
                border: flowType === t ? `2px solid ${color}` : '1px solid var(--border)',
                background: flowType === t ? color + '22' : 'var(--panel)',
                color: flowType === t ? color : 'var(--text)' }}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
      </div>
      <button onClick={() => setRunning(r => !r)}
        style={{ marginTop: '0.5rem', padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#050811', fontWeight: 700, fontSize: '0.8rem', width: '100%' }}>
        {running ? '⏹ Pause' : '▶ Resume Flow'}
      </button>
    </div>
  )
}

export default FluidSim

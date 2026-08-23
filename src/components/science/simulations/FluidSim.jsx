import React, { useState, useEffect, useRef, useCallback } from 'react'

// Lagrangian mechanics / fluid flow visualization
const FluidSim = ({ color = '#3498db' }) => {
  const canvasRef = useRef(null)
  const aniRef = useRef(null)
  const [flowType, setFlowType] = useState('laminar')
  const [speed, setSpeed] = useState(3)
  const [running, setRunning] = useState(true)
  const particlesRef = useRef([])
  const tRef = useRef(0)

  const init = () => {
    const ps = []
    for (let i = 0; i < 120; i++) {
      ps.push({
        x: Math.random() * 460,
        y: 30 + Math.random() * 180,
        vy: 0,
        trail: [],
      })
    }
    particlesRef.current = ps
    tRef.current = 0
  }
  useEffect(() => { init() }, [flowType])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height

    ctx.fillStyle = 'rgba(0,0,0,0.15)'
    ctx.fillRect(0, 0, w, h)

    if (running) tRef.current += 0.04

    // Obstacle (cylinder cross-section)
    const obsX = w / 2, obsY = h / 2, obsR = 28

    particlesRef.current.forEach(p => {
      // Base horizontal velocity
      let vx = speed * 0.8

      // Deviation around obstacle
      const dx = p.x - obsX, dy = p.y - obsY
      const dist = Math.sqrt(dx * dx + dy * dy)

      if (dist < obsR + 20) {
        // Deflect around obstacle
        const deflect = (obsR + 20 - dist) / 20
        p.vy += dy * deflect * 0.1
      }

      if (flowType === 'turbulent') {
        // Add turbulent noise
        const re = speed * 2
        p.vy += (Math.random() - 0.5) * re * 0.3
        p.vy += Math.sin(p.x * 0.05 + tRef.current * 2) * 0.2
      } else {
        // Laminar - smooth streamlines, dampen vy
        p.vy *= 0.88
        const streamline = (p.y - h / 2) / (h / 2)
        p.vy += Math.sin(tRef.current + streamline * 3) * 0.05
      }

      p.vy = Math.max(-3, Math.min(3, p.vy))
      p.x += vx
      p.y += p.vy

      // Collision with obstacle
      if (dist < obsR) {
        const angle = Math.atan2(dy, dx)
        p.x = obsX + (obsR + 2) * Math.cos(angle)
        p.y = obsY + (obsR + 2) * Math.sin(angle)
        p.vy = dy * 0.3
      }

      // Wrap
      if (p.x > w + 5) { p.x = -5; p.y = 30 + Math.random() * 180; p.vy = 0 }
      if (p.y < 25) p.y = 25
      if (p.y > h - 25) p.y = h - 25

      // Trail
      p.trail.push({ x: p.x, y: p.y })
      if (p.trail.length > 20) p.trail.shift()

      // Draw trail
      if (p.trail.length > 2) {
        ctx.beginPath()
        ctx.moveTo(p.trail[0].x, p.trail[0].y)
        p.trail.forEach(pt => ctx.lineTo(pt.x, pt.y))
        const re = speed * 20
        const alpha = flowType === 'laminar' ? 0.5 : 0.35
        ctx.strokeStyle = `hsla(${200 + re}, 80%, 60%, ${alpha})`
        ctx.lineWidth = 1.5
        ctx.stroke()
      }
    })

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
    ctx.fillRect(0, 0, w, 24)
    ctx.fillRect(0, h - 24, w, 24)
    ctx.strokeStyle = '#334155'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(0, 24)
    ctx.lineTo(w, 24)
    ctx.moveTo(0, h - 24)
    ctx.lineTo(w, h - 24)
    ctx.stroke()

    // Reynolds number
    const Re = speed * 50
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '11px Inter'
    ctx.textAlign = 'left'
    ctx.fillText(`Re ≈ ${Re.toFixed(0)} - ${flowType === 'laminar' ? 'Laminar (Re < 2300)' : 'Turbulent (Re > 4000)'}`, 10, 18)
    ctx.fillText(`v = ${speed.toFixed(1)} m/s`, 10, 42)
    ctx.fillText(`Bernoulli: P + ½ρv² + ρgh = const`, 10, 58)

    if (running) aniRef.current = requestAnimationFrame(draw)
  }, [flowType, speed, running, color])

  useEffect(() => { draw() }, [draw])
  useEffect(() => { if (running) draw() }, [running, draw])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={240} style={{ width: '100%', height: 'auto', borderRadius: 8, background: '#020510' }} />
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

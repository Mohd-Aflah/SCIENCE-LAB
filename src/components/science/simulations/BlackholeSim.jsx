import React, { useState, useEffect, useRef, useCallback } from 'react'

const BlackholeSim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)
  const aniRef = useRef(null)

  const [bhMass, setBhMass] = useState(5)
  const [running, setRunning] = useState(true)

  const particlesRef = useRef([])
  const tRef = useRef(0)

  const initParticles = () => {
    const ps = []
    for (let i = 0; i < 80; i++) {
      const angle = Math.random() * Math.PI * 2
      const dist = 80 + Math.random() * 120
      ps.push({
        x: dist * Math.cos(angle),
        y: dist * Math.sin(angle),
        vx: -Math.sin(angle) * (1 + Math.random()),
        vy: Math.cos(angle) * (1 + Math.random()),
        alpha: 0.5 + Math.random() * 0.5,
        size: 1 + Math.random() * 2,
      })
    }
    particlesRef.current = ps
  }

  useEffect(() => { initParticles() }, [])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, w, h)

    const cx = w / 2, cy = h / 2
    const rs = 8 + bhMass * 3 // Schwarzschild radius visual

    if (running) {
      tRef.current += 0.016
      particlesRef.current.forEach(p => {
        const dx = -p.x, dy = -p.y
        const dist = Math.sqrt(dx * dx + dy * dy)
        if (dist < rs) {
          // Respawn
          const angle = Math.random() * Math.PI * 2
          const d = 80 + Math.random() * 120
          p.x = d * Math.cos(angle)
          p.y = d * Math.sin(angle)
          p.vx = -Math.sin(angle) * (1 + Math.random())
          p.vy = Math.cos(angle) * (1 + Math.random())
          return
        }
        const force = bhMass * 0.5 / (dist * dist) * 100
        p.vx += (dx / dist) * force * 0.5
        p.vy += (dy / dist) * force * 0.5
        p.x += p.vx * 0.5
        p.y += p.vy * 0.5
      })
    }

    // Accretion disk glow
    for (let r = rs + 40; r > rs + 5; r -= 2) {
      const alpha = ((r - rs) / 40) * 0.15
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.strokeStyle = `rgba(255, 140, 66, ${alpha})`
      ctx.lineWidth = 2
      ctx.stroke()
    }

    // Gravitational lensing rings
    for (let r = rs + 2; r < rs + 8; r += 2) {
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.strokeStyle = `rgba(255, 200, 100, ${0.3 - (r - rs) * 0.04})`
      ctx.lineWidth = 1
      ctx.stroke()
    }

    // Particles (accretion disk)
    particlesRef.current.forEach(p => {
      const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy)
      const hue = Math.max(0, Math.min(60, 60 - speed * 5))
      const brightness = Math.min(1, speed * 0.3)
      ctx.beginPath()
      ctx.arc(cx + p.x, cy + p.y, p.size, 0, Math.PI * 2)
      ctx.fillStyle = `hsla(${hue}, 100%, ${50 + brightness * 30}%, ${p.alpha})`
      ctx.shadowColor = `hsl(${hue}, 100%, 70%)`
      ctx.shadowBlur = 4
      ctx.fill()
      ctx.shadowBlur = 0
    })

    // Event horizon (black circle)
    ctx.beginPath()
    ctx.arc(cx, cy, rs, 0, Math.PI * 2)
    ctx.fillStyle = '#000'
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.1)'
    ctx.lineWidth = 1
    ctx.stroke()

    // Photon sphere
    ctx.beginPath()
    ctx.arc(cx, cy, rs * 1.5, 0, Math.PI * 2)
    ctx.strokeStyle = 'rgba(255,255,255,0.07)'
    ctx.setLineDash([3, 3])
    ctx.stroke()
    ctx.setLineDash([])

    // Info
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '11px Inter'
    ctx.textAlign = 'left'
    ctx.fillText(`rs = 2GM/c²`, 10, 20)
    ctx.fillText(`Mass: ${bhMass} M☉`, 10, 36)
    ctx.fillText(`Schwarzschild radius ∝ M`, 10, 52)
    ctx.fillText(`T_Hawking ∝ 1/M`, 10, 68)

    ctx.textAlign = 'right'
    ctx.fillStyle = 'rgba(255,255,255,0.3)'
    ctx.font = '9px Inter'
    ctx.fillText('Event Horizon', cx + rs + 20, cy - rs - 5)
    ctx.fillText('Photon Sphere', cx + rs * 1.5 + 15, cy - rs * 1.5 - 5)

    if (running) aniRef.current = requestAnimationFrame(draw)
  }, [bhMass, running, color])

  useEffect(() => { draw() }, [draw])
  useEffect(() => { if (running) draw() }, [running, draw])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={260} style={{ width: '100%', height: 'auto', borderRadius: 8 }} />
      <div style={{ marginTop: '0.5rem' }}>
        <label style={{ fontSize: '0.72rem', color, display: 'block' }}>Black Hole Mass: {bhMass} M☉</label>
        <input type="range" min={1} max={10} step={0.5} value={bhMass} onChange={e => setBhMass(+e.target.value)} style={{ width: '100%', accentColor: color }} />
      </div>
      <button onClick={() => setRunning(r => !r)}
        style={{ marginTop: '0.5rem', padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#050811', fontWeight: 700, fontSize: '0.8rem', width: '100%' }}>
        {running ? '⏹ Pause' : '▶ Resume'}
      </button>
    </div>
  )
}

export default BlackholeSim

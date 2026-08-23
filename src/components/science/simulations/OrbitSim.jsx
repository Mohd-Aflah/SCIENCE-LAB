import React, { useState, useEffect, useRef, useCallback } from 'react'

const OrbitSim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)
  const aniRef = useRef(null)

  const [orbitRadius, setOrbitRadius] = useState(120)
  const [planetMass, setPlanetMass] = useState(5)
  const [running, setRunning] = useState(true)

  const angleRef = useRef(0)
  const trailRef = useRef([])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)

    const cx = w / 2, cy = h / 2

    // Angular velocity depends on radius and mass: ω ∝ sqrt(M/r³)
    const omega = Math.sqrt(planetMass / (orbitRadius / 40) ** 3) * 0.02

    if (running) {
      angleRef.current += omega
      const sx = cx + orbitRadius * Math.cos(angleRef.current)
      const sy = cy + orbitRadius * 0.6 * Math.sin(angleRef.current) // elliptical perspective
      trailRef.current.push({ x: sx, y: sy })
      if (trailRef.current.length > 120) trailRef.current.shift()
    }

    // Stars background
    ctx.fillStyle = '#ffffff'
    for (let i = 0; i < 40; i++) {
      const sx = ((i * 137.5) % w)
      const sy = ((i * 89.3) % h)
      ctx.fillRect(sx, sy, 1, 1)
    }

    // Orbit path
    ctx.beginPath()
    ctx.ellipse(cx, cy, orbitRadius, orbitRadius * 0.6, 0, 0, Math.PI * 2)
    ctx.strokeStyle = color + '30'
    ctx.lineWidth = 1
    ctx.setLineDash([4, 4])
    ctx.stroke()
    ctx.setLineDash([])

    // Trail
    trailRef.current.forEach((p, i) => {
      const alpha = i / trailRef.current.length
      ctx.beginPath()
      ctx.arc(p.x, p.y, 2, 0, Math.PI * 2)
      ctx.fillStyle = color + Math.floor(alpha * 200).toString(16).padStart(2, '0')
      ctx.fill()
    })

    // Planet (center)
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
    const satX = cx + orbitRadius * Math.cos(angleRef.current)
    const satY = cy + orbitRadius * 0.6 * Math.sin(angleRef.current)
    ctx.beginPath()
    ctx.arc(satX, satY, 6, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.shadowColor = color
    ctx.shadowBlur = 8
    ctx.fill()
    ctx.shadowBlur = 0

    // Velocity arrow (tangential)
    const vAngle = angleRef.current + Math.PI / 2
    const vLen = omega * 800
    ctx.strokeStyle = '#00ff88'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(satX, satY)
    ctx.lineTo(satX + vLen * Math.cos(vAngle), satY + vLen * 0.6 * Math.sin(vAngle))
    ctx.stroke()

    // Gravity arrow (toward center)
    const gAngle = Math.atan2(cy - satY, cx - satX)
    const gLen = 25
    ctx.strokeStyle = '#ff6b6b'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(satX, satY)
    ctx.lineTo(satX + gLen * Math.cos(gAngle), satY + gLen * Math.sin(gAngle))
    ctx.stroke()

    // Info
    const T = (2 * Math.PI / omega * 0.02).toFixed(1)
    const v_orb = (omega * orbitRadius).toFixed(1)
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '11px Inter'
    ctx.textAlign = 'left'
    ctx.fillText(`v = √(GM/r) ∝ ${v_orb} units`, 10, 20)
    ctx.fillText(`T ∝ r^(3/2) ≈ ${T}s`, 10, 36)
    ctx.fillText(`Kepler's 3rd: T²∝a³`, 10, 52)

    // Legend
    ctx.fillStyle = '#00ff88'
    ctx.fillRect(w - 100, 12, 8, 8)
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '10px Inter'
    ctx.fillText('Velocity', w - 88, 20)
    ctx.fillStyle = '#ff6b6b'
    ctx.fillRect(w - 100, 26, 8, 8)
    ctx.fillStyle = '#e2e8f0'
    ctx.fillText('Gravity', w - 88, 34)

    if (running) aniRef.current = requestAnimationFrame(draw)
  }, [orbitRadius, planetMass, running, color])

  useEffect(() => { draw() }, [draw])
  useEffect(() => { if (running) draw() }, [running, draw])

  useEffect(() => {
    trailRef.current = []
    angleRef.current = 0
  }, [orbitRadius, planetMass])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={240} style={{ width: '100%', height: 'auto', borderRadius: 8 }} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>Orbit Radius</label>
          <input type="range" min={60} max={180} step={5} value={orbitRadius} onChange={e => setOrbitRadius(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>Planet Mass</label>
          <input type="range" min={1} max={10} step={0.5} value={planetMass} onChange={e => setPlanetMass(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
      </div>
      <button onClick={() => setRunning(r => !r)}
        style={{ marginTop: '0.5rem', padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#050811', fontWeight: 700, fontSize: '0.8rem', width: '100%' }}>
        {running ? '⏹ Pause' : '▶ Resume Orbit'}
      </button>
    </div>
  )
}

export default OrbitSim

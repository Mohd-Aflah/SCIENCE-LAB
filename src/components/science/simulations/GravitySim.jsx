import React, { useState, useEffect, useRef, useCallback } from 'react'

const GravitySim = ({ color = '#ff8c42' }) => {
  const canvasRef = useRef(null)
  const aniRef = useRef(null)
  
  const [running, setRunning] = useState(false)
  const [v0, setV0] = useState(4.5)
  const [alt, setAlt] = useState(1.5) // Multiple of planet radius
  
  // State refs for animation loop
  const posRef = useRef({ x: 0, y: 0 })
  const velRef = useRef({ x: 0, y: 0 })
  const pathRef = useRef([])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height
    
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)

    const cx = w / 2, cy = h / 2
    const R = 20 // Planet radius in px
    const GM = 1000 // Gravitational parameter scaled

    // Draw Planet
    ctx.beginPath()
    ctx.arc(cx, cy, R, 0, Math.PI * 2)
    ctx.fillStyle = '#4ade80'
    ctx.fill()
    ctx.strokeStyle = '#22c55e'
    ctx.lineWidth = 2
    ctx.stroke()

    if (running) {
      const dt = 0.05
      // 10 substeps per frame for stability
      for(let i=0; i<10; i++) {
        const r2 = posRef.current.x**2 + posRef.current.y**2
        const r = Math.sqrt(r2)
        const a = -GM / r2
        const ax = a * (posRef.current.x / r)
        const ay = a * (posRef.current.y / r)

        velRef.current.x += ax * dt
        velRef.current.y += ay * dt
        posRef.current.x += velRef.current.x * dt
        posRef.current.y += velRef.current.y * dt
      }
      
      // Save path
      pathRef.current.push({ x: posRef.current.x, y: posRef.current.y })
      if (pathRef.current.length > 200) pathRef.current.shift()
      
      // Collision check
      const r = Math.sqrt(posRef.current.x**2 + posRef.current.y**2)
      if (r < R) {
        setRunning(false)
      }
    }

    // Draw path
    if (pathRef.current.length > 1) {
      ctx.beginPath()
      ctx.moveTo(cx + pathRef.current[0].x, cy + pathRef.current[0].y)
      for (let i = 1; i < pathRef.current.length; i++) {
        ctx.lineTo(cx + pathRef.current[i].x, cy + pathRef.current[i].y)
      }
      ctx.strokeStyle = color + '66'
      ctx.lineWidth = 1.5
      ctx.stroke()
    }

    // Draw satellite
    const satX = cx + posRef.current.x
    const satY = cy + posRef.current.y
    ctx.beginPath()
    ctx.arc(satX, satY, 4, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.shadowColor = color
    ctx.shadowBlur = 8
    ctx.fill()
    ctx.shadowBlur = 0

    // Velocity vector
    if (running) {
      ctx.beginPath()
      ctx.moveTo(satX, satY)
      ctx.lineTo(satX + velRef.current.x * 5, satY + velRef.current.y * 5)
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 1
      ctx.stroke()
    }

    const r = Math.sqrt(posRef.current.x**2 + posRef.current.y**2)
    const v = Math.sqrt(velRef.current.x**2 + velRef.current.y**2)
    const vEsc = Math.sqrt(2 * GM / Math.max(r, R))

    // Labels
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '10px Inter'
    ctx.fillText(`Orbit Altitude: ${(r - R).toFixed(1)}`, 10, 20)
    ctx.fillText(`Velocity (v): ${v.toFixed(1)}`, 10, 35)
    ctx.fillText(`Escape Vel: ${vEsc.toFixed(1)}`, 10, 50)

    if (running) {
      aniRef.current = requestAnimationFrame(draw)
    }
  }, [running, color])

  useEffect(() => { draw() }, [draw])
  useEffect(() => { if (running) draw() }, [running, draw])
  
  const reset = useCallback(() => {
    setRunning(false)
    pathRef.current = []
    const R = 20
    posRef.current = { x: 0, y: -(R * alt) }
    velRef.current = { x: v0, y: 0 }
    draw()
  }, [alt, v0, draw])

  useEffect(() => {
    reset()
  }, [alt, v0, reset])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={200} style={{ width: '100%', height: 'auto', borderRadius: 8 }} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div>
          <label style={{ fontSize: '0.75rem', color, display: 'block', marginBottom: '0.1rem' }}>Initial Altitude (xR): {alt}</label>
          <input type="range" min={1.1} max={4.0} step={0.1} value={alt} onChange={e => setAlt(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.75rem', color, display: 'block', marginBottom: '0.1rem' }}>Initial Velocity (v₀): {v0.toFixed(1)}</label>
          <input type="range" min={1.0} max={8.0} step={0.1} value={v0} onChange={e => setV0(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
        <button onClick={() => setRunning(r => !r)}
          style={{ flex: 1, padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#050811', fontWeight: 700, fontSize: '0.8rem' }}>
          {running ? '⏹ Pause' : '▶ Launch Satellite'}
        </button>
        <button onClick={reset}
          style={{ padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: `1px solid ${color}40`, background: 'rgba(255,255,255,0.05)', color, fontWeight: 700, fontSize: '0.8rem' }}>
          Reset
        </button>
      </div>
    </div>
  )
}

export default GravitySim

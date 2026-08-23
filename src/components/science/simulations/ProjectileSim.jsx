import React, { useState, useEffect, useRef, useCallback } from 'react'

const ProjectileSim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)
  const aniRef = useRef(null)
  const [angle, setAngle] = useState(45)
  const [v0, setV0] = useState(30)
  const [running, setRunning] = useState(false)
  const tRef = useRef(0)

  const g = 9.81
  const rad = angle * Math.PI / 180
  const R = (v0 * v0 * Math.sin(2 * rad)) / g
  const H = (v0 * v0 * Math.sin(rad) * Math.sin(rad)) / (2 * g)
  const T = 2 * v0 * Math.sin(rad) / g

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height
    const pxPerM = Math.min((w - 40) / Math.max(R, 1), (h - 40) / Math.max(H, 1)) * 0.85

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)

    const ox = 30, oy = h - 30

    // Grid
    ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 1
    for (let x = ox; x < w; x += 50) { ctx.beginPath(); ctx.moveTo(x, 30); ctx.lineTo(x, oy); ctx.stroke() }
    for (let y = oy; y > 30; y -= 50) { ctx.beginPath(); ctx.moveTo(ox, y); ctx.lineTo(w - 10, y); ctx.stroke() }

    // Ground
    ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(w - 10, oy); ctx.stroke()

    // Trajectory path
    ctx.strokeStyle = color + '66'; ctx.lineWidth = 1.5
    ctx.beginPath()
    for (let ti = 0; ti <= T; ti += T / 100) {
      const x = ox + v0 * Math.cos(rad) * ti * pxPerM
      const y = oy - (v0 * Math.sin(rad) * ti - 0.5 * g * ti * ti) * pxPerM
      ti === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
    }
    ctx.stroke()

    const t = Math.min(tRef.current * 0.02, T)
    const px = ox + v0 * Math.cos(rad) * t * pxPerM
    const py = oy - (v0 * Math.sin(rad) * t - 0.5 * g * t * t) * pxPerM
    const vy = v0 * Math.sin(rad) - g * t
    const vx = v0 * Math.cos(rad)

    // Velocity vector
    if (running) {
      ctx.strokeStyle = '#00ff88'; ctx.lineWidth = 2
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + vx * pxPerM * 0.15, py - vy * pxPerM * 0.15); ctx.stroke()
    }

    // Projectile
    ctx.beginPath(); ctx.arc(px, py, 8, 0, Math.PI * 2)
    ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 10; ctx.fill(); ctx.shadowBlur = 0

    // Labels
    ctx.fillStyle = '#e2e8f0'; ctx.font = '11px Inter'; ctx.textAlign = 'left'
    ctx.fillText(`R = ${R.toFixed(1)} m`, ox, 18)
    ctx.fillText(`H = ${H.toFixed(1)} m`, ox + 100, 18)
    ctx.fillText(`T = ${T.toFixed(2)} s`, ox + 200, 18)
    if (running) {
      ctx.fillStyle = '#00ff88'
      ctx.fillText(`t = ${t.toFixed(2)} s | vy = ${vy.toFixed(1)} m/s`, ox, h - 8)
    }

    if (running) {
      tRef.current++
      if (t >= T) { setRunning(false); tRef.current = 0 }
      else aniRef.current = requestAnimationFrame(draw)
    }
  }, [angle, v0, running, R, H, T, color])

  useEffect(() => { draw() }, [draw])
  useEffect(() => { if (running) draw() }, [running, draw])
  useEffect(() => { tRef.current = 0; cancelAnimationFrame(aniRef.current); draw() }, [angle, v0, draw])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={200} style={{ width: '100%', height: 'auto', borderRadius: 8 }} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div>
          <label style={{ fontSize: '0.75rem', color, display: 'block', marginBottom: '0.1rem' }}>Angle: {angle}°</label>
          <input type="range" min={5} max={85} value={angle} onChange={e => { setAngle(+e.target.value); setRunning(false); tRef.current = 0 }} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.75rem', color, display: 'block', marginBottom: '0.1rem' }}>Initial Speed: {v0} m/s</label>
          <input type="range" min={10} max={60} value={v0} onChange={e => { setV0(+e.target.value); setRunning(false); tRef.current = 0 }} style={{ width: '100%', accentColor: color }} />
        </div>
      </div>
      <button onClick={() => { setRunning(r => !r); if (!running) tRef.current = 0 }}
        style={{ marginTop: '0.5rem', padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#050811', fontWeight: 700, fontSize: '0.8rem', width: '100%' }}>
        {running ? '⏹ Stop' : '▶ Launch Projectile'}
      </button>
    </div>
  )
}

export default ProjectileSim

import React, { useState, useEffect, useRef, useCallback } from 'react'

const UniverseSim = ({ color = '#ff8c42' }) => {
  const canvasRef = useRef(null)
  const aniRef = useRef(null)

  const [H0, setH0] = useState(67.4)
  const [running, setRunning] = useState(true)

  const tRef = useRef(0)
  const galaxiesRef = useRef([])

  useEffect(() => {
    const gs = []
    for (let i = 0; i < 30; i++) {
      const angle = Math.random() * Math.PI * 2
      const dist = 30 + Math.random() * 150
      gs.push({
        x: dist * Math.cos(angle),
        y: dist * Math.sin(angle),
        size: 2 + Math.random() * 4,
        hue: Math.random() * 60 + 200,
        brightness: 0.5 + Math.random() * 0.5,
      })
    }
    galaxiesRef.current = gs
  }, [])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = '#020510'
    ctx.fillRect(0, 0, w, h)

    const cx = w / 2, cy = h / 2

    if (running) tRef.current += 0.003

    const scaleFactor = 1 + tRef.current * H0 * 0.0001

    // Stars background
    for (let i = 0; i < 60; i++) {
      const sx = ((i * 173.5 + tRef.current * i * 0.1) % w)
      const sy = ((i * 97.3) % h)
      ctx.fillStyle = `rgba(255,255,255,${0.2 + Math.sin(tRef.current + i) * 0.15})`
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
    ctx.fillStyle = '#ffd93d'
    ctx.font = '9px Inter'
    ctx.textAlign = 'center'
    ctx.fillText('Observer', cx, cy + 16)

    // Draw galaxies
    galaxiesRef.current.forEach((g) => {
      const gx = cx + g.x * scaleFactor
      const gy = cy + g.y * scaleFactor
      const dist = Math.sqrt(g.x ** 2 + g.y ** 2) * scaleFactor

      // Recession velocity
      const v = H0 * (dist * 0.01) // simplified

      // Redshift color
      const redshift = Math.min(1, v * 0.005)
      const r = 150 + redshift * 105
      const gc = 150 - redshift * 100
      const b = 255 - redshift * 200

      // Galaxy dot
      ctx.beginPath()
      ctx.arc(gx, gy, g.size * (1 - redshift * 0.3), 0, Math.PI * 2)
      ctx.fillStyle = `rgba(${r}, ${gc}, ${b}, ${g.brightness})`
      ctx.shadowColor = `rgba(${r}, ${gc}, ${b}, 0.5)`
      ctx.shadowBlur = 4
      ctx.fill()
      ctx.shadowBlur = 0

      // Velocity arrow (away from center)
      if (dist > 20) {
        const angle = Math.atan2(g.y, g.x)
        const arrowLen = Math.min(v * 0.15, 20)
        ctx.strokeStyle = `rgba(${r}, ${gc}, ${b}, 0.4)`
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(gx, gy)
        ctx.lineTo(gx + arrowLen * Math.cos(angle), gy + arrowLen * Math.sin(angle))
        ctx.stroke()
      }
    })

    // Expansion rings
    for (let r = 40; r < 200; r += 50) {
      ctx.beginPath()
      ctx.arc(cx, cy, r * scaleFactor, 0, Math.PI * 2)
      ctx.strokeStyle = `rgba(255,255,255,0.05)`
      ctx.lineWidth = 1
      ctx.setLineDash([2, 6])
      ctx.stroke()
      ctx.setLineDash([])
    }

    // Info
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '11px Inter'
    ctx.textAlign = 'left'
    ctx.fillText(`Hubble's Law: v = H₀ × d`, 10, 20)
    ctx.fillText(`H₀ = ${H0} km/s/Mpc`, 10, 36)
    ctx.fillText(`Age ≈ 1/H₀ ≈ ${(977.8 / H0).toFixed(1)} Gyr`, 10, 52)
    ctx.fillText(`Scale factor: ${scaleFactor.toFixed(3)}`, 10, 68)

    // Redshift legend
    ctx.textAlign = 'right'
    ctx.font = '9px Inter'
    ctx.fillStyle = 'rgba(150,150,255,0.8)'
    ctx.fillText('● Blue = nearby', w - 10, 20)
    ctx.fillStyle = 'rgba(255,100,100,0.8)'
    ctx.fillText('● Red = far (redshifted)', w - 10, 34)

    if (running) aniRef.current = requestAnimationFrame(draw)
  }, [H0, running, color])

  useEffect(() => { draw() }, [draw])
  useEffect(() => { if (running) draw() }, [running, draw])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={260} style={{ width: '100%', height: 'auto', borderRadius: 8 }} />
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

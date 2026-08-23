import React, { useState, useEffect, useRef, useCallback } from 'react'

const MagnetismSim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)
  const aniRef = useRef(null)

  const [B, setB] = useState(0.5)
  const [velocity, setVelocity] = useState(3)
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
    const q = 1.6e-19 // electron charge
    // Cyclotron radius ∝ v/B
    const radius = 20 + (velocity / B) * 20
    const omega = (velocity / B) * 0.08

    // B field indicator (into page)
    ctx.fillStyle = '#94a3b8'
    ctx.font = '10px Inter'
    ctx.textAlign = 'left'
    ctx.fillText('B field: ⊗ (into screen)', 10, h - 15)
    // Draw crosses for B field
    for (let x = 30; x < w; x += 40) {
      for (let y = 30; y < h - 30; y += 40) {
        ctx.strokeStyle = 'rgba(100,150,200,0.15)'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(x - 4, y - 4)
        ctx.lineTo(x + 4, y + 4)
        ctx.moveTo(x + 4, y - 4)
        ctx.lineTo(x - 4, y + 4)
        ctx.stroke()
      }
    }

    if (running) {
      angleRef.current += omega
      const px = cx + radius * Math.cos(angleRef.current)
      const py = cy + radius * Math.sin(angleRef.current)
      trailRef.current.push({ x: px, y: py })
      if (trailRef.current.length > 150) trailRef.current.shift()
    }

    // Circular orbit path
    ctx.beginPath()
    ctx.arc(cx, cy, radius, 0, Math.PI * 2)
    ctx.strokeStyle = color + '25'
    ctx.lineWidth = 1
    ctx.setLineDash([4, 4])
    ctx.stroke()
    ctx.setLineDash([])

    // Trail
    trailRef.current.forEach((p, i) => {
      const alpha = i / trailRef.current.length
      ctx.beginPath()
      ctx.arc(p.x, p.y, 1.5, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(0, 255, 136, ${alpha * 0.6})`
      ctx.fill()
    })

    // Particle
    const px = cx + radius * Math.cos(angleRef.current)
    const py = cy + radius * Math.sin(angleRef.current)

    ctx.beginPath()
    ctx.arc(px, py, 6, 0, Math.PI * 2)
    ctx.fillStyle = '#ff6b6b'
    ctx.shadowColor = '#ff6b6b'
    ctx.shadowBlur = 10
    ctx.fill()
    ctx.shadowBlur = 0

    // Velocity vector (tangential)
    const vAngle = angleRef.current + Math.PI / 2
    const vLen = velocity * 8
    ctx.strokeStyle = '#00ff88'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(px, py)
    ctx.lineTo(px + vLen * Math.cos(vAngle), py + vLen * Math.sin(vAngle))
    ctx.stroke()
    // Arrow head
    ctx.fillStyle = '#00ff88'
    const tipX = px + vLen * Math.cos(vAngle)
    const tipY = py + vLen * Math.sin(vAngle)
    ctx.beginPath()
    ctx.arc(tipX, tipY, 3, 0, Math.PI * 2)
    ctx.fill()

    // Force vector (centripetal, toward center)
    const fAngle = Math.atan2(cy - py, cx - px)
    const fLen = 25
    ctx.strokeStyle = '#ffd93d'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(px, py)
    ctx.lineTo(px + fLen * Math.cos(fAngle), py + fLen * Math.sin(fAngle))
    ctx.stroke()
    ctx.fillStyle = '#ffd93d'
    const ftipX = px + fLen * Math.cos(fAngle)
    const ftipY = py + fLen * Math.sin(fAngle)
    ctx.beginPath()
    ctx.arc(ftipX, ftipY, 3, 0, Math.PI * 2)
    ctx.fill()

    // Info
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '11px Inter'
    ctx.textAlign = 'left'
    ctx.fillText(`F = qvB = ${(q * velocity * 1e6 * B * 1e14).toFixed(2)} ×10⁻¹⁴ N`, 10, 20)
    ctx.fillText(`r = mv/(qB) ∝ ${radius.toFixed(0)} px`, 10, 36)
    ctx.fillText(`ω = qB/m ∝ ${omega.toFixed(3)} rad/frame`, 10, 52)
    ctx.fillText(`B = ${B} T, v = ${velocity}×10⁶ m/s`, 10, 68)

    // Legend
    ctx.textAlign = 'right'
    ctx.fillStyle = '#00ff88'
    ctx.fillRect(w - 90, 12, 8, 8)
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '9px Inter'
    ctx.fillText('Velocity', w - 10, 20)
    ctx.fillStyle = '#ffd93d'
    ctx.fillRect(w - 90, 26, 8, 8)
    ctx.fillStyle = '#e2e8f0'
    ctx.fillText('Lorentz F', w - 10, 34)

    if (running) aniRef.current = requestAnimationFrame(draw)
  }, [B, velocity, running, color])

  useEffect(() => { draw() }, [draw])
  useEffect(() => { if (running) draw() }, [running, draw])

  useEffect(() => { trailRef.current = []; angleRef.current = 0 }, [B, velocity])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={240} style={{ width: '100%', height: 'auto', borderRadius: 8 }} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>B: {B} T</label>
          <input type="range" min={0.1} max={2} step={0.1} value={B} onChange={e => setB(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>v: {velocity}×10⁶ m/s</label>
          <input type="range" min={1} max={8} step={0.5} value={velocity} onChange={e => setVelocity(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
      </div>
      <button onClick={() => setRunning(r => !r)}
        style={{ marginTop: '0.5rem', padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#050811', fontWeight: 700, fontSize: '0.8rem', width: '100%' }}>
        {running ? '⏹ Pause' : '▶ Resume'}
      </button>
    </div>
  )
}

export default MagnetismSim

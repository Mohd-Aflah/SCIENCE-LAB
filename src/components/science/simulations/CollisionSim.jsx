import React, { useState, useEffect, useRef, useCallback } from 'react'

const CollisionSim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)
  const aniRef = useRef(null)

  const [m1, setM1] = useState(3)
  const [m2, setM2] = useState(1)
  const [v1, setV1] = useState(4)
  const [elastic, setElastic] = useState(true)
  const [running, setRunning] = useState(false)

  const b1Ref = useRef({ x: 80, v: 4 })
  const b2Ref = useRef({ x: 300, v: 0 })
  const collidedRef = useRef(false)

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)

    const r1 = 12 + m1 * 2, r2 = 12 + m2 * 2
    const groundY = h - 50

    // Ground
    ctx.fillStyle = '#1a2332'
    ctx.fillRect(0, groundY + 20, w, h - groundY)
    ctx.strokeStyle = '#334155'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(0, groundY + 20)
    ctx.lineTo(w, groundY + 20)
    ctx.stroke()

    if (running) {
      b1Ref.current.x += b1Ref.current.v * 0.8
      b2Ref.current.x += b2Ref.current.v * 0.8

      // Collision detection
      if (!collidedRef.current && b1Ref.current.x + r1 >= b2Ref.current.x - r2) {
        collidedRef.current = true
        if (elastic) {
          const v1f = ((m1 - m2) * v1) / (m1 + m2)
          const v2f = (2 * m1 * v1) / (m1 + m2)
          b1Ref.current.v = v1f
          b2Ref.current.v = v2f
        } else {
          const vf = (m1 * v1) / (m1 + m2)
          b1Ref.current.v = vf
          b2Ref.current.v = vf
        }
      }

      if (b1Ref.current.x > w + 40 || b2Ref.current.x > w + 40) {
        setRunning(false)
      }
    }

    // Ball 1
    ctx.beginPath()
    ctx.arc(b1Ref.current.x, groundY - r1 + 20, r1, 0, Math.PI * 2)
    ctx.fillStyle = '#ff6b6b'
    ctx.shadowColor = '#ff6b6b'
    ctx.shadowBlur = 10
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.fillStyle = '#fff'
    ctx.font = 'bold 10px Inter'
    ctx.textAlign = 'center'
    ctx.fillText(`${m1}kg`, b1Ref.current.x, groundY - r1 + 24)

    // Ball 2
    ctx.beginPath()
    ctx.arc(b2Ref.current.x, groundY - r2 + 20, r2, 0, Math.PI * 2)
    ctx.fillStyle = '#00ff88'
    ctx.shadowColor = '#00ff88'
    ctx.shadowBlur = 10
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.fillStyle = '#050811'
    ctx.font = 'bold 10px Inter'
    ctx.fillText(`${m2}kg`, b2Ref.current.x, groundY - r2 + 24)

    // Velocity arrows
    if (b1Ref.current.v !== 0) {
      const aLen = b1Ref.current.v * 8
      ctx.strokeStyle = '#ff6b6b'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(b1Ref.current.x, groundY - r1 * 2 - 5 + 20)
      ctx.lineTo(b1Ref.current.x + aLen, groundY - r1 * 2 - 5 + 20)
      ctx.stroke()
    }
    if (b2Ref.current.v !== 0) {
      const aLen = b2Ref.current.v * 8
      ctx.strokeStyle = '#00ff88'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(b2Ref.current.x, groundY - r2 * 2 - 5 + 20)
      ctx.lineTo(b2Ref.current.x + aLen, groundY - r2 * 2 - 5 + 20)
      ctx.stroke()
    }

    // Momentum bars
    const p1 = m1 * b1Ref.current.v
    const p2 = m2 * b2Ref.current.v
    const totalP = p1 + p2
    const maxP = m1 * v1 + 2
    const barX = 10, barY = 10, barW = 12, maxBarH = 50

    ctx.fillStyle = '#e2e8f0'
    ctx.font = '9px Inter'
    ctx.textAlign = 'center'

    ctx.fillStyle = '#ff6b6b44'
    ctx.fillRect(barX, barY, barW, maxBarH)
    ctx.fillStyle = '#ff6b6b'
    const p1H = Math.abs(p1 / maxP) * maxBarH
    ctx.fillRect(barX, barY + maxBarH - p1H, barW, p1H)

    ctx.fillStyle = '#00ff8844'
    ctx.fillRect(barX + 18, barY, barW, maxBarH)
    ctx.fillStyle = '#00ff88'
    const p2H = Math.abs(p2 / maxP) * maxBarH
    ctx.fillRect(barX + 18, barY + maxBarH - p2H, barW, p2H)

    ctx.fillStyle = `${color}44`
    ctx.fillRect(barX + 36, barY, barW, maxBarH)
    ctx.fillStyle = color
    const tpH = Math.abs(totalP / maxP) * maxBarH
    ctx.fillRect(barX + 36, barY + maxBarH - tpH, barW, tpH)

    ctx.fillStyle = '#e2e8f0'
    ctx.fillText('p₁', barX + 6, barY + maxBarH + 12)
    ctx.fillText('p₂', barX + 24, barY + maxBarH + 12)
    ctx.fillText('Σp', barX + 42, barY + maxBarH + 12)

    // Info
    ctx.textAlign = 'left'
    ctx.font = '11px Inter'
    ctx.fillText(`Type: ${elastic ? 'Elastic' : 'Perfectly Inelastic'}`, w - 170, 20)
    ctx.fillText(`p_total = ${totalP.toFixed(1)} kg·m/s`, w - 170, 36)
    ctx.fillText(`KE₁ = ${(0.5 * m1 * b1Ref.current.v ** 2).toFixed(1)} J`, w - 170, 52)
    ctx.fillText(`KE₂ = ${(0.5 * m2 * b2Ref.current.v ** 2).toFixed(1)} J`, w - 170, 68)

    if (running) aniRef.current = requestAnimationFrame(draw)
  }, [m1, m2, v1, elastic, running, color])

  useEffect(() => { draw() }, [draw])
  useEffect(() => { if (running) draw() }, [running, draw])

  const reset = () => {
    setRunning(false)
    b1Ref.current = { x: 80, v: v1 }
    b2Ref.current = { x: 300, v: 0 }
    collidedRef.current = false
  }

  useEffect(() => { reset(); draw() }, [m1, m2, v1, elastic])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={180} style={{ width: '100%', height: 'auto', borderRadius: 8 }} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>m₁: {m1} kg</label>
          <input type="range" min={1} max={10} step={1} value={m1} onChange={e => { setM1(+e.target.value); reset() }} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>m₂: {m2} kg</label>
          <input type="range" min={1} max={10} step={1} value={m2} onChange={e => { setM2(+e.target.value); reset() }} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>v₁: {v1} m/s</label>
          <input type="range" min={1} max={10} step={0.5} value={v1} onChange={e => { setV1(+e.target.value); reset() }} style={{ width: '100%', accentColor: color }} />
        </div>
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
        <button onClick={() => { setElastic(true); reset() }}
          style={{ flex: 1, padding: '0.3rem', borderRadius: 10, cursor: 'pointer', border: elastic ? `2px solid ${color}` : '1px solid var(--border)', background: elastic ? color + '22' : 'var(--panel)', color: elastic ? color : 'var(--text)', fontSize: '0.75rem', fontWeight: 600 }}>
          Elastic
        </button>
        <button onClick={() => { setElastic(false); reset() }}
          style={{ flex: 1, padding: '0.3rem', borderRadius: 10, cursor: 'pointer', border: !elastic ? `2px solid ${color}` : '1px solid var(--border)', background: !elastic ? color + '22' : 'var(--panel)', color: !elastic ? color : 'var(--text)', fontSize: '0.75rem', fontWeight: 600 }}>
          Inelastic
        </button>
      </div>
      <button onClick={() => { reset(); setTimeout(() => setRunning(true), 50) }}
        style={{ marginTop: '0.5rem', padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#050811', fontWeight: 700, fontSize: '0.8rem', width: '100%' }}>
        ▶ Launch Collision
      </button>
    </div>
  )
}

export default CollisionSim

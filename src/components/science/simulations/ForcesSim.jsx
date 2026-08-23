import React, { useState, useEffect, useRef, useCallback } from 'react'

const ForcesSim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)
  const aniRef = useRef(null)

  const [appliedForce, setAppliedForce] = useState(20)
  const [mass, setMass] = useState(5)
  const [friction, setFriction] = useState(0.3)
  const [running, setRunning] = useState(false)

  const posRef = useRef(50)
  const velRef = useRef(0)

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)

    const g = 9.81
    const N = mass * g
    const fFriction = friction * N
    const netForce = appliedForce - fFriction
    const acc = netForce / mass

    // Ground
    ctx.fillStyle = '#1a2332'
    ctx.fillRect(0, h - 30, w, 30)
    ctx.strokeStyle = '#334155'
    ctx.lineWidth = 1
    for (let x = 0; x < w; x += 15) {
      ctx.beginPath()
      ctx.moveTo(x, h - 30)
      ctx.lineTo(x - 8, h - 18)
      ctx.stroke()
    }

    if (running) {
      velRef.current += acc * 0.03
      if (netForce <= 0 && velRef.current <= 0) velRef.current = 0
      posRef.current += velRef.current * 2
      if (posRef.current > w + 60) { posRef.current = -60 }
      if (posRef.current < -60) posRef.current = -60
    }

    const bx = posRef.current, by = h - 70, bw = 60, bh = 40

    // Block
    ctx.fillStyle = color + '99'
    ctx.strokeStyle = color
    ctx.lineWidth = 2
    ctx.fillRect(bx, by, bw, bh)
    ctx.strokeRect(bx, by, bw, bh)

    // Mass label
    ctx.fillStyle = '#fff'
    ctx.font = 'bold 12px Inter'
    ctx.textAlign = 'center'
    ctx.fillText(`${mass} kg`, bx + bw / 2, by + bh / 2 + 4)

    // Applied force arrow
    const arrowLen = Math.abs(appliedForce) * 1.5
    ctx.strokeStyle = '#00ff88'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(bx, by + bh / 2)
    ctx.lineTo(bx + bw + arrowLen, by + bh / 2)
    ctx.stroke()
    ctx.fillStyle = '#00ff88'
    ctx.beginPath()
    ctx.moveTo(bx + bw + arrowLen + 8, by + bh / 2)
    ctx.lineTo(bx + bw + arrowLen - 4, by + bh / 2 - 6)
    ctx.lineTo(bx + bw + arrowLen - 4, by + bh / 2 + 6)
    ctx.fill()

    // Friction arrow (opposing)
    if (velRef.current > 0 || appliedForce > 0) {
      const fLen = Math.min(fFriction * 1.5, arrowLen)
      ctx.strokeStyle = '#ff6b6b'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(bx + bw / 2, by + bh + 5)
      ctx.lineTo(bx + bw / 2 - fLen, by + bh + 5)
      ctx.stroke()
      ctx.fillStyle = '#ff6b6b'
      ctx.beginPath()
      ctx.moveTo(bx + bw / 2 - fLen - 8, by + bh + 5)
      ctx.lineTo(bx + bw / 2 - fLen + 4, by + bh - 1)
      ctx.lineTo(bx + bw / 2 - fLen + 4, by + bh + 11)
      ctx.fill()
    }

    // Info
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '11px Inter'
    ctx.textAlign = 'left'
    ctx.fillText(`Applied: ${appliedForce.toFixed(1)} N`, 10, 20)
    ctx.fillText(`Friction: ${fFriction.toFixed(1)} N`, 10, 36)
    ctx.fillText(`Net Force: ${netForce.toFixed(1)} N`, 10, 52)
    ctx.fillText(`a = F/m = ${acc.toFixed(2)} m/s²`, 10, 68)
    ctx.fillText(`v = ${velRef.current.toFixed(2)} m/s`, 10, 84)

    // Legend
    ctx.fillStyle = '#00ff88'
    ctx.fillRect(w - 120, 12, 10, 10)
    ctx.fillStyle = '#e2e8f0'
    ctx.fillText('Applied', w - 106, 21)
    ctx.fillStyle = '#ff6b6b'
    ctx.fillRect(w - 120, 28, 10, 10)
    ctx.fillStyle = '#e2e8f0'
    ctx.fillText('Friction', w - 106, 37)

    if (running) {
      aniRef.current = requestAnimationFrame(draw)
    }
  }, [appliedForce, mass, friction, running, color])

  useEffect(() => { draw() }, [draw])
  useEffect(() => { if (running) draw() }, [running, draw])

  useEffect(() => {
    posRef.current = 50
    velRef.current = 0
    if (!running) draw()
  }, [appliedForce, mass, friction])

  const reset = () => { setRunning(false); posRef.current = 50; velRef.current = 0 }

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={200} style={{ width: '100%', height: 'auto', borderRadius: 8 }} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>Force: {appliedForce.toFixed(0)} N</label>
          <input type="range" min={0} max={100} step={1} value={appliedForce} onChange={e => { setAppliedForce(+e.target.value); reset() }} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>Mass: {mass.toFixed(1)} kg</label>
          <input type="range" min={1} max={20} step={0.5} value={mass} onChange={e => { setMass(+e.target.value); reset() }} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>μ: {friction.toFixed(2)}</label>
          <input type="range" min={0} max={1} step={0.05} value={friction} onChange={e => { setFriction(+e.target.value); reset() }} style={{ width: '100%', accentColor: color }} />
        </div>
      </div>
      <button onClick={() => setRunning(r => !r)}
        style={{ marginTop: '0.5rem', padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#050811', fontWeight: 700, fontSize: '0.8rem', width: '100%' }}>
        {running ? '⏹ Pause' : '▶ Apply Force'}
      </button>
    </div>
  )
}

export default ForcesSim

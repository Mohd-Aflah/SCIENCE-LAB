import React, { useState, useEffect, useRef, useCallback } from 'react'

const RotationSim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)
  const aniRef = useRef(null)

  const [torque, setTorque] = useState(5)
  const [radius, setRadius] = useState(0.5)
  const [mass, setMass] = useState(2)
  const [running, setRunning] = useState(false)

  const angleRef = useRef(0)
  const omegaRef = useRef(0)

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)

    const I = 0.5 * mass * radius * radius // solid disk
    const alpha = torque / I
    const cx = w / 2, cy = h / 2 + 10
    const displayR = 50 + radius * 50

    if (running) {
      omegaRef.current += alpha * 0.02
      if (omegaRef.current > 30) omegaRef.current = 30 // cap
      angleRef.current += omegaRef.current * 0.02
    }

    // Disk outline
    ctx.beginPath()
    ctx.arc(cx, cy, displayR, 0, Math.PI * 2)
    ctx.strokeStyle = color + '66'
    ctx.lineWidth = 3
    ctx.stroke()

    // Disk fill
    ctx.beginPath()
    ctx.arc(cx, cy, displayR, 0, Math.PI * 2)
    ctx.fillStyle = color + '15'
    ctx.fill()

    // Rotating markers (4 dots)
    for (let i = 0; i < 4; i++) {
      const a = angleRef.current + (i * Math.PI) / 2
      const mx = cx + displayR * 0.75 * Math.cos(a)
      const my = cy + displayR * 0.75 * Math.sin(a)
      ctx.beginPath()
      ctx.arc(mx, my, 5, 0, Math.PI * 2)
      ctx.fillStyle = i === 0 ? '#ff6b6b' : color
      ctx.fill()
    }

    // Rotation direction arrow
    const arrowR = displayR + 12
    ctx.strokeStyle = '#00ff88'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(cx, cy, arrowR, angleRef.current, angleRef.current + 0.8)
    ctx.stroke()

    // Center dot
    ctx.beginPath()
    ctx.arc(cx, cy, 4, 0, Math.PI * 2)
    ctx.fillStyle = '#fff'
    ctx.fill()

    // Torque arrow (curved)
    ctx.strokeStyle = '#ffd93d'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(cx, cy, displayR + 25, -0.5, 0.5)
    ctx.stroke()
    const tipA = 0.5
    ctx.fillStyle = '#ffd93d'
    ctx.beginPath()
    ctx.moveTo(cx + (displayR + 25) * Math.cos(tipA), cy + (displayR + 25) * Math.sin(tipA))
    ctx.lineTo(cx + (displayR + 20) * Math.cos(tipA + 0.15), cy + (displayR + 20) * Math.sin(tipA + 0.15))
    ctx.lineTo(cx + (displayR + 30) * Math.cos(tipA + 0.15), cy + (displayR + 30) * Math.sin(tipA + 0.15))
    ctx.fill()

    // Info
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '11px Inter'
    ctx.textAlign = 'left'
    ctx.fillText(`τ = ${torque.toFixed(1)} N·m`, 10, 20)
    ctx.fillText(`I = ½mr² = ${I.toFixed(3)} kg·m²`, 10, 36)
    ctx.fillText(`α = τ/I = ${alpha.toFixed(1)} rad/s²`, 10, 52)
    ctx.fillText(`ω = ${omegaRef.current.toFixed(2)} rad/s`, 10, 68)
    ctx.fillText(`KE = ½Iω² = ${(0.5 * I * omegaRef.current ** 2).toFixed(1)} J`, 10, 84)
    ctx.fillText(`L = Iω = ${(I * omegaRef.current).toFixed(2)} kg·m²/s`, 10, 100)

    if (running) aniRef.current = requestAnimationFrame(draw)
  }, [torque, radius, mass, running, color])

  useEffect(() => { draw() }, [draw])
  useEffect(() => { if (running) draw() }, [running, draw])

  const reset = () => {
    setRunning(false)
    angleRef.current = 0
    omegaRef.current = 0
  }

  useEffect(() => { reset(); draw() }, [torque, radius, mass])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={220} style={{ width: '100%', height: 'auto', borderRadius: 8 }} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>τ: {torque.toFixed(1)} N·m</label>
          <input type="range" min={0.5} max={20} step={0.5} value={torque} onChange={e => { setTorque(+e.target.value); reset() }} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>r: {radius.toFixed(2)} m</label>
          <input type="range" min={0.1} max={1.5} step={0.05} value={radius} onChange={e => { setRadius(+e.target.value); reset() }} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>m: {mass} kg</label>
          <input type="range" min={1} max={10} step={0.5} value={mass} onChange={e => { setMass(+e.target.value); reset() }} style={{ width: '100%', accentColor: color }} />
        </div>
      </div>
      <button onClick={() => setRunning(r => !r)}
        style={{ marginTop: '0.5rem', padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#050811', fontWeight: 700, fontSize: '0.8rem', width: '100%' }}>
        {running ? '⏹ Pause' : '▶ Apply Torque'}
      </button>
    </div>
  )
}

export default RotationSim

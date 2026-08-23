import React, { useState, useEffect, useRef, useCallback } from 'react'

const EnergySim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)
  const aniRef = useRef(null)

  const [height, setHeight] = useState(120)
  const [mass, setMass] = useState(2)
  const [running, setRunning] = useState(false)

  const posRef = useRef({ x: 0, y: 0 })
  const velRef = useRef({ x: 0, y: 0 })
  const phaseRef = useRef('slide') // slide, roll
  const g = 9.81

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)

    // Ramp geometry
    const rampTop = { x: 60, y: h - 30 - height }
    const rampBot = { x: 200, y: h - 30 }
    const groundEnd = { x: w - 20, y: h - 30 }

    // Draw ground
    ctx.fillStyle = '#1a2332'
    ctx.fillRect(0, h - 30, w, 30)

    // Draw ramp
    ctx.strokeStyle = '#475569'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(rampTop.x, rampTop.y)
    ctx.lineTo(rampBot.x, rampBot.y)
    ctx.lineTo(groundEnd.x, groundEnd.y)
    ctx.stroke()

    // Ramp surface
    ctx.fillStyle = '#1e293b'
    ctx.beginPath()
    ctx.moveTo(rampTop.x, rampTop.y)
    ctx.lineTo(rampBot.x, rampBot.y)
    ctx.lineTo(rampBot.x, h - 30)
    ctx.lineTo(rampTop.x, h - 30)
    ctx.fill()

    if (running) {
      if (phaseRef.current === 'slide') {
        const rampLen = Math.sqrt((rampBot.x - rampTop.x) ** 2 + (rampBot.y - rampTop.y) ** 2)
        const sinA = height / rampLen
        const cosA = (rampBot.x - rampTop.x) / rampLen
        const accAlongRamp = g * sinA
        const speed = Math.sqrt(velRef.current.x ** 2 + velRef.current.y ** 2)
        const newSpeed = speed + accAlongRamp * 0.04

        velRef.current.x = newSpeed * cosA
        velRef.current.y = newSpeed * sinA

        posRef.current.x += velRef.current.x * 0.8
        posRef.current.y += velRef.current.y * 0.8

        // Check if past ramp bottom
        if (posRef.current.x >= rampBot.x - rampTop.x) {
          phaseRef.current = 'roll'
          velRef.current.y = 0
          posRef.current.y = 0
        }
      } else {
        // Roll on ground with slight deceleration
        velRef.current.x *= 0.998
        posRef.current.x += velRef.current.x * 0.8
        if (posRef.current.x + rampTop.x > w + 20) {
          setRunning(false)
        }
      }
    }

    // Ball position
    let ballX, ballY
    if (phaseRef.current === 'slide') {
      const progress = posRef.current.x / (rampBot.x - rampTop.x)
      ballX = rampTop.x + posRef.current.x
      ballY = rampTop.y + progress * (rampBot.y - rampTop.y) - 12
    } else {
      ballX = rampBot.x + (posRef.current.x - (rampBot.x - rampTop.x))
      ballY = rampBot.y - 12
    }

    // Draw ball
    ctx.beginPath()
    ctx.arc(ballX, ballY, 12, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.shadowColor = color
    ctx.shadowBlur = 12
    ctx.fill()
    ctx.shadowBlur = 0

    // Energy calculations
    const currentH = Math.max(0, (rampBot.y - ballY - 12) / (rampBot.y - rampTop.y)) * height / 100
    const speed = Math.sqrt(velRef.current.x ** 2 + velRef.current.y ** 2)
    const PE = mass * g * currentH
    const KE = 0.5 * mass * speed ** 2 * 0.01
    const totalE = mass * g * (height / 100) + 0.1

    // Energy bars
    const barX = w - 80, barY = 20, barW = 22, maxBarH = 80
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '10px Inter'
    ctx.textAlign = 'center'

    // PE bar
    const peH = Math.min((PE / totalE) * maxBarH, maxBarH)
    ctx.fillStyle = '#ff6b6b44'
    ctx.fillRect(barX, barY, barW, maxBarH)
    ctx.fillStyle = '#ff6b6b'
    ctx.fillRect(barX, barY + maxBarH - peH, barW, peH)
    ctx.fillStyle = '#e2e8f0'
    ctx.fillText('PE', barX + barW / 2, barY + maxBarH + 14)

    // KE bar
    const keH = Math.min((KE / totalE) * maxBarH, maxBarH)
    ctx.fillStyle = '#00ff8844'
    ctx.fillRect(barX + 30, barY, barW, maxBarH)
    ctx.fillStyle = '#00ff88'
    ctx.fillRect(barX + 30, barY + maxBarH - keH, barW, keH)
    ctx.fillStyle = '#e2e8f0'
    ctx.fillText('KE', barX + 30 + barW / 2, barY + maxBarH + 14)

    // Labels
    ctx.textAlign = 'left'
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '11px Inter'
    ctx.fillText(`Height: ${(height / 100).toFixed(1)} m`, 10, 20)
    ctx.fillText(`Mass: ${mass} kg`, 10, 36)
    ctx.fillText(`Speed: ${speed.toFixed(1)} m/s`, 10, 52)
    ctx.fillText(`E_total = mgh = ${(mass * g * height / 100).toFixed(1)} J`, 10, 68)

    if (running) aniRef.current = requestAnimationFrame(draw)
  }, [height, mass, running, color])

  useEffect(() => { draw() }, [draw])
  useEffect(() => { if (running) draw() }, [running, draw])

  const reset = () => {
    setRunning(false)
    posRef.current = { x: 0, y: 0 }
    velRef.current = { x: 0, y: 0 }
    phaseRef.current = 'slide'
  }

  useEffect(() => { reset(); draw() }, [height, mass])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={220} style={{ width: '100%', height: 'auto', borderRadius: 8 }} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>Height: {(height / 100).toFixed(1)} m</label>
          <input type="range" min={40} max={160} step={5} value={height} onChange={e => { setHeight(+e.target.value); reset() }} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>Mass: {mass} kg</label>
          <input type="range" min={1} max={10} step={0.5} value={mass} onChange={e => { setMass(+e.target.value); reset() }} style={{ width: '100%', accentColor: color }} />
        </div>
      </div>
      <button onClick={() => { reset(); setTimeout(() => setRunning(true), 50) }}
        style={{ marginTop: '0.5rem', padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#050811', fontWeight: 700, fontSize: '0.8rem', width: '100%' }}>
        {running ? '⏹ Reset' : '▶ Release Ball'}
      </button>
    </div>
  )
}

export default EnergySim

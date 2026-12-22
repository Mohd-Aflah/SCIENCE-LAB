import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

const G = 9.81
const PX_PER_M = 100 // height slider is in px; label shows px / 100 as metres
const BALL_R = 12
const ROLL_DAMPING = 0.12 // 1/s, slight rolling resistance on the flat
const W = 460, H = 220

const geometry = (w, h, height) => {
  const rampTop = { x: 60, y: h - 30 - height }
  const rampBot = { x: 200, y: h - 30 }
  const groundEnd = { x: w - 20, y: h - 30 }
  const rampLenPx = Math.hypot(rampBot.x - rampTop.x, rampBot.y - rampTop.y)
  return { rampTop, rampBot, groundEnd, rampLenPx, rampLenM: rampLenPx / PX_PER_M, sinA: height / rampLenPx }
}

const renderEnergy = (ctx, s, { height, mass, color }) => {
  const w = W, h = H
  const { rampTop, rampBot, groundEnd, rampLenM } = geometry(w, h, height)

  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = 'rgba(0,0,0,0.4)'
  ctx.fillRect(0, 0, w, h)

  // Ground
  ctx.fillStyle = '#1a2332'
  ctx.fillRect(0, h - 30, w, 30)

  // Ramp
  ctx.strokeStyle = '#475569'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(rampTop.x, rampTop.y)
  ctx.lineTo(rampBot.x, rampBot.y)
  ctx.lineTo(groundEnd.x, groundEnd.y)
  ctx.stroke()

  ctx.fillStyle = '#1e293b'
  ctx.beginPath()
  ctx.moveTo(rampTop.x, rampTop.y)
  ctx.lineTo(rampBot.x, rampBot.y)
  ctx.lineTo(rampBot.x, h - 30)
  ctx.lineTo(rampTop.x, h - 30)
  ctx.fill()

  // Height dimension line with 0.5 m ticks
  const dimX = rampTop.x - 18
  ctx.strokeStyle = '#94a3b8'; ctx.fillStyle = '#94a3b8'; ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(dimX, rampTop.y); ctx.lineTo(dimX, h - 30)
  for (let m = 0; m * PX_PER_M <= height + 0.01; m += 0.5) {
    const y = h - 30 - m * PX_PER_M
    ctx.moveTo(dimX - 4, y); ctx.lineTo(dimX + 4, y)
  }
  ctx.stroke()
  ctx.font = font(9); ctx.textAlign = 'right'
  for (let m = 0.5; m * PX_PER_M <= height + 0.01; m += 0.5) ctx.fillText(`${m}`, dimX - 6, h - 30 - m * PX_PER_M + 3)
  ctx.textAlign = 'center'
  // Axis title sits left of the scale so the ball at the ramp top can't cover it
  ctx.save()
  ctx.translate(dimX - 20, h - 30 - (height * PX_PER_M) / 2)
  ctx.rotate(-Math.PI / 2)
  ctx.fillText('h (m)', 0, 0)
  ctx.restore()

  // 1 m scale bar on the ground
  ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.5
  const sbX = rampBot.x + 20, sbY = h - 10
  ctx.beginPath()
  ctx.moveTo(sbX, sbY - 4); ctx.lineTo(sbX, sbY); ctx.lineTo(sbX + PX_PER_M, sbY); ctx.lineTo(sbX + PX_PER_M, sbY - 4)
  ctx.stroke()
  ctx.fillText('1 m', sbX + PX_PER_M / 2, sbY - 4)

  // Contact point of the ball with the surface
  let contactX, contactY
  if (s.dist < rampLenM) {
    const f = s.dist / rampLenM
    contactX = rampTop.x + f * (rampBot.x - rampTop.x)
    contactY = rampTop.y + f * (rampBot.y - rampTop.y)
  } else {
    contactX = rampBot.x + (s.dist - rampLenM) * PX_PER_M
    contactY = rampBot.y
  }
  const ballX = contactX, ballY = contactY - BALL_R

  ctx.beginPath()
  ctx.arc(ballX, ballY, BALL_R, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.shadowColor = color
  ctx.shadowBlur = 12
  ctx.fill()
  ctx.shadowBlur = 0

  // Energies (SI units)
  const hM = height / PX_PER_M
  const currentH = Math.max(0, (rampBot.y - contactY) / PX_PER_M)
  const PE = mass * G * currentH
  const KE = 0.5 * mass * s.v ** 2
  const totalE = mass * G * hM
  const frac = e => (totalE > 0 ? Math.min(Math.max(e / totalE, 0), 1) : 0)

  const barX = w - 112, barY = 22, barW = 22, maxBarH = 80, step = 34
  ctx.textAlign = 'center'
  const bars = [['PE', PE, '#ff6b6b'], ['KE', KE, '#00ff88'], ['Total', PE + KE, '#e2e8f0']]
  bars.forEach(([name, e, c], i) => {
    const x = barX + i * step
    const bh = frac(e) * maxBarH
    ctx.fillStyle = c + '33'
    ctx.fillRect(x, barY, barW, maxBarH)
    ctx.fillStyle = c
    ctx.fillRect(x, barY + maxBarH - bh, barW, bh)
    ctx.font = font(10, 'bold')
    ctx.fillText(name, x + barW / 2, barY + maxBarH + 13)
    ctx.font = font(9)
    ctx.fillText(`${e.toFixed(1)} J`, x + barW / 2, barY + maxBarH + 25)
  })
  ctx.fillStyle = '#94a3b8'; ctx.font = font(9)
  ctx.fillText('Energy', barX + step + barW / 2, barY - 6)

  // Info text sits right of the ramp so a tall ramp's ball never covers it
  const infoX = rampBot.x + 15
  ctx.textAlign = 'left'
  ctx.fillStyle = '#e2e8f0'
  ctx.font = font(11)
  ctx.fillText(`Height: ${hM.toFixed(2)} m`, infoX, 20)
  ctx.fillText(`Mass: ${mass} kg`, infoX, 36)
  ctx.fillText(`Speed: ${s.v.toFixed(2)} m/s`, infoX, 52)
  ctx.fillText(`mgh = ${totalE.toFixed(1)} J`, infoX, 68)
  ctx.fillStyle = '#94a3b8'; ctx.font = font(10)
  ctx.fillText(`v_max = √(2gh) = ${Math.sqrt(2 * G * hM).toFixed(2)} m/s`, infoX, 84)
}

const EnergySim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)

  const [height, setHeight] = useState(120)
  const [mass, setMass] = useState(2)
  const [running, setRunning] = useState(false)
  const [resetCount, setResetCount] = useState(0)

  // dist: metres travelled along the track, v: speed (m/s)
  const simRef = useRef({ dist: 0, v: 0 })

  useEffect(() => {
    simRef.current = { dist: 0, v: 0 }
    setRunning(false)
  }, [height, mass])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)
    const params = { height, mass, color }
    renderEnergy(ctx, simRef.current, params)
    if (!running) return

    const { rampBot, rampLenM, sinA } = geometry(W, H, height)
    let raf
    let last = performance.now()
    const frame = now => {
      const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05)
      last = now
      const s = simRef.current
      if (s.dist < rampLenM) s.v += G * sinA * dt // frictionless incline: a = g sinθ
      else s.v *= Math.exp(-ROLL_DAMPING * dt)
      s.dist += s.v * dt
      renderEnergy(ctx, s, params)
      const x = rampBot.x + (s.dist - rampLenM) * PX_PER_M
      if (x - BALL_R > W) { s.done = true; setRunning(false); return }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [running, height, mass, color, resetCount])

  const reset = () => {
    simRef.current = { dist: 0, v: 0 }
    setRunning(false)
    setResetCount(c => c + 1)
  }

  const handleButton = () => {
    if (running) { setRunning(false); return } // pause
    if (simRef.current.done) simRef.current = { dist: 0, v: 0 }
    setRunning(true)
  }
  const paused = !running && simRef.current.dist > 0 && !simRef.current.done

  return (
    <div>
      <canvas ref={canvasRef} style={canvasStyle(W, H)} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>Height: {(height / 100).toFixed(2)} m</label>
          <input type="range" min={40} max={160} step={5} value={height} onChange={e => setHeight(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>Mass: {mass} kg</label>
          <input type="range" min={1} max={10} step={0.5} value={mass} onChange={e => setMass(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
        <button onClick={handleButton}
          style={{ flex: 1, padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#050811', fontWeight: 700, fontSize: '0.8rem' }}>
          {running ? '⏸ Pause' : paused ? '▶ Resume' : '▶ Release Ball'}
        </button>
        <button onClick={reset}
          style={{ padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: `1px solid ${color}`, background: 'transparent', color, fontWeight: 700, fontSize: '0.8rem' }}>
          ↺ Reset
        </button>
      </div>
    </div>
  )
}

export default EnergySim

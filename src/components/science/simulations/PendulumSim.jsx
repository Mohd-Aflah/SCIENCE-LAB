import React, { useState, useEffect, useRef, useCallback } from 'react'

const PendulumSim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)
  const aniRef = useRef(null)
  
  const [L, setL] = useState(1.0)
  const [g, setG] = useState(9.81)
  const [running, setRunning] = useState(false)
  
  const angleRef = useRef(Math.PI / 4) // 45 degrees initial
  const vRef = useRef(0)
  const tRef = useRef(0)
  
  const dt = 0.05 // Fixed time step

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height
    
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)

    const ox = w / 2, oy = 20
    const pxPerM = 120

    // Draw pivot
    ctx.beginPath()
    ctx.arc(ox, oy, 4, 0, Math.PI * 2)
    ctx.fillStyle = '#fff'
    ctx.fill()

    if (running) {
      // Simple Euler-Cromer integration for pendulum
      const acc = -(g / L) * Math.sin(angleRef.current)
      vRef.current += acc * dt
      angleRef.current += vRef.current * dt
      tRef.current += dt
    }

    const bobX = ox + L * pxPerM * Math.sin(angleRef.current)
    const bobY = oy + L * pxPerM * Math.cos(angleRef.current)

    // Draw string
    ctx.beginPath()
    ctx.moveTo(ox, oy)
    ctx.lineTo(bobX, bobY)
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'
    ctx.lineWidth = 2
    ctx.stroke()

    // Draw bob
    ctx.beginPath()
    ctx.arc(bobX, bobY, 15, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.shadowColor = color
    ctx.shadowBlur = 10
    ctx.fill()
    ctx.shadowBlur = 0

    // Energy bar chart
    const maxHeight = L * (1 - Math.cos(Math.PI / 4))
    const currentHeight = L * (1 - Math.cos(angleRef.current))
    const m = 1 // mass
    const PE = m * g * currentHeight
    const KE = 0.5 * m * (L * vRef.current) ** 2
    const TotalE = m * g * maxHeight

    // Draw charts
    const chartX = 20, chartY = h - 60, barW = 15, maxBarH = 40
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '10px Inter'
    ctx.fillText('PE', chartX, chartY + 12)
    ctx.fillText('KE', chartX + 25, chartY + 12)

    ctx.fillStyle = '#ff6b6b'
    ctx.fillRect(chartX, chartY, barW, - (PE / TotalE) * maxBarH)
    
    ctx.fillStyle = '#00ff88'
    ctx.fillRect(chartX + 25, chartY, barW, - (KE / TotalE) * maxBarH)

    // Labels
    ctx.fillStyle = '#e2e8f0'
    ctx.fillText(`Period (T) = ${(2 * Math.PI * Math.sqrt(L / g)).toFixed(2)} s`, w - 120, 20)

    if (running) {
      aniRef.current = requestAnimationFrame(draw)
    }
  }, [L, g, running, color])

  useEffect(() => { draw() }, [draw])
  useEffect(() => { if (running) draw() }, [running, draw])
  
  useEffect(() => {
    angleRef.current = Math.PI / 4
    vRef.current = 0
    tRef.current = 0
    if (!running) draw()
  }, [L, g, running, draw])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={200} style={{ width: '100%', height: 'auto', borderRadius: 8 }} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div>
          <label style={{ fontSize: '0.75rem', color, display: 'block', marginBottom: '0.1rem' }}>Length (L): {L.toFixed(2)} m</label>
          <input type="range" min={0.2} max={1.5} step={0.1} value={L} onChange={e => { setL(+e.target.value); setRunning(false) }} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.75rem', color, display: 'block', marginBottom: '0.1rem' }}>Gravity (g): {g.toFixed(1)} m/s²</label>
          <input type="range" min={1.6} max={25} step={0.1} value={g} onChange={e => { setG(+e.target.value); setRunning(false) }} style={{ width: '100%', accentColor: color }} />
        </div>
      </div>
      <button onClick={() => setRunning(r => !r)}
        style={{ marginTop: '0.5rem', padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#050811', fontWeight: 700, fontSize: '0.8rem', width: '100%' }}>
        {running ? '⏹ Pause' : '▶ Start Oscillation'}
      </button>
    </div>
  )
}

export default PendulumSim

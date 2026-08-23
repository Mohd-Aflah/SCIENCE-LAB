import React, { useState, useEffect, useRef, useCallback } from 'react'

const CircuitsSim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)

  const [voltage, setVoltage] = useState(12)
  const [resistance, setResistance] = useState(4)
  const [running, setRunning] = useState(true)

  const tRef = useRef(0)

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)

    const current = voltage / resistance
    const power = voltage * current

    if (running) tRef.current += 0.03

    // Circuit path
    const cx = w / 2, cy = h / 2
    const cw = 260, ch = 120

    // Wires
    ctx.strokeStyle = '#475569'
    ctx.lineWidth = 3
    ctx.beginPath()
    // Top wire
    ctx.moveTo(cx - cw / 2, cy - ch / 2)
    ctx.lineTo(cx + cw / 2, cy - ch / 2)
    // Right wire
    ctx.lineTo(cx + cw / 2, cy + ch / 2)
    // Bottom wire
    ctx.lineTo(cx - cw / 2, cy + ch / 2)
    // Left wire
    ctx.lineTo(cx - cw / 2, cy - ch / 2)
    ctx.stroke()

    // Battery (left side)
    const batX = cx - cw / 2, batY = cy
    ctx.fillStyle = 'rgba(0,0,0,0.6)'
    ctx.fillRect(batX - 15, batY - 20, 30, 40)
    ctx.strokeStyle = '#ffd93d'
    ctx.lineWidth = 2
    ctx.strokeRect(batX - 15, batY - 20, 30, 40)
    // Battery terminals
    ctx.strokeStyle = '#ffd93d'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(batX - 6, batY - 10)
    ctx.lineTo(batX - 6, batY + 10)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(batX + 6, batY - 5)
    ctx.lineTo(batX + 6, batY + 5)
    ctx.stroke()
    ctx.fillStyle = '#ffd93d'
    ctx.font = '9px Inter'
    ctx.textAlign = 'center'
    ctx.fillText(`${voltage}V`, batX, batY + 30)
    ctx.fillText('+', batX - 6, batY - 14)
    ctx.fillText('−', batX + 7, batY - 14)

    // Resistor (right side)
    const resX = cx + cw / 2, resY = cy
    ctx.fillStyle = 'rgba(0,0,0,0.6)'
    ctx.fillRect(resX - 15, resY - 15, 30, 30)
    ctx.strokeStyle = color
    ctx.lineWidth = 2
    ctx.strokeRect(resX - 15, resY - 15, 30, 30)
    // Zigzag inside
    ctx.strokeStyle = color
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(resX - 10, resY)
    ctx.lineTo(resX - 6, resY - 8)
    ctx.lineTo(resX - 2, resY + 8)
    ctx.lineTo(resX + 2, resY - 8)
    ctx.lineTo(resX + 6, resY + 8)
    ctx.lineTo(resX + 10, resY)
    ctx.stroke()
    ctx.fillStyle = color
    ctx.font = '9px Inter'
    ctx.fillText(`${resistance}Ω`, resX, resY + 28)

    // Animated current flow (electrons)
    const numDots = Math.max(4, Math.floor(current * 3))
    const speed = current * 0.15

    for (let i = 0; i < numDots; i++) {
      const phase = ((tRef.current * speed + i / numDots) % 1 + 1) % 1
      let dx, dy

      // Path: top-right, right-down, bottom-left, left-up
      if (phase < 0.25) {
        const t = phase / 0.25
        dx = cx - cw / 2 + t * cw
        dy = cy - ch / 2
      } else if (phase < 0.5) {
        const t = (phase - 0.25) / 0.25
        dx = cx + cw / 2
        dy = cy - ch / 2 + t * ch
      } else if (phase < 0.75) {
        const t = (phase - 0.5) / 0.25
        dx = cx + cw / 2 - t * cw
        dy = cy + ch / 2
      } else {
        const t = (phase - 0.75) / 0.25
        dx = cx - cw / 2
        dy = cy + ch / 2 - t * ch
      }

      ctx.beginPath()
      ctx.arc(dx, dy, 3, 0, Math.PI * 2)
      ctx.fillStyle = '#00ff88'
      ctx.shadowColor = '#00ff88'
      ctx.shadowBlur = 6
      ctx.fill()
      ctx.shadowBlur = 0
    }

    // Current direction arrow
    ctx.fillStyle = '#00ff88'
    ctx.font = '10px Inter'
    ctx.textAlign = 'center'
    ctx.fillText('I →', cx, cy - ch / 2 - 8)

    // Ammeter reading
    const meterX = cx, meterY = cy - ch / 2 + 25
    ctx.fillStyle = 'rgba(0,0,0,0.6)'
    ctx.strokeStyle = '#00ff88'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.arc(meterX, meterY, 14, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#00ff88'
    ctx.font = 'bold 9px Inter'
    ctx.fillText('A', meterX, meterY + 3)

    // Info panel
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '11px Inter'
    ctx.textAlign = 'left'
    ctx.fillText(`V = IR → I = V/R`, 10, 20)
    ctx.fillText(`I = ${voltage}/${resistance} = ${current.toFixed(2)} A`, 10, 36)
    ctx.fillText(`P = IV = ${power.toFixed(1)} W`, 10, 52)
    ctx.fillText(`P = I²R = ${(current * current * resistance).toFixed(1)} W`, 10, 68)

    if (running) requestAnimationFrame(draw)
  }, [voltage, resistance, running, color])

  useEffect(() => { draw() }, [draw])
  useEffect(() => { if (running) draw() }, [running, draw])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={220} style={{ width: '100%', height: 'auto', borderRadius: 8 }} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div>
          <label style={{ fontSize: '0.72rem', color: '#ffd93d', display: 'block' }}>Voltage: {voltage} V</label>
          <input type="range" min={1} max={24} step={1} value={voltage} onChange={e => setVoltage(+e.target.value)} style={{ width: '100%', accentColor: '#ffd93d' }} />
        </div>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>Resistance: {resistance} Ω</label>
          <input type="range" min={1} max={20} step={1} value={resistance} onChange={e => setResistance(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
      </div>
      <button onClick={() => setRunning(r => !r)}
        style={{ marginTop: '0.5rem', padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#050811', fontWeight: 700, fontSize: '0.8rem', width: '100%' }}>
        {running ? '⏹ Pause' : '▶ Run Circuit'}
      </button>
    </div>
  )
}

export default CircuitsSim

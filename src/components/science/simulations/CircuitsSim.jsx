import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

const MAX_DT = 0.05 // s, clamp for tab switches / slow frames
const W = 460, H = 220

const CircuitsSim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)

  const [voltage, setVoltage] = useState(12)
  const [resistance, setResistance] = useState(4)
  const [running, setRunning] = useState(true)

  // Position of the charge carriers around the loop (0..1)
  const phaseRef = useRef(0)

  const current = voltage / resistance
  const power = voltage * current

  const step = (dt) => {
    // Drift speed ∝ current (loops per second)
    phaseRef.current = (phaseRef.current + dt * 1.8 * current * 0.15) % 1
  }

  const render = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)
    const w = W, h = H

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)

    // Circuit loop (right of the info panel)
    const cx = w / 2 + 55, cy = h / 2 + 4
    const cw = 230, ch = 130
    const left = cx - cw / 2, right = cx + cw / 2, top = cy - ch / 2, bottom = cy + ch / 2

    // Wires
    ctx.strokeStyle = '#475569'
    ctx.lineWidth = 3
    ctx.strokeRect(left, top, cw, ch)

    // Animated conventional current (clockwise: out of + at the top of the battery,
    // along the top wire, down through the resistor, back along the bottom)
    const numDots = Math.max(4, Math.floor(current * 3))
    ctx.fillStyle = '#00ff88'
    ctx.shadowColor = '#00ff88'
    ctx.shadowBlur = 6
    ctx.beginPath()
    for (let i = 0; i < numDots; i++) {
      const phase = (phaseRef.current + i / numDots) % 1
      let dx, dy
      if (phase < 0.25) {
        const t = phase / 0.25
        dx = left + t * cw; dy = top
      } else if (phase < 0.5) {
        const t = (phase - 0.25) / 0.25
        dx = right; dy = top + t * ch
      } else if (phase < 0.75) {
        const t = (phase - 0.5) / 0.25
        dx = right - t * cw; dy = bottom
      } else {
        const t = (phase - 0.75) / 0.25
        dx = left; dy = bottom - t * ch
      }
      ctx.moveTo(dx + 3, dy)
      ctx.arc(dx, dy, 3, 0, Math.PI * 2)
    }
    ctx.fill()
    ctx.shadowBlur = 0

    // Battery on the left wire: long plate (+) on top, short plate (−) below
    const batX = left, batY = cy
    ctx.fillStyle = '#0b1020'
    ctx.fillRect(batX - 16, batY - 18, 32, 36)
    ctx.strokeStyle = '#ffd93d'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(batX - 13, batY - 5); ctx.lineTo(batX + 13, batY - 5)
    ctx.moveTo(batX - 7, batY + 5); ctx.lineTo(batX + 7, batY + 5)
    ctx.stroke()
    ctx.strokeStyle = '#475569'
    ctx.beginPath()
    ctx.moveTo(batX, batY - 18); ctx.lineTo(batX, batY - 5)
    ctx.moveTo(batX, batY + 5); ctx.lineTo(batX, batY + 18)
    ctx.stroke()
    ctx.fillStyle = '#ffd93d'
    ctx.font = font(11, 'bold')
    ctx.textAlign = 'left'
    ctx.fillText('+', batX + 16, batY - 4)
    ctx.fillText('−', batX + 16, batY + 12)
    ctx.textAlign = 'right'
    ctx.fillText(`${voltage} V`, batX - 20, batY + 4)

    // Resistor on the right wire (vertical zigzag)
    const resX = right, resY = cy
    ctx.fillStyle = '#0b1020'
    ctx.fillRect(resX - 12, resY - 22, 24, 44)
    ctx.strokeStyle = color
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(resX, resY - 22)
    ctx.lineTo(resX, resY - 15)
    for (let k = 0; k < 6; k++) ctx.lineTo(resX + (k % 2 === 0 ? 8 : -8), resY - 15 + (k + 0.5) * 5)
    ctx.lineTo(resX, resY + 15)
    ctx.lineTo(resX, resY + 22)
    ctx.stroke()
    ctx.fillStyle = color
    ctx.font = font(11, 'bold')
    ctx.textAlign = 'left'
    ctx.fillText(`${resistance} Ω`, resX + 16, resY + 4)

    // Ammeter in series on the top wire
    const meterX = cx, meterY = top
    ctx.fillStyle = '#0b1020'
    ctx.strokeStyle = '#00ff88'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(meterX, meterY, 13, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#00ff88'
    ctx.font = font(11, 'bold')
    ctx.textAlign = 'center'
    ctx.fillText('A', meterX, meterY + 4)
    ctx.fillText(`${current.toFixed(2)} A`, meterX, meterY - 19)

    // Current direction label
    ctx.font = font(10)
    ctx.fillText('I →', (meterX + right) / 2, top - 8)

    // Info panel
    ctx.fillStyle = '#e2e8f0'
    ctx.font = font(11)
    ctx.textAlign = 'left'
    ctx.fillText('Ohm: V = IR', 10, 20)
    ctx.fillText(`I = ${voltage} V / ${resistance} Ω`, 10, 38)
    ctx.fillText(`   = ${current.toFixed(2)} A`, 10, 54)
    ctx.fillText(`P = IV = ${power.toFixed(1)} W`, 10, 72)
    ctx.fillText(`P = I²R = ${(current * current * resistance).toFixed(1)} W`, 10, 88)
    ctx.fillStyle = '#94a3b8'
    ctx.font = font(10)
    ctx.fillText('● conventional current', 10, h - 24)
    ctx.fillText('  (+ → −; electrons go the other way)', 10, h - 10)
  }

  const stepRef = useRef(step)
  const renderRef = useRef(render)
  stepRef.current = step
  renderRef.current = render

  // One rAF loop while running, cancelled on pause/unmount
  useEffect(() => {
    if (!running) return undefined
    let raf = 0
    let last = performance.now()
    const loop = (now) => {
      const dt = Math.min(MAX_DT, Math.max(0, (now - last) / 1000))
      last = now
      stepRef.current(dt)
      renderRef.current()
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [running])

  // Repaint once after any change while paused
  useEffect(() => { if (!running) renderRef.current() })

  return (
    <div>
      <canvas ref={canvasRef} style={canvasStyle(W, H)} />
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
        {running ? '⏸ Pause' : '▶ Run Circuit'}
      </button>
    </div>
  )
}

export default CircuitsSim

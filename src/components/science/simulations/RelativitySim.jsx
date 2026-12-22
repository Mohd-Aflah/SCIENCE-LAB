import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

// Lab (stationary) frame is drawn in neutral white so it contrasts with any accent colour
const LAB_COLOR = '#e2e8f0'

const W = 460
const H = 250

// Lorentz transformations / special relativity
const RelativitySim = ({ color = '#8e44ad' }) => {
  const canvasRef = useRef(null)
  const [beta, setBeta] = useState(0.5) // v/c
  const [mode, setMode] = useState('timedilation')

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)
    const w = W, h = H

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)

    const gamma = 1 / Math.sqrt(1 - beta * beta)

    if (mode === 'timedilation') {
      // Show two clocks - stationary and moving
      const t_proper = 1.0 // lab-frame elapsed time Δt (s); the moving clock shows Δτ = Δt/γ

      const clockY = h / 2 + 8
      // Stationary frame
      const cx1 = w / 4, cx2 = (3 * w) / 4

      const drawClock = (cx, cy, r, angle, clr, label, timeLabel, timeVal) => {
        ctx.beginPath()
        ctx.arc(cx, cy, r, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(0,0,0,0.5)'
        ctx.fill()
        ctx.strokeStyle = clr
        ctx.lineWidth = 2
        ctx.stroke()

        // Hour markers
        ctx.strokeStyle = clr + '80'
        ctx.lineWidth = 1
        ctx.beginPath()
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2
          ctx.moveTo(cx + (r - 8) * Math.cos(a), cy + (r - 8) * Math.sin(a))
          ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a))
        }
        ctx.stroke()

        // Clock hand
        ctx.beginPath()
        ctx.moveTo(cx, cy)
        ctx.lineTo(cx + (r - 10) * Math.cos(angle - Math.PI / 2), cy + (r - 10) * Math.sin(angle - Math.PI / 2))
        ctx.strokeStyle = clr
        ctx.lineWidth = 2.5
        ctx.stroke()

        // Center dot
        ctx.beginPath()
        ctx.arc(cx, cy, 3, 0, Math.PI * 2)
        ctx.fillStyle = clr
        ctx.fill()

        ctx.fillStyle = '#e2e8f0'
        ctx.font = font(11, 'bold')
        ctx.textAlign = 'center'
        ctx.fillText(label, cx, cy + r + 18)
        ctx.fillStyle = clr
        ctx.font = font(10)
        ctx.fillText(`${timeLabel} = ${timeVal.toFixed(2)} s`, cx, cy + r + 32)
      }

      const tickAngle = Math.PI * 2 * 0.25 // quarter turn baseline
      drawClock(cx1, clockY, 55, tickAngle, LAB_COLOR, 'Lab clock', 'Δt', t_proper)
      drawClock(cx2, clockY, 55, tickAngle / gamma, color, `Moving clock (v = ${beta}c)`, 'Δτ', t_proper / gamma)

      // Rocket travelling to the right (motion is horizontal), exhaust trailing left
      const rocketY = clockY - 90
      ctx.fillStyle = color
      ctx.fillRect(cx2 - 22, rocketY - 7, 34, 14)
      ctx.beginPath()
      ctx.moveTo(cx2 + 12, rocketY - 7)
      ctx.lineTo(cx2 + 28, rocketY)
      ctx.lineTo(cx2 + 12, rocketY + 7)
      ctx.fill()
      ctx.fillStyle = '#ff6b6b'
      ctx.beginPath()
      ctx.moveTo(cx2 - 22, rocketY - 5)
      ctx.lineTo(cx2 - 38, rocketY)
      ctx.lineTo(cx2 - 22, rocketY + 5)
      ctx.fill()

      ctx.fillStyle = '#e2e8f0'
      ctx.font = font(11)
      ctx.textAlign = 'left'
      ctx.fillText('Time Dilation: Δt = γΔτ', 10, 20)
      ctx.fillText(`γ = 1/√(1-β²) = ${gamma.toFixed(3)}`, 10, 36)
      ctx.fillText(`β = v/c = ${beta}`, 10, 52)
      ctx.fillText(`Moving clock runs ${gamma.toFixed(2)}× slower`, 10, 68)

    } else if (mode === 'lengthcontraction') {
      // A rod in its rest frame vs the same rod measured while moving (1 px = 1 cm)
      const restLen = 200
      const contractedLen = restLen / gamma
      const midY = h / 2 + 10
      const left = w / 2 - restLen / 2

      // Dimension line with end ticks
      const dimLine = (x0, len, y, clr) => {
        ctx.strokeStyle = clr
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(x0, y); ctx.lineTo(x0 + len, y)
        ctx.moveTo(x0, y - 4); ctx.lineTo(x0, y + 4)
        ctx.moveTo(x0 + len, y - 4); ctx.lineTo(x0 + len, y + 4)
        ctx.stroke()
      }

      // Rest-frame rod
      ctx.fillStyle = '#00d4ff'
      ctx.fillRect(left, midY - 40, restLen, 18)
      dimLine(left, restLen, midY - 12, '#ffd93d')
      ctx.fillStyle = '#e2e8f0'
      ctx.font = font(10)
      ctx.textAlign = 'center'
      ctx.fillText(`L₀ = ${(restLen / 100).toFixed(2)} m (rod at rest)`, w / 2, midY - 46)

      // Moving rod (contracted along the motion only; height unchanged)
      ctx.fillStyle = color
      ctx.fillRect(left, midY + 22, contractedLen, 18)
      dimLine(left, contractedLen, midY + 48, color + 'cc')
      ctx.fillStyle = '#e2e8f0'
      ctx.textAlign = 'left'
      ctx.fillText(`L = L₀/γ = ${(contractedLen / 100).toFixed(2)} m`, left, midY + 64)
      ctx.fillStyle = '#94a3b8'
      ctx.fillText(`v = ${beta}c →`, left + contractedLen + 8, midY + 35)

      ctx.fillStyle = '#e2e8f0'
      ctx.font = font(11)
      ctx.textAlign = 'left'
      ctx.fillText('Length Contraction: L = L₀/γ', 10, 20)
      ctx.fillText(`γ = ${gamma.toFixed(3)}, β = ${beta}`, 10, 36)
      ctx.fillText(`L/L₀ = ${(1 / gamma * 100).toFixed(1)}% · only along the motion`, 10, 52)

    } else {
      // Spacetime diagram (Minkowski). Text lives in the left column, the diagram on the right.
      const gX = 196, gY = 24, gW = w - gX - 16, gH = h - 54

      // Same scale on both axes (x and ct), so light (x = ±ct) is at exactly 45°
      const span = Math.min(gW / 2, gH)
      const ox = gX + gW / 2, oy = gY + (gH + span) / 2
      const unit = span / 2 // 1 light-second (x) = 1 s of ct

      // Axes
      ctx.strokeStyle = '#475569'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(ox, oy - span)
      ctx.lineTo(ox, oy)
      ctx.moveTo(ox - span, oy)
      ctx.lineTo(ox + span, oy)
      ctx.stroke()

      // Ticks every unit on x and ct
      ctx.fillStyle = '#94a3b8'
      ctx.font = font(10)
      ctx.textAlign = 'center'
      ctx.beginPath()
      for (let k = -2; k <= 2; k++) {
        if (k === 0) continue
        ctx.moveTo(ox + k * unit, oy - 3); ctx.lineTo(ox + k * unit, oy + 3)
        ctx.fillText(`${k}`, ox + k * unit, oy + 14)
      }
      for (let k = 1; k <= 2; k++) {
        ctx.moveTo(ox - 3, oy - k * unit); ctx.lineTo(ox + 3, oy - k * unit)
      }
      ctx.stroke()
      ctx.textAlign = 'right'
      ctx.fillText('1', ox - 6, oy - unit + 4)
      ctx.fillText('2', ox - 6, oy - 2 * unit + 4)
      ctx.fillText('x (light-s)', ox + span, oy + 28)
      ctx.textAlign = 'center'
      ctx.fillText('ct (s)', ox, oy - span - 12)

      // Light cone
      ctx.strokeStyle = '#ffd93d88'
      ctx.lineWidth = 1.5
      ctx.setLineDash([4, 4])
      ctx.beginPath()
      ctx.moveTo(ox - span, oy - span)
      ctx.lineTo(ox, oy)
      ctx.lineTo(ox + span, oy - span)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.fillStyle = '#ffd93d'
      ctx.textAlign = 'right'
      ctx.fillText('light cone', ox - span + 50, oy - span - 8)

      // Invariant hyperbola (ct)² − x² = 1: every observer's clock reads 1 s where it crosses
      ctx.strokeStyle = '#ffffff33'
      ctx.lineWidth = 1
      ctx.beginPath()
      const xMax = Math.sqrt(span * span - unit * unit)
      for (let i = 0; i <= 60; i++) {
        const x = -xMax + (2 * xMax * i) / 60
        const ct = Math.sqrt(unit * unit + x * x)
        if (i === 0) ctx.moveTo(ox + x, oy - ct)
        else ctx.lineTo(ox + x, oy - ct)
      }
      ctx.stroke()

      // Moving observer: world line x = βct (its ct' axis)
      const tiltX = beta * span
      ctx.strokeStyle = color
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(ox, oy)
      ctx.lineTo(ox + tiltX, oy - span)
      ctx.stroke()
      // Moving frame's x' axis: ct = βx (line of simultaneity), mirror image about the light cone
      ctx.strokeStyle = color
      ctx.globalAlpha = 0.55
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(ox, oy)
      ctx.lineTo(ox + span, oy - beta * span)
      ctx.stroke()
      ctx.globalAlpha = 1

      // ct' = 1 s on the moving world line is at (x, ct) = (γβ, γ)
      if (gamma * unit <= span) {
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.arc(ox + gamma * beta * unit, oy - gamma * unit, 3.5, 0, Math.PI * 2)
        ctx.fill()
        const px = ox + gamma * beta * unit
        const label = 'τ = 1 s'
        const flip = px + 6 + ctx.measureText(label).width > w - 4
        ctx.textAlign = flip ? 'right' : 'left'
        ctx.fillText(label, flip ? px - 6 : px + 6, oy - gamma * unit + 4)
      }

      // Stationary observer world line (on the ct axis)
      ctx.strokeStyle = LAB_COLOR
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(ox, oy)
      ctx.lineTo(ox, oy - span)
      ctx.stroke()
      ctx.fillStyle = LAB_COLOR
      ctx.textAlign = 'right'
      ctx.fillText('stationary', ox - 6, oy - 1.5 * unit + 4)

      ctx.fillStyle = color
      ctx.textAlign = 'left'
      ctx.fillText("ct'", ox + tiltX + 5, oy - span + 10)
      ctx.fillText("x'", Math.min(ox + span + 4, w - 12), oy - beta * span + 4)

      ctx.fillStyle = '#e2e8f0'
      ctx.font = font(11)
      ctx.textAlign = 'left'
      ctx.fillText('Minkowski Diagram', 10, 20)
      ctx.fillText(`β = ${beta}, γ = ${gamma.toFixed(3)}`, 10, 38)
      ctx.font = font(10)
      ctx.fillStyle = '#cbd5e1'
      ctx.fillText('Dashed yellow: light, x = ±ct', 10, 58)
      ctx.fillText("Solid: moving world line x = βct", 10, 74)
      ctx.fillText("Thin: its x' axis, ct = βx", 10, 90)
      ctx.fillText('Grey curve: (ct)² − x² = 1 s²', 10, 106)
      ctx.fillText('(proper time 1 s for any observer)', 10, 120)
      ctx.fillStyle = color
      ctx.fillText(`Dot: moving clock reads τ = 1 s`, 10, 140)
      ctx.fillText(`when lab time ct = γ·1 s = ${gamma.toFixed(2)} s`, 10, 154)
      if (gamma * unit > span) ctx.fillText('(off the diagram at this β)', 10, 168)
    }
  }, [beta, mode, color])

  return (
    <div>
      <canvas ref={canvasRef} style={canvasStyle(W, H)} />
      <div style={{ marginTop: '0.5rem' }}>
        <label style={{ fontSize: '0.72rem', color, display: 'block' }}>β = v/c: {beta} (γ = {(1/Math.sqrt(1-beta*beta)).toFixed(3)})</label>
        <input type="range" min={0.01} max={0.99} step={0.01} value={beta} onChange={e => setBeta(+e.target.value)} style={{ width: '100%', accentColor: color }} />
      </div>
      <div style={{ display: 'flex', gap: '0.3rem', marginTop: '0.4rem' }}>
        {[['timedilation','⏰ Time Dilation'],['lengthcontraction','📏 Length Contraction'],['minkowski','📊 Spacetime']].map(([m, label]) => (
          <button key={m} onClick={() => setMode(m)}
            style={{ flex: 1, padding: '0.3rem', borderRadius: 8, cursor: 'pointer', fontSize: '0.68rem', fontWeight: 600,
              border: mode === m ? `2px solid ${color}` : '1px solid var(--border)',
              background: mode === m ? color + '22' : 'var(--panel)',
              color: mode === m ? color : 'var(--text)' }}>
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}

export default RelativitySim

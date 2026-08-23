import React, { useState, useEffect, useRef, useCallback } from 'react'

// Lorentz transformations / special relativity
const RelativitySim = ({ color = '#8e44ad' }) => {
  const canvasRef = useRef(null)
  const [beta, setBeta] = useState(0.5) // v/c
  const [mode, setMode] = useState('timedilation')

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)

    const gamma = 1 / Math.sqrt(1 - beta * beta)

    if (mode === 'timedilation') {
      // Show two clocks - stationary and moving
      const t_proper = 1.0 // proper time

      const clockY = h / 2
      // Stationary frame
      const cx1 = w / 4, cx2 = (3 * w) / 4

      const drawClock = (cx, cy, r, angle, clr, label, timeVal) => {
        ctx.beginPath()
        ctx.arc(cx, cy, r, 0, Math.PI * 2)
        ctx.strokeStyle = clr
        ctx.lineWidth = 2
        ctx.stroke()
        ctx.fillStyle = 'rgba(0,0,0,0.5)'
        ctx.fill()

        // Hour markers
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2
          ctx.beginPath()
          ctx.moveTo(cx + (r - 8) * Math.cos(a), cy + (r - 8) * Math.sin(a))
          ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a))
          ctx.strokeStyle = clr + '80'
          ctx.lineWidth = 1
          ctx.stroke()
        }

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
        ctx.font = 'bold 11px Inter'
        ctx.textAlign = 'center'
        ctx.fillText(label, cx, cy + r + 18)
        ctx.fillStyle = clr
        ctx.font = '10px Inter'
        ctx.fillText(`t = ${timeVal.toFixed(2)}s`, cx, cy + r + 32)
      }

      const tickAngle = Math.PI * 2 * 0.25 // quarter turn baseline
      drawClock(cx1, clockY, 55, tickAngle, '#00d4ff', 'Stationary Frame', t_proper)
      drawClock(cx2, clockY, 55, tickAngle / gamma, color, `Moving at β=${beta}`, t_proper / gamma)

      // Rocket
      const rocketY = clockY - 90
      ctx.fillStyle = color
      ctx.fillRect(cx2 - 20, rocketY, 40, 15)
      ctx.beginPath()
      ctx.moveTo(cx2 - 20, rocketY)
      ctx.lineTo(cx2, rocketY - 15)
      ctx.lineTo(cx2 + 20, rocketY)
      ctx.fill()
      // Flame
      ctx.fillStyle = '#ff6b6b'
      ctx.beginPath()
      ctx.moveTo(cx2 - 10, rocketY + 15)
      ctx.lineTo(cx2, rocketY + 30)
      ctx.lineTo(cx2 + 10, rocketY + 15)
      ctx.fill()

      ctx.fillStyle = '#e2e8f0'
      ctx.font = '11px Inter'
      ctx.textAlign = 'left'
      ctx.fillText('Time Dilation: Δt = γΔτ', 10, 20)
      ctx.fillText(`γ = 1/√(1-β²) = ${gamma.toFixed(3)}`, 10, 36)
      ctx.fillText(`β = v/c = ${beta}`, 10, 52)
      ctx.fillText(`Moving clock ticks ${gamma.toFixed(2)}× slower`, 10, 68)

    } else if (mode === 'lengthcontraction') {
      // A rod in rest frame vs contracted frame
      const restLen = 200
      const contractedLen = restLen / gamma

      const midY = h / 2

      // Rest frame rod
      ctx.fillStyle = '#00d4ff'
      ctx.fillRect(w / 2 - restLen / 2, midY - 60, restLen, 20)
      ctx.fillStyle = '#e2e8f0'
      ctx.font = '10px Inter'
      ctx.textAlign = 'center'
      ctx.fillText(`L₀ = ${restLen} units (rest)`, w / 2, midY - 68)

      // Contracted rod
      ctx.fillStyle = color
      ctx.fillRect(w / 2 - contractedLen / 2, midY, contractedLen, 20)
      ctx.fillStyle = '#e2e8f0'
      ctx.fillText(`L = L₀/γ = ${contractedLen.toFixed(1)} units (moving at β=${beta})`, w / 2, midY + 35)

      // Measurement arrows
      ctx.strokeStyle = '#ffd93d'
      ctx.lineWidth = 1
      // Rest
      ctx.beginPath()
      ctx.moveTo(w / 2 - restLen / 2, midY - 45)
      ctx.lineTo(w / 2 + restLen / 2, midY - 45)
      ctx.stroke()
      // Contracted
      ctx.strokeStyle = color + 'aa'
      ctx.beginPath()
      ctx.moveTo(w / 2 - contractedLen / 2, midY + 28)
      ctx.lineTo(w / 2 + contractedLen / 2, midY + 28)
      ctx.stroke()

      ctx.fillStyle = '#e2e8f0'
      ctx.font = '11px Inter'
      ctx.textAlign = 'left'
      ctx.fillText('Length Contraction: L = L₀/γ', 10, 20)
      ctx.fillText(`γ = ${gamma.toFixed(3)}, β = ${beta}`, 10, 36)
      ctx.fillText(`Contraction factor: ${(1 / gamma * 100).toFixed(1)}%`, 10, 52)
      ctx.fillText(`Only along direction of motion`, 10, 68)

    } else {
      // Spacetime diagram (Minkowski)
      const gX = 60, gY = 20, gW = w - 80, gH = h - 50
      const ox = gX + gW / 2, oy = gY + gH

      // Axes
      ctx.strokeStyle = '#475569'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(ox, gY)
      ctx.lineTo(ox, oy)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(gX, oy)
      ctx.lineTo(gX + gW, oy)
      ctx.stroke()

      ctx.fillStyle = '#94a3b8'
      ctx.font = '10px Inter'
      ctx.textAlign = 'center'
      ctx.fillText('x (space)', gX + gW, oy + 15)
      ctx.fillText('ct (time)', ox, gY - 5)

      // Light cone (45°)
      ctx.strokeStyle = '#ffd93d66'
      ctx.lineWidth = 1.5
      ctx.setLineDash([4, 4])
      ctx.beginPath()
      ctx.moveTo(ox, oy)
      ctx.lineTo(gX, gY)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(ox, oy)
      ctx.lineTo(gX + gW, gY)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.fillStyle = '#ffd93d'
      ctx.font = '9px Inter'
      ctx.fillText('light cone', gX + gW - 40, gY + 15)

      // World lines
      // Stationary observer
      ctx.strokeStyle = '#00d4ff'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(ox, oy)
      ctx.lineTo(ox, gY)
      ctx.stroke()
      ctx.fillStyle = '#00d4ff'
      ctx.font = '9px Inter'
      ctx.fillText('stationary', ox + 5, gY + 15)

      // Moving observer (tilted world line)
      const slope = beta
      const tiltX = slope * gH
      ctx.strokeStyle = color
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(ox, oy)
      ctx.lineTo(ox + tiltX, gY)
      ctx.stroke()
      ctx.fillStyle = color
      ctx.fillText(`β=${beta}`, ox + tiltX + 5, gY + 15)

      ctx.fillStyle = '#e2e8f0'
      ctx.font = '11px Inter'
      ctx.textAlign = 'left'
      ctx.fillText('Minkowski Spacetime Diagram', 10, 20)
      ctx.fillText('Yellow = light cone boundary', 10, 36)
      ctx.fillText('World line tilt = v/c = β', 10, 52)
      ctx.fillText(`γ = ${gamma.toFixed(3)}`, 10, 68)
    }
  }, [beta, mode, color])

  useEffect(() => { draw() }, [draw])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={250} style={{ width: '100%', height: 'auto', borderRadius: 8 }} />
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

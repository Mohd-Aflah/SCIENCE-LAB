import React, { useState, useRef, useCallback, useEffect } from 'react'

const OpticsSim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)

  const [n1, setN1] = useState(1.0)
  const [n2, setN2] = useState(1.5)
  const [angle, setAngle] = useState(30)

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)

    const midX = w / 2, midY = h / 2

    // Media
    ctx.fillStyle = 'rgba(0, 100, 200, 0.05)'
    ctx.fillRect(0, 0, midX, h)
    ctx.fillStyle = 'rgba(0, 100, 200, 0.15)'
    ctx.fillRect(midX, 0, midX, h)

    // Interface line
    ctx.strokeStyle = '#475569'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(midX, 0)
    ctx.lineTo(midX, h)
    ctx.stroke()

    // Normal line
    ctx.strokeStyle = 'rgba(255,255,255,0.2)'
    ctx.lineWidth = 1
    ctx.setLineDash([4, 4])
    ctx.beginPath()
    ctx.moveTo(midX - 100, midY)
    ctx.lineTo(midX + 100, midY)
    ctx.stroke()
    ctx.setLineDash([])

    ctx.fillStyle = 'rgba(255,255,255,0.3)'
    ctx.font = '9px Inter'
    ctx.textAlign = 'center'
    ctx.fillText('Normal', midX, midY - 5)

    // Snell's Law calculation
    const theta1 = (angle * Math.PI) / 180
    const sinTheta2 = (n1 * Math.sin(theta1)) / n2
    const totalInternalReflection = Math.abs(sinTheta2) > 1
    const theta2 = totalInternalReflection ? 0 : Math.asin(sinTheta2)

    // Incident ray
    const rayLen = 140
    const incX = midX - rayLen * Math.sin(theta1)
    const incY = midY - rayLen * Math.cos(theta1)

    // Rainbow spectrum for incident ray
    ctx.strokeStyle = '#ffd93d'
    ctx.lineWidth = 3
    ctx.shadowColor = '#ffd93d'
    ctx.shadowBlur = 6
    ctx.beginPath()
    ctx.moveTo(incX, incY)
    ctx.lineTo(midX, midY)
    ctx.stroke()
    ctx.shadowBlur = 0

    // Arrow on incident ray
    const arrowMidX = (incX + midX) / 2
    const arrowMidY = (incY + midY) / 2
    ctx.fillStyle = '#ffd93d'
    ctx.beginPath()
    ctx.arc(arrowMidX, arrowMidY, 4, 0, Math.PI * 2)
    ctx.fill()

    // Refracted ray
    if (!totalInternalReflection) {
      const refX = midX + rayLen * Math.sin(theta2)
      const refY = midY + rayLen * Math.cos(theta2)
      ctx.strokeStyle = '#00ff88'
      ctx.lineWidth = 3
      ctx.shadowColor = '#00ff88'
      ctx.shadowBlur = 6
      ctx.beginPath()
      ctx.moveTo(midX, midY)
      ctx.lineTo(refX, refY)
      ctx.stroke()
      ctx.shadowBlur = 0

      // Angle arc for refracted
      ctx.strokeStyle = '#00ff8866'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(midX, midY, 30, Math.PI / 2, Math.PI / 2 + theta2, false)
      ctx.stroke()
      ctx.fillStyle = '#00ff88'
      ctx.font = '10px Inter'
      ctx.textAlign = 'left'
      ctx.fillText(`θ₂=${(theta2 * 180 / Math.PI).toFixed(1)}°`, midX + 35, midY + 35)
    }

    // Reflected ray (always exists)
    const reflX = midX - rayLen * Math.sin(theta1)
    const reflY = midY + rayLen * Math.cos(theta1)
    const reflAlpha = totalInternalReflection ? 1 : 0.3
    ctx.strokeStyle = `rgba(255, 107, 107, ${reflAlpha})`
    ctx.lineWidth = totalInternalReflection ? 3 : 1.5
    ctx.beginPath()
    ctx.moveTo(midX, midY)
    ctx.lineTo(reflX, reflY)
    ctx.stroke()

    // Angle arcs
    ctx.strokeStyle = '#ffd93d66'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(midX, midY, 35, -Math.PI / 2, -Math.PI / 2 + theta1, false)
    ctx.stroke()

    // Angle label - incident
    ctx.fillStyle = '#ffd93d'
    ctx.font = '10px Inter'
    ctx.textAlign = 'right'
    ctx.fillText(`θ₁=${angle}°`, midX - 40, midY - 20)

    // Media labels
    ctx.font = '11px Inter'
    ctx.fillStyle = '#94a3b8'
    ctx.textAlign = 'center'
    ctx.fillText(`n₁ = ${n1.toFixed(2)}`, midX / 2, 20)
    ctx.fillText(`n₂ = ${n2.toFixed(2)}`, midX + midX / 2, 20)

    // Critical angle
    if (n1 > n2) {
      const critAngle = Math.asin(n2 / n1) * 180 / Math.PI
      ctx.fillStyle = '#ff6b6b'
      ctx.font = '10px Inter'
      ctx.textAlign = 'left'
      ctx.fillText(`Critical angle: ${critAngle.toFixed(1)}°`, 10, h - 30)
    }

    // TIR indicator
    if (totalInternalReflection) {
      ctx.fillStyle = '#ff6b6b'
      ctx.font = 'bold 11px Inter'
      ctx.textAlign = 'center'
      ctx.fillText('Total Internal Reflection!', w / 2, h - 10)
    }

    // Snell's law formula
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '11px Inter'
    ctx.textAlign = 'left'
    ctx.fillText(`n₁sin(θ₁) = n₂sin(θ₂)`, 10, 20)
    ctx.fillText(`${n1.toFixed(2)}×sin(${angle}°) = ${n2.toFixed(2)}×sin(θ₂)`, 10, 36)
    if (!totalInternalReflection) {
      ctx.fillText(`θ₂ = ${(theta2 * 180 / Math.PI).toFixed(1)}°`, 10, 52)
    }

    // Legend
    ctx.font = '9px Inter'
    ctx.fillStyle = '#ffd93d'
    ctx.fillRect(10, h - 55, 8, 8)
    ctx.fillStyle = '#e2e8f0'
    ctx.fillText('Incident', 22, h - 47)
    ctx.fillStyle = '#00ff88'
    ctx.fillRect(80, h - 55, 8, 8)
    ctx.fillStyle = '#e2e8f0'
    ctx.fillText('Refracted', 92, h - 47)
    ctx.fillStyle = '#ff6b6b'
    ctx.fillRect(160, h - 55, 8, 8)
    ctx.fillStyle = '#e2e8f0'
    ctx.fillText('Reflected', 172, h - 47)
  }, [n1, n2, angle, color])

  useEffect(() => { draw() }, [draw])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={260} style={{ width: '100%', height: 'auto', borderRadius: 8 }} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>n₁: {n1.toFixed(2)}</label>
          <input type="range" min={1} max={2.5} step={0.05} value={n1} onChange={e => setN1(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>n₂: {n2.toFixed(2)}</label>
          <input type="range" min={1} max={2.5} step={0.05} value={n2} onChange={e => setN2(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>θ₁: {angle}°</label>
          <input type="range" min={0} max={89} step={1} value={angle} onChange={e => setAngle(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
      </div>
    </div>
  )
}

export default OpticsSim

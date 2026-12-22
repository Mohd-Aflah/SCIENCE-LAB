import React, { useState, useRef, useEffect } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

const W = 460
const H = 260

// Angle-symbol placement: radius and the smallest angle whose wedge fits the symbol
const LABEL_R = 50
const RAY_LEGEND = [['#ffd93d', 'Incident'], ['#00ff88', 'Refracted'], ['#ff6b6b', 'Reflected']]
const WEDGE_MIN = (22 * Math.PI) / 180

const OpticsSim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)

  const [n1, setN1] = useState(1.0)
  const [n2, setN2] = useState(1.5)
  const [angle, setAngle] = useState(30)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)
    const w = W, h = H

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)

    // Vertical interface at midX; the normal is the horizontal line through (midX, midY)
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

    ctx.fillStyle = 'rgba(255,255,255,0.5)'
    ctx.font = font(10)
    ctx.textAlign = 'center'
    ctx.fillText('normal', midX + 80, midY - 5)

    // Snell's law: n₁ sin θ₁ = n₂ sin θ₂ (angles measured from the normal)
    const theta1 = (angle * Math.PI) / 180
    const sinTheta2 = (n1 * Math.sin(theta1)) / n2
    const totalInternalReflection = sinTheta2 > 1
    const theta2 = totalInternalReflection ? 0 : Math.asin(sinTheta2)

    const rayLen = 140

    // Incident ray: arrives from the upper-left at θ₁ to the normal
    const incX = midX - rayLen * Math.cos(theta1)
    const incY = midY - rayLen * Math.sin(theta1)
    ctx.strokeStyle = '#ffd93d'
    ctx.lineWidth = 3
    ctx.shadowColor = '#ffd93d'
    ctx.shadowBlur = 6
    ctx.beginPath()
    ctx.moveTo(incX, incY)
    ctx.lineTo(midX, midY)
    ctx.stroke()
    ctx.shadowBlur = 0

    // Marker on incident ray
    ctx.fillStyle = '#ffd93d'
    ctx.beginPath()
    ctx.arc((incX + midX) / 2, (incY + midY) / 2, 4, 0, Math.PI * 2)
    ctx.fill()

    // Refracted ray: continues into medium 2 at θ₂ below the normal
    if (!totalInternalReflection) {
      const refX = midX + rayLen * Math.cos(theta2)
      const refY = midY + rayLen * Math.sin(theta2)
      ctx.strokeStyle = '#00ff88'
      ctx.lineWidth = 3
      ctx.shadowColor = '#00ff88'
      ctx.shadowBlur = 6
      ctx.beginPath()
      ctx.moveTo(midX, midY)
      ctx.lineTo(refX, refY)
      ctx.stroke()
      ctx.shadowBlur = 0

      // Angle arc for refracted ray
      ctx.strokeStyle = '#00ff8866'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(midX, midY, 30, 0, theta2, false)
      ctx.stroke()
      // Short symbol only (value is in the info block); inside the wedge when it is wide
      // enough, otherwise just outside it, away from the ray.
      const a2 = theta2 >= WEDGE_MIN ? theta2 / 2 : theta2 + 0.23
      ctx.fillStyle = '#00ff88'
      ctx.font = font(11, 'bold')
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('θ₂', midX + LABEL_R * Math.cos(a2), midY + LABEL_R * Math.sin(a2))
      ctx.textBaseline = 'alphabetic'
    }

    // Reflected ray (mirror of the incident ray about the normal)
    const reflX = midX - rayLen * Math.cos(theta1)
    const reflY = midY + rayLen * Math.sin(theta1)
    ctx.strokeStyle = `rgba(255, 107, 107, ${totalInternalReflection ? 1 : 0.3})`
    ctx.lineWidth = totalInternalReflection ? 3 : 1.5
    ctx.beginPath()
    ctx.moveTo(midX, midY)
    ctx.lineTo(reflX, reflY)
    ctx.stroke()

    // Incident angle arc (from the normal, pointing left, up to the ray)
    ctx.strokeStyle = '#ffd93d66'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(midX, midY, 35, Math.PI, Math.PI + theta1, false)
    ctx.stroke()

    const a1 = theta1 >= WEDGE_MIN ? theta1 / 2 : theta1 + 0.23
    ctx.fillStyle = '#ffd93d'
    ctx.font = font(11, 'bold')
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('θ₁', midX - LABEL_R * Math.cos(a1), midY - LABEL_R * Math.sin(a1))
    ctx.textBaseline = 'alphabetic'

    // Rays occupy the upper-left (incident), lower-left (reflected) and lower-right
    // (refracted) quadrants within rayLen of the hit point, so text lives in the
    // upper-right quadrant, the top-left corner and the strips beyond the ray ends.

    // Medium 1 label — top-left corner (the incident ray only reaches this height at
    // θ₁ > 50°, and then it is already right of x ≈ 140)
    ctx.font = font(11)
    ctx.fillStyle = '#94a3b8'
    ctx.textAlign = 'left'
    ctx.fillText(`Medium 1: n₁ = ${n1.toFixed(2)}`, 10, 20)

    // Snell's law + medium 2 label — upper-right quadrant (always ray-free)
    const infoX = midX + 12
    ctx.fillStyle = '#e2e8f0'
    ctx.fillText(`n₁sin(θ₁) = n₂sin(θ₂)`, infoX, 20)
    ctx.fillText(`${n1.toFixed(2)}×sin(${angle}°) = ${n2.toFixed(2)}×sin(θ₂)`, infoX, 36)
    ctx.fillText(totalInternalReflection ? 'sin(θ₂) > 1 → no refracted ray' : `θ₁ = ${angle}°,  θ₂ = ${(theta2 * 180 / Math.PI).toFixed(1)}°`, infoX, 52)
    if (totalInternalReflection) {
      ctx.fillStyle = '#ff6b6b'
      ctx.font = font(11, 'bold')
      ctx.fillText('Total Internal Reflection!', infoX, 70)
    }
    ctx.font = font(11)
    ctx.fillStyle = '#94a3b8'
    ctx.textAlign = 'right'
    ctx.fillText(`Medium 2: n₂ = ${n2.toFixed(2)}`, w - 10, midY - 22)

    // Critical angle — bottom-left corner (reflected ray is right of x ≈ 140 down here)
    if (n1 > n2) {
      const critAngle = Math.asin(n2 / n1) * 180 / Math.PI
      ctx.fillStyle = '#ff6b6b'
      ctx.font = font(10)
      ctx.textAlign = 'left'
      ctx.fillText(`Critical angle θc = ${critAngle.toFixed(1)}°`, 10, h - 10)
    }

    // Legend — vertical column right of the refracted ray's end (x > midX + rayLen)
    ctx.font = font(10)
    ctx.textAlign = 'left'
    const legX = midX + rayLen + 14
    RAY_LEGEND.forEach(([c, label], i) => {
      const ly = h - 48 + i * 15
      ctx.fillStyle = c
      ctx.fillRect(legX, ly - 8, 8, 8)
      ctx.fillStyle = '#e2e8f0'
      ctx.fillText(label, legX + 12, ly)
    })
  }, [n1, n2, angle])

  return (
    <div>
      <canvas ref={canvasRef} style={canvasStyle(W, H)} />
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

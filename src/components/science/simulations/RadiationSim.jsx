import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

// Physical constants (SI)
const H_PLANCK = 6.626e-34
const C_LIGHT = 2.998e8
const K_B = 1.381e-23
const WIEN_B = 2.898e6 // nm·K

const LAMBDA_MIN = 50   // nm at left edge of graph
const LAMBDA_SPAN = 3000 // nm across graph width
const W = 460, H = 230

const TEMPERATURES = [3000, 4000, 5000, 6000, 7000]
const COLORS = ['#ff6b6b', '#ff8c42', '#ffd93d', '#e2e8f0', '#00d4ff']

// Planck spectral radiance B(λ, T)
const planck = (lambdaNm, T) => {
  const lam = lambdaNm * 1e-9
  const a = (2 * H_PLANCK * C_LIGHT * C_LIGHT) / (lam ** 5)
  const b = Math.expm1((H_PLANCK * C_LIGHT) / (lam * K_B * T))
  return a / b
}

// Peak of the hottest curve (all curves share this normalization)
const GLOBAL_MAX = Math.max(...TEMPERATURES.map(T => planck(WIEN_B / T, T)))

const SIGMA = 5.670e-8 // Stefan–Boltzmann constant, W/(m²·K⁴)

const renderRadiation = (ctx, temperature) => {
  const w = W, h = H

  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = 'rgba(0,0,0,0.4)'
  ctx.fillRect(0, 0, w, h)

  const graphX = 50, graphY = 14, graphW = w - 66, graphH = h - 62
  const baseY = graphY + graphH
  const xOf = nm => graphX + ((nm - LAMBDA_MIN) / LAMBDA_SPAN) * graphW
  const lambdaMax = WIEN_B / temperature // nm

  // Visible range background (same wavelength mapping as the curves)
  const visStartX = xOf(380)
  const visEndX = xOf(750)
  const grad = ctx.createLinearGradient(visStartX, 0, visEndX, 0)
  grad.addColorStop(0, 'rgba(119,0,255,0.22)')
  grad.addColorStop(0.15, 'rgba(0,0,255,0.22)')
  grad.addColorStop(0.3, 'rgba(0,255,255,0.22)')
  grad.addColorStop(0.5, 'rgba(0,255,0,0.22)')
  grad.addColorStop(0.55, 'rgba(255,255,0,0.22)')
  grad.addColorStop(0.7, 'rgba(255,119,0,0.22)')
  grad.addColorStop(1, 'rgba(255,0,0,0.22)')
  ctx.fillStyle = grad
  ctx.fillRect(visStartX, graphY, visEndX - visStartX, graphH)

  // Axes
  ctx.strokeStyle = '#64748b'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(graphX, graphY)
  ctx.lineTo(graphX, baseY)
  ctx.lineTo(graphX + graphW, baseY)
  ctx.stroke()

  // x ticks every 500 nm (labels skipped where they would collide with λ_max)
  const peakX = xOf(lambdaMax)
  ctx.font = font(10)
  ctx.textAlign = 'center'
  for (let nm = 500; nm <= LAMBDA_MIN + LAMBDA_SPAN; nm += 500) {
    const x = xOf(nm)
    ctx.strokeStyle = '#64748b'
    ctx.beginPath(); ctx.moveTo(x, baseY); ctx.lineTo(x, baseY + 4); ctx.stroke()
    ctx.strokeStyle = 'rgba(255,255,255,0.05)'
    ctx.beginPath(); ctx.moveTo(x, graphY); ctx.lineTo(x, baseY); ctx.stroke()
    if (Math.abs(x - peakX) > 40) { ctx.fillStyle = '#94a3b8'; ctx.fillText(String(nm), x, baseY + 14) }
  }
  ctx.fillStyle = '#cbd5e1'
  ctx.fillText('Wavelength λ (nm)', graphX + graphW / 2, baseY + 28)
  ctx.save()
  ctx.translate(graphX - 14, graphY + graphH / 2)
  ctx.rotate(-Math.PI / 2)
  ctx.fillText('Spectral radiance (relative)', 0, 0)
  ctx.restore()

  // Band labels
  ctx.font = font(11, 'bold')
  ctx.fillStyle = '#c4b5fd'
  ctx.textAlign = 'right'
  ctx.fillText('UV', visStartX - 4, baseY - 8)
  ctx.fillStyle = '#f8fafc'
  ctx.textAlign = 'center'
  ctx.fillText('Visible', (visStartX + visEndX) / 2, baseY - 8)
  ctx.fillStyle = '#fdba74'
  ctx.textAlign = 'left'
  ctx.fillText('Infrared →', visEndX + 6, baseY - 8)

  // Curves for multiple temperatures; selected one drawn last so it sits on top
  const order = TEMPERATURES.map((T, i) => i).sort((a, b) =>
    (TEMPERATURES[a] === temperature) - (TEMPERATURES[b] === temperature))
  order.forEach(ti => {
    const T = TEMPERATURES[ti]
    const isSelected = T === temperature
    ctx.strokeStyle = isSelected ? COLORS[ti] : COLORS[ti] + '70'
    ctx.lineWidth = isSelected ? 2.5 : 1.2
    ctx.beginPath()
    for (let i = 0; i <= graphW; i++) {
      const lambda = (i / graphW) * LAMBDA_SPAN + LAMBDA_MIN
      const normI = planck(lambda, T) / GLOBAL_MAX
      const px = graphX + i
      const py = baseY - normI * graphH * 0.9
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.stroke()
  })

  // Wien's peak marker for the selected temperature, labelled on the x axis
  if (peakX > graphX && peakX < graphX + graphW) {
    const peakY = baseY - (planck(lambdaMax, temperature) / GLOBAL_MAX) * graphH * 0.9
    ctx.strokeStyle = '#fff'
    ctx.setLineDash([3, 3])
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(peakX, peakY)
    ctx.lineTo(peakX, baseY)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.moveTo(peakX, baseY); ctx.lineTo(peakX - 5, baseY + 6); ctx.lineTo(peakX + 5, baseY + 6)
    ctx.fill()
    ctx.font = font(10, 'bold')
    ctx.textAlign = 'center'
    ctx.fillText(`λ_max ${lambdaMax.toFixed(0)}`, peakX, baseY + 16)
  }

  // Info
  ctx.fillStyle = '#e2e8f0'
  ctx.font = font(11)
  ctx.textAlign = 'right'
  ctx.fillText(`T = ${temperature} K   λ_max = ${lambdaMax.toFixed(0)} nm`, w - 12, 26)
  ctx.fillStyle = '#94a3b8'
  ctx.font = font(10)
  ctx.fillText('Wien: λ_max·T = 2.898×10⁶ nm·K', w - 12, 41)
  ctx.fillText(`Stefan–Boltzmann: σT⁴ = ${(SIGMA * temperature ** 4 / 1e6).toFixed(1)} MW/m²`, w - 12, 55)

  // Temperature legend with line swatches
  ctx.textAlign = 'left'
  const legX = graphX + graphW - 62
  TEMPERATURES.forEach((T, i) => {
    const y = 74 + i * 14
    const sel = T === temperature
    ctx.strokeStyle = sel ? COLORS[i] : COLORS[i] + 'b0'
    ctx.lineWidth = sel ? 2.5 : 1.5
    ctx.beginPath(); ctx.moveTo(legX, y - 4); ctx.lineTo(legX + 14, y - 4); ctx.stroke()
    ctx.fillStyle = sel ? COLORS[i] : '#cbd5e1'
    ctx.font = font(10, sel ? 'bold' : '')
    ctx.fillText(`${T} K`, legX + 19, y)
  })
}

const RadiationSim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)

  const [temperature, setTemperature] = useState(5000)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    renderRadiation(setupCanvas(canvas, W, H), temperature)
  }, [temperature])

  return (
    <div>
      <canvas ref={canvasRef} style={canvasStyle(W, H)} />
      <div style={{ marginTop: '0.5rem' }}>
        <label style={{ fontSize: '0.72rem', color, display: 'block' }}>Temperature: {temperature} K</label>
        <input type="range" min={3000} max={7000} step={1000} value={temperature} onChange={e => setTemperature(+e.target.value)} style={{ width: '100%', accentColor: color }} />
      </div>
    </div>
  )
}

export default RadiationSim

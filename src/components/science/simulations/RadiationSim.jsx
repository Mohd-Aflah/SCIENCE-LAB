import React, { useState, useEffect, useRef, useCallback } from 'react'

const RadiationSim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)

  const [temperature, setTemperature] = useState(5000)

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)

    const graphX = 50, graphY = 20, graphW = w - 70, graphH = h - 60

    // Axes
    ctx.strokeStyle = '#475569'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(graphX, graphY)
    ctx.lineTo(graphX, graphY + graphH)
    ctx.lineTo(graphX + graphW, graphY + graphH)
    ctx.stroke()

    ctx.fillStyle = '#94a3b8'
    ctx.font = '10px Inter'
    ctx.textAlign = 'center'
    ctx.fillText('Wavelength (nm)', graphX + graphW / 2, graphY + graphH + 16)
    ctx.save()
    ctx.translate(graphX - 16, graphY + graphH / 2)
    ctx.rotate(-Math.PI / 2)
    ctx.fillText('Intensity', 0, 0)
    ctx.restore()

    // Planck function (simplified)
    const h_planck = 6.626e-34
    const c = 3e8
    const k_B = 1.381e-23

    const planck = (lambda_nm, T) => {
      const lam = lambda_nm * 1e-9
      const a = (2 * h_planck * c * c) / (lam ** 5)
      const b = Math.exp((h_planck * c) / (lam * k_B * T)) - 1
      return a / b
    }

    // Find peak for normalization (Wien's law)
    const lambdaMax = 2898000 / temperature // in nm

    // Visible range background
    const visStart = (380 / 3000) * graphW
    const visEnd = (750 / 3000) * graphW
    const grad = ctx.createLinearGradient(graphX + visStart, 0, graphX + visEnd, 0)
    grad.addColorStop(0, 'rgba(119,0,255,0.1)')
    grad.addColorStop(0.15, 'rgba(0,0,255,0.1)')
    grad.addColorStop(0.3, 'rgba(0,255,255,0.1)')
    grad.addColorStop(0.5, 'rgba(0,255,0,0.1)')
    grad.addColorStop(0.55, 'rgba(255,255,0,0.1)')
    grad.addColorStop(0.7, 'rgba(255,119,0,0.1)')
    grad.addColorStop(1, 'rgba(255,0,0,0.1)')
    ctx.fillStyle = grad
    ctx.fillRect(graphX + visStart, graphY, visEnd - visStart, graphH)

    ctx.fillStyle = '#94a3b8'
    ctx.font = '8px Inter'
    ctx.fillText('UV', graphX + visStart - 15, graphY + graphH - 5)
    ctx.fillText('Visible', graphX + (visStart + visEnd) / 2, graphY + graphH - 5)
    ctx.fillText('IR', graphX + visEnd + 15, graphY + graphH - 5)

    // Draw curves for multiple temperatures
    const temperatures = [3000, 4000, 5000, 6000, 7000]
    const colors = ['#ff6b6b', '#ff8c42', '#ffd93d', '#e2e8f0', '#00d4ff']

    // Normalize to max of highest temp
    let globalMax = 0
    temperatures.forEach(T => {
      const peak = planck(2898000 / T, T)
      if (peak > globalMax) globalMax = peak
    })

    temperatures.forEach((T, ti) => {
      const isSelected = T === temperature
      ctx.strokeStyle = isSelected ? colors[ti] : colors[ti] + '40'
      ctx.lineWidth = isSelected ? 2.5 : 1
      ctx.beginPath()

      for (let i = 0; i < graphW; i++) {
        const lambda = (i / graphW) * 3000 + 50
        const intensity = planck(lambda, T)
        const normI = intensity / globalMax
        const px = graphX + i
        const py = graphY + graphH - normI * graphH * 0.9
        if (i === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.stroke()
    })

    // Wien's peak marker for selected temperature
    const peakX = graphX + ((lambdaMax - 50) / 3000) * graphW
    if (peakX > graphX && peakX < graphX + graphW) {
      ctx.strokeStyle = '#fff'
      ctx.setLineDash([3, 3])
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(peakX, graphY)
      ctx.lineTo(peakX, graphY + graphH)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.fillStyle = '#fff'
      ctx.font = '9px Inter'
      ctx.fillText(`λ_max=${lambdaMax.toFixed(0)}nm`, peakX + 5, graphY + 12)
    }

    // Info
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '11px Inter'
    ctx.textAlign = 'right'
    ctx.fillText(`T = ${temperature} K`, w - 15, 20)
    ctx.fillText(`λ_max = ${lambdaMax.toFixed(0)} nm`, w - 15, 36)
    ctx.fillText(`Wien: λ·T = 2.898×10⁶ nm·K`, w - 15, 52)

    // Temperature legend
    ctx.textAlign = 'left'
    temperatures.forEach((T, i) => {
      ctx.fillStyle = T === temperature ? colors[i] : colors[i] + '60'
      ctx.font = T === temperature ? 'bold 9px Inter' : '9px Inter'
      ctx.fillText(`${T}K`, graphX + graphW - 60, graphY + 15 + i * 12)
    })
  }, [temperature, color])

  useEffect(() => { draw() }, [draw])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={220} style={{ width: '100%', height: 'auto', borderRadius: 8 }} />
      <div style={{ marginTop: '0.5rem' }}>
        <label style={{ fontSize: '0.72rem', color, display: 'block' }}>Temperature: {temperature} K</label>
        <input type="range" min={3000} max={7000} step={1000} value={temperature} onChange={e => setTemperature(+e.target.value)} style={{ width: '100%', accentColor: color }} />
      </div>
    </div>
  )
}

export default RadiationSim

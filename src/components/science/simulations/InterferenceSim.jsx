import React, { useState, useRef, useCallback, useEffect } from 'react'

const InterferenceSim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)

  const [wavelength, setWavelength] = useState(600)
  const [slitDist, setSlitDist] = useState(0.1)
  const [screenDist, setScreenDist] = useState(2)

  const nmToColor = (nm) => {
    if (nm < 380) return '#7700ff'
    if (nm < 440) return `rgb(${Math.floor(255 * (440 - nm) / 60)}, 0, 255)`
    if (nm < 490) return `rgb(0, ${Math.floor(255 * (nm - 440) / 50)}, 255)`
    if (nm < 510) return `rgb(0, 255, ${Math.floor(255 * (510 - nm) / 20)})`
    if (nm < 580) return `rgb(${Math.floor(255 * (nm - 510) / 70)}, 255, 0)`
    if (nm < 645) return `rgb(255, ${Math.floor(255 * (645 - nm) / 65)}, 0)`
    return `rgb(255, 0, 0)`
  }

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.5)'
    ctx.fillRect(0, 0, w, h)

    const lightColor = nmToColor(wavelength)

    // Layout
    const sourceX = 30
    const slitX = 120
    const screenX = w - 60
    const centerY = h / 2

    // Light source
    ctx.beginPath()
    ctx.arc(sourceX, centerY, 6, 0, Math.PI * 2)
    ctx.fillStyle = lightColor
    ctx.shadowColor = lightColor
    ctx.shadowBlur = 15
    ctx.fill()
    ctx.shadowBlur = 0

    // Barrier with slits
    const slitSep = slitDist * 400 // visual
    ctx.fillStyle = '#334155'
    ctx.fillRect(slitX - 3, 0, 6, centerY - slitSep / 2 - 4)
    ctx.fillRect(slitX - 3, centerY - slitSep / 2 + 4, 6, slitSep - 8)
    ctx.fillRect(slitX - 3, centerY + slitSep / 2 + 4, 6, h - centerY - slitSep / 2)

    // Slit markers
    ctx.fillStyle = lightColor
    ctx.fillRect(slitX - 2, centerY - slitSep / 2 - 4, 4, 8)
    ctx.fillRect(slitX - 2, centerY + slitSep / 2 - 4, 4, 8)

    // Labels
    ctx.fillStyle = '#94a3b8'
    ctx.font = '8px Inter'
    ctx.textAlign = 'center'
    ctx.fillText('Source', sourceX, centerY + 20)
    ctx.fillText('Slits', slitX, 12)
    ctx.fillText('Screen', screenX, 12)

    // Wave fronts from slits to screen
    const numRays = 12
    for (let i = -numRays; i <= numRays; i++) {
      const screenY = centerY + i * 12
      const d1 = Math.sqrt((screenX - slitX) ** 2 + (screenY - (centerY - slitSep / 2)) ** 2)
      const d2 = Math.sqrt((screenX - slitX) ** 2 + (screenY - (centerY + slitSep / 2)) ** 2)
      const pathDiff = Math.abs(d2 - d1)
      const lambdaPx = (wavelength / 600) * 20
      const phase = (pathDiff / lambdaPx) * Math.PI * 2
      const intensity = Math.cos(phase / 2) ** 2

      ctx.strokeStyle = lightColor + Math.floor(intensity * 40).toString(16).padStart(2, '0')
      ctx.lineWidth = 0.5
      // Ray from slit 1
      ctx.beginPath()
      ctx.moveTo(slitX, centerY - slitSep / 2)
      ctx.lineTo(screenX, screenY)
      ctx.stroke()
      // Ray from slit 2
      ctx.beginPath()
      ctx.moveTo(slitX, centerY + slitSep / 2)
      ctx.lineTo(screenX, screenY)
      ctx.stroke()
    }

    // Interference pattern on screen
    const lambda = wavelength * 1e-9
    const d = slitDist * 1e-3
    const D = screenDist

    ctx.fillStyle = '#111'
    ctx.fillRect(screenX - 5, 20, 40, h - 40)

    for (let py = 20; py < h - 20; py++) {
      const y = (py - centerY) * 0.0005 / D
      const sinTheta = y
      const pathDiff = d * sinTheta
      const phase = (2 * Math.PI * pathDiff) / lambda
      const intensity = Math.cos(phase / 2) ** 2

      ctx.fillStyle = lightColor
      ctx.globalAlpha = intensity * 0.9
      ctx.fillRect(screenX - 3, py, 35, 1)
    }
    ctx.globalAlpha = 1

    // Intensity graph overlay
    ctx.strokeStyle = '#ffffff44'
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let py = 20; py < h - 20; py++) {
      const y = (py - centerY) * 0.0005 / D
      const sinTheta = y
      const pathDiff = d * sinTheta
      const phase = (2 * Math.PI * pathDiff) / lambda
      const intensity = Math.cos(phase / 2) ** 2
      const gx = screenX + 5 + intensity * 25
      if (py === 20) ctx.moveTo(gx, py)
      else ctx.lineTo(gx, py)
    }
    ctx.stroke()

    // Fringe spacing
    const fringeSpacing = (lambda * D * 1000) / d // in mm
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '11px Inter'
    ctx.textAlign = 'left'
    ctx.fillText(`d·sin(θ) = mλ`, 10, 20)
    ctx.fillText(`λ = ${wavelength} nm`, 10, 36)
    ctx.fillText(`d = ${slitDist} mm`, 10, 52)
    ctx.fillText(`Fringe spacing ≈ ${fringeSpacing.toFixed(2)} mm`, 10, 68)

    // Order labels
    ctx.font = '8px Inter'
    ctx.textAlign = 'right'
    ctx.fillStyle = '#94a3b8'
    ctx.fillText('m=0', screenX - 8, centerY + 3)
    const firstOrderY = (lambda * D) / d * 2000
    if (firstOrderY < h / 2 - 20) {
      ctx.fillText('m=1', screenX - 8, centerY - firstOrderY + 3)
      ctx.fillText('m=-1', screenX - 8, centerY + firstOrderY + 3)
    }
  }, [wavelength, slitDist, screenDist, color])

  useEffect(() => { draw() }, [draw])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={260} style={{ width: '100%', height: 'auto', borderRadius: 8 }} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>λ: {wavelength} nm</label>
          <input type="range" min={380} max={750} step={10} value={wavelength} onChange={e => setWavelength(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>d: {slitDist} mm</label>
          <input type="range" min={0.05} max={0.3} step={0.01} value={slitDist} onChange={e => setSlitDist(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>D: {screenDist} m</label>
          <input type="range" min={0.5} max={5} step={0.1} value={screenDist} onChange={e => setScreenDist(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
      </div>
    </div>
  )
}

export default InterferenceSim

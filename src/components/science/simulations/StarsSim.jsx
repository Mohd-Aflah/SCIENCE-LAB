import React, { useState, useRef, useCallback, useEffect } from 'react'

const StarsSim = ({ color = '#ff8c42' }) => {
  const canvasRef = useRef(null)
  const [hovered, setHovered] = useState(null)

  // H-R Diagram data (simplified)
  const stars = [
    // Main sequence
    { name: 'Sun', temp: 5778, lum: 1, type: 'MS', color: '#ffd93d', size: 5 },
    { name: 'Sirius A', temp: 9940, lum: 25, type: 'MS', color: '#aad4ff', size: 5 },
    { name: 'Vega', temp: 9600, lum: 40, type: 'MS', color: '#c0e0ff', size: 5 },
    { name: 'Proxima Cen', temp: 3042, lum: 0.0017, type: 'MS', color: '#ff6b6b', size: 3 },
    { name: 'Alpha Cen A', temp: 5790, lum: 1.5, type: 'MS', color: '#ffe066', size: 5 },
    { name: 'Rigel', temp: 12100, lum: 120000, type: 'SG', color: '#aaddff', size: 8 },
    { name: 'Betelgeuse', temp: 3500, lum: 126000, type: 'SG', color: '#ff4444', size: 10 },
    { name: 'Antares', temp: 3400, lum: 75000, type: 'SG', color: '#ff3333', size: 9 },
    // Red giants
    { name: 'Arcturus', temp: 4286, lum: 170, type: 'RG', color: '#ff9944', size: 7 },
    { name: 'Aldebaran', temp: 3910, lum: 518, type: 'RG', color: '#ff7733', size: 7 },
    { name: 'Pollux', temp: 4666, lum: 32, type: 'RG', color: '#ffaa55', size: 6 },
    // White dwarfs
    { name: 'Sirius B', temp: 25200, lum: 0.026, type: 'WD', color: '#eeeeff', size: 3 },
    { name: 'Procyon B', temp: 7740, lum: 0.00049, type: 'WD', color: '#ddddff', size: 3 },
  ]

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.5)'
    ctx.fillRect(0, 0, w, h)

    const graphX = 55, graphY = 25, graphW = w - 80, graphH = h - 70

    // Axes
    ctx.strokeStyle = '#475569'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(graphX, graphY)
    ctx.lineTo(graphX, graphY + graphH)
    ctx.lineTo(graphX + graphW, graphY + graphH)
    ctx.stroke()

    // Axis labels
    ctx.fillStyle = '#94a3b8'
    ctx.font = '10px Inter'
    ctx.textAlign = 'center'
    ctx.fillText('Temperature (K) - hotter →', graphX + graphW / 2, graphY + graphH + 16)

    // NOTE: H-R diagram has temperature DECREASING left to right
    // Temp labels (reversed)
    const temps = [30000, 10000, 7000, 5000, 3000]
    temps.forEach(t => {
      const x = graphX + (1 - (Math.log10(t) - Math.log10(2500)) / (Math.log10(35000) - Math.log10(2500))) * graphW
      ctx.fillText(`${t >= 10000 ? (t / 1000) + 'k' : t}`, x, graphY + graphH + 12)
      ctx.strokeStyle = '#33415544'
      ctx.beginPath()
      ctx.moveTo(x, graphY)
      ctx.lineTo(x, graphY + graphH)
      ctx.stroke()
    })

    ctx.save()
    ctx.translate(graphX - 16, graphY + graphH / 2)
    ctx.rotate(-Math.PI / 2)
    ctx.fillText('Luminosity (L☉) ↑', 0, 0)
    ctx.restore()

    // Luminosity labels
    const lums = [0.001, 0.1, 1, 100, 10000]
    lums.forEach(l => {
      const y = graphY + graphH - ((Math.log10(l) + 3) / 8) * graphH
      ctx.textAlign = 'right'
      ctx.fillText(l >= 1 ? l.toString() : l.toFixed(3), graphX - 5, y + 4)
      ctx.strokeStyle = '#33415544'
      ctx.beginPath()
      ctx.moveTo(graphX, y)
      ctx.lineTo(graphX + graphW, y)
      ctx.stroke()
    })

    // Main sequence band
    ctx.fillStyle = 'rgba(255,255,255,0.03)'
    ctx.beginPath()
    ctx.moveTo(graphX, graphY + 10)
    ctx.lineTo(graphX + graphW * 0.15, graphY + graphH * 0.3)
    ctx.lineTo(graphX + graphW * 0.95, graphY + graphH * 0.95)
    ctx.lineTo(graphX + graphW * 0.85, graphY + graphH)
    ctx.lineTo(graphX + graphW * 0.05, graphY + graphH * 0.45)
    ctx.lineTo(graphX, graphY + 20)
    ctx.fill()

    // Region labels
    ctx.fillStyle = 'rgba(255,255,255,0.12)'
    ctx.font = 'italic 10px Inter'
    ctx.textAlign = 'center'
    ctx.fillText('Supergiants', graphX + graphW * 0.5, graphY + 20)
    ctx.fillText('Main Sequence', graphX + graphW * 0.45, graphY + graphH * 0.55)
    ctx.fillText('Red Giants', graphX + graphW * 0.8, graphY + graphH * 0.25)
    ctx.fillText('White Dwarfs', graphX + graphW * 0.2, graphY + graphH - 10)

    // Plot stars
    stars.forEach((s, i) => {
      const x = graphX + (1 - (Math.log10(s.temp) - Math.log10(2500)) / (Math.log10(35000) - Math.log10(2500))) * graphW
      const y = graphY + graphH - ((Math.log10(s.lum) + 3) / 8) * graphH
      const isHov = hovered === i

      ctx.beginPath()
      ctx.arc(x, y, isHov ? s.size + 3 : s.size, 0, Math.PI * 2)
      ctx.fillStyle = s.color
      ctx.shadowColor = s.color
      ctx.shadowBlur = isHov ? 15 : 6
      ctx.fill()
      ctx.shadowBlur = 0

      if (isHov) {
        ctx.fillStyle = '#fff'
        ctx.font = 'bold 10px Inter'
        ctx.textAlign = 'left'
        ctx.fillText(s.name, x + s.size + 6, y - 4)
        ctx.font = '9px Inter'
        ctx.fillStyle = '#94a3b8'
        ctx.fillText(`T=${s.temp}K, L=${s.lum}L☉`, x + s.size + 6, y + 8)
      }
    })

    // Title
    ctx.fillStyle = '#e2e8f0'
    ctx.font = 'bold 12px Inter'
    ctx.textAlign = 'left'
    ctx.fillText('Hertzsprung-Russell Diagram', graphX, graphY - 8)
  }, [hovered, color])

  useEffect(() => { draw() }, [draw])

  const handleMouseMove = useCallback((e) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    const mx = (e.clientX - rect.left) * scaleX
    const my = (e.clientY - rect.top) * scaleY

    const graphX = 55, graphY = 25, graphW = canvas.width - 80, graphH = canvas.height - 70

    let found = null
    stars.forEach((s, i) => {
      const x = graphX + (1 - (Math.log10(s.temp) - Math.log10(2500)) / (Math.log10(35000) - Math.log10(2500))) * graphW
      const y = graphY + graphH - ((Math.log10(s.lum) + 3) / 8) * graphH
      const dist = Math.sqrt((mx - x) ** 2 + (my - y) ** 2)
      if (dist < s.size + 8) found = i
    })
    setHovered(found)
  }, [])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={280}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHovered(null)}
        style={{ width: '100%', height: 'auto', borderRadius: 8, cursor: 'pointer' }}
      />
      <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '0.4rem', textAlign: 'center' }}>
        Hover over stars to see their properties
      </div>
    </div>
  )
}

export default StarsSim

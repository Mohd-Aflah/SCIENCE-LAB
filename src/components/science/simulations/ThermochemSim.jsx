import React, { useState, useEffect, useRef } from 'react'

const ThermochemSim = ({ color = '#ff5500' }) => {
  const canvasRef = useRef(null)
  const [temp, setTemp] = useState(300)
  
  const draw = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height
    
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)
    
    // Axes
    const ox = 40, oy = h - 30
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(ox, 20)
    ctx.lineTo(ox, oy)
    ctx.lineTo(w - 20, oy)
    ctx.stroke()
    
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '10px Inter'
    ctx.fillText('Energy (E)', w / 2, oy + 20)
    
    ctx.save()
    ctx.translate(20, h / 2)
    ctx.rotate(-Math.PI / 2)
    ctx.fillText('Number of Particles', -40, 0)
    ctx.restore()
    
    // Maxwell-Boltzmann like curve
    // f(v) ~ v^2 * e^(-mv^2 / 2kT)
    // We'll simplify this to a shape parameter dependent on T
    
    ctx.beginPath()
    ctx.moveTo(ox, oy)
    const T = temp / 100 // scaled
    
    for (let x = 0; x < w - ox - 20; x += 2) {
      const v = x / 20
      // simplified MB distribution shape
      const y = (v * v) * Math.exp(-(v * v) / T) * (50 / Math.pow(T, 1.5))
      ctx.lineTo(ox + x, oy - y * 1.5)
    }
    
    ctx.strokeStyle = color
    ctx.lineWidth = 3
    ctx.stroke()
    
    // Fill under curve
    ctx.lineTo(w - 20, oy)
    ctx.lineTo(ox, oy)
    ctx.fillStyle = color + '44'
    ctx.fill()
    
    // Activation Energy line
    const eaX = 180
    ctx.strokeStyle = '#00ff88'
    ctx.setLineDash([5, 5])
    ctx.beginPath()
    ctx.moveTo(ox + eaX, oy)
    ctx.lineTo(ox + eaX, 20)
    ctx.stroke()
    ctx.setLineDash([])
    
    ctx.fillStyle = '#00ff88'
    ctx.fillText('Ea', ox + eaX + 5, 30)
  }

  useEffect(() => {
    draw()
  }, [temp, color])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={250} style={{ width: '100%', height: 'auto', borderRadius: 8, background: '#020205' }} />
      <div style={{ marginTop: '1rem' }}>
        <label style={{ fontSize: '0.8rem', color, display: 'block', marginBottom: '0.2rem' }}>Temperature: {temp} K</label>
        <input type="range" min={100} max={1000} step={10} value={temp} onChange={e => setTemp(+e.target.value)} style={{ width: '100%', accentColor: color }} />
      </div>
    </div>
  )
}

export default ThermochemSim

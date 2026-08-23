import React, { useState, useEffect, useRef } from 'react'

const KineticsSim = ({ color = '#00ff88' }) => {
  const canvasRef = useRef(null)
  const aniRef = useRef(null)
  const [rateConstant, setRateConstant] = useState(0.05)
  const [running, setRunning] = useState(false)
  const tRef = useRef(0)
  
  // A -> B
  const initialA = 100
  
  const draw = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height
    
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)
    
    const ox = 40, oy = h - 30
    
    // Axes
    ctx.strokeStyle = 'rgba(255,255,255,0.3)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(ox, 20)
    ctx.lineTo(ox, oy)
    ctx.lineTo(w - 20, oy)
    ctx.stroke()
    
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '10px Inter'
    ctx.fillText('Time (t)', w / 2, oy + 20)
    ctx.save()
    ctx.translate(20, h / 2)
    ctx.rotate(-Math.PI / 2)
    ctx.fillText('Concentration', -30, 0)
    ctx.restore()
    
    // Draw [A] and [B] curves up to tRef
    const maxT = 200
    
    ctx.lineWidth = 2
    
    // Reactant A
    ctx.beginPath()
    ctx.strokeStyle = '#ff0055'
    for (let t = 0; t <= tRef.current && t < maxT; t++) {
      const concA = initialA * Math.exp(-rateConstant * t)
      const x = ox + (t / maxT) * (w - ox - 20)
      const y = oy - (concA / 100) * (oy - 20)
      t === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
    }
    ctx.stroke()
    
    // Product B
    ctx.beginPath()
    ctx.strokeStyle = color
    for (let t = 0; t <= tRef.current && t < maxT; t++) {
      const concA = initialA * Math.exp(-rateConstant * t)
      const concB = initialA - concA
      const x = ox + (t / maxT) * (w - ox - 20)
      const y = oy - (concB / 100) * (oy - 20)
      t === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
    }
    ctx.stroke()
    
    // Legend
    ctx.fillStyle = '#ff0055'
    ctx.fillText('[Reactant A]', w - 90, 30)
    ctx.fillStyle = color
    ctx.fillText('[Product B]', w - 90, 45)
    
    if (running) {
      if (tRef.current < maxT) {
        tRef.current += 1
        aniRef.current = requestAnimationFrame(draw)
      } else {
        setRunning(false)
      }
    }
  }

  useEffect(() => {
    draw()
  }, [rateConstant, color, running])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={250} style={{ width: '100%', height: 'auto', borderRadius: 8, background: '#020205' }} />
      <div style={{ marginTop: '1rem' }}>
        <label style={{ fontSize: '0.8rem', color, display: 'block', marginBottom: '0.2rem' }}>Rate Constant (k): {rateConstant.toFixed(3)}</label>
        <input type="range" min={0.01} max={0.2} step={0.01} value={rateConstant} onChange={e => { setRateConstant(+e.target.value); tRef.current = 0; setRunning(false) }} style={{ width: '100%', accentColor: color }} />
      </div>
      <button onClick={() => { setRunning(r => !r); if (!running && tRef.current >= 200) tRef.current = 0 }} style={{ marginTop: '0.5rem', padding: '0.4rem 1rem', borderRadius: 16, cursor: 'pointer', border: '1px solid ' + color, background: 'transparent', color, fontWeight: 600, fontSize: '0.8rem', width: '100%' }}>
        {running ? '⏹ Stop' : '▶ Start Reaction'}
      </button>
    </div>
  )
}

export default KineticsSim

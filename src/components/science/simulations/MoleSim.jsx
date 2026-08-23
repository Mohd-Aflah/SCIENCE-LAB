import React, { useState, useEffect, useRef } from 'react'

const MoleSim = ({ color = '#ff0055' }) => {
  const canvasRef = useRef(null)
  const aniRef = useRef(null)
  const [moles, setMoles] = useState(1.0) // representing relative concentration
  const [running, setRunning] = useState(true)
  
  const draw = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height
    
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)
    
    // Draw beaker
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(40, 20)
    ctx.lineTo(40, h - 20)
    ctx.lineTo(w - 40, h - 20)
    ctx.lineTo(w - 40, 20)
    ctx.stroke()
    
    // Draw particles
    const numParticles = Math.floor(moles * 50)
    const time = Date.now() * 0.001
    
    ctx.fillStyle = color
    for (let i = 0; i < numParticles; i++) {
      // Pseudo-random deterministic movement
      const xOffset = Math.sin(time * (1 + i * 0.1) + i) * (w / 2 - 60)
      const yOffset = Math.cos(time * (1.2 + i * 0.1) + i) * (h / 2 - 40)
      
      const px = w / 2 + xOffset
      const py = h / 2 + yOffset
      
      ctx.beginPath()
      ctx.arc(px, py, 4, 0, Math.PI * 2)
      ctx.fill()
    }
    
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '12px Inter'
    ctx.fillText(`Particles: ~${numParticles} x 10²²`, 50, h - 30)
    ctx.fillText(`Moles (n): ${moles.toFixed(1)} mol`, 50, h - 50)
    
    if (running) {
      aniRef.current = requestAnimationFrame(draw)
    }
  }

  useEffect(() => {
    draw()
    return () => cancelAnimationFrame(aniRef.current)
  }, [moles, running, color])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={250} style={{ width: '100%', height: 'auto', borderRadius: 8, background: '#020205' }} />
      <div style={{ marginTop: '1rem' }}>
        <label style={{ fontSize: '0.8rem', color, display: 'block', marginBottom: '0.2rem' }}>Number of Moles (n): {moles.toFixed(1)}</label>
        <input type="range" min={0.1} max={5.0} step={0.1} value={moles} onChange={e => setMoles(+e.target.value)} style={{ width: '100%', accentColor: color }} />
      </div>
      <button onClick={() => setRunning(r => !r)} style={{ marginTop: '0.5rem', padding: '0.4rem 1rem', borderRadius: 16, cursor: 'pointer', border: '1px solid ' + color, background: 'transparent', color, fontWeight: 600, fontSize: '0.8rem', width: '100%' }}>
        {running ? '⏸ Pause Simulation' : '▶ Resume Simulation'}
      </button>
    </div>
  )
}

export default MoleSim

import React, { useState, useEffect, useRef } from 'react'

const ElectronConfigSim = ({ color = '#00ffff' }) => {
  const canvasRef = useRef(null)
  const aniRef = useRef(null)
  const [atomicNumber, setAtomicNumber] = useState(6) // Carbon by default
  const [running] = useState(true)
  
  const getShellCapacity = (n) => 2 * n * n
  
  const draw = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height
    
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)
    
    const cx = w / 2, cy = h / 2
    
    // Draw Nucleus
    ctx.beginPath()
    ctx.arc(cx, cy, 15, 0, Math.PI * 2)
    ctx.fillStyle = '#ffaa00'
    ctx.fill()
    ctx.fillStyle = '#000'
    ctx.font = '12px Inter'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(`+${atomicNumber}`, cx, cy)
    
    // Calculate shells
    let remaining = atomicNumber
    let n = 1
    const shells = []
    while (remaining > 0) {
      const cap = getShellCapacity(n)
      const inShell = Math.min(cap, remaining)
      shells.push(inShell)
      remaining -= inShell
      n++
    }
    
    const time = Date.now() * 0.001
    
    // Draw Shells and Electrons
    shells.forEach((count, idx) => {
      const radius = 35 + idx * 25
      
      // Orbit path
      ctx.beginPath()
      ctx.arc(cx, cy, radius, 0, Math.PI * 2)
      ctx.strokeStyle = 'rgba(255,255,255,0.15)'
      ctx.lineWidth = 1.5
      ctx.stroke()
      
      // Electrons
      ctx.fillStyle = color
      const speed = 1 / (idx + 1) // outer shells move slower
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * (i / count)) + (time * speed)
        const ex = cx + Math.cos(angle) * radius
        const ey = cy + Math.sin(angle) * radius
        
        ctx.beginPath()
        ctx.arc(ex, ey, 4, 0, Math.PI * 2)
        ctx.fill()
      }
    })
    
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '12px Inter'
    ctx.textAlign = 'left'
    ctx.fillText(`Z = ${atomicNumber}`, 10, 20)
    ctx.fillText(`Electron Config: [${shells.join(', ')}]`, 10, 40)
    
    if (running) {
      aniRef.current = requestAnimationFrame(draw)
    }
  }

  useEffect(() => {
    draw()
    return () => cancelAnimationFrame(aniRef.current)
  }, [atomicNumber, running, color])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={250} style={{ width: '100%', height: 'auto', borderRadius: 8, background: '#020205' }} />
      <div style={{ marginTop: '1rem' }}>
        <label style={{ fontSize: '0.8rem', color, display: 'block', marginBottom: '0.2rem' }}>Atomic Number (Z): {atomicNumber}</label>
        <input type="range" min={1} max={36} step={1} value={atomicNumber} onChange={e => setAtomicNumber(+e.target.value)} style={{ width: '100%', accentColor: color }} />
      </div>
    </div>
  )
}

export default ElectronConfigSim

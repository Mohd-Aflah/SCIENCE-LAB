import React, { useState, useEffect, useRef } from 'react'

const BondingSim = ({ color = '#ff00aa' }) => {
  const canvasRef = useRef(null)
  const aniRef = useRef(null)
  const [bondLength, setBondLength] = useState(1.5)
  
  const draw = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height
    
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)
    
    const cx = w / 2, cy = h / 2
    
    const time = Date.now() * 0.005
    // Vibrate based on bond length (shorter = stiffer = faster vibration)
    const vibrationAmp = (2.5 - bondLength) * 3
    const vibrationFreq = (2.5 - bondLength) * 0.5
    
    const offset = Math.sin(time * vibrationFreq) * vibrationAmp
    
    const px1 = cx - (bondLength * 40) - offset
    const px2 = cx + (bondLength * 40) + offset
    
    // Draw bond (spring-like or straight line)
    ctx.beginPath()
    ctx.moveTo(px1, cy)
    ctx.lineTo(px2, cy)
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'
    ctx.lineWidth = 4 + (2.5 - bondLength) * 2 // Thicker if shorter
    ctx.stroke()
    
    // Draw atoms
    ctx.beginPath()
    ctx.arc(px1, cy, 20, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.fill()
    
    ctx.beginPath()
    ctx.arc(px2, cy, 20, 0, Math.PI * 2)
    ctx.fillStyle = '#00ffff'
    ctx.fill()
    
    aniRef.current = requestAnimationFrame(draw)
  }

  useEffect(() => {
    draw()
    return () => cancelAnimationFrame(aniRef.current)
  }, [bondLength, color])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={200} style={{ width: '100%', height: 'auto', borderRadius: 8, background: '#020205' }} />
      <div style={{ marginTop: '1rem' }}>
        <label style={{ fontSize: '0.8rem', color, display: 'block', marginBottom: '0.2rem' }}>Bond Length (Internuclear Distance)</label>
        <input type="range" min={0.5} max={2.5} step={0.1} value={bondLength} onChange={e => setBondLength(+e.target.value)} style={{ width: '100%', accentColor: color }} />
      </div>
    </div>
  )
}

export default BondingSim

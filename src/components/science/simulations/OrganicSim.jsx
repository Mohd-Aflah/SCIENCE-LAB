import React, { useState, useEffect, useRef } from 'react'

const OrganicSim = ({ color = '#0ff' }) => {
  const canvasRef = useRef(null)
  const [chainLength, setChainLength] = useState(4) // Butane
  
  const getPrefix = (n) => {
    const prefixes = ['Meth', 'Eth', 'Prop', 'But', 'Pent', 'Hex', 'Hept', 'Oct', 'Non', 'Dec']
    return prefixes[n-1] || `C${n}`
  }
  
  const draw = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height
    
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)
    
    const cx = w / 2, cy = h / 2
    
    // Calculate total width of chain
    const segmentLength = 40
    const totalW = (chainLength - 1) * segmentLength
    const startX = cx - totalW / 2
    
    // Draw bonds
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'
    ctx.lineWidth = 3
    ctx.beginPath()
    for (let i = 0; i < chainLength - 1; i++) {
      const x1 = startX + i * segmentLength
      const y1 = cy + (i % 2 === 0 ? 15 : -15)
      const x2 = startX + (i + 1) * segmentLength
      const y2 = cy + ((i+1) % 2 === 0 ? 15 : -15)
      ctx.moveTo(x1, y1)
      ctx.lineTo(x2, y2)
    }
    ctx.stroke()
    
    // Draw Carbon atoms
    for (let i = 0; i < chainLength; i++) {
      const x = startX + i * segmentLength
      const y = cy + (i % 2 === 0 ? 15 : -15)
      
      ctx.beginPath()
      ctx.arc(x, y, 12, 0, Math.PI * 2)
      ctx.fillStyle = '#111'
      ctx.fill()
      ctx.lineWidth = 2
      ctx.strokeStyle = color
      ctx.stroke()
      
      ctx.fillStyle = color
      ctx.font = '12px Inter'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('C', x, y)
    }
    
    // Info
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '14px Inter'
    ctx.textAlign = 'left'
    ctx.fillText(`${getPrefix(chainLength)}ane`, 20, 30)
    ctx.font = '12px Inter'
    ctx.fillText(`Formula: C${chainLength}H${chainLength*2 + 2}`, 20, 50)
  }

  useEffect(() => {
    draw()
  }, [chainLength, color])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={200} style={{ width: '100%', height: 'auto', borderRadius: 8, background: '#020205' }} />
      <div style={{ marginTop: '1rem' }}>
        <label style={{ fontSize: '0.8rem', color, display: 'block', marginBottom: '0.2rem' }}>Carbon Chain Length: {chainLength}</label>
        <input type="range" min={1} max={10} step={1} value={chainLength} onChange={e => setChainLength(+e.target.value)} style={{ width: '100%', accentColor: color }} />
      </div>
    </div>
  )
}

export default OrganicSim

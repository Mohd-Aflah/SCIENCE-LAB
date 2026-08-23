import React, { useState, useEffect, useRef, useCallback } from 'react'

const EFieldSim = ({ color = '#ffd93d' }) => {
  const canvasRef = useRef(null)
  const [charges, setCharges] = useState([
    { x: 150, y: 100, q: 1 },
    { x: 300, y: 100, q: -1 }
  ])
  const [selectedCharge, setSelectedCharge] = useState(null)

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height
    
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = `${color}22`
    ctx.strokeRect(0.5, 0.5, w - 1, h - 1)

    // Draw field vectors
    const res = 25
    for (let x = 0; x < w; x += res) {
      for (let y = 0; y < h; y += res) {
        let Ex = 0, Ey = 0
        
        charges.forEach(c => {
          const dx = x - c.x
          const dy = y - c.y
          const r2 = dx*dx + dy*dy
          if (r2 < 100) return // avoid infinity
          
          const E = c.q / r2
          const r = Math.sqrt(r2)
          Ex += E * (dx / r)
          Ey += E * (dy / r)
        })
        
        const Emag = Math.sqrt(Ex*Ex + Ey*Ey)
        if (Emag > 0.0001) {
          const len = Math.min(15, Emag * 100000) // scale vector length
          const alpha = Math.min(1, Emag * 50000)
          
          ctx.strokeStyle = `rgba(255,255,255,${alpha * 0.5})`
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.lineTo(x + (Ex/Emag)*len, y + (Ey/Emag)*len)
          ctx.stroke()
          
          // arrowhead
          ctx.fillStyle = `rgba(255,255,255,${alpha * 0.7})`
          ctx.beginPath()
          ctx.arc(x + (Ex/Emag)*len, y + (Ey/Emag)*len, 1.5, 0, Math.PI*2)
          ctx.fill()
        }
      }
    }

    // Draw charges
    charges.forEach((c, i) => {
      ctx.beginPath()
      ctx.arc(c.x, c.y, 12, 0, Math.PI * 2)
      ctx.fillStyle = c.q > 0 ? '#ef4444' : '#3b82f6'
      
      if (selectedCharge === i) {
        ctx.shadowColor = '#fff'
        ctx.shadowBlur = 15
      }
      
      ctx.fill()
      ctx.shadowBlur = 0
      
      ctx.fillStyle = '#fff'
      ctx.font = '12px bold Inter'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(c.q > 0 ? '+' : '-', c.x, c.y + 1)
    })
    
  }, [charges, selectedCharge])

  useEffect(() => { draw() }, [draw])

  const handleMouseDown = (e) => {
    const rect = canvasRef.current.getBoundingClientRect()
    // adjust for scaling if css width != canvas width
    const scaleX = canvasRef.current.width / rect.width
    const scaleY = canvasRef.current.height / rect.height
    
    const x = (e.clientX - rect.left) * scaleX
    const y = (e.clientY - rect.top) * scaleY
    
    const clicked = charges.findIndex(c => Math.hypot(c.x - x, c.y - y) < 20)
    if (clicked !== -1) setSelectedCharge(clicked)
  }

  const handleMouseMove = (e) => {
    if (selectedCharge === null) return
    const rect = canvasRef.current.getBoundingClientRect()
    const scaleX = canvasRef.current.width / rect.width
    const scaleY = canvasRef.current.height / rect.height
    
    const x = (e.clientX - rect.left) * scaleX
    const y = (e.clientY - rect.top) * scaleY
    
    const newCharges = [...charges]
    newCharges[selectedCharge] = { ...newCharges[selectedCharge], x, y }
    setCharges(newCharges)
  }

  const handleMouseUp = () => setSelectedCharge(null)

  return (
    <div>
      <div style={{ position: 'relative' }}>
        <canvas 
          ref={canvasRef} width={460} height={250} 
          style={{ width: '100%', height: 'auto', borderRadius: 8, cursor: selectedCharge !== null ? 'grabbing' : 'grab' }} 
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        />
        <div style={{ position: 'absolute', top: 10, left: 10, background: 'rgba(0,0,0,0.5)', padding: '4px 8px', borderRadius: 4, fontSize: '0.7rem', pointerEvents: 'none' }}>
          Drag charges to move them
        </div>
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
        <button onClick={() => setCharges([...charges, { x: Math.random()*300+50, y: Math.random()*150+50, q: 1 }])}
          style={{ flex: 1, padding: '0.35rem', borderRadius: 16, border: 'none', background: 'rgba(239, 68, 68, 0.2)', color: '#ef4444', cursor: 'pointer', fontSize: '0.8rem' }}>
          + Add Positive
        </button>
        <button onClick={() => setCharges([...charges, { x: Math.random()*300+50, y: Math.random()*150+50, q: -1 }])}
          style={{ flex: 1, padding: '0.35rem', borderRadius: 16, border: 'none', background: 'rgba(59, 130, 246, 0.2)', color: '#3b82f6', cursor: 'pointer', fontSize: '0.8rem' }}>
          - Add Negative
        </button>
        <button onClick={() => setCharges([])}
          style={{ padding: '0.35rem 1rem', borderRadius: 16, border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: '#e2e8f0', cursor: 'pointer', fontSize: '0.8rem' }}>
          Clear
        </button>
      </div>
    </div>
  )
}

export default EFieldSim

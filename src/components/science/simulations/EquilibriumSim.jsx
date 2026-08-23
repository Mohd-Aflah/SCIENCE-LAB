import React, { useState, useEffect, useRef } from 'react'

const EquilibriumSim = ({ color = '#00ffff' }) => {
  const canvasRef = useRef(null)
  const [keq, setKeq] = useState(1.0)
  
  const draw = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height
    
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)
    
    // Draw two vessels
    const vW = 120, vH = 150
    const v1x = w/2 - 160, v1y = h/2 - vH/2
    const v2x = w/2 + 40, v2y = h/2 - vH/2
    
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'
    ctx.lineWidth = 2
    
    // Vessel 1 (Reactants)
    ctx.strokeRect(v1x, v1y, vW, vH)
    // Vessel 2 (Products)
    ctx.strokeRect(v2x, v2y, vW, vH)
    
    // Calculate fill levels based on Keq = [Products] / [Reactants]
    // Let total = 1.0.  P / R = K => P = K * R => K*R + R = 1 => R(K+1) = 1 => R = 1 / (K+1)
    const R = 1 / (keq + 1)
    const P = keq / (keq + 1)
    
    // Fill Reactants
    ctx.fillStyle = '#ff0055'
    ctx.fillRect(v1x + 2, v1y + vH - (vH * R), vW - 4, vH * R - 2)
    
    // Fill Products
    ctx.fillStyle = color
    ctx.fillRect(v2x + 2, v2y + vH - (vH * P), vW - 4, vH * P - 2)
    
    // Arrows
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '24px Inter'
    ctx.textAlign = 'center'
    
    // Forward Arrow
    ctx.fillText('→', w/2, h/2 - 10)
    // Reverse Arrow
    ctx.fillText('←', w/2, h/2 + 15)
    
    // Arrow weight based on Keq
    if (keq > 1) {
      ctx.fillStyle = color
      ctx.fillText('→', w/2, h/2 - 10)
    } else if (keq < 1) {
      ctx.fillStyle = '#ff0055'
      ctx.fillText('←', w/2, h/2 + 15)
    }
    
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '12px Inter'
    ctx.fillText('Reactants', v1x + vW/2, v1y - 10)
    ctx.fillText('Products', v2x + vW/2, v2y - 10)
  }

  useEffect(() => {
    draw()
  }, [keq, color])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={250} style={{ width: '100%', height: 'auto', borderRadius: 8, background: '#020205' }} />
      <div style={{ marginTop: '1rem' }}>
        <label style={{ fontSize: '0.8rem', color, display: 'block', marginBottom: '0.2rem' }}>Equilibrium Constant (Keq): {keq.toFixed(2)}</label>
        <input type="range" min={0.1} max={5.0} step={0.1} value={keq} onChange={e => setKeq(+e.target.value)} style={{ width: '100%', accentColor: color }} />
      </div>
      <div style={{ fontSize: '0.75rem', opacity: 0.7, marginTop: '0.5rem' }}>
        {keq > 1 ? "Product-favored (Forward reaction dominates)" : keq < 1 ? "Reactant-favored (Reverse reaction dominates)" : "Equal balance"}
      </div>
    </div>
  )
}

export default EquilibriumSim

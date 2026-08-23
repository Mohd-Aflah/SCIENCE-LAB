import React, { useState, useEffect, useRef, useCallback } from 'react'

const GasLawSim = ({ color = '#ff6b6b' }) => {
  const canvasRef = useRef(null)
  const aniRef = useRef(null)
  
  const [T, setT] = useState(300) // Temperature (K)
  const [V, setV] = useState(100) // Volume (%)
  
  const particlesRef = useRef([])
  const P_ref = useRef(0) // Pressure

  // Initialize particles
  useEffect(() => {
    const particles = []
    for (let i = 0; i < 80; i++) {
      particles.push({
        x: Math.random() * 400 + 20,
        y: Math.random() * 160 + 20,
        vx: (Math.random() - 0.5) * 4,
        vy: (Math.random() - 0.5) * 4,
        r: 3
      })
    }
    particlesRef.current = particles
  }, [])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height
    
    ctx.clearRect(0, 0, w, h)
    
    // Container sizing based on volume
    const maxContainerW = w - 40
    const containerW = (V / 100) * maxContainerW
    const cx = 20, cy = 20
    const ch = h - 40

    ctx.fillStyle = 'rgba(255,255,255,0.02)'
    ctx.fillRect(cx, cy, containerW, ch)
    ctx.strokeStyle = color
    ctx.lineWidth = 2
    ctx.strokeRect(cx, cy, containerW, ch)
    
    // Speed multiplier based on temperature (Kinetic Theory: KE ∝ T -> v ∝ sqrt(T))
    const speedMult = Math.sqrt(T / 300)
    // Update and draw particles
    ctx.fillStyle = color
    particlesRef.current.forEach(p => {
      // Scale velocity by temperature factor relative to base velocity
      const currentSpeed = Math.sqrt(p.vx**2 + p.vy**2)
      const targetSpeed = 2 * speedMult // base speed = 2
      
      // Gently nudge speed towards target
      if (currentSpeed > 0) {
          p.vx = (p.vx / currentSpeed) * targetSpeed
          p.vy = (p.vy / currentSpeed) * targetSpeed
      }

      p.x += p.vx
      p.y += p.vy

      // Collision with walls
      if (p.x - p.r < cx) { p.x = cx + p.r; p.vx *= -1 }
      if (p.x + p.r > cx + containerW) { p.x = cx + containerW - p.r; p.vx *= -1 }
      if (p.y - p.r < cy) { p.y = cy + p.r; p.vy *= -1 }
      if (p.y + p.r > cy + ch) { p.y = cy + ch - p.r; p.vy *= -1 }

      ctx.beginPath()
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
      ctx.fill()
    })

    // Approximate pressure (momentum change per area)
    // P ∝ T / V (Ideal gas law)
    const theoreticalPressure = (T / V) * 50 
    P_ref.current = P_ref.current * 0.95 + theoreticalPressure * 0.05 // Smooth it

    // Labels
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '11px Inter'
    ctx.fillText(`Pressure (P): ${P_ref.current.toFixed(1)} atm`, cx, 15)
    
    // Piston
    ctx.fillStyle = 'rgba(255,255,255,0.2)'
    ctx.fillRect(cx + containerW, cy - 5, 10, ch + 10)

    aniRef.current = requestAnimationFrame(draw)
  }, [T, V, color])

  useEffect(() => {
    aniRef.current = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(aniRef.current)
  }, [draw])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={200} style={{ width: '100%', height: 'auto', borderRadius: 8 }} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div>
          <label style={{ fontSize: '0.75rem', color, display: 'block', marginBottom: '0.1rem' }}>Temperature (T): {T} K</label>
          <input type="range" min={100} max={1000} step={10} value={T} onChange={e => setT(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.75rem', color, display: 'block', marginBottom: '0.1rem' }}>Volume (V): {V} L</label>
          <input type="range" min={30} max={100} step={1} value={V} onChange={e => setV(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
      </div>
      <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.5rem', textAlign: 'center' }}>
        P ∝ T/V (Ideal Gas Law). Increase T to speed up particles. Decrease V to increase collision frequency.
      </div>
    </div>
  )
}

export default GasLawSim

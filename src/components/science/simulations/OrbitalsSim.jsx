import React, { useState, useEffect, useRef, useCallback } from 'react'

const OrbitalsSim = ({ color = '#b000ff' }) => {
  const canvasRef = useRef(null)
  const aniRef = useRef(null)

  const [orbital, setOrbital] = useState('1s')
  const [running, setRunning] = useState(true)

  const tRef = useRef(0)
  const dotsRef = useRef([])

  const orbitals = ['1s', '2s', '2p', '3s', '3d']

  // Probability distribution functions (simplified radial)
  const prob = (r, type) => {
    switch (type) {
      case '1s': return 4 * r * r * Math.exp(-2 * r)
      case '2s': return (1 / 8) * r * r * (2 - r) ** 2 * Math.exp(-r)
      case '2p': return (1 / 24) * r * r * r * r * Math.exp(-r)
      case '3s': return (2 / 27) ** 2 * r * r * (27 - 18 * r + 2 * r * r) ** 2 * Math.exp(-2 * r / 3) * 0.001
      case '3d': return r * r * r * r * r * r * Math.exp(-2 * r / 3) * 0.00001
      default: return Math.exp(-r)
    }
  }

  const generateDots = useCallback(() => {
    const dots = []
    const maxR = orbital.startsWith('3') ? 18 : 10
    for (let i = 0; i < 800; i++) {
      // Rejection sampling
      for (let attempt = 0; attempt < 50; attempt++) {
        const r = Math.random() * maxR
        const theta = Math.random() * Math.PI
        const phi = Math.random() * Math.PI * 2
        const p = prob(r, orbital)
        const maxP = orbital === '1s' ? 0.55 : orbital === '2s' ? 0.08 : orbital === '2p' ? 0.05 : 0.03
        if (Math.random() < p / maxP) {
          let x = r * Math.sin(theta) * Math.cos(phi)
          let y = r * Math.cos(theta)
          let z = r * Math.sin(theta) * Math.sin(phi)

          // For p orbitals, add angular dependence
          if (orbital === '2p') {
            const cosT = Math.cos(theta)
            if (Math.random() > Math.abs(cosT)) continue
          }
          if (orbital === '3d') {
            const cosT = Math.cos(theta)
            const sinT = Math.sin(theta)
            if (Math.random() > sinT * sinT * cosT * cosT * 4) continue
          }

          dots.push({ x, y, z, r, alpha: 0.3 + Math.random() * 0.5 })
          break
        }
      }
    }
    dotsRef.current = dots
  }, [orbital])

  useEffect(() => { generateDots() }, [generateDots])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.5)'
    ctx.fillRect(0, 0, w, h)

    const cx = w / 2, cy = h / 2
    const scale = orbital.startsWith('3') ? 7 : 12

    if (running) tRef.current += 0.008

    const cosR = Math.cos(tRef.current)
    const sinR = Math.sin(tRef.current)

    // Sort by z for depth
    const sorted = dotsRef.current.map(d => {
      const rx = d.x * cosR - d.z * sinR
      const rz = d.x * sinR + d.z * cosR
      return { ...d, rx, ry: d.y, rz }
    }).sort((a, b) => a.rz - b.rz)

    // Draw nucleus
    ctx.beginPath()
    ctx.arc(cx, cy, 3, 0, Math.PI * 2)
    ctx.fillStyle = '#ff6b6b'
    ctx.shadowColor = '#ff6b6b'
    ctx.shadowBlur = 8
    ctx.fill()
    ctx.shadowBlur = 0

    // Draw probability cloud
    sorted.forEach(d => {
      const px = cx + d.rx * scale
      const py = cy - d.ry * scale
      const depth = (d.rz + 10) / 20
      const alpha = d.alpha * (0.3 + depth * 0.5)
      const size = 1.5 + depth

      ctx.beginPath()
      ctx.arc(px, py, size, 0, Math.PI * 2)

      // Color by distance from nucleus
      const normR = d.r / 10
      if (normR < 0.3) {
        ctx.fillStyle = `rgba(180, 0, 255, ${alpha})`
      } else if (normR < 0.6) {
        ctx.fillStyle = `rgba(0, 150, 255, ${alpha})`
      } else {
        ctx.fillStyle = `rgba(0, 212, 255, ${alpha})`
      }
      ctx.fill()
    })

    // Axis indicator
    ctx.strokeStyle = 'rgba(255,255,255,0.2)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(cx, cy - 60)
    ctx.lineTo(cx, cy + 60)
    ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,0.3)'
    ctx.font = '9px Inter'
    ctx.textAlign = 'center'
    ctx.fillText('z', cx + 8, cy - 55)

    // Orbital info
    const nlMap = { '1s': [1, 0], '2s': [2, 0], '2p': [2, 1], '3s': [3, 0], '3d': [3, 2] }
    const [n, l] = nlMap[orbital]
    const lNames = ['s', 'p', 'd', 'f']

    ctx.fillStyle = '#e2e8f0'
    ctx.font = '11px Inter'
    ctx.textAlign = 'left'
    ctx.fillText(`Orbital: ${orbital}`, 10, 20)
    ctx.fillText(`n = ${n}, l = ${l} (${lNames[l]})`, 10, 36)
    ctx.fillText(`Nodes: ${n - l - 1} radial`, 10, 52)
    ctx.fillText(`E = -13.6/n² = ${(-13.6 / (n * n)).toFixed(2)} eV`, 10, 68)

    if (running) aniRef.current = requestAnimationFrame(draw)
  }, [orbital, running, color])

  useEffect(() => { draw() }, [draw])
  useEffect(() => { if (running) draw() }, [running, draw])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={260} style={{ width: '100%', height: 'auto', borderRadius: 8 }} />
      <div style={{ display: 'flex', gap: '0.3rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
        {orbitals.map(o => (
          <button key={o} onClick={() => setOrbital(o)}
            style={{
              flex: 1, padding: '0.3rem', borderRadius: 10, cursor: 'pointer',
              border: orbital === o ? `2px solid ${color}` : '1px solid var(--border)',
              background: orbital === o ? color + '22' : 'var(--panel)',
              color: orbital === o ? color : 'var(--text)', fontSize: '0.8rem', fontWeight: 600,
              minWidth: '50px',
            }}>
            {o}
          </button>
        ))}
      </div>
      <button onClick={() => setRunning(r => !r)}
        style={{ marginTop: '0.5rem', padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#fff', fontWeight: 700, fontSize: '0.8rem', width: '100%' }}>
        {running ? '⏹ Pause Rotation' : '▶ Rotate'}
      </button>
    </div>
  )
}

export default OrbitalsSim

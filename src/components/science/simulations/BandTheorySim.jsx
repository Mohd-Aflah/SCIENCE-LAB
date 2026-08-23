import React, { useState, useEffect, useRef, useCallback } from 'react'

// Band theory / semiconductor visualization - condensed matter
const BandTheorySim = ({ color = '#34495e' }) => {
  const canvasRef = useRef(null)
  const aniRef = useRef(null)
  const [material, setMaterial] = useState('semiconductor')
  const [temperature, setTemperature] = useState(300)
  const [running, setRunning] = useState(true)
  const tRef = useRef(0)
  const electronsRef = useRef([])

  const materials = {
    conductor:    { gap: 0,    label: 'Metal (Cu)',          fermiColor: '#ffd93d', bandColor: '#ffd93d' },
    semiconductor:{ gap: 1.1,  label: 'Silicon (1.1 eV gap)', fermiColor: '#00ff88', bandColor: '#00ff88' },
    insulator:    { gap: 9.0,  label: 'Diamond (9 eV gap)',   fermiColor: '#ff6b6b', bandColor: '#ff6b6b' },
  }

  const mat = materials[material]

  const initElectrons = useCallback(() => {
    const threshold = material === 'conductor' ? 0.8 : material === 'semiconductor' ? temperature / 3000 : 0.02
    const ps = []
    for (let i = 0; i < 30; i++) {
      const excited = Math.random() < threshold
      ps.push({
        x: 40 + Math.random() * 160,
        y: excited ? 60 + Math.random() * 50 : 170 + Math.random() * 50,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.2,
        excited,
        glowing: false,
      })
    }
    electronsRef.current = ps
  }, [material, temperature])

  useEffect(() => { initElectrons() }, [initElectrons])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)

    if (running) tRef.current += 0.025

    const bX = 30, bW = 200

    // --- Band structure diagram (left) ---
    const conductionY = 50, conductionH = 70
    const valenceY = conductionY + conductionH + mat.gap * 8 + 15
    const valenceH = 70
    const gapH = valenceY - conductionY - conductionH

    // Conduction band
    ctx.fillStyle = mat.bandColor + '22'
    ctx.strokeStyle = mat.bandColor
    ctx.lineWidth = 1.5
    ctx.fillRect(bX, conductionY, bW, conductionH)
    ctx.strokeRect(bX, conductionY, bW, conductionH)
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '10px Inter'
    ctx.textAlign = 'left'
    ctx.fillText('Conduction Band', bX + 5, conductionY + 15)

    // Gap
    if (mat.gap > 0) {
      ctx.fillStyle = '#0f172a'
      ctx.fillRect(bX, conductionY + conductionH, bW, gapH)
      ctx.strokeStyle = '#334155'
      ctx.lineWidth = 1
      ctx.setLineDash([3, 3])
      ctx.beginPath()
      ctx.moveTo(bX, conductionY + conductionH + gapH / 2)
      ctx.lineTo(bX + bW, conductionY + conductionH + gapH / 2)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.fillStyle = '#94a3b8'
      ctx.font = '9px Inter'
      ctx.fillText(`Band gap: ${mat.gap} eV`, bX + 5, conductionY + conductionH + gapH / 2 + 4)
    }

    // Valence band
    ctx.fillStyle = '#33415590'
    ctx.strokeStyle = '#64748b'
    ctx.lineWidth = 1.5
    ctx.fillRect(bX, valenceY, bW, valenceH)
    ctx.strokeRect(bX, valenceY, bW, valenceH)
    ctx.fillStyle = '#94a3b8'
    ctx.font = '10px Inter'
    ctx.fillText('Valence Band', bX + 5, valenceY + 15)

    // Fermi level
    const fermiY = material === 'conductor'
      ? conductionY + conductionH * 0.6
      : conductionY + conductionH + gapH / 2
    ctx.strokeStyle = '#ffd93d'
    ctx.lineWidth = 1.5
    ctx.setLineDash([5, 3])
    ctx.beginPath()
    ctx.moveTo(bX - 5, fermiY)
    ctx.lineTo(bX + bW + 5, fermiY)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = '#ffd93d'
    ctx.font = '9px Inter'
    ctx.textAlign = 'right'
    ctx.fillText('Ef', bX - 8, fermiY + 3)

    // Electrons in bands
    if (running) {
      electronsRef.current.forEach(e => {
        e.x += e.vx
        e.y += e.vy
        const bandY = e.excited ? conductionY : valenceY
        const bandH = e.excited ? conductionH : valenceH
        if (e.x < bX || e.x > bX + bW) e.vx *= -1
        if (e.y < bandY + 8 || e.y > bandY + bandH - 8) e.vy *= -1
        e.x = Math.max(bX + 4, Math.min(bX + bW - 4, e.x))
        e.y = Math.max(bandY + 4, Math.min(bandY + bandH - 4, e.y))
      })
    }

    electronsRef.current.forEach(e => {
      ctx.beginPath()
      ctx.arc(e.x, e.y, 4, 0, Math.PI * 2)
      ctx.fillStyle = e.excited ? mat.bandColor : '#64748b'
      ctx.shadowColor = e.excited ? mat.bandColor : 'transparent'
      ctx.shadowBlur = e.excited ? 6 : 0
      ctx.fill()
      ctx.shadowBlur = 0
    })

    // Holes in valence band (for semiconductors)
    if (material !== 'conductor') {
      electronsRef.current.filter(e => e.excited).forEach(e => {
        const holeX = bX + ((e.x - bX + bW / 2) % bW)
        ctx.beginPath()
        ctx.arc(holeX, valenceY + valenceH - 25, 4, 0, Math.PI * 2)
        ctx.strokeStyle = '#ff6b6b'
        ctx.lineWidth = 1.5
        ctx.stroke()
        ctx.fillStyle = 'rgba(255,107,107,0.1)'
        ctx.fill()
      })
    }

    // --- Right panel: Conductivity info ---
    const infoX = bX + bW + 20
    ctx.fillStyle = '#e2e8f0'
    ctx.font = 'bold 11px Inter'
    ctx.textAlign = 'left'
    ctx.fillText(mat.label, infoX, 30)
    ctx.font = '10px Inter'
    ctx.fillText(`Band gap: ${mat.gap} eV`, infoX, 50)

    const conductivity = material === 'conductor' ? '10⁷ S/m' : material === 'semiconductor' ? `~${(temperature / 300 * 0.001).toFixed(4)} S/m` : '~10⁻¹³ S/m'
    ctx.fillText(`σ ≈ ${conductivity}`, infoX, 66)

    const excited = electronsRef.current.filter(e => e.excited).length
    ctx.fillText(`Excited e⁻: ${excited}/30`, infoX, 82)
    ctx.fillText(`T = ${temperature} K`, infoX, 98)

    // Conductivity bar
    const condBarMax = 120, condBarW = 16
    const condFrac = material === 'conductor' ? 0.95 : material === 'semiconductor' ? temperature / 3000 * 0.6 : 0.01
    ctx.fillStyle = '#1e293b'
    ctx.fillRect(infoX, 115, condBarW, condBarMax)
    ctx.fillStyle = mat.bandColor
    ctx.fillRect(infoX, 115 + condBarMax - condFrac * condBarMax, condBarW, condFrac * condBarMax)
    ctx.strokeStyle = '#475569'
    ctx.lineWidth = 1
    ctx.strokeRect(infoX, 115, condBarW, condBarMax)
    ctx.fillStyle = '#94a3b8'
    ctx.font = '9px Inter'
    ctx.textAlign = 'center'
    ctx.fillText('σ', infoX + condBarW / 2, 115 + condBarMax + 12)

    if (running) aniRef.current = requestAnimationFrame(draw)
  }, [material, temperature, running, color])

  useEffect(() => { draw() }, [draw])
  useEffect(() => { if (running) draw() }, [running, draw])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={280} style={{ width: '100%', height: 'auto', borderRadius: 8 }} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div style={{ display: 'flex', gap: '0.3rem' }}>
          {Object.keys(materials).map(m => (
            <button key={m} onClick={() => setMaterial(m)}
              style={{ flex: 1, padding: '0.25rem', borderRadius: 6, cursor: 'pointer', fontSize: '0.65rem', fontWeight: 600,
                border: material === m ? `2px solid ${color}` : '1px solid var(--border)',
                background: material === m ? color + '22' : 'var(--panel)',
                color: material === m ? color : 'var(--text)' }}>
              {m.charAt(0).toUpperCase() + m.slice(1)}
            </button>
          ))}
        </div>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>T: {temperature} K</label>
          <input type="range" min={50} max={1000} step={25} value={temperature} onChange={e => setTemperature(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
      </div>
      <button onClick={() => setRunning(r => !r)}
        style={{ marginTop: '0.5rem', padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#fff', fontWeight: 700, fontSize: '0.8rem', width: '100%' }}>
        {running ? '⏹ Pause' : '▶ Resume'}
      </button>
    </div>
  )
}

export default BandTheorySim

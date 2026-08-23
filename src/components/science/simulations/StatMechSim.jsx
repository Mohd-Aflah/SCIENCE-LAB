import React, { useState, useEffect, useRef, useCallback } from 'react'

// Maxwell-Boltzmann speed distribution + statistical mechanics
const StatMechSim = ({ color = '#9b59b6' }) => {
  const canvasRef = useRef(null)
  const aniRef = useRef(null)
  const [temperature, setTemperature] = useState(300)
  const [gas, setGas] = useState('N2')
  const [running, setRunning] = useState(true)
  const tRef = useRef(0)
  const particlesRef = useRef([])

  const gasData = {
    N2:  { M: 0.028, label: 'N₂ (28 g/mol)', color: '#00d4ff' },
    O2:  { M: 0.032, label: 'O₂ (32 g/mol)', color: '#00ff88' },
    He:  { M: 0.004, label: 'He (4 g/mol)',  color: '#ff6b6b' },
    CO2: { M: 0.044, label: 'CO₂ (44 g/mol)', color: '#ffd93d' },
  }

  // Maxwell-Boltzmann f(v) = 4π(M/2πRT)^(3/2) * v² * exp(-Mv²/2RT)
  const MB = (v, T, M) => {
    const R = 8.314
    const A = 4 * Math.PI * Math.pow(M / (2 * Math.PI * R * T), 1.5)
    return A * v * v * Math.exp(-M * v * v / (2 * R * T))
  }

  // Key speeds
  const vp  = (T, M) => Math.sqrt(2 * 8.314 * T / M)         // most probable
  const vmean = (T, M) => Math.sqrt(8 * 8.314 * T / (Math.PI * M)) // mean
  const vrms = (T, M) => Math.sqrt(3 * 8.314 * T / M)         // RMS

  // Init gas particles for kinetic visualization
  const init = useCallback(() => {
    const ps = []
    for (let i = 0; i < 80; i++) {
      const angle = Math.random() * Math.PI * 2
      const spd = vp(temperature, gasData[gas].M) * (0.2 + Math.random() * 1.8) / 600
      ps.push({ x: 20 + Math.random() * 130, y: 100 + Math.random() * 100, vx: spd * Math.cos(angle), vy: spd * Math.sin(angle) })
    }
    particlesRef.current = ps
  }, [temperature, gas])

  useEffect(() => { init() }, [init])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)

    if (running) tRef.current += 0.02

    const gd = gasData[gas]
    const M = gd.M

    // --- Left panel: Gas box ---
    const boxX = 10, boxY = 90, boxW = 150, boxH = 120
    ctx.strokeStyle = '#475569'
    ctx.lineWidth = 2
    ctx.strokeRect(boxX, boxY, boxW, boxH)

    if (running) {
      particlesRef.current.forEach(p => {
        p.x += p.vx * temperature / 100
        p.y += p.vy * temperature / 100
        if (p.x < boxX + 4 || p.x > boxX + boxW - 4) p.vx *= -1
        if (p.y < boxY + 4 || p.y > boxY + boxH - 4) p.vy *= -1
        p.x = Math.max(boxX + 4, Math.min(boxX + boxW - 4, p.x))
        p.y = Math.max(boxY + 4, Math.min(boxY + boxH - 4, p.y))
      })
    }

    particlesRef.current.forEach(p => {
      ctx.beginPath()
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2)
      ctx.fillStyle = gd.color
      ctx.fill()
    })

    ctx.fillStyle = '#e2e8f0'
    ctx.font = '9px Inter'
    ctx.textAlign = 'center'
    ctx.fillText(`T = ${temperature} K`, boxX + boxW / 2, boxY - 5)
    ctx.fillText(gd.label, boxX + boxW / 2, boxY + boxH + 14)

    // --- Right panel: MB distribution curve ---
    const gX = 175, gY = 20, gW = w - gX - 15, gH = h - 50

    ctx.strokeStyle = '#475569'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(gX, gY)
    ctx.lineTo(gX, gY + gH)
    ctx.lineTo(gX + gW, gY + gH)
    ctx.stroke()

    // Axis labels
    ctx.fillStyle = '#94a3b8'
    ctx.font = '9px Inter'
    ctx.textAlign = 'center'
    ctx.fillText('Speed (m/s)', gX + gW / 2, gY + gH + 16)
    ctx.save()
    ctx.translate(gX - 14, gY + gH / 2)
    ctx.rotate(-Math.PI / 2)
    ctx.fillText('f(v)', 0, 0)
    ctx.restore()

    const maxV = 3000
    const numGases = Object.keys(gasData)

    // Draw all gases lightly, selected boldly
    numGases.forEach(gKey => {
      const isSelected = gKey === gas
      const gInfo = gasData[gKey]

      // Find max for normalization
      let maxF = 0
      for (let v = 0; v < maxV; v += 10) {
        const f = MB(v, temperature, gInfo.M)
        if (f > maxF) maxF = f
      }

      ctx.beginPath()
      for (let i = 0; i <= gW; i++) {
        const v = (i / gW) * maxV
        const f = MB(v, temperature, gInfo.M)
        const norm = (f / maxF) * gH * 0.85
        const px = gX + i
        const py = gY + gH - norm
        if (i === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.strokeStyle = isSelected ? gInfo.color : gInfo.color + '40'
      ctx.lineWidth = isSelected ? 2.5 : 1
      ctx.stroke()

      if (isSelected) {
        // Fill under curve
        ctx.beginPath()
        ctx.moveTo(gX, gY + gH)
        for (let i = 0; i <= gW; i++) {
          const v = (i / gW) * maxV
          const f = MB(v, temperature, gInfo.M)
          let maxFSel = 0
          for (let vv = 0; vv < maxV; vv += 10) { const ff = MB(vv, temperature, gInfo.M); if (ff > maxFSel) maxFSel = ff }
          const norm = (f / maxFSel) * gH * 0.85
          ctx.lineTo(gX + i, gY + gH - norm)
        }
        ctx.lineTo(gX + gW, gY + gH)
        ctx.closePath()
        ctx.fillStyle = gInfo.color + '18'
        ctx.fill()

        // Speed markers
        let maxFSel = 0
        for (let v = 0; v < maxV; v += 10) { const f = MB(v, temperature, gInfo.M); if (f > maxFSel) maxFSel = f }
        const vpX = gX + (vp(temperature, M) / maxV) * gW
        const vmX = gX + (vmean(temperature, M) / maxV) * gW
        const vrX = gX + (vrms(temperature, M) / maxV) * gW

        const drawMarker = (x, label, mc) => {
          ctx.strokeStyle = mc
          ctx.lineWidth = 1.5
          ctx.setLineDash([3, 3])
          ctx.beginPath()
          ctx.moveTo(x, gY)
          ctx.lineTo(x, gY + gH)
          ctx.stroke()
          ctx.setLineDash([])
          ctx.fillStyle = mc
          ctx.font = '8px Inter'
          ctx.textAlign = 'center'
          ctx.fillText(label, x, gY + 10)
        }
        drawMarker(vpX, 'vₚ', '#ff6b6b')
        drawMarker(vmX, 'v̄', '#ffd93d')
        drawMarker(vrX, 'v_rms', '#00ff88')
      }
    })

    // Legend for gases
    ctx.textAlign = 'left'
    Object.entries(gasData).forEach(([k, info], i) => {
      const lx = gX + 5 + i * 68
      ctx.fillStyle = k === gas ? info.color : info.color + '60'
      ctx.fillRect(lx, gY + gH - 28, 6, 6)
      ctx.fillStyle = k === gas ? '#e2e8f0' : '#94a3b850'
      ctx.font = k === gas ? 'bold 8px Inter' : '8px Inter'
      ctx.fillText(k, lx + 9, gY + gH - 23)
    })

    // Info
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '10px Inter'
    ctx.textAlign = 'left'
    ctx.fillText(`vₚ=${vp(temperature,M).toFixed(0)} v̄=${vmean(temperature,M).toFixed(0)} v_rms=${vrms(temperature,M).toFixed(0)} m/s`, gX + 5, gY + gH + 14)

    if (running) aniRef.current = requestAnimationFrame(draw)
  }, [temperature, gas, running, color])

  useEffect(() => { draw() }, [draw])
  useEffect(() => { if (running) draw() }, [running, draw])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={220} style={{ width: '100%', height: 'auto', borderRadius: 8 }} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>T: {temperature} K</label>
          <input type="range" min={100} max={1200} step={50} value={temperature} onChange={e => setTemperature(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
        <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
          {Object.entries({ N2: 'N₂', O2: 'O₂', He: 'He', CO2: 'CO₂' }).map(([k, label]) => (
            <button key={k} onClick={() => setGas(k)}
              style={{ flex: 1, padding: '0.25rem', borderRadius: 6, cursor: 'pointer', fontSize: '0.7rem', fontWeight: 600, minWidth: 36,
                border: gas === k ? `2px solid ${color}` : '1px solid var(--border)',
                background: gas === k ? color + '22' : 'var(--panel)',
                color: gas === k ? color : 'var(--text)' }}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <button onClick={() => setRunning(r => !r)}
        style={{ marginTop: '0.5rem', padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#fff', fontWeight: 700, fontSize: '0.8rem', width: '100%' }}>
        {running ? '⏹ Pause' : '▶ Resume'}
      </button>
    </div>
  )
}

export default StatMechSim

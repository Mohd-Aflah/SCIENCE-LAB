import React, { useState, useEffect, useRef, useCallback } from 'react'

// Doppler effect + wave acoustics
const WavesSim = ({ color = '#1abc9c' }) => {
  const canvasRef = useRef(null)
  const aniRef = useRef(null)
  const [sourceSpeed, setSourceSpeed] = useState(0)
  const [frequency, setFrequency] = useState(3)
  const [running, setRunning] = useState(true)
  const tRef = useRef(0)
  const wavesRef = useRef([])
  const srcXRef = useRef(80)
  const srcDirRef = useRef(1)

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height

    ctx.fillStyle = 'rgba(0,0,0,0.3)'
    ctx.fillRect(0, 0, w, h)

    if (running) {
      tRef.current += 0.025

      // Move source
      srcXRef.current += sourceSpeed * srcDirRef.current * 0.5
      if (srcXRef.current > w - 40) srcDirRef.current = -1
      if (srcXRef.current < 40) srcDirRef.current = 1

      // Emit wave every cycle
      const emitInterval = 1 / frequency
      if (tRef.current % emitInterval < 0.025) {
        wavesRef.current.push({ x: srcXRef.current, y: h / 2, r: 0, born: tRef.current })
      }

      // Grow waves
      wavesRef.current.forEach(w2 => { w2.r += 1.2 })
      wavesRef.current = wavesRef.current.filter(w2 => w2.r < 300)
    }

    // Draw wave circles
    wavesRef.current.forEach(wv => {
      const age = (tRef.current - wv.born) / 3
      const alpha = Math.max(0, 0.6 - age * 0.4)
      ctx.beginPath()
      ctx.arc(wv.x, wv.y, wv.r, 0, Math.PI * 2)
      ctx.strokeStyle = `rgba(26, 188, 156, ${alpha})`
      ctx.lineWidth = 1.5
      ctx.stroke()
    })

    // Source
    const srcX = srcXRef.current
    ctx.beginPath()
    ctx.arc(srcX, h / 2, 10, 0, Math.PI * 2)
    ctx.fillStyle = '#ffd93d'
    ctx.shadowColor = '#ffd93d'
    ctx.shadowBlur = 10
    ctx.fill()
    ctx.shadowBlur = 0

    // Velocity arrow
    if (sourceSpeed > 0) {
      const arrowDir = srcDirRef.current
      ctx.strokeStyle = '#ff6b6b'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(srcX, h / 2)
      ctx.lineTo(srcX + arrowDir * sourceSpeed * 5, h / 2)
      ctx.stroke()
    }

    // Observer A (left) and B (right)
    const obsAX = 30, obsBX = w - 30
    ctx.fillStyle = '#00d4ff'
    ctx.font = 'bold 11px Inter'
    ctx.textAlign = 'center'
    ctx.fillText('👂', obsAX, h / 2 + 4)
    ctx.fillText('👂', obsBX, h / 2 + 4)

    // Doppler calculation
    const vs = 343 // speed of sound
    const vSrc = sourceSpeed * 2
    const fObsA = frequency * (vs + 0) / (vs - vSrc * srcDirRef.current) // approaching
    const fObsB = frequency * (vs + 0) / (vs + vSrc * srcDirRef.current) // receding

    // Standing wave panel at bottom
    const standY = h - 55, standH = 30
    ctx.fillStyle = '#1e293b'
    ctx.fillRect(0, standY - 5, w, standH + 15)

    // Draw standing wave
    ctx.beginPath()
    for (let x = 0; x < w; x++) {
      const phase = (x / w) * Math.PI * 4 * frequency
      const y = standY + standH / 2 + Math.sin(phase + tRef.current * 3) * Math.sin(phase) * 12
      if (x === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.strokeStyle = color
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.fillStyle = '#94a3b8'
    ctx.font = '8px Inter'
    ctx.textAlign = 'center'
    ctx.fillText(`Standing Wave - ${frequency} harmonics`, w / 2, h - 5)

    // Info
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '11px Inter'
    ctx.textAlign = 'left'
    ctx.fillText(`f₀ = ${frequency} Hz, v_src = ${(vSrc).toFixed(0)} m/s`, 10, 20)
    if (vSrc > 0) {
      ctx.fillStyle = '#ff6b6b'
      ctx.fillText(`f_A (approach) = ${fObsA.toFixed(1)} Hz`, 10, 36)
      ctx.fillStyle = '#00d4ff'
      ctx.fillText(`f_B (recede) = ${fObsB.toFixed(1)} Hz`, 10, 52)
    }

    if (running) aniRef.current = requestAnimationFrame(draw)
  }, [sourceSpeed, frequency, running, color])

  useEffect(() => { draw() }, [draw])
  useEffect(() => { if (running) draw() }, [running, draw])

  useEffect(() => { wavesRef.current = []; srcXRef.current = 80 }, [sourceSpeed, frequency])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={220} style={{ width: '100%', height: 'auto', borderRadius: 8, background: '#020510' }} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>Source Speed: {sourceSpeed}</label>
          <input type="range" min={0} max={10} step={1} value={sourceSpeed} onChange={e => setSourceSpeed(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>Frequency: {frequency} Hz</label>
          <input type="range" min={1} max={8} step={1} value={frequency} onChange={e => setFrequency(+e.target.value)} style={{ width: '100%', accentColor: color }} />
        </div>
      </div>
      <button onClick={() => setRunning(r => !r)}
        style={{ marginTop: '0.5rem', padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#050811', fontWeight: 700, fontSize: '0.8rem', width: '100%' }}>
        {running ? '⏹ Pause' : '▶ Resume'}
      </button>
    </div>
  )
}

export default WavesSim

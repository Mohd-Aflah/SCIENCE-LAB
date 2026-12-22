import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

const W = 460
const H = 220

const MAX_DT = 0.05
const V_SOUND = 343        // m/s
const WAVE_PX_S = 100      // on-screen wave speed (represents V_SOUND)
const MACH_PER_STEP = 1 / 11 // slider 0…10 → Mach 0…0.91 (always subsonic)
const MAX_RADIUS = 300
const OMEGA_1 = 3          // rad/s, fundamental of the standing-wave panel

const WavesSim = ({ color = '#1abc9c' }) => {
  const canvasRef = useRef(null)
  const [sourceSpeed, setSourceSpeed] = useState(0)
  const [frequency, setFrequency] = useState(3)
  const [running, setRunning] = useState(true)
  const tRef = useRef(0)
  const wavesRef = useRef([])
  const nextEmitRef = useRef(0)
  const srcXRef = useRef(80)
  const srcDirRef = useRef(1)

  const mach = sourceSpeed * MACH_PER_STEP
  const vSrc = mach * V_SOUND // m/s

  const step = (dt, w) => {
    tRef.current += dt
    const t = tRef.current

    // Move source (bounces between the observers)
    srcXRef.current += mach * WAVE_PX_S * srcDirRef.current * dt
    if (srcXRef.current > w - 40) { srcXRef.current = w - 40; srcDirRef.current = -1 }
    if (srcXRef.current < 40) { srcXRef.current = 40; srcDirRef.current = 1 }

    // Emit one wavefront per period 1/f
    if (t >= nextEmitRef.current) {
      wavesRef.current.push({ x: srcXRef.current, born: t })
      const next = nextEmitRef.current + 1 / frequency
      nextEmitRef.current = next < t ? t + 1 / frequency : next // skip backlog after a stall
    }

    // Drop wavefronts that have left the view
    const maxAge = MAX_RADIUS / WAVE_PX_S
    if (wavesRef.current.length && t - wavesRef.current[0].born > maxAge) {
      wavesRef.current = wavesRef.current.filter(wv => t - wv.born <= maxAge)
    }
  }

  const render = (fade) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)
    const w = W, h = H
    const t = tRef.current

    ctx.fillStyle = `rgba(0,0,0,${fade})`
    ctx.fillRect(0, 0, w, h)

    // Wavefronts: radius grows at the speed of sound from where each was emitted
    ctx.lineWidth = 1.5
    wavesRef.current.forEach(wv => {
      const r = (t - wv.born) * WAVE_PX_S
      const alpha = Math.max(0, 0.6 - r / 360)
      if (alpha <= 0) return
      ctx.beginPath()
      ctx.arc(wv.x, h / 2, r, 0, Math.PI * 2)
      ctx.strokeStyle = `rgba(26, 188, 156, ${alpha})`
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
      ctx.strokeStyle = '#ff6b6b'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(srcX, h / 2)
      ctx.lineTo(srcX + srcDirRef.current * (12 + sourceSpeed * 4), h / 2)
      ctx.stroke()
    }

    // Observer A (left) and B (right)
    const obsAX = 30, obsBX = w - 30
    ctx.fillStyle = '#00d4ff'
    ctx.font = font(11, 'bold')
    ctx.textAlign = 'center'
    ctx.fillText('👂', obsAX, h / 2 + 4)
    ctx.fillText('👂', obsBX, h / 2 + 4)
    ctx.font = font(10)
    ctx.fillText('A', obsAX, h / 2 + 20)
    ctx.fillText('B', obsBX, h / 2 + 20)

    // Doppler shift for a moving source, stationary observers: f' = f·v/(v ∓ v_s)
    const dir = srcDirRef.current            // +1 → moving toward B, away from A
    const fObsA = frequency * V_SOUND / (V_SOUND + vSrc * dir)
    const fObsB = frequency * V_SOUND / (V_SOUND - vSrc * dir)

    // Standing wave panel: y = A·sin(nπx/L)·cos(ωₙt), ωₙ = n·ω₁
    const standY = h - 55, standH = 30
    ctx.fillStyle = '#1e293b'
    ctx.fillRect(0, standY - 5, w, standH + 15)
    const n = frequency
    const c = Math.cos(n * OMEGA_1 * t)
    ctx.beginPath()
    for (let x = 0; x <= w; x++) {
      const y = standY + standH / 2 + Math.sin(n * Math.PI * x / w) * c * 12
      if (x === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.strokeStyle = color
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.fillStyle = '#94a3b8'
    ctx.font = font(10)
    ctx.textAlign = 'center'
    ctx.fillText(`Standing wave on a string fixed at both ends: harmonic n = ${n} (${n} antinode${n > 1 ? 's' : ''}, ${n + 1} nodes)`, w / 2, h - 4)

    // Info (dark backing keeps it readable over the wavefronts)
    ctx.fillStyle = 'rgba(2,5,16,0.85)'
    ctx.fillRect(4, 6, 290, vSrc > 0 ? 52 : 20)
    ctx.fillStyle = '#e2e8f0'
    ctx.font = font(11)
    ctx.textAlign = 'left'
    ctx.fillText(`f₀ = ${frequency} Hz, v_src = ${vSrc.toFixed(0)} m/s (Mach ${mach.toFixed(2)}), v = ${V_SOUND} m/s`, 10, 20)
    if (vSrc > 0) {
      ctx.fillStyle = dir < 0 ? '#ff6b6b' : '#00d4ff'
      ctx.fillText(`f_A = ${fObsA.toFixed(2)} Hz (${dir < 0 ? 'approaching' : 'receding'})`, 10, 36)
      ctx.fillStyle = dir > 0 ? '#ff6b6b' : '#00d4ff'
      ctx.fillText(`f_B = ${fObsB.toFixed(2)} Hz (${dir > 0 ? 'approaching' : 'receding'})`, 10, 52)
    }
  }

  const stepRef = useRef(step)
  const renderRef = useRef(render)
  stepRef.current = step
  renderRef.current = render

  // Restart the pattern when parameters change (does not depend on running)
  useEffect(() => {
    wavesRef.current = []
    srcXRef.current = 80
    srcDirRef.current = 1
    nextEmitRef.current = tRef.current
  }, [sourceSpeed, frequency])

  useEffect(() => {
    if (!running) return undefined
    let raf = 0
    let last = performance.now()
    const loop = (now) => {
      const dt = Math.min(MAX_DT, Math.max(0, (now - last) / 1000))
      last = now
      stepRef.current(dt, W)
      // Trail fade of 0.3 per 60 Hz frame, independent of refresh rate
      renderRef.current(1 - Math.pow(0.7, dt * 60))
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [running])

  useEffect(() => { if (!running) renderRef.current(1) })

  return (
    <div>
      <canvas ref={canvasRef} style={canvasStyle(W, H, { background: '#020510' })} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div>
          <label style={{ fontSize: '0.72rem', color, display: 'block' }}>Source Speed: {sourceSpeed} ({vSrc.toFixed(0)} m/s)</label>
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

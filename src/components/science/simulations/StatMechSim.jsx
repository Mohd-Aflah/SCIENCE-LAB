import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

const W = 460
const H = 220

const MAX_DT = 0.05
const R_GAS = 8.314
const NUM_PARTICLES = 80
const PX_PER_MPS = 0.2 // display speed: px/s per m/s
const MAX_V = 3000     // m/s, right edge of the distribution plot

const GAS_DATA = {
  N2:  { M: 0.028, label: 'N₂ (28 g/mol)', color: '#00d4ff' },
  O2:  { M: 0.032, label: 'O₂ (32 g/mol)', color: '#00ff88' },
  He:  { M: 0.004, label: 'He (4 g/mol)',  color: '#ff6b6b' },
  CO2: { M: 0.044, label: 'CO₂ (44 g/mol)', color: '#ffd93d' },
}
const GAS_KEYS = Object.keys(GAS_DATA)

// Maxwell-Boltzmann f(v) = 4π(M/2πRT)^(3/2) · v² · exp(-Mv²/2RT)
const MB = (v, T, M) => {
  const A = 4 * Math.PI * Math.pow(M / (2 * Math.PI * R_GAS * T), 1.5)
  return A * v * v * Math.exp(-M * v * v / (2 * R_GAS * T))
}

// Characteristic speeds
const vp    = (T, M) => Math.sqrt(2 * R_GAS * T / M)               // most probable
const vmean = (T, M) => Math.sqrt(8 * R_GAS * T / (Math.PI * M))   // mean
const vrms  = (T, M) => Math.sqrt(3 * R_GAS * T / M)               // RMS

const gaussian = () => {
  const u = 1 - Math.random(), v = Math.random()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

// Box geometry (left panel)
const BOX = { x: 10, y: 60, w: 150, h: 130 }

// Particles store speed in units of vₚ (sampled from the MB distribution) and a
// direction, so changing T or gas rescales speeds instead of re-seeding the box.
const makeParticles = () => {
  const ps = []
  for (let i = 0; i < NUM_PARTICLES; i++) {
    const u = Math.hypot(gaussian(), gaussian(), gaussian()) / Math.SQRT2
    const angle = Math.random() * Math.PI * 2
    ps.push({
      x: BOX.x + 4 + Math.random() * (BOX.w - 8),
      y: BOX.y + 4 + Math.random() * (BOX.h - 8),
      dx: u * Math.cos(angle),
      dy: u * Math.sin(angle),
    })
  }
  return ps
}

const StatMechSim = ({ color = '#9b59b6' }) => {
  const canvasRef = useRef(null)
  const [temperature, setTemperature] = useState(300)
  const [gas, setGas] = useState('N2')
  const [running, setRunning] = useState(true)
  const particlesRef = useRef(null)
  if (particlesRef.current === null) particlesRef.current = makeParticles()

  const gd = GAS_DATA[gas]
  const M = gd.M

  const step = (dt) => {
    const k = vp(temperature, M) * PX_PER_MPS * dt
    const x0 = BOX.x + 4, x1 = BOX.x + BOX.w - 4
    const y0 = BOX.y + 4, y1 = BOX.y + BOX.h - 4
    particlesRef.current.forEach(p => {
      p.x += p.dx * k
      p.y += p.dy * k
      if (p.x < x0) { p.x = 2 * x0 - p.x; p.dx = Math.abs(p.dx) }
      if (p.x > x1) { p.x = 2 * x1 - p.x; p.dx = -Math.abs(p.dx) }
      if (p.y < y0) { p.y = 2 * y0 - p.y; p.dy = Math.abs(p.dy) }
      if (p.y > y1) { p.y = 2 * y1 - p.y; p.dy = -Math.abs(p.dy) }
      p.x = Math.max(x0, Math.min(x1, p.x))
      p.y = Math.max(y0, Math.min(y1, p.y))
    })
  }

  const render = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)
    const w = W, h = H

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)

    // --- Left panel: gas box ---
    ctx.strokeStyle = '#475569'
    ctx.lineWidth = 2
    ctx.strokeRect(BOX.x, BOX.y, BOX.w, BOX.h)

    ctx.fillStyle = gd.color
    ctx.beginPath()
    particlesRef.current.forEach(p => {
      ctx.moveTo(p.x + 3, p.y)
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2)
    })
    ctx.fill()

    ctx.fillStyle = '#e2e8f0'
    ctx.font = font(10)
    ctx.textAlign = 'center'
    ctx.fillText(`T = ${temperature} K`, BOX.x + BOX.w / 2, BOX.y - 6)
    ctx.fillText(gd.label, BOX.x + BOX.w / 2, BOX.y + BOX.h + 15)
    ctx.textAlign = 'left'
    ctx.fillStyle = '#94a3b8'
    ctx.fillText('f(v) ∝ v²·e^(−Mv²/2RT)', BOX.x, 20)

    // --- Right panel: MB distribution curves ---
    // Legend sits above the plot; marker labels use the band at the top of the plot,
    // which the curves never reach (peaks are capped at PEAK_FRAC of the height).
    const gX = 195, gY = 34, gW = w - gX - 12, gH = h - gY - 44
    const PEAK_FRAC = 0.7

    ctx.strokeStyle = '#475569'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(gX, gY)
    ctx.lineTo(gX, gY + gH)
    ctx.lineTo(gX + gW, gY + gH)
    ctx.stroke()

    // Speed-axis ticks (m/s)
    ctx.fillStyle = '#94a3b8'
    ctx.font = font(10)
    ctx.textAlign = 'center'
    for (let v = 0; v <= MAX_V; v += 500) {
      const x = gX + (v / MAX_V) * gW
      ctx.strokeStyle = '#475569'
      ctx.beginPath()
      ctx.moveTo(x, gY + gH)
      ctx.lineTo(x, gY + gH + 4)
      ctx.stroke()
      ctx.fillText(`${v}`, x, gY + gH + 14)
    }
    ctx.textAlign = 'right'
    ctx.fillText('speed v (m/s)', gX + gW, gY + gH + 28)
    ctx.save()
    ctx.translate(gX - 8, gY + gH / 2)
    ctx.rotate(-Math.PI / 2)
    ctx.textAlign = 'center'
    ctx.fillText('f(v) (relative)', 0, 0)
    ctx.restore()

    // Common normalization so the areas (probabilities) are comparable:
    // the tallest peak is the heaviest gas, f(vₚ) ∝ 1/vₚ.
    const maxF = Math.max(...GAS_KEYS.map(k => MB(vp(temperature, GAS_DATA[k].M), temperature, GAS_DATA[k].M)))
    const curveY = (v, gM) => gY + gH - (MB(v, temperature, gM) / maxF) * gH * PEAK_FRAC

    // Draw unselected gases first, selected one last (on top)
    const order = [...GAS_KEYS.filter(k => k !== gas), gas]
    const markers = []
    order.forEach(gKey => {
      const isSelected = gKey === gas
      const gInfo = GAS_DATA[gKey]
      const path = new Path2D()
      for (let i = 0; i <= gW; i++) {
        const y = curveY((i / gW) * MAX_V, gInfo.M)
        if (i === 0) path.moveTo(gX, y)
        else path.lineTo(gX + i, y)
      }
      ctx.strokeStyle = isSelected ? gInfo.color : gInfo.color + '55'
      ctx.lineWidth = isSelected ? 2.5 : 1
      ctx.stroke(path)

      if (isSelected) {
        // Fill under curve
        const fill = new Path2D(path)
        fill.lineTo(gX + gW, gY + gH)
        fill.lineTo(gX, gY + gH)
        fill.closePath()
        ctx.fillStyle = gInfo.color + '18'
        ctx.fill(fill)

        markers.push(
          [vp(temperature, M), 'vₚ', '#ff6b6b'],
          [vmean(temperature, M), 'v̄', '#ffd93d'],
          [vrms(temperature, M), 'v_rms', '#00ff88'],
        )
      }
    })

    // Speed markers: dashed lines, then labels on staggered rows with a dark backing
    markers.forEach(([v, , mc]) => {
      const x = gX + (v / MAX_V) * gW
      if (x > gX + gW) return
      ctx.strokeStyle = mc
      ctx.lineWidth = 1.5
      ctx.setLineDash([3, 3])
      ctx.beginPath()
      ctx.moveTo(x, gY)
      ctx.lineTo(x, gY + gH)
      ctx.stroke()
      ctx.setLineDash([])
    })
    ctx.font = font(10)
    ctx.textAlign = 'left'
    markers.forEach(([v, label, mc], row) => {
      const x = gX + (v / MAX_V) * gW
      if (x > gX + gW) return
      const text = `${label} = ${v.toFixed(0)} m/s`
      const tw = ctx.measureText(text).width
      // Flip to the left of the line if the label would leave the plot
      const tx = x + 4 + tw > gX + gW ? x - 4 - tw : x + 4
      const ty = gY + 10 + row * 12
      ctx.fillStyle = 'rgba(5,8,17,0.8)'
      ctx.fillRect(tx - 2, ty - 9, tw + 4, 12)
      ctx.fillStyle = mc
      ctx.fillText(text, tx, ty)
    })

    // Gas legend (above the plot area)
    ctx.textAlign = 'left'
    GAS_KEYS.forEach((k, i) => {
      const info = GAS_DATA[k]
      const lx = gX + i * (gW / GAS_KEYS.length)
      ctx.fillStyle = k === gas ? info.color : info.color + '80'
      ctx.fillRect(lx, 9, 12, 3)
      ctx.fillStyle = k === gas ? '#e2e8f0' : '#94a3b8'
      ctx.font = k === gas ? font(10, 'bold') : font(10)
      ctx.fillText(info.label.split(' ')[0], lx + 16, 14)
    })
  }

  const stepRef = useRef(step)
  const renderRef = useRef(render)
  stepRef.current = step
  renderRef.current = render

  useEffect(() => {
    if (!running) return undefined
    let raf = 0
    let last = performance.now()
    const loop = (now) => {
      const dt = Math.min(MAX_DT, Math.max(0, (now - last) / 1000))
      last = now
      stepRef.current(dt)
      renderRef.current()
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [running])

  useEffect(() => { if (!running) renderRef.current() })

  return (
    <div>
      <canvas ref={canvasRef} style={canvasStyle(W, H)} />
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

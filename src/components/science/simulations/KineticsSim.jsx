import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

const W = 460, H = 280
const A0 = 1.0 // initial [A] (mol/L)
const MAX_T = 200 // s (simulated)
const SIM_SPEED = 40 // simulated seconds per real second
const A_COLOR = '#ff0055'

// Integrated rate laws for A → B
const ORDERS = {
  0: {
    label: 'Zero order', rate: 'rate = k', law: '[A] = [A]₀ − kt', kUnit: 'mol·L⁻¹·s⁻¹',
    k: { min: 0.002, max: 0.02, step: 0.001, init: 0.008 },
    conc: (k, t) => Math.max(A0 - k * t, 0),
    halfLife: (k) => A0 / (2 * k), halfLaw: 't½ = [A]₀ / 2k',
  },
  1: {
    label: 'First order', rate: 'rate = k[A]', law: '[A] = [A]₀·e^(−kt)', kUnit: 's⁻¹',
    k: { min: 0.005, max: 0.1, step: 0.005, init: 0.03 },
    conc: (k, t) => A0 * Math.exp(-k * t),
    halfLife: (k) => Math.LN2 / k, halfLaw: 't½ = ln2 / k',
  },
  2: {
    label: 'Second order', rate: 'rate = k[A]²', law: '[A] = [A]₀ / (1 + k[A]₀t)', kUnit: 'L·mol⁻¹·s⁻¹',
    k: { min: 0.01, max: 0.3, step: 0.01, init: 0.05 },
    conc: (k, t) => A0 / (1 + k * A0 * t),
    halfLife: (k) => 1 / (k * A0), halfLaw: 't½ = 1 / k[A]₀',
  },
}

const KineticsSim = ({ color = '#00ff88' }) => {
  const canvasRef = useRef(null)
  const [order, setOrder] = useState(1)
  const [kByOrder, setKByOrder] = useState({ 0: ORDERS[0].k.init, 1: ORDERS[1].k.init, 2: ORDERS[2].k.init })
  const [running, setRunning] = useState(false)
  const tRef = useRef(0)

  const cfg = ORDERS[order]
  const k = kByOrder[order]
  const tHalf = cfg.halfLife(k)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)
    const ox = 52, oy = H - 36, top = 68, right = W - 14
    const toX = (t) => ox + (t / MAX_T) * (right - ox)
    const toY = (c) => oy - (c / A0) * (oy - top)
    const concA = (t) => cfg.conc(k, t)
    const concB = (t) => A0 - concA(t)

    const plotCurve = (concAt, tEnd) => {
      ctx.beginPath()
      ctx.moveTo(toX(0), toY(concAt(0)))
      for (let t = 1; t < tEnd; t++) ctx.lineTo(toX(t), toY(concAt(t)))
      if (tEnd > 0) ctx.lineTo(toX(tEnd), toY(concAt(tEnd)))
      ctx.stroke()
    }

    const render = () => {
      const t = Math.min(tRef.current, MAX_T)
      const a = concA(t), b = concB(t)
      const rate = order === 0 ? (a > 0 ? k : 0) : k * Math.pow(a, order)

      ctx.clearRect(0, 0, W, H)
      ctx.fillStyle = 'rgba(0,0,0,0.4)'
      ctx.fillRect(0, 0, W, H)

      // Header readouts
      ctx.textAlign = 'left'
      ctx.textBaseline = 'alphabetic'
      ctx.font = font(12, 600)
      ctx.fillStyle = '#e2e8f0'
      ctx.fillText(`t = ${t.toFixed(1)} s`, 12, 18)
      ctx.fillStyle = A_COLOR
      ctx.fillText(`[A] = ${a.toFixed(3)}`, 100, 18)
      ctx.fillStyle = color
      ctx.fillText(`[B] = ${b.toFixed(3)} mol/L`, 196, 18)
      ctx.textAlign = 'right'
      ctx.font = font(10)
      ctx.fillStyle = 'rgba(226,232,240,0.7)'
      ctx.fillText(`[A]₀ = ${A0.toFixed(2)} mol/L`, W - 12, 18)
      ctx.textAlign = 'left'
      ctx.font = font(11, 600)
      ctx.fillStyle = '#e2e8f0'
      ctx.fillText(`${cfg.label}:  ${cfg.rate} = ${rate.toFixed(4)} mol·L⁻¹·s⁻¹`, 12, 35)
      ctx.font = font(10)
      ctx.fillStyle = 'rgba(226,232,240,0.7)'
      ctx.fillText(`${cfg.law}      ${cfg.halfLaw} = ${tHalf.toFixed(1)} s`, 12, 51)

      // Axes + ticks
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(ox, top - 6)
      ctx.lineTo(ox, oy)
      ctx.lineTo(right, oy)
      ctx.stroke()
      ctx.font = font(9)
      ctx.fillStyle = 'rgba(226,232,240,0.75)'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'top'
      for (let tt = 0; tt <= MAX_T; tt += 50) {
        ctx.beginPath(); ctx.moveTo(toX(tt), oy); ctx.lineTo(toX(tt), oy + 4); ctx.stroke()
        ctx.fillText(String(tt), toX(tt), oy + 6)
      }
      ctx.textAlign = 'right'
      ctx.textBaseline = 'middle'
      for (let c = 0; c <= A0 + 1e-9; c += 0.25) {
        ctx.beginPath(); ctx.moveTo(ox - 4, toY(c)); ctx.lineTo(ox, toY(c)); ctx.stroke()
        ctx.fillText(c.toFixed(2), ox - 6, toY(c))
      }
      ctx.font = font(10)
      ctx.fillStyle = '#e2e8f0'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'top'
      ctx.fillText('Time t (s)', (ox + right) / 2, oy + 18)
      ctx.save()
      ctx.translate(12, (top + oy) / 2)
      ctx.rotate(-Math.PI / 2)
      ctx.textBaseline = 'middle'
      ctx.fillText('Concentration (mol/L)', 0, 0)
      ctx.restore()

      // Half-life guide
      if (tHalf <= MAX_T) {
        const xh = toX(tHalf), yh = toY(A0 / 2)
        ctx.setLineDash([3, 4])
        ctx.strokeStyle = 'rgba(255,204,102,0.6)'
        ctx.beginPath()
        ctx.moveTo(ox, yh); ctx.lineTo(xh, yh); ctx.lineTo(xh, oy)
        ctx.stroke()
        ctx.setLineDash([])
        ctx.fillStyle = '#ffcc66'
        ctx.font = font(10)
        ctx.textAlign = 'left'
        ctx.textBaseline = 'bottom'
        ctx.fillText('t½', xh + 4, oy - 3)
      }

      // Predicted curves (faint, dashed) so the plot is never empty
      ctx.lineWidth = 1.5
      ctx.setLineDash([4, 4])
      ctx.globalAlpha = 0.3
      ctx.strokeStyle = A_COLOR
      plotCurve(concA, MAX_T)
      ctx.strokeStyle = color
      plotCurve(concB, MAX_T)
      ctx.setLineDash([])
      ctx.globalAlpha = 1

      // Traced curves up to the current time
      ctx.lineWidth = 2.5
      ctx.strokeStyle = A_COLOR
      plotCurve(concA, t)
      ctx.strokeStyle = color
      plotCurve(concB, t)

      // Current-point markers
      for (const [c, col] of [[a, A_COLOR], [b, color]]) {
        ctx.beginPath()
        ctx.arc(toX(t), toY(c), 4.5, 0, Math.PI * 2)
        ctx.fillStyle = col
        ctx.fill()
      }

      // Legend (inside plot, right side, between the curves' end values)
      ctx.font = font(10, 600)
      ctx.textAlign = 'right'
      ctx.textBaseline = 'middle'
      const aEnd = concA(MAX_T), bEnd = concB(MAX_T)
      const yA = toY(aEnd), yB = toY(bEnd)
      // Labels go between the curves when there is room, otherwise on their outer sides
      const between = Math.abs(yA - yB) > 30
      const dirA = (yA > yB) === between ? -1 : 1 // −1 = above the curve
      const clampY = (y) => Math.min(Math.max(y, top + 6), oy - 8)
      ctx.fillStyle = A_COLOR
      ctx.fillText('[A] reactant', right - 4, clampY(yA + dirA * 11))
      ctx.fillStyle = color
      ctx.fillText('[B] product', right - 4, clampY(yB - dirA * 11))
    }

    if (!running) {
      render()
      return
    }

    let raf = 0
    let last = performance.now()
    const loop = (now) => {
      const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05)
      last = now
      tRef.current = Math.min(tRef.current + dt * SIM_SPEED, MAX_T)
      render()
      if (tRef.current >= MAX_T) {
        setRunning(false)
        return
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [k, order, cfg, tHalf, color, running])

  const toggle = () => {
    if (!running && tRef.current >= MAX_T) tRef.current = 0
    setRunning(r => !r)
  }

  const selectOrder = (o) => {
    tRef.current = 0
    setRunning(false)
    setOrder(o)
  }

  return (
    <div>
      <canvas ref={canvasRef} style={canvasStyle(W, H, { background: '#020205' })} />
      <div style={{ marginTop: '1rem', display: 'flex', gap: '0.4rem' }}>
        {[0, 1, 2].map(o => (
          <button key={o} onClick={() => selectOrder(o)} style={{ flex: 1, padding: '0.3rem 0.5rem', borderRadius: 12, cursor: 'pointer', border: '1px solid ' + color, background: o === order ? color : 'transparent', color: o === order ? '#020205' : color, fontWeight: 600, fontSize: '0.75rem' }}>
            {ORDERS[o].label}
          </button>
        ))}
      </div>
      <div style={{ marginTop: '0.8rem' }}>
        <label style={{ fontSize: '0.8rem', color, display: 'block', marginBottom: '0.2rem' }}>Rate Constant (k): {k.toFixed(3)} {cfg.kUnit}</label>
        <input type="range" min={cfg.k.min} max={cfg.k.max} step={cfg.k.step} value={k}
          onChange={e => { tRef.current = 0; setKByOrder(prev => ({ ...prev, [order]: +e.target.value })); setRunning(false) }}
          style={{ width: '100%', accentColor: color }} />
      </div>
      <button onClick={toggle} style={{ marginTop: '0.5rem', padding: '0.4rem 1rem', borderRadius: 16, cursor: 'pointer', border: '1px solid ' + color, background: 'transparent', color, fontWeight: 600, fontSize: '0.8rem', width: '100%' }}>
        {running ? '⏹ Stop' : '▶ Start Reaction'}
      </button>
    </div>
  )
}

export default KineticsSim

import React, { useEffect, useRef, useState } from 'react'
import { HISTORY_CAP, CHART_WINDOW, takeSnapshot } from './telemetry'
import { SETUP_INFO, PHASE_LABELS, buildReadouts, fmt } from './setupInfo'

const READOUT_HZ = 10
const CHART_HEIGHT = 140

// Where PE = 0 for each setup (shown under the energy rows)
const PE_REFERENCE = {
  pendulum: 'PE = 0 at the bob’s lowest point',
  'double-pendulum': 'PE = 0 with both rods hanging straight down',
  'cart-pendulum': 'PE = 0 with the bob hanging below the cart',
  spring: 'PE (spring + gravity) = 0 at equilibrium, = ½kx²',
  'coupled-springs': 'PE (springs + gravity) = 0 at equilibrium',
  billiards: 'PE constant on a level table (taken as 0)',
  nbody: 'PE = −GMm/r (zero at infinity)',
  launcher: 'PE = 0 at launch height',
  incline: 'PE = 0 at the bottom of the ramp',
}

const isConservative = (setup, p) => {
  if (setup === 'spring' || setup === 'coupled-springs') return p.damping === 0
  return ['pendulum', 'double-pendulum', 'cart-pendulum', 'nbody', 'launcher'].includes(setup)
}

export const SetupInfoCard = ({ setup, compact = false }) => {
  const info = SETUP_INFO[setup]
  if (!info) return null
  if (compact) {
    // Phones: title + the main equation only
    return (
      <div className="adv3d-card">
        <div className="adv3d-card-title">{info.title}</div>
        <div className="adv3d-eqs"><code className="adv3d-eq">{info.eqs[0]}</code></div>
      </div>
    )
  }
  return (
    <div className="adv3d-card">
      <div className="adv3d-card-title">{info.title}</div>
      <p className="adv3d-card-text">{info.text}</p>
      <div className="adv3d-eqs">
        {info.eqs.map((eq) => <code key={eq} className="adv3d-eq">{eq}</code>)}
      </div>
    </div>
  )
}

/** Live numbers, refreshed at 10 Hz from the mutable telemetry store (never per frame). */
export const TelemetryReadout = ({ telemetry, setup, params, compact = false }) => {
  const [snap, setSnap] = useState(() => takeSnapshot(telemetry))
  useEffect(() => {
    setSnap(takeSnapshot(telemetry))
    const id = setInterval(() => setSnap(takeSnapshot(telemetry)), 1000 / READOUT_HZ)
    return () => clearInterval(id)
  }, [telemetry])

  const started = snap.started
  const conservative = isConservative(setup, params)
  const rows = buildReadouts(setup, snap, params)
  if (compact) {
    // Phones: KE, PE, total and one key measured-vs-theory number
    const key = rows.find((r) => r.tone === 'measured') || rows.find((r) => r.tone === 'theory')
    return (
      <div className="adv3d-card">
        <div className="adv3d-grid">
          <span className="adv3d-ke">KE</span><span>{started ? fmt(snap.ke, 2, 'J') : '—'}</span>
          <span className="adv3d-pe">PE</span><span>{started ? fmt(snap.pe, 2, 'J') : '—'}</span>
          <span className="adv3d-tot">Total E</span><span>{started ? fmt(snap.total, 2, 'J') : '—'}</span>
          {key && <><span className={`adv3d-${key.tone}`}>{key.label}</span><span className={`adv3d-${key.tone}`}>{key.value}</span></>}
        </div>
      </div>
    )
  }
  return (
    <div className="adv3d-card">
      <div className="adv3d-card-title">Live telemetry</div>
      <div className="adv3d-grid">
        <span>Sim time</span><span>{started ? `${snap.t.toFixed(2)} s` : '—'}</span>
        <span className="adv3d-ke">Kinetic KE</span><span>{started ? fmt(snap.ke, 3, 'J') : '—'}</span>
        <span className="adv3d-pe">Potential PE</span><span>{started ? fmt(snap.pe, 3, 'J') : '—'}</span>
        <span className="adv3d-tot">Total E</span><span>{started ? fmt(snap.total, 3, 'J') : '—'}</span>
        <span>{conservative ? 'Energy drift ΔE/E₀' : 'Energy change ΔE/E₀'}</span>
        <span className={conservative && Math.abs(snap.drift) > 2 ? 'adv3d-warn' : undefined}>
          {started && Number.isFinite(snap.drift) ? `${snap.drift >= 0 ? '+' : ''}${snap.drift.toFixed(2)} %` : '—'}
        </span>
      </div>
      <div className="adv3d-note">{PE_REFERENCE[setup]}</div>
      {rows.length > 0 && (
        <div className="adv3d-grid adv3d-grid-rows">
          {rows.map((r) => (
            <React.Fragment key={r.label}>
              <span className={r.tone ? `adv3d-${r.tone}` : undefined}>{r.label}</span>
              <span className={r.tone ? `adv3d-${r.tone}` : undefined}>{r.value}</span>
            </React.Fragment>
          ))}
        </div>
      )}
    </div>
  )
}

const COLORS = { ke: '#22e4ff', pe: '#ff4dc4', tot: '#ffd23f', grid: '#2a3342', axis: '#6b7890', phase: '#7cff9b' }

/**
 * Small live chart on a plain 2D canvas, redrawn in its own rAF loop only when a new
 * sample arrived (telemetry.seq changed). Crisp on HiDPI via devicePixelRatio.
 */
export const TelemetryChart = ({ telemetry, setup }) => {
  const [mode, setMode] = useState('energy')
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')
    const labels = PHASE_LABELS[setup] || ['x', 'v']
    let raf = 0
    let lastSeq = -1
    let lastW = 0
    let lastDpr = 0

    const frame = () => {
      raf = requestAnimationFrame(frame)
      const w = canvas.clientWidth || 300
      const dpr = Math.min(window.devicePixelRatio || 1, 3)
      const resized = w !== lastW || dpr !== lastDpr
      if (resized) {
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(CHART_HEIGHT * dpr)
        lastW = w
        lastDpr = dpr
      }
      if (!resized && telemetry.seq === lastSeq) return
      lastSeq = telemetry.seq
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, CHART_HEIGHT)
      if (mode === 'energy') drawEnergy(ctx, telemetry.hist, w, CHART_HEIGHT)
      else drawPhase(ctx, telemetry.hist, w, CHART_HEIGHT, labels)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [telemetry, mode, setup])

  return (
    <div className="adv3d-card">
      <div className="adv3d-chart-head">
        <span className="adv3d-card-title">Chart</span>
        <div className="adv3d-seg">
          <button type="button" className={mode === 'energy' ? 'active' : ''} onClick={() => setMode('energy')}>Energy vs time</button>
          <button type="button" className={mode === 'phase' ? 'active' : ''} onClick={() => setMode('phase')}>Phase space</button>
        </div>
      </div>
      <canvas ref={canvasRef} className="adv3d-chart" style={{ height: CHART_HEIGHT }} />
    </div>
  )
}

// Index range of samples inside the last `win` seconds: returns first logical index
const windowStart = (h, win) => {
  if (h.n === 0) return 0
  const last = (h.head - 1 + HISTORY_CAP) % HISTORY_CAP
  const tMin = h.t[last] - win
  let i = 0
  while (i < h.n - 1 && h.t[(h.head - h.n + i + HISTORY_CAP) % HISTORY_CAP] < tMin) i++
  return i
}
const at = (h, i) => (h.head - h.n + i + HISTORY_CAP) % HISTORY_CAP

const PAD = { l: 44, r: 8, t: 16, b: 18 }

const niceLabel = (v) => {
  const a = Math.abs(v)
  if (a >= 1000) return v.toExponential(1)
  if (a >= 100) return v.toFixed(0)
  if (a >= 10) return v.toFixed(1)
  return v.toFixed(2)
}

const drawFrame = (ctx, w, h, yMin, yMax, xLabelL, xLabelR, yUnit) => {
  ctx.strokeStyle = COLORS.grid
  ctx.lineWidth = 1
  ctx.strokeRect(PAD.l + 0.5, PAD.t + 0.5, w - PAD.l - PAD.r - 1, h - PAD.t - PAD.b - 1)
  ctx.fillStyle = COLORS.axis
  ctx.font = '10px system-ui, sans-serif'
  ctx.textAlign = 'right'
  ctx.textBaseline = 'top'
  ctx.fillText(niceLabel(yMax), PAD.l - 4, PAD.t)
  ctx.textBaseline = 'bottom'
  ctx.fillText(niceLabel(yMin), PAD.l - 4, h - PAD.b)
  ctx.textBaseline = 'middle'
  ctx.fillText(yUnit, PAD.l - 4, (PAD.t + h - PAD.b) / 2)
  ctx.textBaseline = 'top'
  ctx.textAlign = 'left'
  ctx.fillText(xLabelL, PAD.l, h - PAD.b + 3)
  ctx.textAlign = 'right'
  ctx.fillText(xLabelR, w - PAD.r, h - PAD.b + 3)
}

const drawEnergy = (ctx, h, w, H) => {
  const x0 = PAD.l
  const x1 = w - PAD.r
  const y0 = H - PAD.b
  const y1 = PAD.t
  if (h.n < 2) {
    drawFrame(ctx, w, H, 1, 0, '', '', 'J')
    emptyText(ctx, w, H)
    return
  }
  const start = windowStart(h, CHART_WINDOW)
  const tEnd = h.t[at(h, h.n - 1)]
  const tStart = Math.max(h.t[at(h, start)], tEnd - CHART_WINDOW)
  let lo = 0
  let hi = 0
  for (let i = start; i < h.n; i++) {
    const k = at(h, i)
    lo = Math.min(lo, h.ke[k], h.pe[k], h.tot[k])
    hi = Math.max(hi, h.ke[k], h.pe[k], h.tot[k])
  }
  if (hi - lo < 1e-6) hi = lo + 1
  const pad = (hi - lo) * 0.08
  lo -= lo < 0 ? pad : 0
  hi += pad
  const span = Math.max(tEnd - tStart, 1e-6)
  // x axis fixed to the 10 s window once it is full, so lines scroll
  const tw = Math.max(span, CHART_WINDOW)
  const sx = (t) => x0 + ((t - tStart) / tw) * (x1 - x0)
  const sy = (v) => y0 - ((v - lo) / (hi - lo)) * (y0 - y1)

  drawFrame(ctx, w, H, lo, hi, `${tStart.toFixed(1)} s`, `${(tStart + tw).toFixed(1)} s`, 'J')
  if (lo < 0 && hi > 0) {
    ctx.strokeStyle = COLORS.grid
    ctx.beginPath()
    ctx.moveTo(x0, sy(0))
    ctx.lineTo(x1, sy(0))
    ctx.stroke()
  }
  const series = [['ke', COLORS.ke], ['pe', COLORS.pe], ['tot', COLORS.tot]]
  ctx.lineWidth = 1.5
  for (let s = 0; s < series.length; s++) {
    const arr = h[series[s][0]]
    ctx.strokeStyle = series[s][1]
    ctx.beginPath()
    for (let i = start; i < h.n; i++) {
      const k = at(h, i)
      const X = sx(h.t[k])
      const Y = sy(arr[k])
      if (i === start) ctx.moveTo(X, Y)
      else ctx.lineTo(X, Y)
    }
    ctx.stroke()
  }
  // legend
  ctx.font = '10px system-ui, sans-serif'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  let lx = x0 + 2
  for (const [name, color] of [['KE', COLORS.ke], ['PE', COLORS.pe], ['Total', COLORS.tot]]) {
    ctx.fillStyle = color
    ctx.fillRect(lx, 4, 10, 3)
    ctx.fillText(name, lx + 13, 1)
    lx += 13 + ctx.measureText(name).width + 10
  }
}

const drawPhase = (ctx, h, w, H, labels) => {
  const x0 = PAD.l
  const x1 = w - PAD.r
  const y0 = H - PAD.b
  const y1 = PAD.t
  if (h.n < 2) {
    drawFrame(ctx, w, H, 1, -1, labels[0], '', '')
    emptyText(ctx, w, H)
    return
  }
  const start = windowStart(h, CHART_WINDOW * 2)
  let xmin = Infinity
  let xmax = -Infinity
  let vmin = Infinity
  let vmax = -Infinity
  for (let i = start; i < h.n; i++) {
    const k = at(h, i)
    xmin = Math.min(xmin, h.px[k])
    xmax = Math.max(xmax, h.px[k])
    vmin = Math.min(vmin, h.pv[k])
    vmax = Math.max(vmax, h.pv[k])
  }
  if (xmax - xmin < 1e-6) { xmax += 0.5; xmin -= 0.5 }
  if (vmax - vmin < 1e-6) { vmax += 0.5; vmin -= 0.5 }
  const px = (xmax - xmin) * 0.08
  const pv = (vmax - vmin) * 0.08
  xmin -= px
  xmax += px
  vmin -= pv
  vmax += pv
  const sx = (v) => x0 + ((v - xmin) / (xmax - xmin)) * (x1 - x0)
  const sy = (v) => y0 - ((v - vmin) / (vmax - vmin)) * (y0 - y1)

  drawFrame(ctx, w, H, vmin, vmax, niceLabel(xmin), niceLabel(xmax), '')
  // axes through zero
  ctx.strokeStyle = COLORS.grid
  ctx.beginPath()
  if (xmin < 0 && xmax > 0) { ctx.moveTo(sx(0), y0); ctx.lineTo(sx(0), y1) }
  if (vmin < 0 && vmax > 0) { ctx.moveTo(x0, sy(0)); ctx.lineTo(x1, sy(0)) }
  ctx.stroke()

  ctx.strokeStyle = COLORS.phase
  ctx.globalAlpha = 0.85
  ctx.lineWidth = 1.25
  ctx.beginPath()
  for (let i = start; i < h.n; i++) {
    const k = at(h, i)
    if (i === start) ctx.moveTo(sx(h.px[k]), sy(h.pv[k]))
    else ctx.lineTo(sx(h.px[k]), sy(h.pv[k]))
  }
  ctx.stroke()
  ctx.globalAlpha = 1
  const k = at(h, h.n - 1)
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.arc(sx(h.px[k]), sy(h.pv[k]), 3, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = COLORS.axis
  ctx.font = '10px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  ctx.fillText(labels[0], (x0 + x1) / 2, H - PAD.b + 3)
  ctx.textAlign = 'left'
  ctx.fillText(`vertical: ${labels[1]}`, x0 + 2, 2)
}

const emptyText = (ctx, w, H) => {
  ctx.fillStyle = '#6b7890'
  ctx.font = '11px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('waiting for data — press Play', w / 2, H / 2)
}

import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

const W = 460, H = 300
const A_COLOR = '#ff0055'
const SIM_SPEED = 2 // simulated seconds per real second
const WINDOW = 30 // s of history shown in the trace
const ADD = 0.5 // mol/L added by a disturbance
const MAX_TOTAL = 3 // mol/L cap on [A] + [B]

const initialState = () => ({ a: 1.0, b: 0.0, t: 0, history: [{ t: 0, a: 1.0, b: 0.0 }] })

// A ⇌ B, first-order both ways: d[A]/dt = −k_f[A] + k_r[B].
// Exact step: the deviation from equilibrium decays as e^(−(k_f + k_r)t).
const step = (s, kf, kr, dt) => {
  const total = s.a + s.b
  const aEq = (kr * total) / (kf + kr)
  const a = aEq + (s.a - aEq) * Math.exp(-(kf + kr) * dt)
  s.a = a
  s.b = total - a
  s.t += dt
}

const EquilibriumSim = ({ color = '#00ffff' }) => {
  const canvasRef = useRef(null)
  const stateRef = useRef(initialState())
  const drawRef = useRef(null)
  const [kf, setKf] = useState(0.4)
  const [kr, setKr] = useState(0.2)
  const [running, setRunning] = useState(true)
  const [, setTotalTick] = useState(0) // re-render buttons when the total changes

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)
    const K = kf / kr

    const render = () => {
      const s = stateRef.current
      const total = s.a + s.b
      const aEq = (kr * total) / (kf + kr), bEq = total - aEq
      const rf = kf * s.a, rr = kr * s.b
      const Q = s.a > 1e-9 ? s.b / s.a : Infinity
      const scale = Math.max(1, Math.ceil(total * 2) / 2) // bar/trace full-scale (mol/L)

      ctx.clearRect(0, 0, W, H)
      ctx.fillStyle = 'rgba(0,0,0,0.4)'
      ctx.fillRect(0, 0, W, H)

      // ---- Bars ----
      const barTop = 34, barBot = 166, barW = 64
      const bars = [{ x: 24, c: s.a, eq: aEq, col: A_COLOR, name: 'A' }, { x: 190, c: s.b, eq: bEq, col: color, name: 'B' }]
      for (const bar of bars) {
        ctx.strokeStyle = 'rgba(255,255,255,0.4)'
        ctx.lineWidth = 1.5
        ctx.strokeRect(bar.x, barTop, barW, barBot - barTop)
        const hgt = (bar.c / scale) * (barBot - barTop)
        ctx.fillStyle = bar.col
        ctx.globalAlpha = 0.85
        ctx.fillRect(bar.x + 2, barBot - hgt, barW - 4, Math.max(hgt - 1, 0))
        ctx.globalAlpha = 1
        // equilibrium level marker
        const yEq = barBot - (bar.eq / scale) * (barBot - barTop)
        ctx.setLineDash([3, 3])
        ctx.strokeStyle = '#e2e8f0'
        ctx.beginPath(); ctx.moveTo(bar.x - 4, yEq); ctx.lineTo(bar.x + barW + 4, yEq); ctx.stroke()
        ctx.setLineDash([])
        ctx.fillStyle = bar.col
        ctx.font = font(12, 600)
        ctx.textAlign = 'center'
        ctx.textBaseline = 'alphabetic'
        ctx.fillText(`[${bar.name}] = ${bar.c.toFixed(3)} M`, bar.x + barW / 2, barTop - 10)
      }
      ctx.fillStyle = 'rgba(226,232,240,0.55)'
      ctx.font = font(9)
      ctx.textAlign = 'center'
      ctx.fillText('dashes = equilibrium level', 139, barBot + 12)

      // ---- Rate arrows between the bars (thickness ∝ rate) ----
      const ax0 = 98, ax1 = 180
      const thick = (r) => 1.5 + Math.min(r / (0.6 * scale), 1) * 7
      const arrow = (y, fromLeft, r, col) => {
        const lw = thick(r)
        const xs = fromLeft ? ax0 : ax1, xe = fromLeft ? ax1 : ax0
        const dir = fromLeft ? 1 : -1
        ctx.strokeStyle = col
        ctx.fillStyle = col
        ctx.lineWidth = lw
        ctx.beginPath(); ctx.moveTo(xs, y); ctx.lineTo(xe - dir * 10, y); ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(xe, y); ctx.lineTo(xe - dir * 12, y - 5 - lw / 2); ctx.lineTo(xe - dir * 12, y + 5 + lw / 2)
        ctx.closePath(); ctx.fill()
      }
      arrow(84, true, rf, A_COLOR)
      arrow(124, false, rr, color)
      ctx.font = font(10)
      ctx.textAlign = 'center'
      ctx.fillStyle = A_COLOR
      ctx.fillText(`k_f[A] = ${rf.toFixed(3)}`, (ax0 + ax1) / 2, 70)
      ctx.fillStyle = color
      ctx.fillText(`k_r[B] = ${rr.toFixed(3)}`, (ax0 + ax1) / 2, 146)

      // ---- Readouts (right) ----
      const rx = 276
      ctx.textAlign = 'left'
      ctx.fillStyle = '#e2e8f0'
      ctx.font = font(12, 600)
      ctx.fillText('A ⇌ B', rx, 24)
      ctx.font = font(11)
      ctx.fillStyle = 'rgba(226,232,240,0.85)'
      ctx.fillText(`t = ${s.t.toFixed(1)} s`, rx + 70, 24)
      ctx.font = font(12, 600)
      ctx.fillStyle = '#ffcc66'
      ctx.fillText(`K = k_f / k_r = ${K.toFixed(2)}`, rx, 50)
      ctx.fillStyle = '#e2e8f0'
      ctx.fillText(`Q = [B]/[A] = ${Number.isFinite(Q) ? Q.toFixed(2) : '∞'}`, rx, 72)
      ctx.font = font(10)
      ctx.fillStyle = 'rgba(226,232,240,0.7)'
      ctx.fillText(`rates (mol·L⁻¹·s⁻¹):`, rx, 96)
      ctx.fillText(`forward ${rf.toFixed(3)}  reverse ${rr.toFixed(3)}`, rx, 110)
      const rel = Number.isFinite(Q) ? Math.abs(Q - K) / K : Infinity
      let status, statusCol
      if (rel < 0.01) { status = 'Q = K: at equilibrium'; statusCol = '#00ff88' } else if (Q < K) { status = 'Q < K → net forward (A → B)'; statusCol = A_COLOR } else { status = 'Q > K → net reverse (B → A)'; statusCol = color }
      ctx.font = font(11, 600)
      ctx.fillStyle = statusCol
      ctx.fillText(status, rx, 134)
      if (rel < 0.01) {
        ctx.font = font(10)
        ctx.fillStyle = 'rgba(226,232,240,0.7)'
        ctx.fillText('forward rate = reverse rate', rx, 150)
      }

      // ---- Concentration-vs-time trace ----
      const P = { x0: 40, x1: W - 12, y0: 192, y1: H - 22 }
      const tEnd = Math.max(s.t, WINDOW), tStart = tEnd - WINDOW
      const toX = (t) => P.x0 + ((t - tStart) / WINDOW) * (P.x1 - P.x0)
      const toY = (c) => P.y1 - (c / scale) * (P.y1 - P.y0)
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'
      ctx.lineWidth = 1
      ctx.beginPath(); ctx.moveTo(P.x0, P.y0); ctx.lineTo(P.x0, P.y1); ctx.lineTo(P.x1, P.y1); ctx.stroke()
      ctx.font = font(9)
      ctx.fillStyle = 'rgba(226,232,240,0.75)'
      ctx.textAlign = 'right'
      ctx.textBaseline = 'middle'
      ctx.fillText(scale.toFixed(1), P.x0 - 4, P.y0)
      ctx.fillText((scale / 2).toFixed(1), P.x0 - 4, (P.y0 + P.y1) / 2)
      ctx.fillText('0', P.x0 - 4, P.y1)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'top'
      const firstTick = Math.ceil(tStart / 10) * 10
      for (let tt = firstTick; tt <= tEnd; tt += 10) {
        ctx.beginPath(); ctx.moveTo(toX(tt), P.y1); ctx.lineTo(toX(tt), P.y1 + 3); ctx.stroke()
        ctx.fillText(String(tt), toX(tt), P.y1 + 4)
      }
      ctx.textAlign = 'right'
      ctx.textBaseline = 'bottom'
      ctx.fillText(`concentration vs time  ·  t (s)`, P.x1, P.y0 - 3)
      ctx.save()
      ctx.translate(10, (P.y0 + P.y1) / 2)
      ctx.rotate(-Math.PI / 2)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('mol/L', 0, 0)
      ctx.restore()

      ctx.save()
      ctx.beginPath(); ctx.rect(P.x0, P.y0 - 2, P.x1 - P.x0, P.y1 - P.y0 + 4); ctx.clip()
      ctx.lineWidth = 2
      for (const [key, col] of [['a', A_COLOR], ['b', color]]) {
        ctx.strokeStyle = col
        ctx.beginPath()
        s.history.forEach((p, i) => {
          if (i === 0) ctx.moveTo(toX(p.t), toY(p[key])); else ctx.lineTo(toX(p.t), toY(p[key]))
        })
        ctx.lineTo(toX(s.t), toY(s[key]))
        ctx.stroke()
      }
      ctx.restore()
    }
    drawRef.current = render

    if (!running) {
      render()
      return
    }

    let raf = 0
    let last = performance.now()
    let sampleAcc = 0
    const loop = (now) => {
      const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05)
      last = now
      const s = stateRef.current
      step(s, kf, kr, dt * SIM_SPEED)
      sampleAcc += dt * SIM_SPEED
      if (sampleAcc >= 0.1) {
        sampleAcc = 0
        s.history.push({ t: s.t, a: s.a, b: s.b })
        while (s.history.length > 2 && s.history[1].t < s.t - WINDOW) s.history.shift()
      }
      render()
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [kf, kr, color, running])

  const disturb = (key) => {
    const s = stateRef.current
    if (s.a + s.b + ADD > MAX_TOTAL + 1e-9) return
    s.history.push({ t: s.t, a: s.a, b: s.b })
    s[key] += ADD
    s.history.push({ t: s.t, a: s.a, b: s.b })
    setTotalTick(x => x + 1)
    drawRef.current?.()
  }

  const reset = () => {
    stateRef.current = initialState()
    setTotalTick(x => x + 1)
    drawRef.current?.()
  }

  const s = stateRef.current
  const full = s.a + s.b + ADD > MAX_TOTAL + 1e-9
  const btn = (active = true) => ({ flex: 1, padding: '0.4rem 0.6rem', borderRadius: 16, cursor: active ? 'pointer' : 'not-allowed', opacity: active ? 1 : 0.45, border: '1px solid ' + color, background: 'transparent', color, fontWeight: 600, fontSize: '0.78rem' })

  return (
    <div>
      <canvas ref={canvasRef} style={canvasStyle(W, H, { background: '#020205' })} />
      <div style={{ marginTop: '1rem' }}>
        <label style={{ fontSize: '0.8rem', color: A_COLOR, display: 'block', marginBottom: '0.2rem' }}>Forward rate constant k_f: {kf.toFixed(2)} s⁻¹</label>
        <input type="range" min={0.05} max={1.0} step={0.05} value={kf} onChange={e => setKf(+e.target.value)} style={{ width: '100%', accentColor: A_COLOR }} />
      </div>
      <div style={{ marginTop: '0.5rem' }}>
        <label style={{ fontSize: '0.8rem', color, display: 'block', marginBottom: '0.2rem' }}>Reverse rate constant k_r: {kr.toFixed(2)} s⁻¹ &nbsp;(K = {(kf / kr).toFixed(2)})</label>
        <input type="range" min={0.05} max={1.0} step={0.05} value={kr} onChange={e => setKr(+e.target.value)} style={{ width: '100%', accentColor: color }} />
      </div>
      <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.6rem' }}>
        <button disabled={full} onClick={() => disturb('a')} style={btn(!full)}>Disturb: add A (+{ADD} M)</button>
        <button disabled={full} onClick={() => disturb('b')} style={btn(!full)}>Disturb: add B (+{ADD} M)</button>
      </div>
      <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.4rem' }}>
        <button onClick={() => setRunning(r => !r)} style={btn()}>{running ? '⏸ Pause' : '▶ Resume'}</button>
        <button onClick={reset} style={btn()}>↺ Reset</button>
      </div>
      <div style={{ fontSize: '0.75rem', opacity: 0.7, marginTop: '0.5rem' }}>
        Le Chatelier: adding A makes Q &lt; K, so the net reaction runs forward until Q = K again; adding B does the opposite. K depends only on k_f / k_r, not on the amounts added.
      </div>
    </div>
  )
}

export default EquilibriumSim

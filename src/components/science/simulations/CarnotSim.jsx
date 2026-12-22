import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

const CYCLE_SPEED = 0.24 // cycles per second
const W = 460, H = 240

// Carnot cycle for n = 1 mol of a monatomic ideal gas (γ = 5/3), SI units.
// Isotherms: PV = nRT. Adiabats: T·V^(γ−1) = const.
const GAMMA = 5 / 3
const R = 8.314 // J/(mol·K)
const N_MOL = 1
const V1 = 0.010 // m³ (10 L)
const ISO_RATIO = 2 // V2/V1 on the hot isotherm (= V3/V4 on the cold one)

const cycleFor = (tHot, tCold) => {
  const V2 = V1 * ISO_RATIO
  const k = (tHot / tCold) ** (1 / (GAMMA - 1)) // adiabatic volume ratio
  const V3 = V2 * k, V4 = V1 * k
  const P = (T, V) => (N_MOL * R * T) / V
  const pts = [[V1, P(tHot, V1)], [V2, P(tHot, V2)], [V3, P(tCold, V3)], [V4, P(tCold, V4)]]
  const iso = T => v => P(T, v)
  const adi = (va, pa) => v => pa * (va / v) ** GAMMA
  const segments = [
    [V1, V2, iso(tHot), '#ff6b6b', '1→2 isothermal expansion at T_h: absorbs Q_h'],
    [V2, V3, adi(V2, pts[1][1]), '#ffd93d', '2→3 adiabatic expansion: T_h → T_c'],
    [V3, V4, iso(tCold), '#00d4ff', '3→4 isothermal compression at T_c: rejects Q_c'],
    [V4, V1, adi(V4, pts[3][1]), '#00ff88', '4→1 adiabatic compression: T_c → T_h'],
  ]
  const Qh = N_MOL * R * tHot * Math.log(ISO_RATIO)
  const Qc = N_MOL * R * tCold * Math.log(ISO_RATIO)
  return { pts, segments, Qh, Qc, W: Qh - Qc }
}

// Axis ticks: "nice" linear steps, or 1-2-5 per decade on a log axis
const linTicks = (lo, hi) => {
  const raw = (hi - lo) / 4
  const mag = 10 ** Math.floor(Math.log10(raw))
  const n = raw / mag
  const step = (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * mag
  const out = []
  for (let t = Math.ceil(lo / step) * step; t <= hi + 1e-12; t += step) out.push(t)
  return out
}
const logTicks = (lo, hi) => {
  const out = []
  for (let e = Math.floor(Math.log10(lo)); e <= Math.ceil(Math.log10(hi)); e++) {
    for (const m of [1, 2, 5]) { const t = m * 10 ** e; if (t >= lo && t <= hi) out.push(t) }
  }
  return out
}
const fmt = x => (x >= 10 ? x.toFixed(0) : String(+x.toPrecision(2)))

const renderCarnot = (ctx, phase, { tHot, tCold, logAxes }) => {
  const w = W, h = H

  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = 'rgba(0,0,0,0.4)'
  ctx.fillRect(0, 0, w, h)

  const { pts, segments, Qh, Qc, W: work } = cycleFor(tHot, tCold)
  const efficiency = Math.max(0, 1 - tCold / tHot) * 100

  // PV diagram area, axes fitted to the cycle (V in L, P in kPa)
  const pvX = 50, pvY = 12, pvW = 222, pvH = 160
  const Vs = pts.map(p => p[0] * 1000), Ps = pts.map(p => p[1] / 1000)
  let vLo = Math.min(...Vs), vHi = Math.max(...Vs), pLo = Math.min(...Ps), pHi = Math.max(...Ps)
  let toX, toY
  if (logAxes) {
    vLo /= 1.15; vHi *= 1.15; pLo /= 1.2; pHi *= 1.2
    toX = vL => pvX + (Math.log(vL / vLo) / Math.log(vHi / vLo)) * pvW
    toY = pk => pvY + (1 - Math.log(pk / pLo) / Math.log(pHi / pLo)) * pvH
  } else {
    const dv = vHi - vLo, dp = pHi - pLo
    vLo = Math.max(0, vLo - dv * 0.08); vHi += dv * 0.08
    pLo = Math.max(0, pLo - dp * 0.08); pHi += dp * 0.08
    toX = vL => pvX + ((vL - vLo) / (vHi - vLo)) * pvW
    toY = pk => pvY + (1 - (pk - pLo) / (pHi - pLo)) * pvH
  }
  const X = v => toX(v * 1000), Y = p => toY(p / 1000) // SI → screen

  // Grid + tick labels
  ctx.font = font(9); ctx.lineWidth = 1
  const vt = logAxes ? logTicks(vLo, vHi) : linTicks(vLo, vHi)
  const pt = logAxes ? logTicks(pLo, pHi) : linTicks(pLo, pHi)
  ctx.textAlign = 'center'
  for (const t of vt) {
    const x = toX(t)
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'
    ctx.beginPath(); ctx.moveTo(x, pvY); ctx.lineTo(x, pvY + pvH); ctx.stroke()
    ctx.fillStyle = '#94a3b8'; ctx.fillText(fmt(t), x, pvY + pvH + 11)
  }
  ctx.textAlign = 'right'
  for (const t of pt) {
    const y = toY(t)
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'
    ctx.beginPath(); ctx.moveTo(pvX, y); ctx.lineTo(pvX + pvW, y); ctx.stroke()
    ctx.fillStyle = '#94a3b8'; ctx.fillText(fmt(t), pvX - 4, y + 3)
  }

  // Axes
  ctx.strokeStyle = '#64748b'
  ctx.beginPath()
  ctx.moveTo(pvX, pvY)
  ctx.lineTo(pvX, pvY + pvH)
  ctx.lineTo(pvX + pvW, pvY + pvH)
  ctx.stroke()

  ctx.fillStyle = '#cbd5e1'
  ctx.font = font(10)
  ctx.textAlign = 'center'
  ctx.fillText(`Volume V (L)${logAxes ? ', log scale' : ''}`, pvX + pvW / 2, pvY + pvH + 24)
  ctx.save()
  ctx.translate(12, pvY + pvH / 2)
  ctx.rotate(-Math.PI / 2)
  ctx.fillText(`Pressure P (kPa)${logAxes ? ', log' : ''}`, 0, 0)
  ctx.restore()

  // Enclosed area = net work (linear axes only)
  if (!logAxes) {
    ctx.beginPath()
    segments.forEach(([va, vb, pOf], si) => {
      for (let i = 0; i <= 30; i++) {
        const v = va + (vb - va) * (i / 30)
        if (si === 0 && i === 0) ctx.moveTo(X(v), Y(pOf(v)))
        else ctx.lineTo(X(v), Y(pOf(v)))
      }
    })
    ctx.closePath()
    ctx.fillStyle = 'rgba(0,255,136,0.08)'
    ctx.fill()
  }

  // Cycle curves
  ctx.lineWidth = 2
  for (const [va, vb, pOf, clr] of segments) {
    ctx.strokeStyle = clr
    ctx.beginPath()
    for (let i = 0; i <= 40; i++) {
      const v = va + (vb - va) * (i / 40)
      if (i === 0) ctx.moveTo(X(v), Y(pOf(v)))
      else ctx.lineTo(X(v), Y(pOf(v)))
    }
    ctx.stroke()
  }

  // State labels 1–4, pushed outward from the cycle's centre
  const sp = pts.map(([v, p]) => [X(v), Y(p)])
  const mx = sp.reduce((a, q) => a + q[0], 0) / 4, my = sp.reduce((a, q) => a + q[1], 0) / 4
  ctx.font = font(11, 'bold')
  ctx.textAlign = 'center'
  sp.forEach(([x, y], i) => {
    const dx = x - mx, dy = y - my, d = Math.hypot(dx, dy) || 1
    ctx.fillStyle = '#fff'
    ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill()
    const lx = Math.min(Math.max(x + (dx / d) * 11, pvX + 7), pvX + pvW - 7)
    const ly = Math.min(Math.max(y + (dy / d) * 11 + 4, pvY + 10), pvY + pvH - 3)
    ctx.fillText(String(i + 1), lx, ly)
  })
  if (!logAxes && tHot / tCold > 4) {
    ctx.fillStyle = '#94a3b8'; ctx.font = font(10); ctx.textAlign = 'right'
    ctx.fillText('Wide T ratio: try log axes', pvX + pvW - 4, pvY + 12)
  }

  // Animated state point, travelling along the same curves that are drawn
  const segIdx = Math.min(3, Math.floor(phase * 4))
  const t = phase * 4 - segIdx
  const [va, vb, pOf, , desc] = segments[segIdx]
  const v = va + (vb - va) * t
  ctx.beginPath()
  ctx.arc(X(v), Y(pOf(v)), 5, 0, Math.PI * 2)
  ctx.fillStyle = '#fff'
  ctx.shadowColor = '#fff'
  ctx.shadowBlur = 8
  ctx.fill()
  ctx.shadowBlur = 0

  // Current stroke description (under the plot)
  ctx.fillStyle = segments[segIdx][3]
  ctx.font = font(10)
  ctx.textAlign = 'left'
  ctx.fillText(desc, 8, h - 8)

  // Right side: energy-flow diagram
  const gx = 300, gw = 152, mid = gx + 30
  ctx.fillStyle = '#e2e8f0'
  ctx.font = font(12, 'bold')
  ctx.textAlign = 'left'
  ctx.fillText('Carnot engine (1 mol)', gx, 18)

  const downArrow = (y0, y1, clr) => {
    ctx.strokeStyle = clr; ctx.fillStyle = clr; ctx.lineWidth = 3
    ctx.beginPath(); ctx.moveTo(mid, y0); ctx.lineTo(mid, y1 - 6); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(mid, y1); ctx.lineTo(mid - 6, y1 - 8); ctx.lineTo(mid + 6, y1 - 8); ctx.fill()
  }

  ctx.fillStyle = '#ff6b6b'
  ctx.fillRect(gx, 26, gw, 22)
  ctx.fillStyle = '#fff'
  ctx.font = font(11, 'bold')
  ctx.fillText(`Hot: T_h = ${tHot} K`, gx + 6, 41)

  downArrow(48, 78, '#ff6b6b')
  ctx.fillStyle = '#ff6b6b'; ctx.font = font(11, 'bold')
  ctx.fillText(`Q_h = ${Qh.toFixed(0)} J`, mid + 12, 68)

  // Engine
  ctx.beginPath(); ctx.arc(mid, 91, 13, 0, Math.PI * 2)
  ctx.fillStyle = '#1e293b'; ctx.fill()
  ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1.5; ctx.stroke()
  ctx.fillStyle = '#e2e8f0'; ctx.font = font(9, 'bold'); ctx.textAlign = 'center'
  ctx.fillText('E', mid, 94)

  // Work out
  ctx.strokeStyle = '#00ff88'; ctx.fillStyle = '#00ff88'; ctx.lineWidth = 3
  ctx.beginPath(); ctx.moveTo(mid + 13, 91); ctx.lineTo(mid + 44, 91); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(mid + 50, 91); ctx.lineTo(mid + 42, 85); ctx.lineTo(mid + 42, 97); ctx.fill()
  ctx.font = font(11, 'bold'); ctx.textAlign = 'left'
  ctx.fillText(`W = ${work.toFixed(0)} J`, mid + 54, 95)

  downArrow(104, 134, '#00d4ff')
  ctx.fillStyle = '#00d4ff'; ctx.font = font(11, 'bold')
  ctx.fillText(`Q_c = ${Qc.toFixed(0)} J`, mid + 12, 124)

  ctx.fillStyle = '#00d4ff'
  ctx.fillRect(gx, 134, gw, 22)
  ctx.fillStyle = '#050811'
  ctx.fillText(`Cold: T_c = ${tCold} K`, gx + 6, 149)

  // Efficiency
  ctx.fillStyle = '#e2e8f0'
  ctx.font = font(14, 'bold')
  ctx.fillText(`η = ${efficiency.toFixed(1)}%`, gx, 178)
  ctx.font = font(10)
  ctx.fillStyle = '#94a3b8'
  ctx.fillText('η = W/Q_h = 1 − T_c/T_h', gx, 193)
  ctx.fillText('W = Q_h − Q_c', gx, 207)
  ctx.fillText(`ideal gas, γ = 5/3, V₂/V₁ = ${ISO_RATIO}`, gx, 221)
}

const CarnotSim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)

  const [tHot, setTHot] = useState(600)
  const [tCold, setTCold] = useState(300)
  const [running, setRunning] = useState(true)
  const [logAxes, setLogAxes] = useState(false)

  const phaseRef = useRef(0) // 0-1 through the cycle

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)
    const params = { tHot, tCold, logAxes }
    renderCarnot(ctx, phaseRef.current, params)
    if (!running) return

    let raf
    let last = performance.now()
    const frame = now => {
      const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05)
      last = now
      phaseRef.current = (phaseRef.current + CYCLE_SPEED * dt) % 1
      renderCarnot(ctx, phaseRef.current, params)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [running, tHot, tCold, logAxes])

  const onHotChange = e => {
    const v = +e.target.value
    setTHot(v)
    setTCold(c => Math.min(c, v - 50)) // keep T_cold below T_hot (slider max)
  }

  return (
    <div>
      <canvas ref={canvasRef} style={canvasStyle(W, H)} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div>
          <label style={{ fontSize: '0.72rem', color: '#ff6b6b', display: 'block' }}>T_hot: {tHot} K</label>
          <input type="range" min={400} max={1000} step={10} value={tHot} onChange={onHotChange} style={{ width: '100%', accentColor: '#ff6b6b' }} />
        </div>
        <div>
          <label style={{ fontSize: '0.72rem', color: '#00d4ff', display: 'block' }}>T_cold: {tCold} K</label>
          <input type="range" min={100} max={tHot - 50} step={10} value={tCold} onChange={e => setTCold(+e.target.value)} style={{ width: '100%', accentColor: '#00d4ff' }} />
        </div>
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
        <button onClick={() => setRunning(r => !r)}
          style={{ flex: 1, padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#050811', fontWeight: 700, fontSize: '0.8rem' }}>
          {running ? '⏸ Pause' : '▶ Run Cycle'}
        </button>
        <button onClick={() => setLogAxes(l => !l)} title="Log axes keep wide temperature ratios readable"
          style={{ padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: `1px solid ${color}`, background: logAxes ? color + '22' : 'transparent', color, fontWeight: 700, fontSize: '0.8rem' }}>
          {logAxes ? 'Log axes' : 'Linear axes'}
        </button>
      </div>
    </div>
  )
}

export default CarnotSim

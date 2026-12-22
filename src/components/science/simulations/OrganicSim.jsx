import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

const W = 460, H = 290
const SUBSCRIPT = '₀₁₂₃₄₅₆₇₈₉'
const sub = (num) => (num === 1 ? '' : String(num).split('').map(d => SUBSCRIPT[d]).join(''))
const STEMS = ['meth', 'eth', 'prop', 'but', 'pent', 'hex', 'hept', 'oct', 'non', 'dec']
const cap = (s) => s[0].toUpperCase() + s.slice(1)
const M_C = 12.011, M_H = 1.008, M_O = 15.999

// Unbranched members; alkenes and alcohols are the 1-isomers (C=C / OH on carbon 1).
// Normal boiling points (°C, 1 atm) from standard data tables.
const SERIES = {
  alkane: {
    label: 'Alkanes', general: 'CₙH₂ₙ₊₂', minN: 1,
    name: (n) => cap(`${STEMS[n - 1]}ane`),
    formula: (n) => `C${sub(n)}H${sub(2 * n + 2)}`,
    mass: (n) => n * M_C + (2 * n + 2) * M_H,
    bp: [-161.5, -88.6, -42.1, -0.5, 36.1, 68.7, 98.4, 125.7, 150.8, 174.1],
  },
  alkene: {
    label: 'Alkenes', general: 'CₙH₂ₙ (n ≥ 2)', minN: 2,
    name: (n) => cap(n <= 3 ? `${STEMS[n - 1]}ene` : `${STEMS[n - 1]}-1-ene`),
    formula: (n) => `C${sub(n)}H${sub(2 * n)}`,
    mass: (n) => n * M_C + 2 * n * M_H,
    bp: [null, -103.7, -47.6, -6.3, 30.0, 63.4, 93.6, 121.3, 146.9, 170.6],
  },
  alcohol: {
    label: 'Alcohols', general: 'CₙH₂ₙ₊₁OH', minN: 1,
    name: (n) => cap(n <= 2 ? `${STEMS[n - 1]}anol` : `${STEMS[n - 1]}an-1-ol`),
    formula: (n) => `C${sub(n)}H${sub(2 * n + 1)}OH`,
    mass: (n) => n * M_C + (2 * n + 2) * M_H + M_O,
    bp: [64.7, 78.4, 97.2, 117.7, 138.0, 157.0, 176.4, 195.0, 213.0, 231.0],
  },
}
const SERIES_COLORS = { alkane: '#8fa3b8', alkene: '#ffcc66', alcohol: '#ff6b9a' }

const OrganicSim = ({ color = '#0ff' }) => {
  const canvasRef = useRef(null)
  const [seriesId, setSeriesId] = useState('alkane')
  const [chainLength, setChainLength] = useState(4) // Butane
  const series = SERIES[seriesId]
  const n = Math.max(chainLength, series.minN)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)

    ctx.clearRect(0, 0, W, H)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, W, H)

    const bp = series.bp[n - 1]

    // ---- Header ----
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = color
    ctx.font = font(16, 700)
    ctx.fillText(series.name(n), 12, 24)
    ctx.fillStyle = '#e2e8f0'
    ctx.font = font(12)
    ctx.fillText(`Formula: ${series.formula(n)}   (general ${series.general})`, 12, 44)
    ctx.fillText(`M = ${series.mass(n).toFixed(2)} g/mol      b.p. ≈ ${bp.toFixed(1)} °C`, 12, 62)
    ctx.textAlign = 'right'
    ctx.font = font(10)
    ctx.fillStyle = 'rgba(226,232,240,0.6)'
    ctx.fillText(`${series.label} · skeletal formula`, W - 12, 24)

    // ---- Skeletal formula ----
    const midY = 118
    const dx = 33, dy = 17
    const hasOH = seriesId === 'alcohol'
    const units = (n - 1) + (hasOH ? 1.6 : 0)
    const startX = W / 2 - (units * dx) / 2 + (hasOH ? 1.6 * dx : 0)
    const pts = Array.from({ length: n }, (_, i) => ({ x: startX + i * dx, y: midY + (i % 2 === 0 ? dy : -dy) }))

    ctx.strokeStyle = '#e2e8f0'
    ctx.lineWidth = 2.4
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    if (n === 1) {
      // Methane / methanol have no C–C bonds: write the condensed formula instead
      ctx.fillStyle = '#e2e8f0'
      ctx.font = font(18, 600)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(hasOH ? 'H₃C–OH' : 'CH₄', W / 2, midY)
    } else {
      ctx.beginPath()
      pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)))
      ctx.stroke()

      if (seriesId === 'alkene') {
        // Second line of the C1=C2 double bond, on the C3 side (inside the angle) and slightly shortened
        const [p1, p2] = pts
        const len = Math.hypot(p2.x - p1.x, p2.y - p1.y)
        const ux = (p2.x - p1.x) / len, uy = (p2.y - p1.y) / len
        const nx = -uy * 6, ny = ux * 6 // unit normal × 6 px
        const side = p1.y > p2.y ? 1 : -1
        ctx.strokeStyle = SERIES_COLORS.alkene
        ctx.beginPath()
        ctx.moveTo(p1.x + side * nx + ux * 6, p1.y + side * ny + uy * 6)
        ctx.lineTo(p2.x + side * nx - ux * 6, p2.y + side * ny - uy * 6)
        ctx.stroke()
        ctx.strokeStyle = '#e2e8f0'
      }
    }

    if (hasOH && n > 1) {
      // C1–O bond continues the zig-zag to the left; label the OH group
      const p1 = pts[0]
      const ox = p1.x - dx, oy = midY - dy
      ctx.beginPath()
      ctx.moveTo(p1.x, p1.y)
      ctx.lineTo(ox + 9, oy + 5)
      ctx.stroke()
      ctx.fillStyle = SERIES_COLORS.alcohol
      ctx.font = font(15, 700)
      ctx.textAlign = 'right'
      ctx.textBaseline = 'middle'
      ctx.fillText('HO', ox + 12, oy)
    }

    // Carbon locants
    if (n > 1) {
      ctx.fillStyle = color
      ctx.font = font(9)
      ctx.textAlign = 'center'
      pts.forEach((p, i) => {
        ctx.beginPath()
        ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2)
        ctx.fill()
        ctx.textBaseline = i % 2 === 0 ? 'top' : 'bottom'
        ctx.fillText(String(i + 1), p.x, p.y + (i % 2 === 0 ? 6 : -6))
      })
    }

    // ---- Boiling-point trend chart ----
    const P = { x0: 50, x1: W - 14, y0: 172, y1: H - 26 }
    const BP_MIN = -200, BP_MAX = 250
    const toX = (k) => P.x0 + ((k - 1) / 9) * (P.x1 - P.x0)
    const toY = (t) => P.y1 - ((t - BP_MIN) / (BP_MAX - BP_MIN)) * (P.y1 - P.y0)
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'
    ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(P.x0, P.y0); ctx.lineTo(P.x0, P.y1); ctx.lineTo(P.x1, P.y1); ctx.stroke()
    ctx.setLineDash([2, 4])
    ctx.beginPath(); ctx.moveTo(P.x0, toY(0)); ctx.lineTo(P.x1, toY(0)); ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = 'rgba(226,232,240,0.75)'
    ctx.font = font(9)
    ctx.textAlign = 'right'
    ctx.textBaseline = 'middle'
    for (const t of [-100, 0, 100, 200]) ctx.fillText(`${t}`, P.x0 - 4, toY(t))
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    for (let k = 1; k <= 10; k++) ctx.fillText(String(k), toX(k), P.y1 + 3)
    ctx.fillText('carbon atoms (n)', (P.x0 + P.x1) / 2, P.y1 + 13)
    ctx.save()
    ctx.translate(12, (P.y0 + P.y1) / 2)
    ctx.rotate(-Math.PI / 2)
    ctx.textBaseline = 'middle'
    ctx.fillText('b.p. (°C)', 0, 0)
    ctx.restore()

    // Other series faint for comparison, selected series bold
    const ids = Object.keys(SERIES).filter(id => id !== seriesId).concat(seriesId)
    for (const id of ids) {
      const sel = id === seriesId
      ctx.strokeStyle = SERIES_COLORS[id]
      ctx.fillStyle = SERIES_COLORS[id]
      ctx.globalAlpha = sel ? 1 : 0.3
      ctx.lineWidth = sel ? 2 : 1
      ctx.beginPath()
      let started = false
      SERIES[id].bp.forEach((t, i) => {
        if (t === null) return
        if (!started) { ctx.moveTo(toX(i + 1), toY(t)); started = true } else ctx.lineTo(toX(i + 1), toY(t))
      })
      ctx.stroke()
      if (sel) {
        SERIES[id].bp.forEach((t, i) => {
          if (t === null) return
          ctx.beginPath(); ctx.arc(toX(i + 1), toY(t), 2.5, 0, Math.PI * 2); ctx.fill()
        })
      }
    }
    ctx.globalAlpha = 1
    // Legend
    ctx.font = font(9, 600)
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    Object.keys(SERIES).forEach((id, i) => {
      ctx.fillStyle = SERIES_COLORS[id]
      ctx.globalAlpha = id === seriesId ? 1 : 0.5
      ctx.fillText(SERIES[id].label, P.x0 + 8 + i * 62, P.y0 + 4)
    })
    ctx.globalAlpha = 1
    // Highlight current compound
    ctx.beginPath()
    ctx.arc(toX(n), toY(bp), 5.5, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.fill()
    ctx.strokeStyle = '#020205'
    ctx.lineWidth = 1.5
    ctx.stroke()
  }, [n, series, seriesId, color])

  const selectSeries = (id) => {
    setSeriesId(id)
    setChainLength(c => Math.max(c, SERIES[id].minN))
  }

  return (
    <div>
      <canvas ref={canvasRef} style={canvasStyle(W, H, { background: '#020205' })} />
      <div style={{ marginTop: '1rem', display: 'flex', gap: '0.4rem' }}>
        {Object.keys(SERIES).map(id => (
          <button key={id} onClick={() => selectSeries(id)} style={{ flex: 1, padding: '0.3rem 0.5rem', borderRadius: 12, cursor: 'pointer', border: '1px solid ' + color, background: id === seriesId ? color : 'transparent', color: id === seriesId ? '#020205' : color, fontWeight: 600, fontSize: '0.75rem' }}>
            {SERIES[id].label}
          </button>
        ))}
      </div>
      <div style={{ marginTop: '0.8rem' }}>
        <label style={{ fontSize: '0.8rem', color, display: 'block', marginBottom: '0.2rem' }}>Carbon Chain Length: {n}</label>
        <input type="range" min={series.minN} max={10} step={1} value={n} onChange={e => setChainLength(+e.target.value)} style={{ width: '100%', accentColor: color }} />
      </div>
      <div style={{ fontSize: '0.75rem', opacity: 0.7, marginTop: '0.5rem' }}>
        Each member adds one CH₂ (14.03 g/mol). Longer chains have stronger London dispersion forces, so boiling point rises; alcohols boil far higher because of O–H···O hydrogen bonding.
      </div>
    </div>
  )
}

export default OrganicSim

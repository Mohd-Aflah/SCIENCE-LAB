import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

const W = 460
const H = 280

const MAX_DT = 0.05
const NUM_ELECTRONS = 30
const K_B_EV = 8.617e-5 // eV/K

const MATERIALS = {
  conductor:    { gap: 0,    label: 'Metal (Cu)',            bandColor: '#ffd93d' },
  semiconductor:{ gap: 1.1,  label: 'Silicon (1.1 eV gap)',  bandColor: '#00ff88' },
  insulator:    { gap: 5.5,  label: 'Diamond (5.5 eV gap)',  bandColor: '#ff6b6b' },
}

// Band diagram geometry (left panel)
const BX = 30, BW = 200
const COND_Y = 50, BAND_H = 70
// Gap height grows with Eg (schematic: 20 px + 10 px/eV, so even Si leaves room for a label)
const bandGeometry = (gap) => {
  const gapH = gap > 0 ? 20 + gap * 10 : 12
  const valenceY = COND_Y + BAND_H + gapH
  return { condY: COND_Y, valenceY, gapH }
}

// Conductivity bar: log scale from 10⁻¹⁴ to 10⁸ S/m
const LOG_SIG_MIN = -14, LOG_SIG_MAX = 8
const SIGMA = { conductor: 6e7, insulator: 1e-13 }

// Fraction of electrons drawn in the conduction band (visual exaggeration of the
// real thermal excitation; metals have a partially filled band at any T)
const excitedFraction = (material, T) =>
  material === 'conductor' ? 0.8 : material === 'semiconductor' ? T / 3000 : 0.02

// Intrinsic Si conductivity: σ ∝ T^{3/2}·exp(-Eg / 2kT), σ(300 K) ≈ 4.3×10⁻⁴ S/m
const siliconSigma = (T, gap) =>
  4.3e-4 * Math.pow(T / 300, 1.5) * Math.exp(-(gap / (2 * K_B_EV)) * (1 / T - 1 / 300))

const formatSci = (x) => {
  const [m, e] = x.toExponential(1).split('e')
  const sup = { '-': '⁻', '+': '', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }
  return `${m}×10${e.split('').map(ch => sup[ch]).join('')}`
}

const BandTheorySim = ({ color = '#34495e' }) => {
  const canvasRef = useRef(null)
  const [material, setMaterial] = useState('semiconductor')
  const [temperature, setTemperature] = useState(300)
  const [running, setRunning] = useState(true)
  const electronsRef = useRef([])

  const mat = MATERIALS[material]
  const { condY, valenceY } = bandGeometry(mat.gap)

  const step = (dt) => {
    const k = dt * 60 // original speeds were px per 60 Hz frame
    electronsRef.current.forEach(e => {
      e.x += e.vx * k
      e.y += e.vy * k
      const bandY = e.excited ? condY : valenceY
      if (e.x < BX + 4) { e.x = BX + 4; e.vx = Math.abs(e.vx) }
      if (e.x > BX + BW - 4) { e.x = BX + BW - 4; e.vx = -Math.abs(e.vx) }
      if (e.y < bandY + 8) { e.y = bandY + 8; e.vy = Math.abs(e.vy) }
      if (e.y > bandY + BAND_H - 8) { e.y = bandY + BAND_H - 8; e.vy = -Math.abs(e.vy) }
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

    const gapH = valenceY - condY - BAND_H
    const gapTop = condY + BAND_H

    // Conduction band
    ctx.fillStyle = mat.bandColor + '22'
    ctx.strokeStyle = mat.bandColor
    ctx.lineWidth = 1.5
    ctx.fillRect(BX, condY, BW, BAND_H)
    ctx.strokeRect(BX, condY, BW, BAND_H)
    ctx.fillStyle = '#e2e8f0'
    ctx.font = font(10)
    ctx.textAlign = 'left'
    ctx.fillText(material === 'conductor' ? 'Partly filled band' : 'Conduction Band', BX + 5, condY + 15)

    // Gap
    if (mat.gap > 0) {
      ctx.fillStyle = '#0f172a'
      ctx.fillRect(BX, gapTop, BW, gapH)
      // Gap dimension arrow at the right edge
      ctx.strokeStyle = '#94a3b8'
      ctx.lineWidth = 1
      const ax = BX + BW - 8
      ctx.beginPath()
      ctx.moveTo(ax, gapTop + 1); ctx.lineTo(ax, gapTop + gapH - 1)
      ctx.moveTo(ax - 3, gapTop + 4); ctx.lineTo(ax, gapTop + 1); ctx.lineTo(ax + 3, gapTop + 4)
      ctx.moveTo(ax - 3, gapTop + gapH - 4); ctx.lineTo(ax, gapTop + gapH - 1); ctx.lineTo(ax + 3, gapTop + gapH - 4)
      ctx.stroke()
    }

    // Valence band
    ctx.fillStyle = '#33415590'
    ctx.strokeStyle = '#64748b'
    ctx.lineWidth = 1.5
    ctx.fillRect(BX, valenceY, BW, BAND_H)
    ctx.strokeRect(BX, valenceY, BW, BAND_H)

    // Fermi level: inside the partly filled band for a metal; at mid-gap for an intrinsic
    // semiconductor/insulator (E_F = E_mid + ¾kT·ln(m_h*/m_e*), a shift of only ~meV)
    const fermiY = material === 'conductor'
      ? condY + BAND_H * 0.6
      : gapTop + gapH / 2
    ctx.strokeStyle = '#ffd93d'
    ctx.lineWidth = 1.5
    ctx.setLineDash([5, 3])
    ctx.beginPath()
    ctx.moveTo(BX, fermiY)
    ctx.lineTo(BX + BW - 16, fermiY)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = '#ffd93d'
    ctx.font = font(10, 'bold')
    ctx.textAlign = 'right'
    ctx.fillText('E_F', BX - 4, fermiY + 4)

    // Gap label: in the upper half of the gap, clear of the E_F line through its middle
    if (mat.gap > 0) {
      ctx.fillStyle = '#cbd5e1'
      ctx.font = font(10)
      ctx.textAlign = 'right'
      ctx.textBaseline = 'middle'
      ctx.fillText(`Eg = ${mat.gap} eV`, BX + BW - 16, gapTop + gapH / 4 + 1)
      ctx.textBaseline = 'alphabetic'
    }

    // Energy axis
    ctx.strokeStyle = '#64748b'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(5, valenceY + BAND_H); ctx.lineTo(5, condY - 6)
    ctx.moveTo(2, condY - 2); ctx.lineTo(5, condY - 8); ctx.lineTo(8, condY - 2)
    ctx.stroke()
    ctx.fillStyle = '#94a3b8'
    ctx.font = font(10)
    ctx.textAlign = 'left'
    ctx.fillText('E', 2, condY - 12)

    // Electrons
    const electrons = electronsRef.current
    ctx.fillStyle = '#64748b'
    ctx.beginPath()
    electrons.forEach(e => {
      if (e.excited) return
      ctx.moveTo(e.x + 4, e.y)
      ctx.arc(e.x, e.y, 4, 0, Math.PI * 2)
    })
    ctx.fill()
    ctx.fillStyle = mat.bandColor
    ctx.shadowColor = mat.bandColor
    ctx.shadowBlur = 6
    ctx.beginPath()
    electrons.forEach(e => {
      if (!e.excited) return
      ctx.moveTo(e.x + 4, e.y)
      ctx.arc(e.x, e.y, 4, 0, Math.PI * 2)
    })
    ctx.fill()
    ctx.shadowBlur = 0

    // Holes left in the valence band (semiconductor / insulator)
    let excited = 0
    if (material !== 'conductor') {
      ctx.strokeStyle = '#ff6b6b'
      ctx.fillStyle = 'rgba(255,107,107,0.1)'
      ctx.lineWidth = 1.5
      electrons.forEach(e => {
        if (!e.excited) return
        const holeX = BX + ((e.x - BX + BW / 2) % BW)
        ctx.beginPath()
        ctx.arc(holeX, valenceY + BAND_H - 25, 4, 0, Math.PI * 2)
        ctx.stroke()
        ctx.fill()
      })
    }
    // Band label drawn after the electrons, on a backing chip, so dots never cover it
    {
      const label = material === 'conductor' ? 'Lower filled bands' : 'Valence Band'
      ctx.font = font(10)
      ctx.textAlign = 'left'
      const tw = ctx.measureText(label).width
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)'
      ctx.fillRect(BX + 2, valenceY + 4, tw + 8, 15)
      ctx.fillStyle = '#94a3b8'
      ctx.fillText(label, BX + 6, valenceY + 15)
    }
    electrons.forEach(e => { if (e.excited) excited++ })

    // --- Right panel: conductivity info ---
    const infoX = BX + BW + 20
    ctx.fillStyle = '#e2e8f0'
    ctx.font = font(11, 'bold')
    ctx.textAlign = 'left'
    ctx.fillText(mat.label, infoX, 30)
    ctx.font = font(10)
    ctx.fillText(mat.gap > 0 ? `Band gap Eg = ${mat.gap} eV` : 'No gap: band partly filled', infoX, 50)

    const sigma = material === 'semiconductor' ? siliconSigma(temperature, mat.gap) : SIGMA[material]
    ctx.fillText(`σ ≈ ${formatSci(sigma)} S/m`, infoX, 66)
    ctx.fillText(`Excited e⁻: ${excited}/${NUM_ELECTRONS} (schematic)`, infoX, 82)
    ctx.fillText(`T = ${temperature} K`, infoX, 98)

    // Conductivity bar (log scale) with decade ticks
    const barY = 118, condBarMax = 120, condBarW = 16
    const logToY = (lg) => barY + condBarMax - ((lg - LOG_SIG_MIN) / (LOG_SIG_MAX - LOG_SIG_MIN)) * condBarMax
    const condFrac = Math.min(1, Math.max(0, (Math.log10(sigma) - LOG_SIG_MIN) / (LOG_SIG_MAX - LOG_SIG_MIN)))
    ctx.fillStyle = '#1e293b'
    ctx.fillRect(infoX, barY, condBarW, condBarMax)
    ctx.fillStyle = mat.bandColor
    ctx.fillRect(infoX, barY + condBarMax - condFrac * condBarMax, condBarW, condFrac * condBarMax)
    ctx.strokeStyle = '#475569'
    ctx.lineWidth = 1
    ctx.strokeRect(infoX, barY, condBarW, condBarMax)
    ctx.fillStyle = '#94a3b8'
    ctx.font = font(10)
    ctx.textAlign = 'left'
    ctx.beginPath()
    for (let lg = -12; lg <= 8; lg += 4) {
      const ty = logToY(lg)
      ctx.moveTo(infoX + condBarW, ty)
      ctx.lineTo(infoX + condBarW + 4, ty)
      ctx.fillText(formatSci(10 ** lg).replace('1.0×', ''), infoX + condBarW + 7, ty + 4)
    }
    ctx.stroke()
    ctx.textAlign = 'center'
    ctx.fillText('σ (S/m, log)', infoX + condBarW + 18, barY + condBarMax + 16)
  }

  const stepRef = useRef(step)
  const renderRef = useRef(render)
  stepRef.current = step
  renderRef.current = render

  // (Re)populate bands when material or temperature changes; placed inside the actual bands
  useEffect(() => {
    const { condY: cy, valenceY: vy } = bandGeometry(MATERIALS[material].gap)
    const threshold = excitedFraction(material, temperature)
    const ps = []
    for (let i = 0; i < NUM_ELECTRONS; i++) {
      const excited = Math.random() < threshold
      const bandY = excited ? cy : vy
      ps.push({
        x: BX + 8 + Math.random() * (BW - 16),
        y: bandY + 10 + Math.random() * (BAND_H - 20),
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.2,
        excited,
      })
    }
    electronsRef.current = ps
  }, [material, temperature])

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
        <div style={{ display: 'flex', gap: '0.3rem' }}>
          {Object.keys(MATERIALS).map(m => (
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

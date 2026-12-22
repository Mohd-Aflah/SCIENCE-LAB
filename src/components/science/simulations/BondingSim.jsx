import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

const W = 460, H = 300

// Textbook bond lengths (pm) and average bond enthalpies (kJ/mol).
// `a` is the Morse width parameter (Å⁻¹): spectroscopic values for the diatomics,
// approximate values for the carbon–carbon bonds (illustrative only).
const BONDS = [
  { id: 'HH', name: 'H–H', atoms: ['H', 'H'], order: 1, r0: 74, D: 436, a: 1.94 },
  { id: 'OO', name: 'O=O', atoms: ['O', 'O'], order: 2, r0: 121, D: 498, a: 2.65 },
  { id: 'NN', name: 'N≡N', atoms: ['N', 'N'], order: 3, r0: 110, D: 945, a: 2.69 },
  { id: 'HCl', name: 'H–Cl', atoms: ['H', 'Cl'], order: 1, r0: 127, D: 431, a: 1.87 },
  { id: 'CC1', name: 'C–C', atoms: ['C', 'C'], order: 1, r0: 154, D: 348, a: 1.9 },
  { id: 'CC2', name: 'C=C', atoms: ['C', 'C'], order: 2, r0: 134, D: 614, a: 2.1 },
  { id: 'CC3', name: 'C≡C', atoms: ['C', 'C'], order: 3, r0: 120, D: 839, a: 2.3 },
]
// Display colour, drawn radius (px, ∝ covalent radius) and atomic mass (u)
const ELEMENTS = {
  H: { fill: '#e8eef5', text: '#111', r: 13, m: 1.008 },
  C: { fill: '#7a8794', text: '#fff', r: 19, m: 12.011 },
  N: { fill: '#3b6cff', text: '#fff', r: 18, m: 14.007 },
  O: { fill: '#ff3b3b', text: '#fff', r: 17, m: 15.999 },
  Cl: { fill: '#2ecc71', text: '#062', r: 23, m: 35.45 },
}
const ORDER_NAME = { 1: 'single', 2: 'double', 3: 'triple' }

// Morse potential (kJ/mol, zero at infinite separation): V(r) = Dₑ(1 − e^(−a(r−r₀)))² − Dₑ
const morse = (b, rPm) => {
  const e = Math.exp(-b.a * (rPm - b.r0) / 100)
  return b.D * (1 - e) * (1 - e) - b.D
}
const omegaOf = (b) => {
  const [m1, m2] = b.atoms.map(s => ELEMENTS[s].m)
  return (2 * b.D * b.a * b.a) / ((m1 * m2) / (m1 + m2)) // ∝ k/μ  (k = 2Dₑa²)
}
const OMEGA_REF = omegaOf(BONDS[0])

const BondingSim = ({ color = '#ff00aa' }) => {
  const canvasRef = useRef(null)
  const phaseRef = useRef(0) // accumulated vibration phase, so changing bonds doesn't jump
  const [bondId, setBondId] = useState('HH')
  const [vibEnergy, setVibEnergy] = useState(0.15) // vibrational energy as a fraction of Dₑ
  const bond = BONDS.find(b => b.id === bondId) || BONDS[0]

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)

    // Classical turning points at energy E = −Dₑ + f·Dₑ: e^(−aΔr) = 1 ∓ √f
    const s = Math.sqrt(vibEnergy)
    const rOut = bond.r0 - (Math.log(1 - s) / bond.a) * 100
    const rIn = bond.r0 - (Math.log(1 + s) / bond.a) * 100
    // Visual frequency ∝ √(k/μ), relative to H–H (lighter/stiffer bonds vibrate faster)
    const omega = 2 * Math.PI * 0.9 * Math.max(0.35, Math.sqrt(omegaOf(bond) / OMEGA_REF))

    const [e1, e2] = bond.atoms.map(sym => ELEMENTS[sym])

    // Molecule view
    const molCy = 62
    const pxPerPm = 0.95
    // Energy plot (bottom-left)
    const P = { x0: 46, x1: 290, y0: 128, y1: H - 30 }
    const R_MIN = 40, R_MAX = 320, V_MIN = -1000, V_MAX = 300
    const toX = (r) => P.x0 + ((r - R_MIN) / (R_MAX - R_MIN)) * (P.x1 - P.x0)
    const toY = (v) => P.y0 + ((V_MAX - v) / (V_MAX - V_MIN)) * (P.y1 - P.y0)

    const drawAtom = (x, el, sym) => {
      ctx.beginPath()
      ctx.arc(x, molCy, el.r, 0, Math.PI * 2)
      ctx.fillStyle = el.fill
      ctx.fill()
      ctx.lineWidth = 1.5
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'
      ctx.stroke()
      ctx.fillStyle = el.text
      ctx.font = font(13, 700)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(sym, x, molCy + 1)
    }

    let raf = 0
    let last = performance.now()
    const render = (now = last) => {
      const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05)
      last = now
      phaseRef.current = (phaseRef.current + omega * dt) % (Math.PI * 2)
      const sn = Math.sin(phaseRef.current)
      // Anharmonic: stretches further out than it compresses in
      const r = sn >= 0 ? bond.r0 + sn * (rOut - bond.r0) : bond.r0 + sn * (bond.r0 - rIn)

      ctx.clearRect(0, 0, W, H)
      ctx.fillStyle = 'rgba(0,0,0,0.4)'
      ctx.fillRect(0, 0, W, H)

      // ---- Molecule ----
      const mx = W / 2
      const x1 = mx - (r * pxPerPm) / 2
      const x2 = mx + (r * pxPerPm) / 2
      ctx.strokeStyle = color
      ctx.lineWidth = 3
      ctx.lineCap = 'round'
      const sep = 7
      for (let i = 0; i < bond.order; i++) {
        const dy = (i - (bond.order - 1) / 2) * sep
        ctx.beginPath()
        ctx.moveTo(x1, molCy + dy)
        ctx.lineTo(x2, molCy + dy)
        ctx.stroke()
      }
      drawAtom(x1, e1, bond.atoms[0])
      drawAtom(x2, e2, bond.atoms[1])

      // Equilibrium-length dimension line
      const ex1 = mx - (bond.r0 * pxPerPm) / 2, ex2 = mx + (bond.r0 * pxPerPm) / 2
      const dimY = molCy + 34
      ctx.strokeStyle = 'rgba(226,232,240,0.5)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(ex1, dimY); ctx.lineTo(ex2, dimY)
      ctx.moveTo(ex1, dimY - 4); ctx.lineTo(ex1, dimY + 4)
      ctx.moveTo(ex2, dimY - 4); ctx.lineTo(ex2, dimY + 4)
      ctx.stroke()
      ctx.fillStyle = '#e2e8f0'
      ctx.font = font(11)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'top'
      ctx.fillText(`r₀ = ${bond.r0} pm   (now r = ${r.toFixed(0)} pm)`, mx, dimY + 6)

      ctx.textAlign = 'left'
      ctx.textBaseline = 'alphabetic'
      ctx.fillStyle = color
      ctx.font = font(15, 700)
      ctx.fillText(bond.name, 12, 22)

      // ---- Potential-energy (Morse) curve ----
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(P.x0, P.y0); ctx.lineTo(P.x0, P.y1); ctx.lineTo(P.x1, P.y1)
      ctx.stroke()
      // zero-energy (separated atoms) line
      ctx.setLineDash([3, 4])
      ctx.beginPath()
      ctx.moveTo(P.x0, toY(0)); ctx.lineTo(P.x1, toY(0))
      ctx.stroke()
      ctx.setLineDash([])

      ctx.fillStyle = 'rgba(226,232,240,0.75)'
      ctx.font = font(9)
      ctx.textAlign = 'right'
      ctx.textBaseline = 'middle'
      for (const v of [0, -500, -1000]) ctx.fillText(String(v), P.x0 - 4, toY(v))
      ctx.textAlign = 'center'
      ctx.textBaseline = 'top'
      for (const rr of [100, 200, 300]) {
        ctx.fillText(String(rr), toX(rr), P.y1 + 3)
        ctx.beginPath(); ctx.moveTo(toX(rr), P.y1); ctx.lineTo(toX(rr), P.y1 + 3); ctx.stroke()
      }
      ctx.fillText('r (pm)', (P.x0 + P.x1) / 2, P.y1 + 14)
      ctx.save()
      ctx.translate(12, (P.y0 + P.y1) / 2)
      ctx.rotate(-Math.PI / 2)
      ctx.textBaseline = 'middle'
      ctx.fillText('V (kJ/mol)', 0, 0)
      ctx.restore()

      ctx.save()
      ctx.beginPath()
      ctx.rect(P.x0, P.y0, P.x1 - P.x0, P.y1 - P.y0)
      ctx.clip()
      ctx.beginPath()
      for (let px = P.x0; px <= P.x1; px += 1.5) {
        const rr = R_MIN + ((px - P.x0) / (P.x1 - P.x0)) * (R_MAX - R_MIN)
        const y = Math.max(P.y0 - 5, toY(morse(bond, rr)))
        if (px === P.x0) ctx.moveTo(px, y); else ctx.lineTo(px, y)
      }
      ctx.strokeStyle = color
      ctx.lineWidth = 2.2
      ctx.stroke()

      // r₀ marker
      const xr0 = toX(bond.r0), yMin = toY(-bond.D)
      ctx.setLineDash([4, 4])
      ctx.strokeStyle = 'rgba(226,232,240,0.5)'
      ctx.lineWidth = 1
      ctx.beginPath(); ctx.moveTo(xr0, yMin); ctx.lineTo(xr0, P.y1); ctx.stroke()
      ctx.setLineDash([])

      // Vibrational energy level between the turning points
      const yE = toY(-bond.D * (1 - vibEnergy))
      ctx.strokeStyle = 'rgba(255,204,102,0.7)'
      ctx.beginPath(); ctx.moveTo(toX(rIn), yE); ctx.lineTo(toX(rOut), yE); ctx.stroke()

      // Dₑ arrow from the well bottom to the dissociation limit
      const xD = Math.min(xr0 + 70, P.x1 - 30)
      ctx.strokeStyle = '#00e5ff'
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.moveTo(xD, toY(0)); ctx.lineTo(xD, yMin)
      ctx.moveTo(xD - 4, toY(0) + 6); ctx.lineTo(xD, toY(0)); ctx.lineTo(xD + 4, toY(0) + 6)
      ctx.moveTo(xD - 4, yMin - 6); ctx.lineTo(xD, yMin); ctx.lineTo(xD + 4, yMin - 6)
      ctx.stroke()
      ctx.setLineDash([2, 3])
      ctx.beginPath(); ctx.moveTo(xr0, yMin); ctx.lineTo(xD, yMin); ctx.stroke()
      ctx.setLineDash([])

      // Moving dot at the current bond length
      ctx.beginPath()
      ctx.arc(toX(r), toY(morse(bond, r)), 5, 0, Math.PI * 2)
      ctx.fillStyle = '#ffcc66'
      ctx.fill()
      ctx.restore()

      ctx.fillStyle = '#00e5ff'
      ctx.font = font(10, 600)
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillText(`Dₑ ≈ ${bond.D}`, xD + 5, (toY(0) + yMin) / 2)
      ctx.fillStyle = 'rgba(226,232,240,0.85)'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'top'
      ctx.fillText('r₀', xr0, P.y1 - 12)

      // ---- Readouts (bottom-right) ----
      const rx = 308
      let ry = P.y0 + 4
      const line = (label, value, accent = '#e2e8f0') => {
        ctx.textAlign = 'left'
        ctx.textBaseline = 'alphabetic'
        ctx.fillStyle = 'rgba(226,232,240,0.6)'
        ctx.font = font(10)
        ctx.fillText(label, rx, ry + 8)
        ctx.fillStyle = accent
        ctx.font = font(13, 600)
        ctx.fillText(value, rx, ry + 24)
        ry += 34
      }
      line('Bond order', `${bond.order} (${ORDER_NAME[bond.order]})`, color)
      line('Bond length r₀', `${bond.r0} pm`)
      line('Bond energy', `${bond.D} kJ/mol`, '#00e5ff')
      ctx.fillStyle = 'rgba(226,232,240,0.6)'
      ctx.font = font(10)
      ctx.fillText('Higher order →', rx, ry + 10)
      ctx.fillText('shorter & stronger bond', rx, ry + 23)

      raf = requestAnimationFrame(render)
    }
    render()
    return () => cancelAnimationFrame(raf)
  }, [bond, vibEnergy, color])

  return (
    <div>
      <canvas ref={canvasRef} style={canvasStyle(W, H, { background: '#020205' })} />
      <div style={{ marginTop: '1rem', display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
        {BONDS.map(b => (
          <button key={b.id} onClick={() => setBondId(b.id)} style={{ flex: '1 1 0', minWidth: 52, padding: '0.3rem 0.4rem', borderRadius: 12, cursor: 'pointer', border: '1px solid ' + color, background: b.id === bondId ? color : 'transparent', color: b.id === bondId ? '#020205' : color, fontWeight: 600, fontSize: '0.8rem' }}>
            {b.name}
          </button>
        ))}
      </div>
      <div style={{ marginTop: '0.8rem' }}>
        <label style={{ fontSize: '0.8rem', color, display: 'block', marginBottom: '0.2rem' }}>Vibrational energy: {(vibEnergy * 100).toFixed(0)}% of Dₑ</label>
        <input type="range" min={0.02} max={0.6} step={0.01} value={vibEnergy} onChange={e => setVibEnergy(+e.target.value)} style={{ width: '100%', accentColor: color }} />
      </div>
      <div style={{ fontSize: '0.75rem', opacity: 0.7, marginTop: '0.5rem' }}>
        Compare C–C → C=C → C≡C: each extra shared pair pulls the nuclei closer and deepens the energy well. The well is lopsided (anharmonic), so a vibrating bond stretches out further than it compresses.
      </div>
    </div>
  )
}

export default BondingSim

import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

const W = 460, H = 300

const SYMBOLS = [
  'H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne',
  'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar', 'K', 'Ca',
  'Sc', 'Ti', 'V', 'Cr', 'Mn', 'Fe', 'Co', 'Ni', 'Cu', 'Zn',
  'Ga', 'Ge', 'As', 'Se', 'Br', 'Kr',
]

// Aufbau (Madelung) filling order up to Kr: [n, l, capacity]
const AUFBAU = [
  [1, 's', 2], [2, 's', 2], [2, 'p', 6], [3, 's', 2], [3, 'p', 6],
  [4, 's', 2], [3, 'd', 10], [4, 'p', 6],
]
const ORBITALS = { s: 1, p: 3, d: 5 }
// Noble-gas cores: [Z, symbol, number of subshells (in filling order) the core occupies]
const CORES = [[18, 'Ar', 5], [10, 'Ne', 3], [2, 'He', 1]]

const SUPERSCRIPT = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }
const sup = (num) => String(num).split('').map(d => SUPERSCRIPT[d]).join('')
const fmt = (subs) => subs.map(s => `${s.n}${s.l}${sup(s.count)}`).join(' ')

// Returns subshell occupancy [{ n, l, count }] in filling order, including Cr/Cu exceptions.
const getConfiguration = (z) => {
  let remaining = z
  const subshells = []
  for (const [n, l, cap] of AUFBAU) {
    if (remaining <= 0) break
    const count = Math.min(cap, remaining)
    subshells.push({ n, l, count })
    remaining -= count
  }
  // Half-filled / filled 3d stability: Cr = [Ar] 4s¹ 3d⁵, Cu = [Ar] 4s¹ 3d¹⁰
  if (z === 24 || z === 29) {
    const s4 = subshells.find(s => s.n === 4 && s.l === 's')
    const d3 = subshells.find(s => s.n === 3 && s.l === 'd')
    if (s4 && d3) { s4.count -= 1; d3.count += 1 }
  }
  return subshells
}

// Noble-gas shorthand: the core is the largest noble gas with Z_core < Z (so Ne = [He] 2s² 2p⁶).
const getShorthand = (z, config) => {
  const core = CORES.find(([cz]) => cz < z)
  if (!core) return { core: null, valence: config }
  return { core: core[1], valence: config.slice(core[2]) }
}

// Hund's rule: singly occupy every orbital (spin up) before pairing (spin down).
const fillOrbitals = (l, count) => {
  const k = ORBITALS[l]
  return Array.from({ length: k }, (_, i) => (count > i ? 1 : 0) + (count > k + i ? 1 : 0))
}

const ElectronConfigSim = ({ color = '#00ffff' }) => {
  const canvasRef = useRef(null)
  const [atomicNumber, setAtomicNumber] = useState(6) // Carbon by default

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)

    const config = getConfiguration(atomicNumber)
    const shells = []
    config.forEach(({ n, count }) => { shells[n - 1] = (shells[n - 1] || 0) + count })
    const symbol = SYMBOLS[atomicNumber - 1] || ''
    const { core, valence } = getShorthand(atomicNumber, config)
    const shorthand = core ? `[${core}] ${fmt(valence)}` : fmt(valence)
    const boxes = valence.map(s => ({ ...s, occ: fillOrbitals(s.l, s.count) }))
    const unpaired = boxes.reduce((acc, s) => acc + s.occ.filter(o => o === 1).length, 0)
    const isException = atomicNumber === 24 || atomicNumber === 29

    const cx = 118, cy = 186 // Bohr-model centre (left panel)

    const drawArrow = (x, yTop, yBot, up) => {
      ctx.beginPath()
      ctx.moveTo(x, yTop)
      ctx.lineTo(x, yBot)
      if (up) {
        ctx.moveTo(x - 3.5, yTop + 5); ctx.lineTo(x, yTop); ctx.lineTo(x + 3.5, yTop + 5)
      } else {
        ctx.moveTo(x - 3.5, yBot - 5); ctx.lineTo(x, yBot); ctx.lineTo(x + 3.5, yBot - 5)
      }
      ctx.stroke()
    }

    let raf = 0
    const render = () => {
      ctx.clearRect(0, 0, W, H)
      ctx.fillStyle = 'rgba(0,0,0,0.4)'
      ctx.fillRect(0, 0, W, H)

      // Header: element + configurations
      ctx.textAlign = 'left'
      ctx.textBaseline = 'alphabetic'
      ctx.fillStyle = color
      ctx.font = font(15, 700)
      ctx.fillText(`${symbol}`, 12, 22)
      ctx.fillStyle = '#e2e8f0'
      ctx.font = font(12)
      ctx.fillText(`Z = ${atomicNumber}   shells [${shells.join(', ')}]`, 42, 22)
      ctx.fillText(`Full:  ${fmt(config)}`, 12, 42)
      ctx.fillStyle = color
      ctx.font = font(12, 600)
      ctx.fillText(`Noble-gas shorthand:  ${shorthand}`, 12, 60)
      if (isException) {
        ctx.fillStyle = '#ffcc66'
        ctx.font = font(10)
        ctx.fillText(`Exception: ${atomicNumber === 24 ? 'half-filled 3d⁵' : 'filled 3d¹⁰'} is extra`, 252, 128)
        ctx.fillText('stable, so 4s holds only 1 e⁻', 252, 142)
      }

      // Divider
      ctx.strokeStyle = 'rgba(255,255,255,0.1)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(10, 72); ctx.lineTo(W - 10, 72)
      ctx.moveTo(240, 80); ctx.lineTo(240, H - 10)
      ctx.stroke()

      // Bohr model (left)
      const time = performance.now() * 0.001
      shells.forEach((count, idx) => {
        const radius = 30 + idx * 22
        ctx.beginPath()
        ctx.arc(cx, cy, radius, 0, Math.PI * 2)
        ctx.strokeStyle = 'rgba(255,255,255,0.15)'
        ctx.lineWidth = 1.5
        ctx.stroke()

        ctx.fillStyle = color
        const speed = 1 / (idx + 1) // outer shells move slower
        ctx.beginPath()
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * (i / count)) + (time * speed)
          const ex = cx + Math.cos(angle) * radius
          const ey = cy + Math.sin(angle) * radius
          ctx.moveTo(ex + 3.5, ey)
          ctx.arc(ex, ey, 3.5, 0, Math.PI * 2)
        }
        ctx.fill()
      })
      ctx.beginPath()
      ctx.arc(cx, cy, 15, 0, Math.PI * 2)
      ctx.fillStyle = '#ffaa00'
      ctx.fill()
      ctx.fillStyle = '#000'
      ctx.font = font(11, 700)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(`+${atomicNumber}`, cx, cy)

      // Orbital-box diagram (right): valence subshells, lowest energy at the bottom
      ctx.textAlign = 'left'
      ctx.textBaseline = 'alphabetic'
      ctx.fillStyle = '#e2e8f0'
      ctx.font = font(11, 600)
      ctx.fillText('Valence orbital diagram', 252, 94)
      ctx.fillStyle = 'rgba(226,232,240,0.6)'
      ctx.font = font(10)
      ctx.fillText(`Hund's rule · unpaired e⁻: ${unpaired}`, 252, 108)

      const box = 24
      const rowGap = 46
      const baseY = H - 40 // top of the lowest row
      boxes.forEach((s, row) => {
        const y = baseY - row * rowGap
        ctx.textBaseline = 'middle'
        ctx.textAlign = 'left'
        ctx.fillStyle = color
        ctx.font = font(12, 600)
        ctx.fillText(`${s.n}${s.l}`, 252, y + box / 2)
        s.occ.forEach((o, i) => {
          const bx = 282 + i * box
          ctx.strokeStyle = 'rgba(255,255,255,0.55)'
          ctx.lineWidth = 1.2
          ctx.strokeRect(bx, y, box, box)
          ctx.strokeStyle = '#e2e8f0'
          ctx.lineWidth = 1.6
          if (o >= 1) drawArrow(bx + (o === 2 ? 8 : 12), y + 4, y + box - 4, true)
          if (o === 2) drawArrow(bx + 16, y + 4, y + box - 4, false)
        })
        ctx.fillStyle = 'rgba(226,232,240,0.6)'
        ctx.font = font(10)
        ctx.fillText(`${s.count} e⁻`, 282 + s.occ.length * box + 6, y + box / 2)
      })
      ctx.textBaseline = 'alphabetic'

      raf = requestAnimationFrame(render)
    }
    render()
    return () => cancelAnimationFrame(raf)
  }, [atomicNumber, color])

  return (
    <div>
      <canvas ref={canvasRef} style={canvasStyle(W, H, { background: '#020205' })} />
      <div style={{ marginTop: '1rem' }}>
        <label style={{ fontSize: '0.8rem', color, display: 'block', marginBottom: '0.2rem' }}>Atomic Number (Z): {atomicNumber} ({SYMBOLS[atomicNumber - 1]})</label>
        <input type="range" min={1} max={36} step={1} value={atomicNumber} onChange={e => setAtomicNumber(+e.target.value)} style={{ width: '100%', accentColor: color }} />
      </div>
    </div>
  )
}

export default ElectronConfigSim

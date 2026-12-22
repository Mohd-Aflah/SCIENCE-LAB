import React, { useState, useRef, useEffect } from 'react'
import { setupCanvas, canvasStyle, font, pointerToCanvas } from './canvasUtils'

const W = 460
const H = 300

const PARTICLES = [
  // Quarks
  { id: 'u', name: 'Up', symbol: 'u', mass: '2.2 MeV', charge: '+2/3', spin: '1/2', type: 'quark', gen: 1, row: 0, col: 0, color: '#ff6b6b' },
  { id: 'c', name: 'Charm', symbol: 'c', mass: '1.27 GeV', charge: '+2/3', spin: '1/2', type: 'quark', gen: 2, row: 0, col: 1, color: '#ff6b6b' },
  { id: 't', name: 'Top', symbol: 't', mass: '173 GeV', charge: '+2/3', spin: '1/2', type: 'quark', gen: 3, row: 0, col: 2, color: '#ff6b6b' },
  { id: 'd', name: 'Down', symbol: 'd', mass: '4.7 MeV', charge: '-1/3', spin: '1/2', type: 'quark', gen: 1, row: 1, col: 0, color: '#ff8c42' },
  { id: 's', name: 'Strange', symbol: 's', mass: '96 MeV', charge: '-1/3', spin: '1/2', type: 'quark', gen: 2, row: 1, col: 1, color: '#ff8c42' },
  { id: 'b', name: 'Bottom', symbol: 'b', mass: '4.18 GeV', charge: '-1/3', spin: '1/2', type: 'quark', gen: 3, row: 1, col: 2, color: '#ff8c42' },
  // Leptons
  { id: 'e', name: 'Electron', symbol: 'e⁻', mass: '0.511 MeV', charge: '-1', spin: '1/2', type: 'lepton', gen: 1, row: 2, col: 0, color: '#00d4ff' },
  { id: 'mu', name: 'Muon', symbol: 'μ⁻', mass: '105.7 MeV', charge: '-1', spin: '1/2', type: 'lepton', gen: 2, row: 2, col: 1, color: '#00d4ff' },
  { id: 'tau', name: 'Tau', symbol: 'τ⁻', mass: '1.777 GeV', charge: '-1', spin: '1/2', type: 'lepton', gen: 3, row: 2, col: 2, color: '#00d4ff' },
  { id: 've', name: 'Electron Neutrino', symbol: 'νₑ', mass: '<1 eV', charge: '0', spin: '1/2', type: 'lepton', gen: 1, row: 3, col: 0, color: '#00ff88' },
  { id: 'vmu', name: 'Muon Neutrino', symbol: 'νμ', mass: '<0.17 MeV', charge: '0', spin: '1/2', type: 'lepton', gen: 2, row: 3, col: 1, color: '#00ff88' },
  { id: 'vtau', name: 'Tau Neutrino', symbol: 'ντ', mass: '<18.2 MeV', charge: '0', spin: '1/2', type: 'lepton', gen: 3, row: 3, col: 2, color: '#00ff88' },
  // Gauge bosons
  { id: 'g', name: 'Gluon', symbol: 'g', mass: '0', charge: '0', spin: '1', type: 'boson', row: 0, col: 3, color: '#ffd93d', force: 'Strong' },
  { id: 'photon', name: 'Photon', symbol: 'γ', mass: '0', charge: '0', spin: '1', type: 'boson', row: 1, col: 3, color: '#ffd93d', force: 'EM' },
  { id: 'Z', name: 'Z Boson', symbol: 'Z⁰', mass: '91.2 GeV', charge: '0', spin: '1', type: 'boson', row: 2, col: 3, color: '#ffd93d', force: 'Weak' },
  { id: 'W', name: 'W Boson', symbol: 'W±', mass: '80.4 GeV', charge: '±1', spin: '1', type: 'boson', row: 3, col: 3, color: '#ffd93d', force: 'Weak' },
  // Scalar boson
  { id: 'H', name: 'Higgs Boson', symbol: 'H⁰', mass: '125 GeV', charge: '0', spin: '0', type: 'scalar', row: 0, col: 4, color: '#b000ff', force: 'Higgs field' },
]

// Grid layout (shared by drawing and hit-testing). startX leaves room for row labels.
const CELL_W = 72, CELL_H = 55
const START_X = 62, START_Y = 35

const hitTest = (mx, my) => {
  const p = PARTICLES.find(q => {
    const px = START_X + q.col * CELL_W + 2
    const py = START_Y + q.row * CELL_H + 2
    return mx >= px && mx <= px + CELL_W - 4 && my >= py && my <= py + CELL_H - 4
  })
  return p ? p.id : null
}

const roundRectPath = (ctx, x, y, w, h, r) => {
  ctx.beginPath()
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r)
  else ctx.rect(x, y, w, h)
}

const StandardModelSim = ({ color = '#00ff88' }) => {
  const canvasRef = useRef(null)
  const [hovered, setHovered] = useState(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)
    const w = W, h = H

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)

    // Column labels
    ctx.fillStyle = '#94a3b8'
    ctx.font = font(10)
    ctx.textAlign = 'center'
    for (let i = 0; i < 3; i++) {
      ctx.fillText(`Gen ${i + 1}`, START_X + i * CELL_W + CELL_W / 2, START_Y - 8)
    }
    ctx.fillText('Gauge bosons', START_X + 3 * CELL_W + CELL_W / 2, START_Y - 8)
    ctx.fillText('Scalar', START_X + 4 * CELL_W + CELL_W / 2, START_Y - 8)

    // Row-group labels (centered on their two rows)
    ctx.textAlign = 'right'
    ctx.fillText('Quarks', START_X - 5, START_Y + CELL_H + 4)
    ctx.fillText('Leptons', START_X - 5, START_Y + 3 * CELL_H + 4)

    PARTICLES.forEach(p => {
      const px = START_X + p.col * CELL_W
      const py = START_Y + p.row * CELL_H
      const isHov = hovered === p.id

      // Cell background
      ctx.fillStyle = isHov ? p.color + '33' : p.color + '11'
      ctx.strokeStyle = isHov ? p.color : p.color + '44'
      ctx.lineWidth = isHov ? 2 : 1
      roundRectPath(ctx, px + 2, py + 2, CELL_W - 4, CELL_H - 4, 6)
      ctx.fill()
      ctx.stroke()

      // Symbol
      ctx.fillStyle = p.color
      ctx.font = font(isHov ? 18 : 16, 'bold')
      ctx.textAlign = 'center'
      ctx.fillText(p.symbol, px + CELL_W / 2, py + CELL_H / 2 - 2)

      // Mass
      ctx.fillStyle = '#94a3b8'
      ctx.font = font(10)
      ctx.fillText(p.mass, px + CELL_W / 2, py + CELL_H - 10)
    })

    // Info panel for hovered particle (kept inside the canvas)
    const p = hovered ? PARTICLES.find(x => x.id === hovered) : null
    if (p) {
      const infoX = 10, infoY = START_Y + 4 * CELL_H + 6
      const infoW = w - 20, infoH = h - infoY - 3
      ctx.fillStyle = 'rgba(0,0,0,0.7)'
      ctx.fillRect(infoX, infoY, infoW, infoH)
      ctx.strokeStyle = p.color
      ctx.lineWidth = 1
      ctx.strokeRect(infoX, infoY, infoW, infoH)

      ctx.fillStyle = p.color
      ctx.font = font(12, 'bold')
      ctx.textAlign = 'left'
      ctx.fillText(`${p.name} (${p.symbol})`, infoX + 10, infoY + 14)
      ctx.fillStyle = '#94a3b8'
      ctx.font = font(10)
      ctx.textAlign = 'right'
      ctx.fillText(`${p.type}${p.gen ? ` · generation ${p.gen}` : ''}`, infoX + infoW - 10, infoY + 14)

      // Shrink the details line until it fits the panel (never below 9px)
      const details = `Mass: ${p.mass === '0' ? '0' : `${p.mass}/c²`}  |  Charge: ${p.charge} e  |  Spin: ${p.spin}${p.force ? '  |  Force: ' + p.force : ''}`
      let size = 11
      ctx.font = font(size)
      while (size > 9 && ctx.measureText(details).width > infoW - 20) {
        size -= 0.5
        ctx.font = font(size)
      }
      ctx.fillStyle = '#e2e8f0'
      ctx.textAlign = 'left'
      ctx.fillText(details, infoX + 10, infoY + 29)
    } else {
      ctx.fillStyle = '#64748b'
      ctx.font = font(10)
      ctx.textAlign = 'center'
      ctx.fillText('Cell values are rest energies mc² (MeV, GeV) · charge in units of e', w / 2, START_Y + 4 * CELL_H + 22)
    }
  }, [hovered, color])

  const handleMouseMove = (e) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const { x, y } = pointerToCanvas(e, canvas, W, H)
    setHovered(hitTest(x, y))
  }

  return (
    <div>
      <canvas ref={canvasRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHovered(null)}
        style={canvasStyle(W, H, { cursor: 'pointer' })}
      />
      <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '0.4rem', textAlign: 'center' }}>
        Hover over particles to see details
      </div>
    </div>
  )
}

export default StandardModelSim

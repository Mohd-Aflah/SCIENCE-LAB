import React, { useState, useRef, useCallback, useEffect } from 'react'

const StandardModelSim = ({ color = '#00ff88' }) => {
  const canvasRef = useRef(null)
  const [hovered, setHovered] = useState(null)

  const particles = [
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
    // Bosons
    { id: 'g', name: 'Gluon', symbol: 'g', mass: '0', charge: '0', spin: '1', type: 'boson', row: 0, col: 3, color: '#ffd93d', force: 'Strong' },
    { id: 'photon', name: 'Photon', symbol: 'γ', mass: '0', charge: '0', spin: '1', type: 'boson', row: 1, col: 3, color: '#ffd93d', force: 'EM' },
    { id: 'Z', name: 'Z Boson', symbol: 'Z⁰', mass: '91.2 GeV', charge: '0', spin: '1', type: 'boson', row: 2, col: 3, color: '#ffd93d', force: 'Weak' },
    { id: 'W', name: 'W Boson', symbol: 'W±', mass: '80.4 GeV', charge: '±1', spin: '1', type: 'boson', row: 3, col: 3, color: '#ffd93d', force: 'Weak' },
    { id: 'H', name: 'Higgs Boson', symbol: 'H⁰', mass: '125 GeV', charge: '0', spin: '0', type: 'scalar', row: 0, col: 4, color: '#b000ff', force: 'Higgs field' },
  ]

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)

    const cellW = 72, cellH = 55
    const startX = 25, startY = 35

    // Generation labels
    ctx.fillStyle = '#94a3b8'
    ctx.font = '9px Inter'
    ctx.textAlign = 'center'
    for (let i = 0; i < 3; i++) {
      ctx.fillText(`Gen ${i + 1}`, startX + i * cellW + cellW / 2, startY - 8)
    }
    ctx.fillText('Bosons', startX + 3 * cellW + cellW / 2, startY - 8)

    // Type labels
    ctx.textAlign = 'right'
    ctx.fillText('Quarks', startX - 5, startY + cellH / 2 + 4)
    ctx.fillText('', startX - 5, startY + cellH + cellH / 2 + 4)
    ctx.fillText('Leptons', startX - 5, startY + 2 * cellH + cellH / 2 + 4)

    // Draw particles
    particles.forEach(p => {
      const px = startX + p.col * cellW
      const py = startY + p.row * cellH
      const isHov = hovered === p.id

      // Cell background
      ctx.fillStyle = isHov ? p.color + '33' : p.color + '11'
      ctx.strokeStyle = isHov ? p.color : p.color + '44'
      ctx.lineWidth = isHov ? 2 : 1
      ctx.beginPath()
      ctx.roundRect(px + 2, py + 2, cellW - 4, cellH - 4, 6)
      ctx.fill()
      ctx.stroke()

      // Symbol
      ctx.fillStyle = p.color
      ctx.font = `bold ${isHov ? '18' : '16'}px Inter`
      ctx.textAlign = 'center'
      ctx.fillText(p.symbol, px + cellW / 2, py + cellH / 2 - 2)

      // Mass
      ctx.fillStyle = '#94a3b8'
      ctx.font = '7px Inter'
      ctx.fillText(p.mass, px + cellW / 2, py + cellH - 10)
    })

    // Info panel for hovered particle
    if (hovered) {
      const p = particles.find(x => x.id === hovered)
      if (p) {
        const infoX = 10, infoY = startY + 4 * cellH + 10
        ctx.fillStyle = 'rgba(0,0,0,0.7)'
        ctx.fillRect(infoX, infoY, w - 20, 45)
        ctx.strokeStyle = p.color
        ctx.lineWidth = 1
        ctx.strokeRect(infoX, infoY, w - 20, 45)

        ctx.fillStyle = p.color
        ctx.font = 'bold 12px Inter'
        ctx.textAlign = 'left'
        ctx.fillText(`${p.name} (${p.symbol})`, infoX + 10, infoY + 16)

        ctx.fillStyle = '#e2e8f0'
        ctx.font = '10px Inter'
        ctx.fillText(`Mass: ${p.mass}  |  Charge: ${p.charge}  |  Spin: ${p.spin}  |  Type: ${p.type}${p.force ? '  |  Force: ' + p.force : ''}`, infoX + 10, infoY + 34)
      }
    }
  }, [hovered, color])

  useEffect(() => { draw() }, [draw])

  const handleMouseMove = useCallback((e) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    const mx = (e.clientX - rect.left) * scaleX
    const my = (e.clientY - rect.top) * scaleY

    const cellW = 72, cellH = 55, startX = 25, startY = 35
    let found = null
    particles.forEach(p => {
      const px = startX + p.col * cellW + 2
      const py = startY + p.row * cellH + 2
      if (mx >= px && mx <= px + cellW - 4 && my >= py && my <= py + cellH - 4) {
        found = p.id
      }
    })
    setHovered(found)
  }, [])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={300}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHovered(null)}
        style={{ width: '100%', height: 'auto', borderRadius: 8, cursor: 'pointer' }}
      />
      <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '0.4rem', textAlign: 'center' }}>
        Hover over particles to see details
      </div>
    </div>
  )
}

export default StandardModelSim

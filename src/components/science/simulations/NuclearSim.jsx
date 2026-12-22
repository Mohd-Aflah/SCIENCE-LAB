import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

const W = 460
const H = 200

const MAX_DT = 0.05
const TIME_SCALE = 3      // simulated seconds per real second
const COLS = 20, ROWS = 10
const TOTAL_ATOMS = COLS * ROWS
const HISTORY_DT = 0.2    // s between recorded samples
const HISTORY_MAX = 400
const PCT_TICKS = [1, 0.5, 0.25, 0.125]

// Each atom gets an exponentially distributed lifetime with mean τ = t½ / ln 2
const makeAtoms = (halfLife) => {
  const atoms = []
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      atoms.push({ x: c, y: r, alive: true, decayTime: -halfLife * Math.log(1 - Math.random()) / Math.LN2 })
    }
  }
  return atoms
}

const NuclearSim = ({ color = '#00ff88' }) => {
  const canvasRef = useRef(null)

  const [halfLife, setHalfLife] = useState(5)
  const [running, setRunning] = useState(false)

  const tRef = useRef(0)
  const atomsRef = useRef(null)
  const aliveRef = useRef(TOTAL_ATOMS)
  const historyRef = useRef([{ t: 0, n: TOTAL_ATOMS }])
  if (atomsRef.current === null) atomsRef.current = makeAtoms(halfLife)

  const resetSim = (hl) => {
    atomsRef.current = makeAtoms(hl)
    aliveRef.current = TOTAL_ATOMS
    tRef.current = 0
    historyRef.current = [{ t: 0, n: TOTAL_ATOMS }]
  }

  const step = (dt) => {
    if (aliveRef.current === 0) return
    tRef.current += dt * TIME_SCALE
    const t = tRef.current

    let alive = 0
    atomsRef.current.forEach(a => {
      if (a.alive && t >= a.decayTime) a.alive = false
      if (a.alive) alive++
    })
    aliveRef.current = alive

    const hist = historyRef.current
    if (t - hist[hist.length - 1].t >= HISTORY_DT || alive === 0) {
      hist.push({ t, n: alive })
      if (hist.length > HISTORY_MAX) hist.shift()
    }

    if (alive === 0) setRunning(false)
  }

  const render = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)
    const w = W, h = H

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)

    // Atom grid: batch alive / decayed atoms into one path each
    const gridX = 10, gridY = 25, cellSize = 12
    const alivePath = new Path2D()
    const deadPath = new Path2D()
    atomsRef.current.forEach(a => {
      const px = gridX + a.x * cellSize + cellSize / 2
      const py = gridY + a.y * cellSize + cellSize / 2
      const path = a.alive ? alivePath : deadPath
      path.moveTo(px + 4, py)
      path.arc(px, py, 4, 0, Math.PI * 2)
    })
    ctx.fillStyle = '#334155'
    ctx.fill(deadPath)
    ctx.fillStyle = color
    ctx.shadowColor = color
    ctx.shadowBlur = 3
    ctx.fill(alivePath)
    ctx.shadowBlur = 0

    // Decay curve graph
    const graphX = gridX + COLS * cellSize + 32
    const graphY = 25
    const graphW = w - graphX - 15
    const graphH = ROWS * cellSize

    ctx.strokeStyle = '#475569'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(graphX, graphY)
    ctx.lineTo(graphX, graphY + graphH)
    ctx.lineTo(graphX + graphW, graphY + graphH)
    ctx.stroke()

    ctx.fillStyle = '#94a3b8'
    ctx.font = font(10)
    ctx.textAlign = 'center'
    ctx.fillText(`time → (t½ = ${halfLife} s)`, graphX + graphW / 2, graphY + graphH + 24)
    ctx.textAlign = 'left'
    ctx.fillText('N/N₀', graphX - 20, graphY - 12)

    // Grid legend
    ctx.fillStyle = color
    ctx.beginPath(); ctx.arc(gridX + 4, 12, 4, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#94a3b8'
    ctx.fillText('undecayed', gridX + 12, 16)
    ctx.fillStyle = '#334155'
    ctx.beginPath(); ctx.arc(gridX + 82, 12, 4, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#94a3b8'
    ctx.fillText('decayed', gridX + 90, 16)

    // Theoretical curve N = N₀·(½)^(t/t½)
    const maxT = Math.max(tRef.current + 2, halfLife * 5)
    ctx.strokeStyle = '#ff6b6bbb'
    ctx.lineWidth = 1.5
    ctx.setLineDash([3, 3])
    ctx.beginPath()
    for (let i = 0; i <= graphW; i++) {
      const t = (i / graphW) * maxT
      const py = graphY + graphH - Math.pow(0.5, t / halfLife) * graphH
      if (i === 0) ctx.moveTo(graphX + i, py)
      else ctx.lineTo(graphX + i, py)
    }
    ctx.stroke()
    ctx.setLineDash([])

    // Measured data
    const hist = historyRef.current
    if (hist.length > 1) {
      ctx.strokeStyle = color
      ctx.lineWidth = 2
      ctx.beginPath()
      hist.forEach((p, i) => {
        const px = graphX + (p.t / maxT) * graphW
        const py = graphY + graphH - (p.n / TOTAL_ATOMS) * graphH
        if (i === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      })
      ctx.stroke()
    }

    // Half-life markers
    ctx.font = font(10)
    ctx.textAlign = 'center'
    for (let i = 1; i <= 4; i++) {
      const tx = graphX + (i * halfLife / maxT) * graphW
      if (tx < graphX + graphW) {
        ctx.strokeStyle = '#ffffff15'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(tx, graphY)
        ctx.lineTo(tx, graphY + graphH)
        ctx.stroke()
        ctx.fillStyle = '#94a3b8'
        ctx.fillText(`${i}t½`, tx, graphY + graphH + 11)
      }
    }

    // N/N₀ markers
    ctx.fillStyle = '#94a3b8'
    ctx.textAlign = 'right'
    PCT_TICKS.forEach(frac => {
      const py = graphY + graphH - frac * graphH
      ctx.fillText(`${frac * 100}%`, graphX - 3, py + 3)
    })

    // Info
    const alive = aliveRef.current
    ctx.fillStyle = '#e2e8f0'
    ctx.font = font(11)
    ctx.textAlign = 'left'
    ctx.fillText(`N(t) = N₀ × (½)^(t/t½)`, 10, h - 35)
    ctx.fillText(`t½ = ${halfLife}s | t = ${tRef.current.toFixed(1)}s`, 10, h - 20)
    ctx.fillText(`Remaining: ${alive}/${TOTAL_ATOMS} (${((alive / TOTAL_ATOMS) * 100).toFixed(1)}%)`, 10, h - 5)

    // Legend (top-right of the graph, which the decay curves never reach after t = 0)
    const lx = graphX + graphW - 62
    ctx.textAlign = 'left'
    ctx.font = font(10)
    ctx.fillStyle = color
    ctx.fillRect(lx, graphY + 4, 10, 3)
    ctx.fillStyle = '#e2e8f0'
    ctx.fillText('Measured', lx + 14, graphY + 9)
    ctx.fillStyle = '#ff6b6b'
    ctx.fillRect(lx, graphY + 18, 4, 3)
    ctx.fillRect(lx + 6, graphY + 18, 4, 3)
    ctx.fillStyle = '#e2e8f0'
    ctx.fillText('Theory', lx + 14, graphY + 23)
  }

  const stepRef = useRef(step)
  const renderRef = useRef(render)
  stepRef.current = step
  renderRef.current = render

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

  const reset = (hl = halfLife) => {
    setRunning(false)
    resetSim(hl)
    renderRef.current()
  }

  const onHalfLife = (e) => {
    const hl = +e.target.value
    setHalfLife(hl)
    reset(hl)
  }

  const toggle = () => {
    // Starting after everything has decayed begins a fresh run
    if (!running && aliveRef.current === 0) resetSim(halfLife)
    setRunning(r => !r)
  }

  return (
    <div>
      <canvas ref={canvasRef} style={canvasStyle(W, H)} />
      <div style={{ marginTop: '0.5rem' }}>
        <label style={{ fontSize: '0.72rem', color, display: 'block' }}>Half-life: {halfLife} seconds</label>
        <input type="range" min={1} max={15} step={0.5} value={halfLife} onChange={onHalfLife} style={{ width: '100%', accentColor: color }} />
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
        <button onClick={toggle}
          style={{ flex: 2, padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#050811', fontWeight: 700, fontSize: '0.8rem' }}>
          {running ? '⏹ Pause' : '▶ Start Decay'}
        </button>
        <button onClick={() => reset()}
          style={{ flex: 1, padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: `1px solid ${color}`, background: 'transparent', color, fontWeight: 700, fontSize: '0.8rem' }}>
          ↺ Reset
        </button>
      </div>
    </div>
  )
}

export default NuclearSim

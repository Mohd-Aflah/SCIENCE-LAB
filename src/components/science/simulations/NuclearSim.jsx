import React, { useState, useEffect, useRef, useCallback } from 'react'

const NuclearSim = ({ color = '#00ff88' }) => {
  const canvasRef = useRef(null)
  const aniRef = useRef(null)

  const [halfLife, setHalfLife] = useState(5)
  const [running, setRunning] = useState(false)

  const tRef = useRef(0)
  const atomsRef = useRef([])
  const decayedRef = useRef(0)
  const historyRef = useRef([])
  const totalAtoms = 200

  const initAtoms = () => {
    const atoms = []
    const cols = 20, rows = 10
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        atoms.push({
          x: c, y: r,
          alive: true,
          decayTime: -halfLife * Math.log(Math.random()) / Math.LN2,
        })
      }
    }
    atomsRef.current = atoms
    decayedRef.current = 0
    tRef.current = 0
    historyRef.current = [{ t: 0, n: totalAtoms }]
  }

  useEffect(() => { initAtoms() }, [halfLife])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)

    if (running) {
      tRef.current += 0.05

      let aliveCount = 0
      atomsRef.current.forEach(a => {
        if (a.alive && tRef.current >= a.decayTime) {
          a.alive = false
          decayedRef.current++
        }
        if (a.alive) aliveCount++
      })

      if (historyRef.current.length === 0 || Math.abs(tRef.current - historyRef.current[historyRef.current.length - 1].t) > 0.2) {
        historyRef.current.push({ t: tRef.current, n: aliveCount })
        if (historyRef.current.length > 200) historyRef.current.shift()
      }

      if (aliveCount === 0) setRunning(false)
    }

    // Atom grid
    const gridX = 10, gridY = 25, cellSize = 12
    const cols = 20, rows = 10

    atomsRef.current.forEach(a => {
      const px = gridX + a.x * cellSize + cellSize / 2
      const py = gridY + a.y * cellSize + cellSize / 2

      ctx.beginPath()
      ctx.arc(px, py, 4, 0, Math.PI * 2)
      if (a.alive) {
        ctx.fillStyle = color
        ctx.shadowColor = color
        ctx.shadowBlur = 3
      } else {
        ctx.fillStyle = '#334155'
        ctx.shadowBlur = 0
      }
      ctx.fill()
      ctx.shadowBlur = 0
    })

    // Decay curve graph
    const graphX = gridX + cols * cellSize + 20
    const graphY = 25
    const graphW = w - graphX - 15
    const graphH = rows * cellSize

    // Axes
    ctx.strokeStyle = '#475569'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(graphX, graphY)
    ctx.lineTo(graphX, graphY + graphH)
    ctx.lineTo(graphX + graphW, graphY + graphH)
    ctx.stroke()

    ctx.fillStyle = '#94a3b8'
    ctx.font = '8px Inter'
    ctx.textAlign = 'center'
    ctx.fillText('Time', graphX + graphW / 2, graphY + graphH + 12)
    ctx.save()
    ctx.translate(graphX - 10, graphY + graphH / 2)
    ctx.rotate(-Math.PI / 2)
    ctx.fillText('N', 0, 0)
    ctx.restore()

    // Theoretical curve
    const maxT = Math.max(tRef.current + 2, halfLife * 5)
    ctx.strokeStyle = '#ff6b6b44'
    ctx.lineWidth = 1.5
    ctx.setLineDash([3, 3])
    ctx.beginPath()
    for (let i = 0; i <= graphW; i++) {
      const t = (i / graphW) * maxT
      const N = totalAtoms * Math.pow(0.5, t / halfLife)
      const py = graphY + graphH - (N / totalAtoms) * graphH
      if (i === 0) ctx.moveTo(graphX + i, py)
      else ctx.lineTo(graphX + i, py)
    }
    ctx.stroke()
    ctx.setLineDash([])

    // Actual data
    if (historyRef.current.length > 1) {
      ctx.strokeStyle = color
      ctx.lineWidth = 2
      ctx.beginPath()
      historyRef.current.forEach((p, i) => {
        const px = graphX + (p.t / maxT) * graphW
        const py = graphY + graphH - (p.n / totalAtoms) * graphH
        if (i === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      })
      ctx.stroke()
    }

    // Half-life markers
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
        ctx.font = '7px Inter'
        ctx.textAlign = 'center'
        ctx.fillText(`${i}t½`, tx, graphY + graphH + 10)
      }
    }

    // N/N₀ markers
    const nMarkers = [1, 0.5, 0.25, 0.125]
    nMarkers.forEach(frac => {
      const py = graphY + graphH - frac * graphH
      ctx.fillStyle = '#94a3b8'
      ctx.font = '7px Inter'
      ctx.textAlign = 'right'
      ctx.fillText(`${(frac * 100).toFixed(0)}%`, graphX - 3, py + 3)
    })

    // Info
    const alive = atomsRef.current.filter(a => a.alive).length
    ctx.fillStyle = '#e2e8f0'
    ctx.font = '11px Inter'
    ctx.textAlign = 'left'
    ctx.fillText(`N(t) = N₀ × (½)^(t/t½)`, 10, h - 35)
    ctx.fillText(`t½ = ${halfLife}s | t = ${tRef.current.toFixed(1)}s`, 10, h - 20)
    ctx.fillText(`Remaining: ${alive}/${totalAtoms} (${((alive / totalAtoms) * 100).toFixed(1)}%)`, 10, h - 5)

    // Legend
    ctx.textAlign = 'right'
    ctx.font = '9px Inter'
    ctx.fillStyle = color
    ctx.fillRect(w - 100, h - 35, 8, 8)
    ctx.fillStyle = '#e2e8f0'
    ctx.fillText('Measured', w - 10, h - 28)
    ctx.fillStyle = '#ff6b6b'
    ctx.fillRect(w - 100, h - 22, 8, 8)
    ctx.fillStyle = '#e2e8f0'
    ctx.fillText('Theory', w - 10, h - 15)

    if (running) aniRef.current = requestAnimationFrame(draw)
  }, [halfLife, running, color])

  useEffect(() => { draw() }, [draw])
  useEffect(() => { if (running) draw() }, [running, draw])

  const reset = () => {
    setRunning(false)
    initAtoms()
    setTimeout(() => draw(), 50)
  }

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={200} style={{ width: '100%', height: 'auto', borderRadius: 8 }} />
      <div style={{ marginTop: '0.5rem' }}>
        <label style={{ fontSize: '0.72rem', color, display: 'block' }}>Half-life: {halfLife} seconds</label>
        <input type="range" min={1} max={15} step={0.5} value={halfLife} onChange={e => { setHalfLife(+e.target.value); reset() }} style={{ width: '100%', accentColor: color }} />
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
        <button onClick={() => setRunning(r => !r)}
          style={{ flex: 2, padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#050811', fontWeight: 700, fontSize: '0.8rem' }}>
          {running ? '⏹ Pause' : '▶ Start Decay'}
        </button>
        <button onClick={reset}
          style={{ flex: 1, padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: `1px solid ${color}`, background: 'transparent', color, fontWeight: 700, fontSize: '0.8rem' }}>
          ↺ Reset
        </button>
      </div>
    </div>
  )
}

export default NuclearSim

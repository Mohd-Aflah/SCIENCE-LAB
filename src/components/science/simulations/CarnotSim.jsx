import React, { useState, useEffect, useRef, useCallback } from 'react'

const CarnotSim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)
  const aniRef = useRef(null)

  const [tHot, setTHot] = useState(600)
  const [tCold, setTCold] = useState(300)
  const [running, setRunning] = useState(true)

  const phaseRef = useRef(0) // 0-1 through the cycle

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width, h = canvas.height

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, w, h)

    const efficiency = (1 - tCold / tHot) * 100

    // PV diagram area
    const pvX = 40, pvY = 20, pvW = 200, pvH = 150

    // Axes
    ctx.strokeStyle = '#475569'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(pvX, pvY)
    ctx.lineTo(pvX, pvY + pvH)
    ctx.lineTo(pvX + pvW, pvY + pvH)
    ctx.stroke()

    ctx.fillStyle = '#94a3b8'
    ctx.font = '10px Inter'
    ctx.textAlign = 'center'
    ctx.fillText('Volume →', pvX + pvW / 2, pvY + pvH + 16)
    ctx.save()
    ctx.translate(pvX - 16, pvY + pvH / 2)
    ctx.rotate(-Math.PI / 2)
    ctx.fillText('Pressure →', 0, 0)
    ctx.restore()

    // Carnot cycle points (in PV space)
    const V1 = 0.15, V2 = 0.45, V3 = 0.85, V4 = 0.55
    const P1 = 0.9, P2 = 0.5, P3 = 0.15, P4 = 0.4

    const toX = v => pvX + v * pvW
    const toY = p => pvY + (1 - p) * pvH

    // Draw cycle path
    const drawIsotherm = (v1, p1, v2, p2, segments, clr) => {
      ctx.strokeStyle = clr
      ctx.lineWidth = 2
      ctx.beginPath()
      for (let i = 0; i <= segments; i++) {
        const t = i / segments
        const v = v1 + (v2 - v1) * t
        const p = (p1 * v1) / v // PV = const for isotherm
        const corrP = p1 + (p2 - p1) * t // blend for visual
        const blendP = p * 0.6 + corrP * 0.4
        if (i === 0) ctx.moveTo(toX(v), toY(blendP))
        else ctx.lineTo(toX(v), toY(blendP))
      }
      ctx.stroke()
    }

    const drawAdiabat = (v1, p1, v2, p2, segments, clr) => {
      ctx.strokeStyle = clr
      ctx.lineWidth = 2
      ctx.beginPath()
      for (let i = 0; i <= segments; i++) {
        const t = i / segments
        const v = v1 + (v2 - v1) * t
        const p = p1 + (p2 - p1) * t * t
        if (i === 0) ctx.moveTo(toX(v), toY(p))
        else ctx.lineTo(toX(v), toY(p))
      }
      ctx.stroke()
    }

    // 1→2: Isothermal expansion (hot)
    drawIsotherm(V1, P1, V2, P2, 30, '#ff6b6b')
    // 2→3: Adiabatic expansion
    drawAdiabat(V2, P2, V3, P3, 30, '#ffd93d')
    // 3→4: Isothermal compression (cold)
    drawIsotherm(V3, P3, V4, P4, 30, '#00d4ff')
    // 4→1: Adiabatic compression
    drawAdiabat(V4, P4, V1, P1, 30, '#00ff88')

    // Labels on points
    ctx.fillStyle = '#fff'
    ctx.font = 'bold 11px Inter'
    ctx.fillText('1', toX(V1) - 8, toY(P1) - 8)
    ctx.fillText('2', toX(V2) + 8, toY(P2) - 8)
    ctx.fillText('3', toX(V3) + 8, toY(P3) + 16)
    ctx.fillText('4', toX(V4) - 8, toY(P4) + 16)

    // Animated point on cycle
    if (running) {
      phaseRef.current = (phaseRef.current + 0.004) % 1
    }

    const phase = phaseRef.current
    let dotX, dotY
    if (phase < 0.25) {
      const t = phase / 0.25
      dotX = toX(V1 + (V2 - V1) * t)
      dotY = toY(P1 + (P2 - P1) * t)
    } else if (phase < 0.5) {
      const t = (phase - 0.25) / 0.25
      dotX = toX(V2 + (V3 - V2) * t)
      dotY = toY(P2 + (P3 - P2) * t * t)
    } else if (phase < 0.75) {
      const t = (phase - 0.5) / 0.25
      dotX = toX(V3 + (V4 - V3) * t)
      dotY = toY(P3 + (P4 - P3) * t)
    } else {
      const t = (phase - 0.75) / 0.25
      dotX = toX(V4 + (V1 - V4) * t)
      dotY = toY(P4 + (P1 - P4) * t * t)
    }

    ctx.beginPath()
    ctx.arc(dotX, dotY, 5, 0, Math.PI * 2)
    ctx.fillStyle = '#fff'
    ctx.shadowColor = '#fff'
    ctx.shadowBlur = 8
    ctx.fill()
    ctx.shadowBlur = 0

    // Right side: Efficiency gauge
    const gaugeX = w - 140, gaugeY = 30
    ctx.fillStyle = '#e2e8f0'
    ctx.font = 'bold 12px Inter'
    ctx.textAlign = 'left'
    ctx.fillText('Carnot Engine', gaugeX, gaugeY)

    // Hot reservoir
    ctx.fillStyle = '#ff6b6b'
    ctx.fillRect(gaugeX, gaugeY + 15, 120, 25)
    ctx.fillStyle = '#fff'
    ctx.font = 'bold 11px Inter'
    ctx.fillText(`T_hot = ${tHot} K`, gaugeX + 8, gaugeY + 32)

    // Cold reservoir
    ctx.fillStyle = '#00d4ff'
    ctx.fillRect(gaugeX, gaugeY + 95, 120, 25)
    ctx.fillStyle = '#050811'
    ctx.font = 'bold 11px Inter'
    ctx.fillText(`T_cold = ${tCold} K`, gaugeX + 8, gaugeY + 112)

    // Arrow and work
    ctx.strokeStyle = '#ffd93d'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(gaugeX + 60, gaugeY + 42)
    ctx.lineTo(gaugeX + 60, gaugeY + 93)
    ctx.stroke()
    ctx.fillStyle = '#ffd93d'
    ctx.beginPath()
    ctx.moveTo(gaugeX + 60, gaugeY + 93)
    ctx.lineTo(gaugeX + 54, gaugeY + 83)
    ctx.lineTo(gaugeX + 66, gaugeY + 83)
    ctx.fill()

    // Work output arrow
    ctx.strokeStyle = '#00ff88'
    ctx.beginPath()
    ctx.moveTo(gaugeX + 60, gaugeY + 65)
    ctx.lineTo(gaugeX + 120, gaugeY + 65)
    ctx.stroke()
    ctx.fillStyle = '#00ff88'
    ctx.font = '10px Inter'
    ctx.fillText('W_out', gaugeX + 90, gaugeY + 60)

    // Efficiency
    ctx.fillStyle = '#e2e8f0'
    ctx.font = 'bold 14px Inter'
    ctx.textAlign = 'left'
    ctx.fillText(`η = ${efficiency.toFixed(1)}%`, gaugeX, gaugeY + 150)
    ctx.font = '10px Inter'
    ctx.fillStyle = '#94a3b8'
    ctx.fillText(`η = 1 - T_c/T_h`, gaugeX, gaugeY + 165)

    // Legend
    const legX = pvX, legY = pvY + pvH + 25
    ctx.font = '9px Inter'
    const legs = [
      { c: '#ff6b6b', t: 'Isothermal (Hot)' },
      { c: '#ffd93d', t: 'Adiabatic Exp' },
      { c: '#00d4ff', t: 'Isothermal (Cold)' },
      { c: '#00ff88', t: 'Adiabatic Comp' },
    ]
    legs.forEach((l, i) => {
      ctx.fillStyle = l.c
      ctx.fillRect(legX + i * 55, legY, 8, 8)
      ctx.fillStyle = '#94a3b8'
      ctx.fillText(l.t, legX + 12 + i * 55, legY + 7)
    })

    if (running) aniRef.current = requestAnimationFrame(draw)
  }, [tHot, tCold, running, color])

  useEffect(() => { draw() }, [draw])
  useEffect(() => { if (running) draw() }, [running, draw])

  return (
    <div>
      <canvas ref={canvasRef} width={460} height={220} style={{ width: '100%', height: 'auto', borderRadius: 8 }} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
        <div>
          <label style={{ fontSize: '0.72rem', color: '#ff6b6b', display: 'block' }}>T_hot: {tHot} K</label>
          <input type="range" min={400} max={1000} step={10} value={tHot} onChange={e => setTHot(+e.target.value)} style={{ width: '100%', accentColor: '#ff6b6b' }} />
        </div>
        <div>
          <label style={{ fontSize: '0.72rem', color: '#00d4ff', display: 'block' }}>T_cold: {tCold} K</label>
          <input type="range" min={100} max={tHot - 50} step={10} value={tCold} onChange={e => setTCold(+e.target.value)} style={{ width: '100%', accentColor: '#00d4ff' }} />
        </div>
      </div>
      <button onClick={() => setRunning(r => !r)}
        style={{ marginTop: '0.5rem', padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#050811', fontWeight: 700, fontSize: '0.8rem', width: '100%' }}>
        {running ? '⏹ Pause' : '▶ Run Cycle'}
      </button>
    </div>
  )
}

export default CarnotSim

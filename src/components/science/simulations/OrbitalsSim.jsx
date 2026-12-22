import React, { useState, useEffect, useRef, useMemo } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

const W = 460
const H = 260

const MAX_DT = 0.05
const ROT_SPEED = 0.48 // rad/s
const NUM_DOTS = 800

const ORBITALS = ['1s', '2s', '2p', '3s', '3d']
const NL_MAP = { '1s': [1, 0], '2s': [2, 0], '2p': [2, 1], '3s': [3, 0], '3d': [3, 2] }
const L_NAMES = ['s', 'p', 'd', 'f']
const ORBITAL_NOTE = { '2p': ' (p_z, m = 0)', '3d': ' (m = ±1)' }
const COLOR_KEY = ['180, 0, 255', '0, 150, 255', '0, 212, 255']

// Radial probability P(r) = r²·R(r)² (hydrogen, r in Bohr radii, unnormalized)
const radialProb = (r, type) => {
  switch (type) {
    case '1s': return r * r * Math.exp(-2 * r)
    case '2s': return r * r * (2 - r) ** 2 * Math.exp(-r)
    case '2p': return r ** 4 * Math.exp(-r)
    case '3s': return r * r * (27 - 18 * r + 2 * r * r) ** 2 * Math.exp(-2 * r / 3)
    case '3d': return r ** 6 * Math.exp(-2 * r / 3)
    default: return Math.exp(-r)
  }
}

// Angular probability |Y|², scaled so its maximum is 1
const angularProb = (cosT, type) => {
  if (type === '2p') return cosT * cosT                         // p_z
  if (type === '3d') return 4 * (1 - cosT * cosT) * cosT * cosT // |Y₂,±₁|²
  return 1                                                      // s orbitals
}

// Rejection-sample points from |ψ|² (radial × angular)
const sampleOrbital = (type) => {
  const maxR = type.startsWith('3') ? 18 : 10
  let maxP = 0
  for (let r = 0; r <= maxR; r += maxR / 2000) maxP = Math.max(maxP, radialProb(r, type))

  const xs = new Float32Array(NUM_DOTS)
  const ys = new Float32Array(NUM_DOTS)
  const zs = new Float32Array(NUM_DOTS)
  const rs = new Float32Array(NUM_DOTS)
  const alphas = new Float32Array(NUM_DOTS)
  let count = 0
  for (let guard = 0; count < NUM_DOTS && guard < 2e6; guard++) {
    const r = Math.random() * maxR
    if (Math.random() * maxP > radialProb(r, type)) continue
    // Uniform direction on the sphere
    const cosT = 2 * Math.random() - 1
    if (Math.random() > angularProb(cosT, type)) continue
    const sinT = Math.sqrt(1 - cosT * cosT)
    const phi = Math.random() * Math.PI * 2
    xs[count] = r * sinT * Math.cos(phi)
    ys[count] = r * cosT
    zs[count] = r * sinT * Math.sin(phi)
    rs[count] = r
    alphas[count] = 0.3 + Math.random() * 0.5
    count++
  }
  return { xs, ys, zs, rs, alphas, count, maxR }
}

const OrbitalsSim = ({ color = '#b000ff' }) => {
  const canvasRef = useRef(null)

  const [orbital, setOrbital] = useState('1s')
  const [running, setRunning] = useState(true)

  const angleRef = useRef(0)
  const dots = useMemo(() => sampleOrbital(orbital), [orbital])

  // Scratch buffers for the per-frame depth sort (no allocations per frame)
  const scratchRef = useRef({ rx: new Float32Array(NUM_DOTS), rz: new Float32Array(NUM_DOTS), idx: new Uint16Array(NUM_DOTS) })

  const step = (dt) => {
    angleRef.current = (angleRef.current + ROT_SPEED * dt) % (Math.PI * 2)
  }

  const render = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)
    const w = W, h = H

    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(0,0,0,0.5)'
    ctx.fillRect(0, 0, w, h)

    const cx = w / 2, cy = h / 2
    const scale = orbital.startsWith('3') ? 7 : 12

    const cosR = Math.cos(angleRef.current)
    const sinR = Math.sin(angleRef.current)

    // Rotate about the vertical axis and sort back-to-front
    const { rx, rz, idx } = scratchRef.current
    const { xs, ys, zs, rs, alphas, count, maxR } = dots
    for (let i = 0; i < count; i++) {
      rx[i] = xs[i] * cosR - zs[i] * sinR
      rz[i] = xs[i] * sinR + zs[i] * cosR
      idx[i] = i
    }
    const order = idx.subarray(0, count).sort((a, b) => rz[a] - rz[b])

    // Nucleus
    ctx.beginPath()
    ctx.arc(cx, cy, 3, 0, Math.PI * 2)
    ctx.fillStyle = '#ff6b6b'
    ctx.shadowColor = '#ff6b6b'
    ctx.shadowBlur = 8
    ctx.fill()
    ctx.shadowBlur = 0

    // Probability cloud
    for (let k = 0; k < count; k++) {
      const i = order[k]
      const px = cx + rx[i] * scale
      const py = cy - ys[i] * scale
      const depth = Math.min(1, Math.max(0, (rz[i] + maxR) / (2 * maxR)))
      const alpha = alphas[i] * (0.3 + depth * 0.5)
      const size = 1.5 + depth

      // Color by distance from nucleus
      const normR = rs[i] / maxR
      const rgb = normR < 0.3 ? '180, 0, 255' : normR < 0.6 ? '0, 150, 255' : '0, 212, 255'
      ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`
      ctx.beginPath()
      ctx.arc(px, py, size, 0, Math.PI * 2)
      ctx.fill()
    }

    // Axis indicator
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(cx, cy - 60)
    ctx.lineTo(cx, cy + 60)
    ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,0.55)'
    ctx.font = font(10)
    ctx.textAlign = 'center'
    ctx.fillText('z', cx + 8, cy - 55)

    // Scale bar: 5 Bohr radii (a₀ = 52.9 pm)
    const barLen = 5 * scale
    const bx = w - 14 - barLen, by = h - 14
    ctx.strokeStyle = '#cbd5e1'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(bx, by - 4); ctx.lineTo(bx, by); ctx.lineTo(bx + barLen, by); ctx.lineTo(bx + barLen, by - 4)
    ctx.stroke()
    ctx.fillStyle = '#cbd5e1'
    ctx.textAlign = 'right'
    ctx.fillText('5 a₀ ≈ 265 pm', w - 10, by - 8)

    // Colour key (distance from nucleus)
    ctx.textAlign = 'left'
    const r1 = (0.3 * maxR).toFixed(1), r2 = (0.6 * maxR).toFixed(1)
    const keyLabels = [`r < ${r1} a₀`, `${r1}–${r2} a₀`, `r > ${r2} a₀`]
    COLOR_KEY.forEach((rgb, i) => {
      const ly = h - 44 + i * 14
      ctx.fillStyle = `rgb(${rgb})`
      ctx.beginPath(); ctx.arc(14, ly - 3, 3.5, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#94a3b8'
      ctx.fillText(keyLabels[i], 22, ly + 1)
    })

    // Orbital info
    const [n, l] = NL_MAP[orbital]
    ctx.fillStyle = '#e2e8f0'
    ctx.font = font(11)
    ctx.textAlign = 'left'
    ctx.fillText(`Orbital: ${orbital}${ORBITAL_NOTE[orbital] || ''}`, 10, 20)
    ctx.fillText(`n = ${n}, l = ${l} (${L_NAMES[l]})`, 10, 36)
    ctx.fillText(`Nodes: ${n - l - 1} radial, ${l} angular`, 10, 52)
    ctx.fillText(`E = -13.6/n² = ${(-13.6 / (n * n)).toFixed(2)} eV`, 10, 68)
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

  return (
    <div>
      <canvas ref={canvasRef} style={canvasStyle(W, H)} />
      <div style={{ display: 'flex', gap: '0.3rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
        {ORBITALS.map(o => (
          <button key={o} onClick={() => setOrbital(o)}
            style={{
              flex: 1, padding: '0.3rem', borderRadius: 10, cursor: 'pointer',
              border: orbital === o ? `2px solid ${color}` : '1px solid var(--border)',
              background: orbital === o ? color + '22' : 'var(--panel)',
              color: orbital === o ? color : 'var(--text)', fontSize: '0.8rem', fontWeight: 600,
              minWidth: '50px',
            }}>
            {o}
          </button>
        ))}
      </div>
      <button onClick={() => setRunning(r => !r)}
        style={{ marginTop: '0.5rem', padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#fff', fontWeight: 700, fontSize: '0.8rem', width: '100%' }}>
        {running ? '⏹ Pause Rotation' : '▶ Rotate'}
      </button>
    </div>
  )
}

export default OrbitalsSim

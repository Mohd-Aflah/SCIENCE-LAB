import React, { useState, useEffect, useRef } from 'react'
import { setupCanvas, canvasStyle, font } from './canvasUtils'

// ─── Canvas / physics constants ─────────────────────────────────────────────
const W = 460
const H = 280
const R_H = 1.0968e7 // Rydberg constant for hydrogen, m⁻¹
const HC_EV_NM = 1239.84 // hc in eV·nm
const VIS_MIN = 380
const VIS_MAX = 750
const N_MAX = 6

const SERIES = [
  { name: 'Lyman', nl: 1 },
  { name: 'Balmer', nl: 2 },
  { name: 'Paschen', nl: 3 },
]

// Well-known visible emission lines (nm, air wavelengths, NIST)
const ELEMENTS = {
  H: { label: 'Hydrogen (H)', lines: [410.2, 434.0, 486.1, 656.3], note: 'Balmer series Hδ, Hγ, Hβ, Hα' },
  He: { label: 'Helium (He)', lines: [388.9, 447.1, 471.3, 492.2, 501.6, 587.6, 667.8, 706.5], note: 'Bright yellow D3 line at 587.6 nm' },
  Na: { label: 'Sodium (Na)', lines: [589.0, 589.6], note: 'D doublet 589.0 / 589.6 nm (0.6 nm apart)' },
  Hg: { label: 'Mercury (Hg)', lines: [404.7, 435.8, 546.1, 577.0, 579.1], note: 'Violet, blue, green and yellow doublet' },
  Ne: {
    label: 'Neon (Ne)',
    lines: [585.2, 588.2, 603.0, 607.4, 614.3, 616.4, 621.7, 626.6, 633.4, 638.3, 640.2, 650.7, 659.9, 692.9, 703.2],
    note: 'Dense red/orange lines give the neon-sign glow',
  },
}

// Emission animation timeline (s)
const T_EXCITED = 0.7
const T_DROP = 0.4
const T_FLIGHT = 1.3
const T_REST = 0.8
const T_ARRIVE = T_EXCITED + T_DROP + T_FLIGHT
const CYCLE = T_ARRIVE + T_REST

// Beer–Lambert
const C_MAX = 1e-3 // mol/L (slider max)
const A_SHOW_MAX = 4
const N_PHOTONS = 36
const PHOTON_SPEED = 110 // px/s
const BEAM_Y = 95
const BEAM_H = 16
const LAMP_X = 28
const DET_X = 272
const CUV_CX = 150

// ─── Helpers ────────────────────────────────────────────────────────────────
const rydbergNm = (nl, nu) => 1e9 / (R_H * (1 / (nl * nl) - 1 / (nu * nu)))
const levelEnergy = n => -13.6 / (n * n)

// Classic Bruton wavelength → RGB with intensity fall-off at the edges of vision
const wavelengthRGB = nm => {
  if (nm < 380 || nm > 780) return [0, 0, 0]
  let r = 0, g = 0, b = 0
  if (nm < 440) { r = -(nm - 440) / 60; b = 1 }
  else if (nm < 490) { g = (nm - 440) / 50; b = 1 }
  else if (nm < 510) { g = 1; b = -(nm - 510) / 20 }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1 }
  else if (nm < 645) { r = 1; g = -(nm - 645) / 65 }
  else r = 1
  let f = 1
  if (nm < 420) f = 0.3 + (0.7 * (nm - 380)) / 40
  else if (nm > 700) f = 0.3 + (0.7 * (780 - nm)) / 80
  const ch = v => Math.round(255 * Math.pow(v * f, 0.8))
  return [ch(r), ch(g), ch(b)]
}
const wavelengthCSS = (nm, a = 1) => {
  const [r, g, b] = wavelengthRGB(nm)
  return `rgba(${r},${g},${b},${a})`
}
const photonColor = nm => (nm < VIS_MIN ? '#b388ff' : nm > VIS_MAX ? '#ff6b6b' : wavelengthCSS(nm))

const colourName = nm => {
  if (nm < VIS_MIN) return 'ultraviolet'
  if (nm > VIS_MAX) return 'infrared'
  if (nm < 450) return 'violet'
  if (nm < 495) return 'blue'
  if (nm < 570) return 'green'
  if (nm < 590) return 'yellow'
  if (nm < 620) return 'orange'
  return 'red'
}

const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }
const sci = (v, d = 2) => {
  if (v === 0) return '0'
  const [m, e] = v.toExponential(d).split('e')
  return `${m}×10${String(+e).split('').map(ch => SUP[ch]).join('')}`
}

const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi)

// Visible spectrum strip: 1 px per nm, built once and stretched with drawImage
let spectrumStrip = null
const getSpectrumStrip = () => {
  if (spectrumStrip) return spectrumStrip
  const c = document.createElement('canvas')
  c.width = VIS_MAX - VIS_MIN
  c.height = 1
  const sctx = c.getContext('2d')
  for (let i = 0; i < c.width; i++) {
    sctx.fillStyle = wavelengthCSS(VIS_MIN + i + 0.5)
    sctx.fillRect(i, 0, 1, 1)
  }
  spectrumStrip = c
  return c
}

// ─── Emission rendering ─────────────────────────────────────────────────────
const LV_X0 = 40, LV_X1 = 175, LV_TOP = 56, LV_BOT = 250
const E_X = 100 // electron column
const RX = 250, RX2 = 446 // spectrum strip extents
const S1_Y = 40, S1_H = 16
const S2_Y = 90, S2_H = 24
const S3_Y = 226, S3_H = 22

// log-spaced levels so n = 3…6 stay readable
const levelY = n => LV_BOT - (Math.log(n) / Math.log(N_MAX)) * (LV_BOT - LV_TOP)
const nmX = nm => RX + ((nm - VIS_MIN) / (VIS_MAX - VIS_MIN)) * (RX2 - RX)
const lineTarget = nm => {
  const y = S2_Y + S2_H / 2
  if (nm < VIS_MIN) return { x: RX - 8, y }
  if (nm > VIS_MAX) return { x: RX2 + 8, y }
  return { x: nmX(nm), y }
}

const drawSpectralLine = (ctx, nm, y, h, width = 2) => {
  const x = nmX(nm)
  ctx.fillStyle = wavelengthCSS(nm)
  ctx.shadowColor = wavelengthCSS(nm)
  ctx.shadowBlur = 6
  ctx.fillRect(x - width / 2, y, width, h)
  ctx.shadowBlur = 0
}

const drawPhoton = (ctx, x0, y0, x1, y1, f, nm, phase) => {
  const x = x0 + (x1 - x0) * f
  const y = y0 + (y1 - y0) * f
  const len = Math.hypot(x1 - x0, y1 - y0) || 1
  const ux = (x1 - x0) / len, uy = (y1 - y0) / len
  const wl = clamp(nm / 60, 4, 14) // drawn wavelength in px (shorter λ → tighter wiggle)
  ctx.strokeStyle = photonColor(nm)
  ctx.shadowColor = photonColor(nm)
  ctx.shadowBlur = 8
  ctx.lineWidth = 2
  ctx.beginPath()
  for (let k = -20; k <= 20; k++) {
    const amp = 6 * Math.exp(-((k / 10) ** 2))
    const off = amp * Math.sin((2 * Math.PI * k) / wl - phase)
    const px = x + ux * k - uy * off
    const py = y + uy * k + ux * off
    if (k === -20) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.stroke()
  ctx.shadowBlur = 0
}

const drawEdgeMarker = (ctx, side, active) => {
  const y = S2_Y + S2_H / 2
  ctx.fillStyle = active ? (side === 'UV' ? '#b388ff' : '#ff6b6b') : 'rgba(255,255,255,0.15)'
  ctx.beginPath()
  if (side === 'UV') {
    ctx.moveTo(RX - 12, y); ctx.lineTo(RX - 3, y - 6); ctx.lineTo(RX - 3, y + 6)
  } else {
    ctx.moveTo(RX2 + 12, y); ctx.lineTo(RX2 + 3, y - 6); ctx.lineTo(RX2 + 3, y + 6)
  }
  ctx.fill()
  ctx.font = font(9)
  ctx.textAlign = 'center'
  ctx.fillText(side, side === 'UV' ? RX - 7 : RX2 + 7, S2_Y + S2_H + 11)
}

const renderEmission = (ctx, s, { series, upper, element, color }) => {
  const nl = SERIES[series].nl
  const lam = rydbergNm(nl, upper)
  const ePhoton = HC_EV_NM / lam

  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = 'rgba(0,0,0,0.4)'
  ctx.fillRect(0, 0, W, H)

  // ── Energy level diagram ──
  ctx.fillStyle = '#e2e8f0'
  ctx.font = font(11)
  ctx.textAlign = 'left'
  ctx.fillText('H energy levels (log-spaced)', 8, 16)

  const ionY = LV_TOP - 18
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'
  ctx.setLineDash([3, 3])
  ctx.lineWidth = 1
  ctx.beginPath(); ctx.moveTo(LV_X0, ionY); ctx.lineTo(LV_X1, ionY); ctx.stroke()
  ctx.setLineDash([])
  ctx.font = font(9)
  ctx.fillStyle = 'rgba(226,232,240,0.6)'
  ctx.fillText('n=∞', 10, ionY + 3)
  ctx.fillText('0 eV', LV_X1 + 4, ionY + 3)

  for (let n = 1; n <= N_MAX; n++) {
    const y = levelY(n)
    const active = n === upper || n === nl
    ctx.strokeStyle = active ? color : 'rgba(255,255,255,0.35)'
    ctx.lineWidth = active ? 2 : 1
    ctx.beginPath(); ctx.moveTo(LV_X0, y); ctx.lineTo(LV_X1, y); ctx.stroke()
    ctx.fillStyle = active ? color : 'rgba(226,232,240,0.7)'
    ctx.font = font(10)
    ctx.textAlign = 'left'
    ctx.fillText(`n=${n}`, 8, y + 3)
    ctx.font = font(9)
    ctx.fillText(`${levelEnergy(n).toFixed(2)} eV`, LV_X1 + 4, y + 3)
  }

  const yU = levelY(upper), yL = levelY(nl)
  const t = s.t
  let eY = yU
  if (t >= T_EXCITED) eY = t < T_EXCITED + T_DROP ? yU + ((t - T_EXCITED) / T_DROP) * (yL - yU) : yL

  // Transition arrow (fades in once the drop starts)
  if (t >= T_EXCITED) {
    ctx.strokeStyle = color + '90'
    ctx.fillStyle = color + '90'
    ctx.lineWidth = 1.5
    const ax = E_X - 14
    ctx.beginPath(); ctx.moveTo(ax, yU); ctx.lineTo(ax, yL - 5); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(ax, yL); ctx.lineTo(ax - 4, yL - 7); ctx.lineTo(ax + 4, yL - 7); ctx.fill()
  }

  // Electron
  ctx.beginPath()
  ctx.arc(E_X, eY, 5, 0, Math.PI * 2)
  ctx.fillStyle = '#ffffff'
  ctx.shadowColor = color
  ctx.shadowBlur = t < T_EXCITED ? 14 : 6
  ctx.fill()
  ctx.shadowBlur = 0

  // ── Spectrum panel ──
  ctx.textAlign = 'left'
  ctx.font = font(10)
  ctx.fillStyle = '#e2e8f0'
  ctx.fillText('Visible spectrum (nm)', RX, S1_Y - 6)
  ctx.imageSmoothingEnabled = true
  ctx.drawImage(getSpectrumStrip(), RX, S1_Y, RX2 - RX, S1_H)
  ctx.font = font(9)
  ctx.textAlign = 'center'
  ctx.fillStyle = 'rgba(226,232,240,0.7)'
  for (let nm = 400; nm <= 700; nm += 100) {
    const x = nmX(nm)
    ctx.fillRect(x - 0.5, S1_Y + S1_H, 1, 3)
    ctx.fillText(String(nm), x, S1_Y + S1_H + 12)
  }

  ctx.textAlign = 'left'
  ctx.font = font(10)
  ctx.fillStyle = '#e2e8f0'
  ctx.fillText(`H emission – ${SERIES[series].name} series`, RX, S2_Y - 6)
  ctx.fillStyle = '#000'
  ctx.fillRect(RX, S2_Y, RX2 - RX, S2_H)
  ctx.strokeStyle = 'rgba(255,255,255,0.2)'
  ctx.lineWidth = 1
  ctx.strokeRect(RX + 0.5, S2_Y + 0.5, RX2 - RX - 1, S2_H - 1)

  let anyUV = false, anyIR = false
  s.seen.forEach(nu => {
    const l = rydbergNm(nl, nu)
    if (l < VIS_MIN) anyUV = true
    else if (l > VIS_MAX) anyIR = true
    else drawSpectralLine(ctx, l, S2_Y, S2_H, nu === upper ? 3 : 2)
  })
  drawEdgeMarker(ctx, 'UV', anyUV)
  drawEdgeMarker(ctx, 'IR', anyIR)

  // Photon in flight
  const tFlight = t - T_EXCITED - T_DROP
  if (tFlight >= 0 && tFlight < T_FLIGHT) {
    const tgt = lineTarget(lam)
    const f = tFlight / T_FLIGHT
    drawPhoton(ctx, E_X + 12, yL, tgt.x, tgt.y, f, lam, tFlight * 25)
  }

  // Readouts
  const visible = lam >= VIS_MIN && lam <= VIS_MAX
  ctx.textAlign = 'left'
  ctx.font = font(11)
  ctx.fillStyle = color
  ctx.fillText(`n=${upper} → n=${nl}`, RX, 146)
  ctx.fillStyle = '#e2e8f0'
  ctx.font = font(10)
  ctx.fillText(`1/λ = R_H(1/${nl}² − 1/${upper}²)`, RX, 162)
  ctx.fillStyle = photonColor(lam)
  ctx.font = font(11)
  ctx.fillText(`λ = ${lam.toFixed(1)} nm  (${visible ? colourName(lam) : lam < VIS_MIN ? 'UV' : 'IR'})`, RX, 178)
  ctx.fillStyle = '#e2e8f0'
  ctx.fillText(`E = hc/λ = ${ePhoton.toFixed(2)} eV`, RX, 194)
  if (!visible) {
    ctx.font = font(9)
    ctx.fillStyle = 'rgba(226,232,240,0.6)'
    ctx.fillText(lam < VIS_MIN ? 'Outside visible range (ultraviolet)' : 'Outside visible range (infrared)', RX, 207)
  }

  // Element fingerprint
  const el = ELEMENTS[element]
  ctx.font = font(10)
  ctx.fillStyle = '#e2e8f0'
  ctx.fillText(`Fingerprint: ${el.label}`, RX, S3_Y - 6)
  ctx.fillStyle = '#000'
  ctx.fillRect(RX, S3_Y, RX2 - RX, S3_H)
  ctx.strokeStyle = 'rgba(255,255,255,0.2)'
  ctx.strokeRect(RX + 0.5, S3_Y + 0.5, RX2 - RX - 1, S3_H - 1)
  el.lines.forEach(l => drawSpectralLine(ctx, l, S3_Y, S3_H, 1.5))
  ctx.font = font(9)
  ctx.fillStyle = 'rgba(226,232,240,0.6)'
  ctx.fillText(el.note, RX, S3_Y + S3_H + 13)
}

// ─── Beer–Lambert rendering ─────────────────────────────────────────────────
const cuvetteGeom = l => {
  const w = 14 + l * 20
  return { left: CUV_CX - w / 2, right: CUV_CX + w / 2, w }
}
const newPhoton = x => ({ x, dy: (Math.random() - 0.5) * BEAM_H * 0.7, u: 1 - Math.random() })
const makePhotons = () =>
  Array.from({ length: N_PHOTONS }, (_, i) => newPhoton(LAMP_X + 12 + (i * (DET_X - LAMP_X - 12)) / N_PHOTONS))

const renderBeer = (ctx, photons, { c, l, eps, color }) => {
  const A = eps * l * c
  const T = Math.pow(10, -A)
  const { left, right, w } = cuvetteGeom(l)

  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = 'rgba(0,0,0,0.4)'
  ctx.fillRect(0, 0, W, H)

  ctx.fillStyle = '#e2e8f0'
  ctx.font = font(11)
  ctx.textAlign = 'left'
  ctx.fillText('Lamp → sample cuvette → detector', 8, 16)

  // Lamp
  const lampGrad = ctx.createRadialGradient(LAMP_X, BEAM_Y, 0, LAMP_X, BEAM_Y, 16)
  lampGrad.addColorStop(0, '#ffffff')
  lampGrad.addColorStop(0.5, '#fff6c0')
  lampGrad.addColorStop(1, 'rgba(255,246,192,0)')
  ctx.fillStyle = lampGrad
  ctx.beginPath(); ctx.arc(LAMP_X, BEAM_Y, 16, 0, Math.PI * 2); ctx.fill()
  ctx.font = font(9)
  ctx.textAlign = 'center'
  ctx.fillStyle = 'rgba(226,232,240,0.7)'
  ctx.fillText('I₀', LAMP_X, BEAM_Y + 30)

  // Beam: incident, inside (exponential decay), transmitted
  const by = BEAM_Y - BEAM_H / 2
  const I0_ALPHA = 0.55
  ctx.fillStyle = `rgba(255,250,220,${I0_ALPHA})`
  ctx.fillRect(LAMP_X + 10, by, left - LAMP_X - 10, BEAM_H)
  const g = ctx.createLinearGradient(left, 0, right, 0)
  for (let i = 0; i <= 4; i++) g.addColorStop(i / 4, `rgba(255,250,220,${I0_ALPHA * Math.pow(10, (-A * i) / 4)})`)
  ctx.fillStyle = g
  ctx.fillRect(left, by, w, BEAM_H)
  ctx.fillStyle = `rgba(255,250,220,${I0_ALPHA * T})`
  ctx.fillRect(right, by, DET_X - right, BEAM_H)

  // Cuvette with solution (tint ∝ concentration)
  const tint = Math.round(clamp(0.08 + 0.55 * (c / C_MAX), 0, 1) * 255).toString(16).padStart(2, '0')
  ctx.fillStyle = color + tint
  ctx.fillRect(left, BEAM_Y - 32, w, 72)
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(left, BEAM_Y - 45); ctx.lineTo(left, BEAM_Y + 40); ctx.lineTo(right, BEAM_Y + 40); ctx.lineTo(right, BEAM_Y - 45)
  ctx.stroke()
  // path-length dimension
  ctx.strokeStyle = 'rgba(226,232,240,0.6)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(left, BEAM_Y + 50); ctx.lineTo(right, BEAM_Y + 50)
  ctx.moveTo(left, BEAM_Y + 46); ctx.lineTo(left, BEAM_Y + 54)
  ctx.moveTo(right, BEAM_Y + 46); ctx.lineTo(right, BEAM_Y + 54)
  ctx.stroke()
  ctx.fillStyle = 'rgba(226,232,240,0.8)'
  ctx.fillText(`l = ${l.toFixed(1)} cm`, CUV_CX, BEAM_Y + 64)

  // Photons: each is absorbed at the depth where 10^(−A·depth) drops below its random u
  photons.forEach(p => {
    const frac = A > 0 ? -Math.log10(p.u) / A : Infinity
    const absorbX = left + frac * w
    const absorbed = frac < 1 && p.x > absorbX
    if (absorbed) {
      const since = p.x - absorbX
      if (since < 10) {
        ctx.fillStyle = `rgba(255,107,107,${0.8 * (1 - since / 10)})`
        ctx.beginPath(); ctx.arc(absorbX, BEAM_Y + p.dy, 2 + since * 0.3, 0, Math.PI * 2); ctx.fill()
      }
      return
    }
    ctx.fillStyle = '#fffbe0'
    ctx.beginPath(); ctx.arc(p.x, BEAM_Y + p.dy, 1.8, 0, Math.PI * 2); ctx.fill()
  })

  // Detector
  ctx.fillStyle = '#334155'
  ctx.fillRect(DET_X, BEAM_Y - 22, 14, 44)
  ctx.fillStyle = color
  ctx.fillRect(DET_X + 3, BEAM_Y + 19 - 38 * T, 8, 38 * T)
  ctx.fillStyle = 'rgba(226,232,240,0.7)'
  ctx.fillText('I', DET_X + 7, BEAM_Y + 34)

  // Readouts
  const aStr = A > A_SHOW_MAX ? `> ${A_SHOW_MAX}` : A.toFixed(3)
  const pct = T * 100
  const pctStr = pct < 0.01 ? '< 0.01' : pct >= 10 ? pct.toFixed(1) : pct.toPrecision(3)
  ctx.textAlign = 'left'
  ctx.font = font(11)
  ctx.fillStyle = color
  ctx.fillText(`A = εlc = ${eps} × ${l.toFixed(1)} × ${sci(c)} = ${aStr}`, 10, 190)
  ctx.fillStyle = '#e2e8f0'
  ctx.fillText(`T = I/I₀ = 10^(−A)   →   %T = ${pctStr} %`, 10, 208)

  // %T bar
  ctx.fillStyle = 'rgba(255,255,255,0.1)'
  ctx.fillRect(10, 218, 270, 10)
  ctx.fillStyle = '#00ff88'
  ctx.fillRect(10, 218, 270 * T, 10)
  ctx.font = font(9)
  ctx.fillStyle = 'rgba(226,232,240,0.6)'
  ctx.fillText('0 %', 10, 240)
  ctx.textAlign = 'right'
  ctx.fillText('100 % transmitted', 280, 240)

  if (A > 2) {
    ctx.textAlign = 'left'
    ctx.fillStyle = '#ffd93d'
    ctx.font = font(10)
    ctx.fillText('A > 2: < 1 % of light reaches the detector — readings become unreliable.', 10, 266)
  }

  // ── A vs c plot ──
  const PX0 = 322, PX1 = 448, PY0 = 40, PY1 = 160
  const slope = eps * l // A per mol/L
  const yMax = clamp(Math.ceil(slope * C_MAX * 2) / 2, 0.5, 3)
  const px = cc => PX0 + (cc / C_MAX) * (PX1 - PX0)
  const py = a => PY1 - (a / yMax) * (PY1 - PY0)

  ctx.textAlign = 'left'
  ctx.font = font(10)
  ctx.fillStyle = '#e2e8f0'
  ctx.fillText('A vs c  (ε, l fixed)', PX0 - 22, 28)
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(PX0, PY0); ctx.lineTo(PX0, PY1); ctx.lineTo(PX1, PY1)
  ctx.stroke()
  if (yMax > 1) {
    ctx.setLineDash([2, 3])
    ctx.strokeStyle = 'rgba(255,217,61,0.4)'
    ctx.beginPath(); ctx.moveTo(PX0, py(1)); ctx.lineTo(PX1, py(1)); ctx.stroke()
    ctx.setLineDash([])
  }
  ctx.font = font(9)
  ctx.fillStyle = 'rgba(226,232,240,0.7)'
  ctx.textAlign = 'right'
  ctx.fillText('0', PX0 - 4, PY1 + 3)
  ctx.fillText(yMax.toFixed(1), PX0 - 4, PY0 + 3)
  if (yMax > 1) ctx.fillText('1', PX0 - 4, py(1) + 3)
  ctx.textAlign = 'center'
  ctx.fillText('0', PX0, PY1 + 12)
  ctx.fillText(sci(C_MAX, 0), PX1 - 6, PY1 + 12)
  ctx.fillText('c (mol/L)', (PX0 + PX1) / 2, PY1 + 24)
  ctx.save()
  ctx.translate(PX0 - 24, (PY0 + PY1) / 2)
  ctx.rotate(-Math.PI / 2)
  ctx.fillText('A', 0, 0)
  ctx.restore()

  // Line A = εl·c, clipped to the plot
  const cEnd = Math.min(C_MAX, yMax / slope)
  ctx.strokeStyle = color
  ctx.lineWidth = 2
  ctx.beginPath(); ctx.moveTo(px(0), py(0)); ctx.lineTo(px(cEnd), py(slope * cEnd)); ctx.stroke()

  // Current point
  const clipped = A > yMax
  const ptY = py(Math.min(A, yMax))
  ctx.beginPath()
  ctx.arc(px(c), ptY, 4.5, 0, Math.PI * 2)
  ctx.fillStyle = clipped ? '#ffd93d' : '#ffffff'
  ctx.shadowColor = color
  ctx.shadowBlur = 8
  ctx.fill()
  ctx.shadowBlur = 0
  if (clipped) {
    ctx.fillStyle = '#ffd93d'
    ctx.textAlign = 'center'
    ctx.fillText('▲ off scale', clamp(px(c), PX0 + 24, PX1 - 20), PY0 + 12)
  }
}

// ─── Component ──────────────────────────────────────────────────────────────
const labelStyle = color => ({ fontSize: '0.72rem', color, display: 'block', marginBottom: '0.1rem' })
const selectStyle = color => ({
  width: '100%', background: 'rgba(0,0,0,0.4)', color: '#e2e8f0', border: `1px solid ${color}55`,
  borderRadius: 6, fontSize: '0.75rem', padding: '0.2rem 0.3rem',
})

const SpectroscopySim = ({ color = '#00d4ff' }) => {
  const canvasRef = useRef(null)

  const [mode, setMode] = useState('emission')
  const [running, setRunning] = useState(true)

  const [series, setSeries] = useState(1) // Balmer
  const [upper, setUpper] = useState(3)
  const [element, setElement] = useState('H')

  const [c, setC] = useState(2.5e-4)
  const [l, setL] = useState(1.0)
  const [eps, setEps] = useState(5000)

  const emRef = useRef({ t: 0, seen: new Set() })
  const beerRef = useRef(null)

  // New series: forget previously observed lines
  useEffect(() => {
    emRef.current.seen = new Set()
  }, [series])

  // New transition: restart the emission cycle
  useEffect(() => {
    emRef.current.t = 0
  }, [series, upper])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = setupCanvas(canvas, W, H)

    if (!beerRef.current) beerRef.current = makePhotons()

    const emParams = { series, upper, element, color }
    const beerParams = { c, l, eps, color }
    const nu = upper
    const render = () =>
      mode === 'emission' ? renderEmission(ctx, emRef.current, emParams) : renderBeer(ctx, beerRef.current, beerParams)

    // Paused emission view shows the completed transition
    if (!running && mode === 'emission') {
      if (emRef.current.t < T_ARRIVE) emRef.current.t = T_ARRIVE
      emRef.current.seen.add(nu)
    }
    render()
    if (!running) return

    const span = DET_X - LAMP_X - 12
    let raf
    let last = performance.now()
    const frame = now => {
      const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05)
      last = now
      if (mode === 'emission') {
        const s = emRef.current
        s.t += dt
        if (s.t >= T_ARRIVE) s.seen.add(nu)
        if (s.t >= CYCLE) s.t -= CYCLE
      } else {
        beerRef.current.forEach(p => {
          p.x += PHOTON_SPEED * dt
          if (p.x > DET_X) Object.assign(p, newPhoton(p.x - span))
        })
      }
      render()
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [mode, running, series, upper, element, c, l, eps, color])

  const nl = SERIES[series].nl
  const segBtn = active => ({
    flex: 1, padding: '0.3rem 0.5rem', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 700,
    border: `1px solid ${color}`, background: active ? color : 'transparent', color: active ? '#050811' : color,
  })

  return (
    <div>
      <div style={{ display: 'flex', marginBottom: '0.5rem', borderRadius: 16, overflow: 'hidden' }}>
        <button onClick={() => setMode('emission')} style={{ ...segBtn(mode === 'emission'), borderRadius: '16px 0 0 16px' }}>
          Emission lines
        </button>
        <button onClick={() => setMode('beer')} style={{ ...segBtn(mode === 'beer'), borderRadius: '0 16px 16px 0' }}>
          Beer–Lambert
        </button>
      </div>

      <canvas ref={canvasRef} style={canvasStyle(W, H)} />

      {mode === 'emission' ? (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
          <div>
            <label style={labelStyle(color)}>Series (n_lower = {nl})</label>
            <select value={series} style={selectStyle(color)}
              onChange={e => {
                const i = +e.target.value
                setSeries(i)
                setUpper(u => Math.max(u, SERIES[i].nl + 1))
              }}>
              {SERIES.map((sr, i) => <option key={sr.name} value={i}>{sr.name}</option>)}
            </select>
          </div>
          <div>
            <label style={labelStyle(color)}>Upper level: n = {upper}</label>
            <input type="range" min={nl + 1} max={N_MAX} step={1} value={upper}
              onChange={e => setUpper(+e.target.value)} style={{ width: '100%', accentColor: color }} />
          </div>
          <div>
            <label style={labelStyle(color)}>Element fingerprint</label>
            <select value={element} onChange={e => setElement(e.target.value)} style={selectStyle(color)}>
              {Object.keys(ELEMENTS).map(k => <option key={k} value={k}>{ELEMENTS[k].label}</option>)}
            </select>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', marginTop: '0.5rem' }}>
          <div>
            <label style={labelStyle(color)}>c = {sci(c)} mol/L</label>
            <input type="range" min={0} max={C_MAX} step={1e-5} value={c}
              onChange={e => setC(+e.target.value)} style={{ width: '100%', accentColor: color }} />
          </div>
          <div>
            <label style={labelStyle(color)}>l = {l.toFixed(1)} cm</label>
            <input type="range" min={0.1} max={5} step={0.1} value={l}
              onChange={e => setL(+e.target.value)} style={{ width: '100%', accentColor: color }} />
          </div>
          <div>
            <label style={labelStyle(color)}>ε = {eps} L·mol⁻¹·cm⁻¹</label>
            <input type="range" min={100} max={20000} step={100} value={eps}
              onChange={e => setEps(+e.target.value)} style={{ width: '100%', accentColor: color }} />
          </div>
        </div>
      )}

      <button onClick={() => setRunning(r => !r)}
        style={{ marginTop: '0.5rem', padding: '0.35rem 1rem', borderRadius: 16, cursor: 'pointer', border: 'none', background: color, color: '#050811', fontWeight: 700, fontSize: '0.8rem', width: '100%' }}>
        {running ? '⏹ Pause' : mode === 'emission' ? '▶ Animate Emission' : '▶ Animate Beam'}
      </button>
    </div>
  )
}

export default SpectroscopySim

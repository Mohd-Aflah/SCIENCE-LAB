import React, { useState } from 'react'
import { motion } from 'framer-motion'
import useDismissable from '../../hooks/useDismissable'

// Factors convert a unit to the SI base of its quantity. Temperature is affine, so it gets functions.
const QUANTITIES = {
  Length: { m: 1, km: 1e3, cm: 1e-2, mm: 1e-3, 'µm': 1e-6, nm: 1e-9, 'Å': 1e-10, in: 0.0254, ft: 0.3048, mi: 1609.344, AU: 1.495978707e11, ly: 9.4607304725808e15, pc: 3.085677581491367e16 },
  Mass: { kg: 1, g: 1e-3, mg: 1e-6, t: 1e3, lb: 0.45359237, oz: 0.028349523125, u: 1.66053906660e-27 },
  Time: { s: 1, ms: 1e-3, 'µs': 1e-6, ns: 1e-9, min: 60, h: 3600, day: 86400, yr: 31557600 },
  Energy: { J: 1, kJ: 1e3, cal: 4.184, kcal: 4184, eV: 1.602176634e-19, keV: 1.602176634e-16, MeV: 1.602176634e-13, kWh: 3.6e6, erg: 1e-7, BTU: 1055.05585 },
  Pressure: { Pa: 1, kPa: 1e3, MPa: 1e6, bar: 1e5, atm: 101325, mmHg: 133.322387415, Torr: 101325 / 760, psi: 6894.757293168 },
  Speed: { 'm/s': 1, 'km/h': 1 / 3.6, mph: 0.44704, knot: 1852 / 3600, c: 299792458 },
  Angle: { rad: 1, deg: Math.PI / 180, grad: Math.PI / 200, rev: 2 * Math.PI },
  Temperature: {
    K: { to: v => v, from: v => v },
    '°C': { to: v => v + 273.15, from: v => v - 273.15 },
    '°F': { to: v => (v - 32) * 5 / 9 + 273.15, from: v => (v - 273.15) * 9 / 5 + 32 },
  },
}

const DEFAULTS = {
  Length: ['m', 'ft'], Mass: ['kg', 'lb'], Time: ['h', 's'], Energy: ['eV', 'J'],
  Pressure: ['atm', 'kPa'], Speed: ['km/h', 'm/s'], Angle: ['deg', 'rad'], Temperature: ['°C', '°F'],
}

const convert = (quantity, value, from, to) => {
  const units = QUANTITIES[quantity]
  if (quantity === 'Temperature') return units[to].from(units[from].to(value))
  return (value * units[from]) / units[to]
}

const format = (n) => {
  if (!Number.isFinite(n)) return '—'
  if (n === 0) return '0'
  const abs = Math.abs(n)
  if (abs >= 1e9 || abs < 1e-4) return n.toExponential(6).replace(/\.?0+e/, 'e')
  return String(parseFloat(n.toPrecision(10)))
}

const UnitConverter = ({ color = '#00d4ff', onClose }) => {
  const [quantity, setQuantity] = useState('Length')
  const [from, setFrom] = useState(DEFAULTS.Length[0])
  const [to, setTo] = useState(DEFAULTS.Length[1])
  const [input, setInput] = useState('1')

  useDismissable(true, () => onClose?.())

  const pickQuantity = (q) => {
    setQuantity(q)
    setFrom(DEFAULTS[q][0])
    setTo(DEFAULTS[q][1])
  }

  // Strict parse: "12abc" is invalid instead of silently becoming 12; "1,5" is accepted as 1.5
  const value = Number(input.trim().replace(',', '.'))
  const valid = input.trim() !== '' && Number.isFinite(value)
  const result = valid ? convert(quantity, value, from, to) : NaN
  const units = Object.keys(QUANTITIES[quantity])

  // Quick reference: 1 `from` expressed in every other unit
  const table = units.filter(u => u !== from).map(u => [u, convert(quantity, valid ? value : 1, from, u)])

  const field = {
    width: '100%', padding: '0.5rem 0.6rem', borderRadius: 8, border: '1px solid var(--border)',
    background: 'var(--panel)', color: 'var(--text)', fontSize: '0.9rem', minWidth: 0,
  }

  return (
    <motion.div
      role="dialog"
      aria-label="Unit converter"
      initial={{ opacity: 0, scale: 0.9, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9, y: 20 }}
      onClick={e => e.stopPropagation()}
      style={{
        width: 340, maxWidth: 'calc(100vw - 2rem)', background: 'var(--panel)', border: '1px solid var(--border)',
        borderRadius: 16, overflowX: 'hidden', overflowY: 'auto', maxHeight: 'calc(100dvh - 6rem)',
        boxShadow: '0 10px 40px -10px var(--shadow)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 1rem', borderBottom: '1px solid var(--border)', background: 'var(--bg)' }}>
        <div style={{ color, fontWeight: 600, fontSize: '0.85rem' }}>📏 Unit Converter</div>
        <button onClick={onClose} aria-label="Close unit converter" style={{ background: 'none', border: 'none', color: 'var(--text)', opacity: 0.6, cursor: 'pointer', padding: 0 }}>✕</button>
      </div>

      <div style={{ padding: '0.75rem 1rem', display: 'flex', flexWrap: 'wrap', gap: '0.3rem', borderBottom: '1px solid var(--border)' }}>
        {Object.keys(QUANTITIES).map(q => (
          <button
            key={q}
            onClick={() => pickQuantity(q)}
            aria-pressed={quantity === q}
            style={{
              padding: '0.25rem 0.6rem', borderRadius: 12, cursor: 'pointer', fontSize: '0.72rem',
              border: `1px solid ${quantity === q ? color : 'var(--border)'}`,
              background: quantity === q ? `${color}25` : 'transparent',
              color: quantity === q ? color : 'var(--text)', fontWeight: quantity === q ? 600 : 400,
            }}
          >
            {q}
          </button>
        ))}
      </div>

      <div style={{ padding: '1rem', display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: '0.5rem', alignItems: 'end' }}>
        <label style={{ fontSize: '0.7rem', opacity: 0.7, display: 'grid', gap: '0.25rem' }}>
          Value
          <input style={field} inputMode="decimal" value={input} onChange={e => setInput(e.target.value)} aria-label="Value to convert" />
        </label>
        <span />
        <div style={{ fontSize: '0.7rem', opacity: 0.7 }}>Result</div>

        <select style={field} value={from} onChange={e => setFrom(e.target.value)} aria-label="From unit">
          {units.map(u => <option key={u} value={u}>{u}</option>)}
        </select>
        <button
          onClick={() => { setFrom(to); setTo(from) }}
          aria-label="Swap units"
          title="Swap units"
          style={{ padding: '0.45rem 0.5rem', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)', color, cursor: 'pointer' }}
        >
          ⇄
        </button>
        <select style={field} value={to} onChange={e => setTo(e.target.value)} aria-label="To unit">
          {units.map(u => <option key={u} value={u}>{u}</option>)}
        </select>
      </div>

      <div style={{ margin: '0 1rem', padding: '0.75rem', borderRadius: 10, background: 'var(--bg)', border: '1px solid var(--border)', textAlign: 'right' }} aria-live="polite">
        <div style={{ fontSize: '0.75rem', opacity: 0.7 }}>{valid ? `${format(value)} ${from} =` : 'Enter a number'}</div>
        <div style={{ fontSize: '1.5rem', fontWeight: 700, color, wordBreak: 'break-all' }}>{format(result)} {valid ? to : ''}</div>
      </div>

      <div style={{ padding: '0.75rem 1rem 1rem', maxHeight: 150, overflowY: 'auto', fontSize: '0.74rem' }}>
        {table.map(([u, v]) => (
          <div key={u} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.2rem 0', borderBottom: '1px solid var(--border)' }}>
            <span style={{ opacity: 0.7 }}>{u}</span>
            <span style={{ fontFamily: 'monospace' }}>{format(v)}</span>
          </div>
        ))}
      </div>
    </motion.div>
  )
}

export default UnitConverter

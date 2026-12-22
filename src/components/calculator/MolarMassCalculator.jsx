import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import useDismissable from '../../hooks/useDismissable'
import { periodicTable } from '../../data/elementsData'
import { atomicMass } from '../../data/atomicMasses'
import { parseFormula, hillOrder, formulaParts } from '../science/simulations/chem3d/formula'
import { resolveInput } from '../science/simulations/chem3d/names'

const Z_BY_SYMBOL = new Map(periodicTable.map(el => [el.symbol, el.atomic]))
const NAME_BY_SYMBOL = new Map(periodicTable.map(el => [el.symbol, el.name]))
const N_A = 6.02214076e23

const fmt = (n, digits = 4) => {
  if (!Number.isFinite(n)) return '—'
  if (n !== 0 && (Math.abs(n) >= 1e6 || Math.abs(n) < 1e-3)) {
    const [m, e] = n.toExponential(3).split('e')
    return `${m} × 10${e.replace('+', '').replace(/-?\d+/, x => x.split('').map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c] ?? '⁻').join(''))}`
  }
  return String(parseFloat(n.toPrecision(digits + 2)))
}

// Hydrates / adducts: "CuSO4·5H2O" (also "." "*" "•") = CuSO4 + 5 × H2O
const parseWithHydrates = (formula) => {
  const parts = String(formula).split(/[·.*•]/)
  if (parts.length === 1) return parseFormula(formula)
  const totals = new Map()
  for (const part of parts) {
    const m = /^\s*(\d*)\s*(.+)$/.exec(part)
    if (!m) return null
    const parsed = parseFormula(m[2])
    if (!parsed) return null
    const k = m[1] ? parseInt(m[1], 10) : 1
    parsed.forEach(p => totals.set(p.symbol, (totals.get(p.symbol) || 0) + p.count * k))
  }
  return [...totals].map(([symbol, count]) => ({ symbol, count }))
}

const Formula = ({ text }) => (
  <>{formulaParts(text).map((p, i) => (p.sub ? <sub key={i}>{p.text}</sub> : <span key={i}>{p.text}</span>))}</>
)

/** Molar mass, percent composition and grams ↔ moles ↔ particles for any formula or common name. */
const MolarMassCalculator = ({ color = '#00ff88', onClose }) => {
  const [input, setInput] = useState('H2SO4')
  const [grams, setGrams] = useState('10')
  useDismissable(true, () => onClose?.())

  const result = useMemo(() => {
    const text = input.trim()
    if (!text) return null
    const { formula, entry } = resolveInput(text)
    const parsed = parseWithHydrates(formula)
    if (!parsed) return { error: 'Not a valid formula or known name' }
    const unknown = parsed.find(p => !Z_BY_SYMBOL.has(p.symbol))
    if (unknown) return { error: `Unknown element “${unknown.symbol}”` }
    const rows = hillOrder(parsed).map(p => {
      const m = atomicMass(Z_BY_SYMBOL.get(p.symbol))
      return { ...p, name: NAME_BY_SYMBOL.get(p.symbol), each: m, total: m * p.count }
    })
    const M = rows.reduce((s, r) => s + r.total, 0)
    return { formula, name: entry?.name, rows, M }
  }, [input])

  const g = Number(grams.trim().replace(',', '.'))
  const gramsValid = grams.trim() !== '' && Number.isFinite(g) && g >= 0
  const mol = result?.M && gramsValid ? g / result.M : NaN

  const field = {
    width: '100%', padding: '0.5rem 0.6rem', borderRadius: 8, border: '1px solid var(--border)',
    background: 'var(--panel)', color: 'var(--text)', fontSize: '0.9rem', minWidth: 0,
  }

  return (
    <motion.div
      role="dialog"
      aria-label="Molar mass calculator"
      initial={{ opacity: 0, scale: 0.9, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9, y: 20 }}
      onClick={e => e.stopPropagation()}
      style={{
        width: 340, maxWidth: 'calc(100vw - 2rem)', maxHeight: 'calc(100dvh - 6rem)', overflowY: 'auto',
        background: 'var(--panel)', border: '1px solid var(--border)', borderRadius: 16,
        boxShadow: '0 10px 40px -10px var(--shadow)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 1rem', borderBottom: '1px solid var(--border)', background: 'var(--bg)' }}>
        <div style={{ color, fontWeight: 600, fontSize: '0.85rem' }}>⚗️ Molar Mass &amp; Moles</div>
        <button onClick={onClose} aria-label="Close molar mass calculator" style={{ background: 'none', border: 'none', color: 'var(--text)', opacity: 0.6, cursor: 'pointer', padding: 0 }}>✕</button>
      </div>

      <div style={{ padding: '0.9rem 1rem', display: 'flex', flexDirection: 'column', gap: '0.7rem', fontSize: '0.85rem' }}>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span style={{ opacity: 0.7, fontSize: '0.75rem' }}>Formula or name (e.g. Ca(OH)2, CuSO4·5H2O, glucose)</span>
          <input style={field} value={input} onChange={e => setInput(e.target.value)} spellCheck={false} autoComplete="off" aria-label="Formula or compound name" />
        </label>

        {result?.error && <div role="alert" style={{ color: '#ef4444', fontSize: '0.8rem' }}>{result.error}</div>}

        {result?.rows && (
          <>
            <div style={{ padding: '0.6rem 0.75rem', borderRadius: 10, background: 'var(--bg)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.75rem', opacity: 0.7 }}>
                {result.name ? `${result.name} · ` : ''}<Formula text={result.formula} />
              </div>
              <div style={{ fontSize: '1.4rem', fontWeight: 700, color }} aria-live="polite">
                M = {result.M.toFixed(3)} g/mol
              </div>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem', fontVariantNumeric: 'tabular-nums' }}>
              <thead>
                <tr style={{ opacity: 0.6, textAlign: 'right' }}>
                  <th style={{ textAlign: 'left', fontWeight: 500 }}>Element</th>
                  <th style={{ fontWeight: 500 }}>n</th>
                  <th style={{ fontWeight: 500 }}>g/mol</th>
                  <th style={{ fontWeight: 500 }}>mass %</th>
                </tr>
              </thead>
              <tbody>
                {result.rows.map(r => (
                  <tr key={r.symbol} style={{ textAlign: 'right', borderTop: '1px solid var(--border)' }}>
                    <td style={{ textAlign: 'left', padding: '3px 0' }} title={r.name}><strong>{r.symbol}</strong> <span style={{ opacity: 0.6 }}>{r.name}</span></td>
                    <td>{r.count}</td>
                    <td>{r.total.toFixed(3)}</td>
                    <td>{((r.total / result.M) * 100).toFixed(2)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ opacity: 0.7, fontSize: '0.75rem' }}>Sample mass m (g)</span>
              <input style={field} inputMode="decimal" value={grams} onChange={e => setGrams(e.target.value)} aria-label="Sample mass in grams" />
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '2px 10px', fontSize: '0.8rem' }}>
              <span style={{ opacity: 0.7 }}>n = m / M</span><strong style={{ textAlign: 'right' }}>{fmt(mol)} mol</strong>
              <span style={{ opacity: 0.7 }}>N = n × Nₐ</span><strong style={{ textAlign: 'right' }}>{fmt(mol * N_A)} particles</strong>
            </div>
          </>
        )}
      </div>
    </motion.div>
  )
}

export default MolarMassCalculator

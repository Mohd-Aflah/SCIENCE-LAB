import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { periodicTable } from '../data/elementsData'
import { MASSES } from '../data/atomicMasses'

const CATEGORIES = {
  alkali: { label: 'Alkali metal', color: '#f97316' },
  alkaline: { label: 'Alkaline earth', color: '#eab308' },
  transition: { label: 'Transition metal', color: '#3b82f6' },
  post: { label: 'Post-transition metal', color: '#14b8a6' },
  metalloid: { label: 'Metalloid', color: '#22c55e' },
  nonmetal: { label: 'Reactive nonmetal', color: '#84cc16' },
  halogen: { label: 'Halogen', color: '#06b6d4' },
  noble: { label: 'Noble gas', color: '#a855f7' },
  lanthanide: { label: 'Lanthanide', color: '#ec4899' },
  actinide: { label: 'Actinide', color: '#f43f5e' },
}

const BLOCK_COLORS = { s: '#f97316', p: '#22c55e', d: '#3b82f6', f: '#ec4899' }

const sets = {
  alkali: [3, 11, 19, 37, 55, 87],
  alkaline: [4, 12, 20, 38, 56, 88],
  noble: [2, 10, 18, 36, 54, 86, 118],
  halogen: [9, 17, 35, 53, 85, 117],
  metalloid: [5, 14, 32, 33, 51, 52],
  nonmetal: [1, 6, 7, 8, 15, 16, 34],
}

const categoryOf = (z, group) => {
  for (const [key, list] of Object.entries(sets)) if (list.includes(z)) return key
  if (z >= 57 && z <= 71) return 'lanthanide'
  if (z >= 89 && z <= 103) return 'actinide'
  if (group >= 3 && group <= 12) return 'transition'
  return 'post'
}

const PERIOD_STARTS = [1, 3, 11, 19, 37, 55, 87, 119]

// Grid position: main table rows 1–7, f-block rows 9–10 (row 8 is a spacer)
const positionOf = (z) => {
  const period = PERIOD_STARTS.findIndex((s, i) => z >= s && z < PERIOD_STARTS[i + 1]) + 1
  const i = z - PERIOD_STARTS[period - 1]
  if (period === 1) return { period, group: z === 1 ? 1 : 18, row: 1, col: z === 1 ? 1 : 18 }
  if (period <= 3) {
    const group = i < 2 ? i + 1 : i + 11
    return { period, group, row: period, col: group }
  }
  if (period <= 5) return { period, group: i + 1, row: period, col: i + 1 }
  // Periods 6–7: La–Yb / Ac–No go to the f-block rows; Lu / Lr sit in group 3
  if (i < 2) return { period, group: i + 1, row: period, col: i + 1 }
  if (i < 16) return { period, group: null, row: period + 3, col: i + 2 }
  const group = i - 13
  return { period, group, row: period, col: group }
}

const AUFBAU = ['1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p', '5s', '4d', '5p', '6s', '4f', '5d', '6p', '7s', '5f', '6d', '7p']
const CAPACITY = { s: 2, p: 6, d: 10, f: 14 }
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹'
const sup = (n) => String(n).split('').map(d => SUP[d]).join('')
const NOBLE_CORES = [[86, 'Rn'], [54, 'Xe'], [36, 'Kr'], [18, 'Ar'], [10, 'Ne'], [2, 'He']]

// Well-known ground-state exceptions to the Aufbau order
const CONFIG_EXCEPTIONS = {
  24: '[Ar] 3d⁵ 4s¹', 29: '[Ar] 3d¹⁰ 4s¹', 41: '[Kr] 4d⁴ 5s¹', 42: '[Kr] 4d⁵ 5s¹', 44: '[Kr] 4d⁷ 5s¹',
  45: '[Kr] 4d⁸ 5s¹', 46: '[Kr] 4d¹⁰', 47: '[Kr] 4d¹⁰ 5s¹', 57: '[Xe] 5d¹ 6s²', 58: '[Xe] 4f¹ 5d¹ 6s²',
  64: '[Xe] 4f⁷ 5d¹ 6s²', 78: '[Xe] 4f¹⁴ 5d⁹ 6s¹', 79: '[Xe] 4f¹⁴ 5d¹⁰ 6s¹', 89: '[Rn] 6d¹ 7s²',
  90: '[Rn] 6d² 7s²', 91: '[Rn] 5f² 6d¹ 7s²', 92: '[Rn] 5f³ 6d¹ 7s²', 93: '[Rn] 5f⁴ 6d¹ 7s²',
  96: '[Rn] 5f⁷ 6d¹ 7s²', 103: '[Rn] 5f¹⁴ 7s² 7p¹',
}

const fill = (z) => {
  const out = []
  let left = z
  for (const orb of AUFBAU) {
    if (left <= 0) break
    const n = Math.min(CAPACITY[orb[1]], left)
    out.push([orb, n])
    left -= n
  }
  return out
}

const electronConfig = (z) => {
  if (CONFIG_EXCEPTIONS[z]) return CONFIG_EXCEPTIONS[z]
  const core = NOBLE_CORES.find(([cz]) => cz < z)
  const full = fill(z)
  const rest = core ? full.slice(fill(core[0]).length) : full
  return `${core ? `[${core[1]}] ` : ''}${rest.map(([o, n]) => o + sup(n)).join(' ')}`
}

const ELEMENTS = periodicTable.map(el => {
  const pos = positionOf(el.atomic)
  return {
    ...el,
    ...pos,
    mass: MASSES[el.atomic - 1],
    category: categoryOf(el.atomic, pos.group ?? 3),
    config: electronConfig(el.atomic),
  }
})

const PeriodicTable = () => {
  // ?z=26 deep-links to an element and the URL follows the selection (shareable)
  const [searchParams, setSearchParams] = useSearchParams()
  const zParam = Number(searchParams.get('z'))
  const [selected, setSelectedState] = useState(() => (Number.isInteger(zParam) && zParam >= 1 && zParam <= 118 ? zParam : 26))
  const gridRef = useRef(null)
  const setSelected = useCallback((next) => {
    setSelectedState(prev => {
      const z = typeof next === 'function' ? next(prev) : next
      return Math.min(118, Math.max(1, z))
    })
  }, [])
  useEffect(() => {
    setSearchParams({ z: String(selected) }, { replace: true })
    // Keep keyboard focus on the selected cell when navigating inside the grid
    const grid = gridRef.current
    if (grid && grid.contains(document.activeElement)) {
      grid.querySelector(`[data-z="${selected}"]`)?.focus()
    }
  }, [selected, setSearchParams])
  const [query, setQuery] = useState('')
  const [colorBy, setColorBy] = useState('category')
  const [hoverCat, setHoverCat] = useState(null)

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return null
    return new Set(ELEMENTS.filter(e =>
      e.name.toLowerCase().includes(q) || e.symbol.toLowerCase() === q || String(e.atomic) === q
    ).map(e => e.atomic))
  }, [query])

  // Jump to the single match so typing a symbol selects it
  useEffect(() => {
    if (matches?.size === 1) setSelected([...matches][0])
  }, [matches, setSelected])

  // Arrow keys move through atomic numbers
  useEffect(() => {
    const onKey = (e) => {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)) return
      if (e.key === 'ArrowRight') setSelected(z => z + 1)
      else if (e.key === 'ArrowLeft') setSelected(z => z - 1)
      else if (e.key === 'Home') setSelected(1)
      else if (e.key === 'End') setSelected(118)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setSelected])

  const el = ELEMENTS[selected - 1]
  const tint = (e) => (colorBy === 'block' ? BLOCK_COLORS[e.block] : CATEGORIES[e.category].color) || '#64748b'
  const dimmed = (e) => (matches && !matches.has(e.atomic)) || (hoverCat && e.category !== hoverCat)

  return (
    <main className="pt-page">
      <header className="pt-header">
        <Link to="/" className="btn">← Home</Link>
        <h1>Periodic Table</h1>
        <input
          type="search"
          className="pt-search"
          placeholder="Search name, symbol or Z…"
          aria-label="Search elements"
          value={query}
          onChange={e => setQuery(e.target.value)}
        />
        <div className="pt-toggle" role="group" aria-label="Colour by">
          {['category', 'block'].map(k => (
            <button key={k} className={colorBy === k ? 'active' : ''} aria-pressed={colorBy === k} onClick={() => setColorBy(k)}>
              {k === 'category' ? 'Category' : 'Block'}
            </button>
          ))}
        </div>
      </header>

      <div className="pt-layout">
        <div className="pt-grid-scroll">
        <div className="pt-grid" ref={gridRef} role="group" aria-label="Periodic table of elements (arrow keys move between elements)">
          {ELEMENTS.map(e => (
            <button
              key={e.atomic}
              data-z={e.atomic}
              tabIndex={selected === e.atomic ? 0 : -1}
              className={`pt-cell${selected === e.atomic ? ' selected' : ''}`}
              style={{
                gridRow: e.row,
                gridColumn: e.col,
                '--tint': tint(e),
                opacity: dimmed(e) ? 0.18 : 1,
              }}
              onClick={() => setSelected(e.atomic)}
              aria-label={`${e.name}, atomic number ${e.atomic}`}
              aria-pressed={selected === e.atomic}
            >
              <span className="pt-z">{e.atomic}</span>
              <span className="pt-sym">{e.symbol}</span>
              <span className="pt-name">{e.name}</span>
            </button>
          ))}
          <div className="pt-f-label" style={{ gridRow: 9, gridColumn: '1 / 3' }}>Lanthanides</div>
          <div className="pt-f-label" style={{ gridRow: 10, gridColumn: '1 / 3' }}>Actinides</div>

          {/* Legend sits in the empty space above the transition metals */}
          <div className="pt-legend" style={{ gridRow: '1 / 4', gridColumn: '3 / 13' }}>
            {colorBy === 'category'
              ? Object.entries(CATEGORIES).map(([k, c]) => (
                <button
                  key={k}
                  onMouseEnter={() => setHoverCat(k)}
                  onMouseLeave={() => setHoverCat(null)}
                  onFocus={() => setHoverCat(k)}
                  onBlur={() => setHoverCat(null)}
                >
                  <i style={{ background: c.color }} />{c.label}
                </button>
              ))
              : Object.entries(BLOCK_COLORS).map(([k, c]) => (
                <span key={k}><i style={{ background: c }} />{k}-block</span>
              ))}
          </div>
        </div>
        </div>

        <aside className="pt-detail" aria-live="polite" style={{ '--tint': tint(el) }}>
          <div className="pt-detail-head">
            <div className="pt-big">
              <span>{el.atomic}</span>
              <strong>{el.symbol}</strong>
            </div>
            <div>
              <h2>{el.name}</h2>
              <p>{CATEGORIES[el.category].label}</p>
            </div>
          </div>
          <dl>
            <dt>Atomic mass</dt><dd>{el.mass} u</dd>
            <dt>Period / Group</dt><dd>{el.period} / {el.group ?? '—'}</dd>
            <dt>Block</dt><dd>{el.block}</dd>
            <dt>Electron config</dt><dd>{el.config}{el.atomic > 103 ? ' (predicted)' : ''}</dd>
            <dt>Valency</dt><dd>{el.valency}</dd>
            <dt>Oxidation states</dt><dd>{el.oxidation}</dd>
            <dt>CPK colour</dt>
            <dd><i className="pt-swatch" style={{ background: el.color }} /> {el.color}</dd>
          </dl>
          <div className="pt-nav">
            <button className="btn" disabled={selected <= 1} onClick={() => setSelected(z => z - 1)}>← Prev</button>
            <button className="btn" disabled={selected >= 118} onClick={() => setSelected(z => z + 1)}>Next →</button>
          </div>
          <Link className="btn btn-success" to="/chemistry-sandbox">Build molecules in 3D →</Link>
        </aside>
      </div>
    </main>
  )
}

export default PeriodicTable

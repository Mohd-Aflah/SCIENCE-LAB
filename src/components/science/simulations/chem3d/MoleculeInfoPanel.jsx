import React from 'react'
import { formulaParts, isCondensed } from './formula.js'

export const Formula = ({ text }) => (
  <span className="chem3d-formula">
    {formulaParts(text).map((p, i) => (p.sub ? <sub key={i}>{p.text}</sub> : <span key={i}>{p.text}</span>))}
  </span>
)

const Row = ({ label, children }) => (
  <div className="chem3d-info-row">
    <span className="chem3d-info-key">{label}</span>
    <span className="chem3d-info-val">{children}</span>
  </div>
)

const POLARITY_CLASS = { Polar: 'is-polar', Nonpolar: 'is-nonpolar', Ionic: 'is-ionic' }

const bondSummary = ({ single, double, triple, delocalised }) =>
  [[single, 'single'], [double, 'double'], [triple, 'triple'], [delocalised, 'delocalised']]
    .filter(([n]) => n > 0)
    .map(([n, kind]) => `${n} ${kind}`)
    .join(', ')

const countOf = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

const MoleculeInfoPanel = ({ molecule, activeAtom, onRemove, onFocus, onClearAtom, compact = false }) => {
  const { info } = molecule.data
  const atom = activeAtom != null ? molecule.data.atoms[activeAtom] : null
  return (
    <section className="chem3d-info" aria-label="Selected molecule">
      <header className="chem3d-info-head">
        <div>
          <div className="chem3d-info-name">{info.name || 'Unnamed compound'}</div>
          <div className="chem3d-info-formula"><Formula text={info.formula} /></div>
        </div>
        <div className="chem3d-info-actions">
          <button type="button" className="chem3d-chip" onClick={() => onFocus(molecule.id)} title="Centre the camera on this molecule (or double-click it)">◎ Focus</button>
          <button type="button" className="chem3d-chip is-danger" onClick={() => onRemove(molecule.id)} title="Remove this molecule">✕ Remove</button>
        </div>
      </header>

      {compact ? (
        // Phones: the essentials only
        <>
          <Row label="Molar mass"><strong>{info.molarMass.toFixed(2)}</strong> g/mol</Row>
          <Row label="Shape">{info.shape}</Row>
          <Row label="Polarity">
            <span className={`chem3d-pill ${POLARITY_CLASS[info.polarity.label] || ''}`}>{info.polarity.label}</span>
          </Row>
        </>
      ) : <>
      <Row label="Molar mass"><strong>{info.molarMass.toFixed(2)}</strong> g/mol</Row>
      {isCondensed(info.formula) && <Row label="Molecular (Hill)"><Formula text={info.hill} /></Row>}

      <div className="chem3d-comp" role="img" aria-label={info.composition.map(c => `${c.symbol} ${c.percent.toFixed(1)}%`).join(', ')}>
        {info.composition.map(c => (
          <span key={c.symbol} style={{ flexGrow: c.percent, background: c.color }} title={`${c.symbol}: ${c.percent.toFixed(2)}% by mass`} />
        ))}
      </div>
      <div className="chem3d-comp-legend">
        {info.composition.map(c => (
          <span key={c.symbol}><i style={{ background: c.color }} />{c.symbol} {c.percent.toFixed(1)}%</span>
        ))}
      </div>

      <Row label="Geometry">{info.shape}</Row>
      <Row label="VSEPR">{info.axe}</Row>
      <Row label="Bond angle">{info.angle}</Row>
      <Row label="Hybridization">{info.hybridization}</Row>
      {info.hybridNote && <div className="chem3d-info-note">{info.hybridNote}</div>}
      <Row label="Polarity">
        <span className={`chem3d-pill ${POLARITY_CLASS[info.polarity.label] || ''}`}>{info.polarity.label}</span>
      </Row>
      <div className="chem3d-info-note">{info.polarity.reason}</div>
      <Row label="Atoms / bonds">{countOf(info.atomCount, 'atom')} · {countOf(info.bondCount, 'bond')}</Row>
      {info.bondCount > 0 && <div className="chem3d-info-note">{bondSummary(info.bondCounts)}</div>}

      {info.notes.map((n, i) => (
        <div key={i} className={`chem3d-info-callout${info.approximate ? ' is-warn' : ''}`}>{n}</div>
      ))}

      {atom && (
        <div className="chem3d-atom-card">
          <div className="chem3d-atom-head">
            <span className="chem3d-atom-swatch" style={{ background: atom.color }} />
            <strong>{atom.data.atomic}. {atom.data.name} ({atom.symbol})</strong>
            <button type="button" className="chem3d-x" onClick={onClearAtom} aria-label="Close atom details">✕</button>
          </div>
          <div className="chem3d-atom-grid">
            {atom.data.valency != null && <><span>Valency</span><span>{atom.data.valency}</span></>}
            {atom.data.oxidation != null && <><span>Oxidation</span><span>{atom.data.oxidation}</span></>}
            {atom.data.electrons != null && <><span>Electrons</span><span>{atom.data.electrons}</span></>}
            {atom.data.block != null && <><span>Block</span><span>{atom.data.block}</span></>}
          </div>
        </div>
      )}
      </>}
    </section>
  )
}

export default MoleculeInfoPanel

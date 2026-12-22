import React from 'react'
import { Link } from 'react-router-dom'

// Phone layout shared by the physics and chemistry sandboxes: a compact header and a bottom
// sheet (one bar when collapsed, scrollable controls when open). Styles: .adv-m-* in index.css.

// Portrait phones/small tablets by width, landscape phones by their short height on touch screens
export const LAB_MOBILE_QUERY = '(max-width: 768px), (max-height: 500px) and (pointer: coarse)'

export const MobileLabHeader = ({ title, mode, onMode, modes = ['2D', '3D', 'Reference'] }) => (
  <header className="adv-m-header">
    <Link to="/" className="adv-m-back" aria-label="Back to home">⬅</Link>
    <h2 className="adv-m-title">{title}</h2>
    <div className="adv-m-seg" role="group" aria-label="View mode">
      {modes.map((m) => (
        <button key={m} type="button" className={mode === m ? 'is-active' : ''} aria-pressed={mode === m} onClick={() => onMode(m)}>
          {m === 'Reference' ? 'Ref' : m}
        </button>
      ))}
    </div>
  </header>
)

export const MobileSheet = ({ open, onToggle, bar, children }) => (
  <div className={`adv-m-sheet${open ? ' is-open' : ''}`}>
    <div className="adv-m-bar">
      {bar}
      <button type="button" className="adv-m-btn adv-m-toggle" aria-expanded={open} onClick={onToggle}>
        ⚙ {open ? 'Close' : 'Controls'}
      </button>
    </div>
    {open && <div className="adv-m-body">{children}</div>}
  </div>
)

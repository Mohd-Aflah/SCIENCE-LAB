import React, { useState, Suspense, useRef, useCallback } from 'react'
import { Canvas } from '@react-three/fiber'
import { Link } from 'react-router-dom'
import { OrbitControls, Stars, Environment, Lightformer } from '@react-three/drei'
import { periodicTable as elements } from '../../../data/elementsData'
import Chemistry2DViewport from './Chemistry2DViewport'
import { SimulationPanel } from '../ScienceTopicViewer'
import { generateCompound, checkCompoundInput, extentFor } from './chem3d/chemistry.js'
import { resolveInput, NAME_SUGGESTIONS, entryForName } from './chem3d/names.js'
import { findFreeSpot } from './chem3d/layout.js'
import Molecule from './chem3d/MoleculeView.jsx'
import MoleculeInfoPanel, { Formula } from './chem3d/MoleculeInfoPanel.jsx'
import CameraRig from './chem3d/CameraRig.jsx'
import { MobileLabHeader, MobileSheet, LAB_MOBILE_QUERY } from './physics3d/MobileSheet'
import useIsMobile from '../../../hooks/useIsMobile'

// --- Chemistry 3D sandbox ---
// Structure building + molecule info live in ./chem3d/chemistry.js (pure, Node-testable);
// rendering in ./chem3d/MoleculeView.jsx.

const COMMON_ELEMENTS = elements.filter(el => ['H', 'C', 'N', 'O', 'Na', 'Cl', 'S', 'P', 'Fe', 'Cu', 'Zn', 'Ag', 'Au', 'Pb', 'U'].includes(el.symbol))
const PRESET_COMPOUNDS = ['H2O', 'NH3', 'CH4', 'CO2', 'BF3', 'SF6', 'C2H5OH', 'CH3COOH', 'H2SO4', 'C6H6', 'C6H12O6', 'C8H10N4O2', 'NaCl']
const PRESET_TITLES = Object.fromEntries(PRESET_COMPOUNDS.map(f => [f, resolveInput(f).entry?.name || f]))

const MAX_MOLECULES = 30    // oldest molecules are dropped beyond this
const DISPLAY_MODES = [
  { id: 'ball', label: 'Ball & stick' },
  { id: 'space', label: 'Space-filling' },
  { id: 'licorice', label: 'Licorice' }
]

// One shared hover light moved to the hovered molecule. Mounting/unmounting a light per hover
// would change the scene's light count and force every material's shader to recompile.
const useHoverLight = () => {
  const lightRef = useRef()
  const owner = useRef(null)
  const onHoverChange = useCallback((id, position) => {
    const light = lightRef.current
    if (!light) return
    if (position) {
      owner.current = id
      light.position.set(position[0], position[1], position[2] + 2)
      light.intensity = 8
    } else if (owner.current === id) {
      owner.current = null
      light.intensity = 0
    }
  }, [])
  return [lightRef, onHoverChange]
}

const CAMERA = { position: [0, 0, 15], fov: 50 }
const DPR = [1, 2]
const DPR_MOBILE = [1, 1.5]
const HOME_VIEW = { target: [0, 0, 0], position: [0, 0, 15], radius: 6 }

// Studio lighting baked into an environment map from Lightformers — no HDR downloads
const StudioEnvironment = ({ resolution = 128 }) => (
  <Environment resolution={resolution}>
    <Lightformer intensity={2.2} position={[0, 5, -9]} scale={[10, 10, 1]} />
    <Lightformer intensity={1.2} rotation-y={Math.PI / 2} position={[-6, 1, 0]} scale={[20, 1, 1]} />
    <Lightformer intensity={1.2} rotation-y={-Math.PI / 2} position={[6, 1, 0]} scale={[20, 1, 1]} />
    <Lightformer intensity={0.8} rotation-x={Math.PI / 2} position={[0, 8, 0]} scale={[10, 10, 1]} />
    <Lightformer intensity={0.6} color="#7dd3fc" position={[0, -6, 6]} scale={[12, 4, 1]} />
  </Environment>
)

// --- Main App ---

const AdvancedChemistryLab = () => {
  const isMobile = useIsMobile(LAB_MOBILE_QUERY)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [simulationMode, setSimulationMode] = useState('3D')
  const [currentReferenceSetup, setCurrentReferenceSetup] = useState('mole')
  const [customFormula, setCustomFormula] = useState('NH3')
  const [selectedElement, setSelectedElement] = useState('C')
  const [temperature, setTemperature] = useState(300)
  const [bondStrength, setBondStrength] = useState(0.12)
  const [isPlaying, setIsPlaying] = useState(true)
  const [spawnError, setSpawnError] = useState(null)

  const [molecules3D, setMolecules3D] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [activeAtom, setActiveAtom] = useState(null)
  const [displayMode, setDisplayMode] = useState('ball')
  const [showLabels, setShowLabels] = useState(true)
  const [showLonePairs, setShowLonePairs] = useState(true)
  const [autoRotate, setAutoRotate] = useState(true)
  const [focusRequest, setFocusRequest] = useState(null)

  const viewport2DRef = useRef(null)
  const nextId = useRef(0)
  const [hoverLightRef, onHoverChange] = useHoverLight()

  // Latest values for stable callbacks (keeps memoised <Molecule>s from re-rendering)
  const moleculesRef = useRef(molecules3D)
  moleculesRef.current = molecules3D
  const displayModeRef = useRef(displayMode)
  displayModeRef.current = displayMode

  const handleSpawnCompound = (input) => {
    if (simulationMode === '3D') {
      const data = generateCompound(input)
      if (data.error) {
        setSpawnError(data.error)
        return
      }
      setSpawnError(null)
      const id = `mol-${nextId.current++}`
      const label = data.info.name ? `${data.info.name} (${data.formula})` : data.formula
      const radius = data.extent.vdw // largest display mode → no overlap in any mode
      // Placement is computed from the current list (not inside the state updater) so the
      // camera can glide to the same spot
      const kept = moleculesRef.current.slice(-(MAX_MOLECULES - 1))
      const position = findFreeSpot(kept, radius)
      setMolecules3D([...kept, { id, label, data, radius, position }])
      if (kept.length > 0) setFocusRequest({ target: position, pan: true, nonce: Date.now() })
      setSelectedId(id)
      setActiveAtom(null)
    } else {
      const checked = checkCompoundInput(input)
      if (checked.error) {
        setSpawnError(checked.error)
        return
      }
      setSpawnError(null)
      viewport2DRef.current?.spawnCompound(checked.formula)
    }
  }

  const handleSpawnElement = (symbol) => {
    if (simulationMode === '3D') {
      handleSpawnCompound(symbol)
    } else {
      viewport2DRef.current?.spawnElement(symbol)
    }
  }

  const handleClearAll = () => {
    if (simulationMode === '3D') {
      setMolecules3D([])
      setSelectedId(null)
      setActiveAtom(null)
      setFocusRequest({ ...HOME_VIEW, nonce: Date.now() })
    } else {
      viewport2DRef.current?.clearWorld()
    }
  }

  const handleRemove = useCallback((id) => {
    setMolecules3D(prev => prev.filter(m => m.id !== id))
    setSelectedId(s => (s === id ? null : s))
  }, [])

  const handleSelect = useCallback((id, atomIndex) => {
    setSelectedId(id)
    setActiveAtom(atomIndex)
  }, [])

  const handleFocus = useCallback((id) => {
    const mol = moleculesRef.current.find(m => m.id === id)
    if (!mol) return
    setSelectedId(id)
    setFocusRequest({ target: mol.position, radius: extentFor(mol.data, displayModeRef.current), nonce: Date.now() })
  }, [])

  const handlePointerMissed = useCallback((e) => {
    if (e.type === 'click') {
      setSelectedId(null)
      setActiveAtom(null)
    }
  }, [])

  const selectedMolecule = molecules3D.find(m => m.id === selectedId) || null
  const inputIsName = !!entryForName(customFormula)

  const scenes = (
    <>
      {/* 3D Viewport */}
      {simulationMode === '3D' && (
        <div style={{ width: '100%', height: '100%', position: 'relative' }}>
          {molecules3D.length === 0 && (
            <div className="chem3d-empty">
              Type a formula or a name (e.g. <em>water</em>, <em>caffeine</em>) to build a molecule.
            </div>
          )}
          {molecules3D.length > 0 && (
            <div className="chem3d-hint">{isMobile ? 'Tap: select · Double-tap: focus · Drag: orbit · Pinch: zoom' : 'Click: select · Double-click: focus · Drag: orbit · Scroll: zoom'}</div>
          )}
          <Canvas dpr={isMobile ? DPR_MOBILE : DPR} camera={CAMERA} onPointerMissed={handlePointerMissed}>
            <color attach="background" args={['#05080f']} />
            <ambientLight intensity={0.35} />
            <directionalLight position={[6, 10, 8]} intensity={1.4} />
            <directionalLight position={[-8, -4, -6]} intensity={0.35} color="#60a5fa" />
            <pointLight ref={hoverLightRef} color="#22d3ee" distance={6} intensity={0} />

            <Suspense fallback={null}>
              <StudioEnvironment resolution={isMobile ? 64 : 128} />
              <Stars radius={100} depth={50} count={isMobile ? 800 : 3000} factor={4} saturation={0} fade speed={0.6} />
              {molecules3D.map(mol => (
                <Molecule
                  key={mol.id}
                  id={mol.id}
                  label={mol.label}
                  data={mol.data}
                  position={mol.position}
                  displayMode={displayMode}
                  showLabels={showLabels}
                  showLonePairs={showLonePairs}
                  autoRotate={autoRotate}
                  selected={mol.id === selectedId}
                  onSelect={handleSelect}
                  onFocus={handleFocus}
                  onRemove={handleRemove}
                  onHoverChange={onHoverChange}
                />
              ))}
            </Suspense>
            <OrbitControls makeDefault enableDamping dampingFactor={0.08} />
            <CameraRig request={focusRequest} />
          </Canvas>
        </div>
      )}

      {/* 2D Viewport */}
      {simulationMode === '2D' && (
        <div style={{ width: '100%', height: '100%' }}>
          <Chemistry2DViewport
            ref={viewport2DRef}
            temperature={temperature}
            bondStrength={bondStrength}
            isPlaying={isPlaying}
          />
        </div>
      )}

      {/* Reference Viewport */}
      {simulationMode === 'Reference' && (
        <div className="adv-lab-ref" style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem', overflow: 'hidden' }}>
          <SimulationPanel simulationType={currentReferenceSetup} color="#0ff" topic={{title: currentReferenceSetup}} />
        </div>
      )}
    </>
  )

  const formulaInput = (
    <>
      <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
        <input
          id="chem3d-formula-input"
          type="text"
          list="chem3d-name-suggestions"
          value={customFormula}
          onChange={e => { setCustomFormula(e.target.value); setSpawnError(null) }}
          onKeyDown={e => { if (e.key === 'Enter') handleSpawnCompound(customFormula) }}
          placeholder="e.g. C6H12O6 or ethanol"
          autoComplete="off"
          spellCheck={false}
          style={inputStyle}
        />
        <datalist id="chem3d-name-suggestions">
          {NAME_SUGGESTIONS.map(s => <option key={s.name} value={s.name}>{s.formula}</option>)}
        </datalist>
        <button style={btnStyle(false)} onClick={() => handleSpawnCompound(customFormula)}>Spawn</button>
      </div>
      {inputIsName && !spawnError && (
        <div style={{ color: '#67e8f9', fontSize: '0.8rem', marginBottom: '10px' }}>
          → <Formula text={entryForName(customFormula).formula} />
        </div>
      )}
      {spawnError && (
        <div style={{ color: '#f87171', fontSize: '0.8rem', marginBottom: '10px' }}>{spawnError}</div>
      )}
    </>
  )

  const displayOptions = (
    <div>
      <label style={labelStyle}>Display</label>
      <div className="chem3d-seg" role="group" aria-label="Display mode">
        {DISPLAY_MODES.map(m => (
          <button key={m.id} type="button" className={displayMode === m.id ? 'is-active' : ''} aria-pressed={displayMode === m.id} onClick={() => setDisplayMode(m.id)}>
            {m.label}
          </button>
        ))}
      </div>
      <div className="chem3d-toggles">
        <label><input type="checkbox" checked={showLabels} onChange={e => setShowLabels(e.target.checked)} /> Element labels</label>
        <label title={displayMode === 'space' ? 'Hidden inside the atoms in space-filling mode' : undefined}>
          <input type="checkbox" checked={showLonePairs} disabled={displayMode === 'space'} onChange={e => setShowLonePairs(e.target.checked)} /> Lone pairs
        </label>
        <label><input type="checkbox" checked={autoRotate} onChange={e => setAutoRotate(e.target.checked)} /> Auto-rotate</label>
      </div>
    </div>
  )

  const elementSpawn = (
    <div style={{ display: 'flex', gap: '8px' }}>
      <select
        value={selectedElement}
        onChange={e => setSelectedElement(e.target.value)}
        style={selectStyle}
      >
        {COMMON_ELEMENTS.map(el => (
          <option key={el.atomic} value={el.symbol}>{el.atomic}. {el.name} ({el.symbol})</option>
        ))}
      </select>
      <button style={btnStyle(false)} onClick={() => handleSpawnElement(selectedElement)}>Spawn</button>
    </div>
  )

  const sliders2D = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
      <ControlSlider label="Temperature (K)" min={80} max={900} step={10} value={temperature} onChange={setTemperature} />
      <ControlSlider label="Bond Strength" min={0.03} max={0.4} step={0.01} value={bondStrength} onChange={setBondStrength} />
    </div>
  )

  const referenceSelect = (style, className) => (
    <select
      className={className}
      aria-label="Reference simulation"
      style={style}
      value={currentReferenceSetup}
      onChange={(e) => setCurrentReferenceSetup(e.target.value)}
    >
      <optgroup label="Chemistry Reference Simulations">
        <option value="mole">Mole & Stoichiometry</option>
        <option value="electron-config">Electron Configuration</option>
        <option value="bonding">Chemical Bonding</option>
        <option value="thermochem">Thermochemistry</option>
        <option value="kinetics">Chemical Kinetics</option>
        <option value="equilibrium">Chemical Equilibrium</option>
        <option value="organic">Organic Chemistry</option>
        <option value="nuclear-chem">Nuclear Chemistry</option>
        <option value="spectroscopy">Spectroscopy</option>
      </optgroup>
    </select>
  )

  if (isMobile) {
    // Phones: full-screen viewport, compact header, controls in a bottom sheet with fewer details
    const is3D = simulationMode === '3D'
    const isRef = simulationMode === 'Reference'
    return (
      <div className={`advanced-physics-lab chem3d-lab is-mobile${is3D ? ' is-3d' : ''}`}>
        <div className="adv-lab-viewport">{scenes}</div>
        <MobileLabHeader title="Chemistry Lab" mode={simulationMode} onMode={setSimulationMode} />
        {is3D && selectedMolecule && !sheetOpen && (
          <button type="button" className="chem3d-m-peek" onClick={() => setSheetOpen(true)}>
            <strong>{selectedMolecule.data.info.name || 'Compound'}</strong>
            <Formula text={selectedMolecule.data.info.formula} />
            <span>{selectedMolecule.data.info.molarMass.toFixed(2)} g/mol</span>
          </button>
        )}
        <MobileSheet
          open={sheetOpen}
          onToggle={() => setSheetOpen(o => !o)}
          bar={isRef ? referenceSelect(undefined, 'adv-m-select') : (
            <>
              {is3D ? (
                <button type="button" className="adv-m-btn adv-m-icon" onClick={() => setFocusRequest({ ...HOME_VIEW, nonce: Date.now() })} aria-label="Reset view">⟲</button>
              ) : (
                <button type="button" className="adv-m-btn adv-m-icon" onClick={() => setIsPlaying(p => !p)} aria-label={isPlaying ? 'Pause' : 'Play'}>
                  {isPlaying ? '⏸' : '▶'}
                </button>
              )}
              <button type="button" className="adv-m-btn adv-m-icon is-danger" onClick={handleClearAll} aria-label="Clear lab">🗑</button>
              <select
                className="adv-m-select"
                aria-label="Add a compound"
                value=""
                onChange={(e) => { if (e.target.value) handleSpawnCompound(e.target.value) }}
              >
                <option value="">＋ Add compound…</option>
                {PRESET_COMPOUNDS.map(comp => <option key={comp} value={comp}>{PRESET_TITLES[comp]} ({comp})</option>)}
              </select>
            </>
          )}
        >
          {isRef ? (
            <div className="adv3d-note">Pick a reference simulation from the menu above.</div>
          ) : (
            <>
              {is3D && selectedMolecule && (
                <MoleculeInfoPanel
                  compact
                  molecule={selectedMolecule}
                  activeAtom={null}
                  onRemove={handleRemove}
                  onFocus={handleFocus}
                  onClearAtom={() => setActiveAtom(null)}
                />
              )}
              <div>
                <label style={labelStyle} htmlFor="chem3d-formula-input">Formula or name</label>
                {formulaInput}
                <div className="chem3d-m-presets">
                  {PRESET_COMPOUNDS.map(comp => (
                    <button key={comp} type="button" title={PRESET_TITLES[comp]} onClick={() => handleSpawnCompound(comp)}>
                      <Formula text={comp} />
                    </button>
                  ))}
                </div>
              </div>
              {is3D && (
                <details className="chem3d-m-details">
                  <summary>Display options</summary>
                  {displayOptions}
                </details>
              )}
              <div>
                <label style={labelStyle}>Spawn element</label>
                {elementSpawn}
              </div>
              {simulationMode === '2D' && sliders2D}
            </>
          )}
        </MobileSheet>
      </div>
    )
  }

  return (
    <div className="advanced-physics-lab chem3d-lab"> {/* Using the same class for layout */}

      {/* LEFT PANE: Canvas Viewport */}
      <div className="adv-lab-viewport">
        {/* Viewport Header */}
        <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', padding: '10px 20px', background: 'rgba(0,0,0,0.5)', zIndex: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <Link to="/" style={{ color: '#0ff', textDecoration: 'none', marginRight: '15px', fontSize: '1.2rem', fontWeight: 'bold' }}>⬅</Link>
            <h2 style={{ margin: 0, fontSize: '1.2rem', color: '#0ff' }}>Advanced Chemistry Lab</h2>
          </div>
          <div>
            <button style={btnStyle(simulationMode === '2D')} onClick={() => setSimulationMode('2D')}>2D Mode</button>
            <button style={btnStyle(simulationMode === '3D')} onClick={() => setSimulationMode('3D')}>3D Mode</button>
            <button style={btnStyle(simulationMode === 'Reference')} onClick={() => setSimulationMode('Reference')}>References</button>
          </div>
        </div>

        {scenes}
      </div>

      {/* RIGHT PANE: Control Center */}
      <div className="adv-lab-controls">

        {/* Playback Controls */}
        {simulationMode === '2D' && (
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
            <button style={controlBtnStyle} onClick={() => setIsPlaying(!isPlaying)}>
              {isPlaying ? '⏸ Pause' : '▶ Play'}
            </button>
          </div>
        )}

        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginTop: simulationMode === '2D' ? '10px' : '0' }}>
          <button style={{...controlBtnStyle, background: '#aa0000'}} onClick={handleClearAll}>
            🗑️ Clear Lab
          </button>
          {simulationMode === '3D' && (
            <button style={controlBtnStyle} onClick={() => setFocusRequest({ ...HOME_VIEW, nonce: Date.now() })} title="Reset the camera">
              ⟲ Reset view
            </button>
          )}
        </div>

        <hr style={{ borderColor: '#333', width: '100%', margin: '15px 0' }} />

        {/* Spawn Controls */}
        <div>
          <label style={labelStyle} htmlFor="chem3d-formula-input">Spawn Compound — formula or name</label>
          {formulaInput}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
            {PRESET_COMPOUNDS.map(comp => (
              <button key={comp} title={PRESET_TITLES[comp]} style={{...btnStyle(false), margin: 0, padding: '4px 8px', fontSize: '0.8rem'}} onClick={() => handleSpawnCompound(comp)}>
                <Formula text={comp} />
              </button>
            ))}
          </div>
        </div>

        {/* Selected molecule info (3D) */}
        {simulationMode === '3D' && (
          selectedMolecule ? (
            <MoleculeInfoPanel
              molecule={selectedMolecule}
              activeAtom={activeAtom}
              onRemove={handleRemove}
              onFocus={handleFocus}
              onClearAtom={() => setActiveAtom(null)}
            />
          ) : molecules3D.length > 0 && (
            <div className="chem3d-info-empty">Click a molecule to see its name, molar mass, shape, hybridization and polarity.</div>
          )
        )}

        {/* Display options (3D) */}
        {simulationMode === '3D' && displayOptions}

        <hr style={{ borderColor: '#333', width: '100%', margin: '15px 0' }} />

        <div>
          <label style={labelStyle}>Spawn Element</label>
          {elementSpawn}
        </div>

        {/* Dynamic Parameter Sliders (2D only mostly) */}
        {simulationMode === '2D' && (
          <>
            <hr style={{ borderColor: '#333', width: '100%', margin: '15px 0' }} />
            {sliders2D}
          </>
        )}

        {/* Reference Simulation Selector */}
        {simulationMode === 'Reference' && (
          <>
            <hr style={{ borderColor: '#333', width: '100%', margin: '15px 0' }} />
            <div>
              <label style={labelStyle}>Reference Simulation</label>
              {referenceSelect(selectStyle)}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

// Helper components for UI
const ControlSlider = ({ label, min, max, step, value, onChange }) => (
  <div style={{ display: 'flex', flexDirection: 'column' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
      <span style={{ fontSize: '0.9rem', color: '#aaa' }}>{label}</span>
      <span style={{ fontSize: '0.9rem', color: '#0ff', fontWeight: 'bold' }}>{value}</span>
    </div>
    <input
      type="range"
      min={min} max={max} step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      style={{ width: '100%', cursor: 'pointer' }}
    />
  </div>
)

const btnStyle = (active) => ({
  background: active ? '#0ff' : 'transparent',
  color: active ? '#000' : '#0ff',
  border: '1px solid #0ff',
  padding: '5px 15px',
  marginLeft: '10px',
  borderRadius: '4px',
  cursor: 'pointer',
  fontWeight: 'bold'
})

const controlBtnStyle = {
  background: '#333',
  color: '#fff',
  border: '1px solid #444',
  padding: '8px 20px',
  borderRadius: '4px',
  cursor: 'pointer',
  flex: 1
}

const labelStyle = {
  display: 'block',
  fontSize: '0.9rem',
  color: '#aaa',
  marginBottom: '8px'
}

const selectStyle = {
  width: '100%',
  padding: '8px',
  background: '#111',
  color: '#fff',
  border: '1px solid #444',
  borderRadius: '4px'
}

const inputStyle = {
  width: '100%',
  padding: '8px',
  background: '#111',
  color: '#fff',
  border: '1px solid #444',
  borderRadius: '4px'
}

export default AdvancedChemistryLab

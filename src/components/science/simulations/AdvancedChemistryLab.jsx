import React, { useState, Suspense, useRef, useMemo, memo } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Link } from 'react-router-dom'
import { OrbitControls, Stars, Html } from '@react-three/drei'
import * as THREE from 'three'
import { periodicTable as elements } from '../../../data/elementsData'
import Chemistry2DViewport from './Chemistry2DViewport'
import { SimulationPanel } from '../ScienceTopicViewer'

// --- Chemistry 3D Helpers ---
const parseFormula = (formula) => {
  const regex = /([A-Z][a-z]?)(\d*)/g;
  let match;
  const counts = [];
  while ((match = regex.exec(formula)) !== null) {
    counts.push({
      symbol: match[1],
      count: match[2] ? parseInt(match[2]) : 1
    });
  }
  return counts;
}

const generateCompound = (formula) => {
  const parsed = parseFormula(formula);
  if(parsed.length === 0) return null;
  
  let atoms = [];
  let bonds = [];
  
  let allSymbols = [];
  parsed.forEach(p => {
    for(let i=0; i<p.count; i++) allSymbols.push(p.symbol);
  });
  
  if(allSymbols.length === 1) {
     const el = elements.find(e => e.symbol === allSymbols[0]) || { color: '#ccc', radius: 0.5 };
     atoms.push({ pos: [0,0,0], color: el.color, radius: el.radius, label: el.symbol, data: el });
     return { atoms, bonds };
  }

  let centerSymbol = parsed.find(p => p.count === 1)?.symbol || allSymbols[0];
  let centerIndex = allSymbols.indexOf(centerSymbol);
  allSymbols.splice(centerIndex, 1);
  
  const centerEl = elements.find(e => e.symbol === centerSymbol) || { color: '#ccc', radius: 0.5 };
  atoms.push({ pos: [0,0,0], color: centerEl.color, radius: centerEl.radius, label: centerSymbol, data: centerEl });
  
  const radiusOffset = 1.6;
  const phi = Math.PI * (3 - Math.sqrt(5));
  
  allSymbols.forEach((sym, i) => {
    const el = elements.find(e => e.symbol === sym) || { color: '#ccc', radius: 0.5 };
    const n = allSymbols.length;
    let y = n > 1 ? 1 - (i / (n - 1)) * 2 : 0;
    const radiusAtY = Math.sqrt(1 - y * y);
    const theta = phi * i;
    
    const x = Math.cos(theta) * radiusAtY;
    const z = Math.sin(theta) * radiusAtY;
    
    const pos = [x * radiusOffset, y * radiusOffset, z * radiusOffset];
    atoms.push({ pos, color: el.color, radius: el.radius, label: sym, data: el });
    bonds.push({ start: [0,0,0], end: pos });
  });

  return { atoms, bonds };
}

const Molecule = memo(({ type, position, onRemove }) => {
  const group = useRef()
  const [hovered, setHovered] = useState(false)
  const [activeAtom, setActiveAtom] = useState(null)

  useFrame(() => {
    if (group.current) {
      group.current.rotation.x += 0.005
      group.current.rotation.y += 0.005
    }
  })

  const molData = useMemo(() => generateCompound(type), [type])
  const bonds = useMemo(() => {
    if (!molData) return []
    return molData.bonds.map((bond, i) => {
      const start = new THREE.Vector3(...bond.start)
      const end = new THREE.Vector3(...bond.end)
      const distance = start.distanceTo(end)
      const position = start.clone().lerp(end, 0.5)
      
      const quaternion = new THREE.Quaternion()
      quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.clone().sub(start).normalize())

      return (
        <mesh key={`bond-${i}`} position={position} quaternion={quaternion}>
          <cylinderGeometry args={[0.1, 0.1, distance, 8]} />
          <meshStandardMaterial color="#9ca3af" />
        </mesh>
      )
    })
  }, [molData])

  if(!molData) return null;

  return (
    <group 
      position={position} 
      ref={group}
      onPointerOver={(e) => { e.stopPropagation(); setHovered(true) }}
      onPointerOut={() => { setHovered(false); setActiveAtom(null) }}
    >
      {hovered && <pointLight color="#10b981" distance={5} intensity={5} />}
      {molData.atoms.map((atom, i) => (
        <mesh key={`atom-${i}`} position={atom.pos} onClick={(e) => { e.stopPropagation(); setActiveAtom(i) }}>
          <sphereGeometry args={[atom.radius, 32, 32]} />
          <meshStandardMaterial color={atom.color} roughness={0.2} metalness={0.1} />
          {activeAtom === i && atom.data && (
            <Html center distanceFactor={10}>
              <div style={{
                background: 'rgba(15, 20, 30, 0.85)', backdropFilter: 'blur(8px)', border: '1px solid rgba(0, 255, 255, 0.3)',
                padding: '12px 16px', borderRadius: '12px', color: '#fff', fontFamily: 'monospace', width: '200px',
                boxShadow: '0 10px 30px rgba(0,0,0,0.5)', pointerEvents: 'none'
              }}>
                <h3 style={{ margin: '0 0 8px 0', borderBottom: '1px solid #333', paddingBottom: '4px', color: '#0ff' }}>
                  {atom.data.atomic}. {atom.data.name} ({atom.data.symbol})
                </h3>
                <div style={{ fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div><span style={{ color: '#aaa' }}>Valency:</span> {atom.data.valency}</div>
                  <div><span style={{ color: '#aaa' }}>Oxidation:</span> {atom.data.oxidation}</div>
                  <div><span style={{ color: '#aaa' }}>Electrons:</span> {atom.data.electrons}</div>
                  <div><span style={{ color: '#aaa' }}>Block:</span> {atom.data.block}</div>
                </div>
              </div>
            </Html>
          )}
        </mesh>
      ))}
      {bonds}
      {hovered && !activeAtom && (
        <Html center position={[0, 2, 0]}>
           <div style={{ background: 'rgba(0,0,0,0.7)', padding: '4px 8px', borderRadius: '4px', color: 'white', whiteSpace: 'nowrap', cursor: 'pointer' }} 
                onClick={(e) => { e.stopPropagation(); onRemove() }}>
             {type} (Click to remove)
           </div>
        </Html>
      )}
    </group>
  )
})
Molecule.displayName = 'Molecule'

// --- Main App ---

const AdvancedChemistryLab = () => {
  const [simulationMode, setSimulationMode] = useState('3D')
  const [currentReferenceSetup, setCurrentReferenceSetup] = useState('mole')
  const [customFormula, setCustomFormula] = useState('NH3')
  const [selectedElement, setSelectedElement] = useState('C')
  const [temperature, setTemperature] = useState(300)
  const [bondStrength, setBondStrength] = useState(0.12)
  const [isPlaying, setIsPlaying] = useState(true)
  
  const [molecules3D, setMolecules3D] = useState([])
  const viewport2DRef = useRef(null)

  const commonElements = elements.filter(el => ['H', 'C', 'N', 'O', 'Na', 'Cl', 'S', 'P', 'Fe', 'Cu', 'Zn', 'Ag', 'Au', 'Pb', 'U'].includes(el.symbol))

  const handleSpawnCompound = (type) => {
    if (simulationMode === '3D') {
      const x = (Math.random() - 0.5) * 10
      const y = (Math.random() - 0.5) * 10
      const z = (Math.random() - 0.5) * 10
      setMolecules3D(prev => [...prev, { id: `${type}-${Date.now()}`, type, position: [x, y, z] }])
    } else {
      viewport2DRef.current?.spawnCompound(type)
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
    } else {
      viewport2DRef.current?.clearWorld()
    }
  }

  return (
    <div className="advanced-physics-lab"> {/* Using the same class for layout */}
      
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

        {/* 3D Viewport */}
        {simulationMode === '3D' && (
          <div style={{ width: '100%', height: '100%', position: 'relative' }}>
            {molecules3D.length === 0 && (
              <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', color: '#888', pointerEvents: 'none', zIndex: 1 }}>
                Use the controls to spawn molecules in 3D space.
              </div>
            )}
            <Canvas camera={{ position: [0, 0, 15], fov: 50 }}>
              <ambientLight intensity={0.5} />
              <pointLight position={[10, 10, 10]} intensity={1.5} />
              <pointLight position={[-10, -10, -10]} intensity={0.5} color="#3b82f6" />
              
              <Suspense fallback={null}>
                <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
                {molecules3D.map(mol => (
                  <Molecule key={mol.id} type={mol.type} position={mol.position} onRemove={() => setMolecules3D(prev => prev.filter(m => m.id !== mol.id))} />
                ))}
              </Suspense>
              <OrbitControls makeDefault enableDamping dampingFactor={0.05} />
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
          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem', overflow: 'hidden' }}>
             <SimulationPanel simulationType={currentReferenceSetup} color="#0ff" topic={{title: currentReferenceSetup}} />
          </div>
        )}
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
        </div>

        <hr style={{ borderColor: '#333', width: '100%', margin: '15px 0' }} />

        {/* Spawn Controls */}
        <div>
          <label style={labelStyle}>Spawn Compound</label>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
            <input 
              type="text" 
              value={customFormula} 
              onChange={e => setCustomFormula(e.target.value)} 
              placeholder="e.g. C6H12O6"
              style={inputStyle}
            />
            <button style={btnStyle(false)} onClick={() => handleSpawnCompound(customFormula)}>Spawn</button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
            {['H2O', 'CO2', 'H2SO4', 'C6H6', 'NH3', 'C6H12O6', 'C8H10N4O2', 'NaCl'].map(comp => (
              <button key={comp} style={{...btnStyle(false), margin: 0, padding: '4px 8px', fontSize: '0.8rem'}} onClick={() => handleSpawnCompound(comp)}>
                {comp}
              </button>
            ))}
          </div>
        </div>

        <hr style={{ borderColor: '#333', width: '100%', margin: '15px 0' }} />

        <div>
          <label style={labelStyle}>Spawn Element</label>
          <div style={{ display: 'flex', gap: '8px' }}>
            <select 
              value={selectedElement} 
              onChange={e => setSelectedElement(e.target.value)} 
              style={selectStyle}
            >
              {commonElements.map(el => (
                <option key={el.atomic} value={el.symbol}>{el.atomic}. {el.name} ({el.symbol})</option>
              ))}
            </select>
            <button style={btnStyle(false)} onClick={() => handleSpawnElement(selectedElement)}>Spawn</button>
          </div>
        </div>

        {/* Dynamic Parameter Sliders (2D only mostly) */}
        {simulationMode === '2D' && (
          <>
            <hr style={{ borderColor: '#333', width: '100%', margin: '15px 0' }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <ControlSlider label="Temperature (K)" min={80} max={900} step={10} value={temperature} onChange={setTemperature} />
              <ControlSlider label="Bond Strength" min={0.03} max={0.4} step={0.01} value={bondStrength} onChange={setBondStrength} />
            </div>
          </>
        )}

        {/* Reference Simulation Selector */}
        {simulationMode === 'Reference' && (
          <>
            <hr style={{ borderColor: '#333', width: '100%', margin: '15px 0' }} />
            <div>
              <label style={labelStyle}>Reference Simulation</label>
              <select 
                style={selectStyle} 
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
                </optgroup>
              </select>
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

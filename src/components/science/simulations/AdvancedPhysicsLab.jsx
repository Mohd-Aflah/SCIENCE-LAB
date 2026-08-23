import React, { useState, memo } from 'react'
import { Canvas } from '@react-three/fiber'
import { Link } from 'react-router-dom'
import { OrbitControls, Environment, Sky } from '@react-three/drei'
import { Physics, usePlane, useBox, useSphere, usePointToPointConstraint, useSpring } from '@react-three/cannon'
import { DoublePendulum, CartPendulum, CoupledSprings, Billiards, NBodyGravity } from './AdvancedPhysicsModules'
import Matter2DViewport from './Matter2DViewport'
import { SimulationPanel } from '../ScienceTopicViewer'

// --- 3D Constraint Physics Components ---

const Ground = memo((props) => {
  const [ref] = usePlane(() => ({ rotation: [-Math.PI / 2, 0, 0], ...props }))
  return (
    <mesh ref={ref} receiveShadow>
      <planeGeometry args={[100, 100]} />
      <meshStandardMaterial color="#1a1a24" roughness={0.8} metalness={0.2} />
    </mesh>
  )
})
Ground.displayName = 'Ground'

const Pendulum = memo(({ position, color = "#ff0055", length, mass }) => {
  const [anchorRef] = useBox(() => ({ type: 'Static', position, args: [0.5, 0.5, 0.5] }))
  const [bobRef] = useSphere(() => ({ mass, position: [position[0] + length, position[1], position[2]], args: [0.6] }))
  
  usePointToPointConstraint(anchorRef, bobRef, {
    pivotA: [0, 0, 0],
    pivotB: [-length, 0, 0]
  })

  return (
    <group>
      <mesh ref={anchorRef} castShadow>
        <boxGeometry args={[0.5, 0.5, 0.5]} />
        <meshStandardMaterial color="#fff" />
      </mesh>
      <mesh ref={bobRef} castShadow receiveShadow>
        <sphereGeometry args={[0.6, 32, 32]} />
        <meshStandardMaterial color={color} roughness={0.2} metalness={0.5} />
      </mesh>
    </group>
  )
})
Pendulum.displayName = 'Pendulum'

const SpringMass = memo(({ position, color = "#00ffff", stiffness, damping, mass }) => {
  const [anchorRef] = useBox(() => ({ type: 'Static', position, args: [0.5, 0.5, 0.5] }))
  const [bobRef] = useBox(() => ({ mass, position: [position[0], position[1] - 4, position[2]], args: [1, 1, 1] }))
  
  useSpring(anchorRef, bobRef, {
    restLength: 3,
    stiffness: stiffness,
    damping: damping,
    localAnchorA: [0, -0.25, 0],
    localAnchorB: [0, 0.5, 0]
  })

  return (
    <group>
      <mesh ref={anchorRef} castShadow>
        <boxGeometry args={[0.5, 0.5, 0.5]} />
        <meshStandardMaterial color="#fff" />
      </mesh>
      <mesh ref={bobRef} castShadow receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={color} roughness={0.3} metalness={0.8} />
      </mesh>
    </group>
  )
})
SpringMass.displayName = 'SpringMass'

// --- Main App ---

const AdvancedPhysicsLab = () => {
  const [simulationMode, setSimulationMode] = useState('3D')
  const [currentSetup, setCurrentSetup] = useState('pendulum')
  
  // Physics Parameters (The core of myphysicslab style interaction)
  const [gravity, setGravity] = useState(9.81)
  const [mass, setMass] = useState(1.0)
  const [mass2, setMass2] = useState(1.0)
  const [length, setLength] = useState(3.0)
  const [length2, setLength2] = useState(3.0)
  const [stiffness, setStiffness] = useState(150)
  const [stiffness2, setStiffness2] = useState(150)
  const [damping, setDamping] = useState(2.0)
  const [restitution, setRestitution] = useState(0.9)
  const [gravityConstant, setGravityConstant] = useState(5.0)
  const [isPlaying, setIsPlaying] = useState(true)

  // Force re-render of physics engine when params change significantly
  const [simKey, setSimKey] = useState(0)
  
  const handleReset = () => {
    setSimKey(prev => prev + 1)
  }

  return (
    <div className="advanced-physics-lab">
      
      {/* LEFT PANE: Canvas Viewport */}
      <div className="adv-lab-viewport">
        {/* Viewport Header */}
        <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', padding: '10px 20px', background: 'rgba(0,0,0,0.5)', zIndex: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <Link to="/" style={{ color: '#0ff', textDecoration: 'none', marginRight: '15px', fontSize: '1.2rem', fontWeight: 'bold' }}>⬅</Link>
            <h2 style={{ margin: 0, fontSize: '1.2rem', color: '#0ff' }}>Advanced Physics Lab</h2>
          </div>
          <div>
            <button style={btnStyle(simulationMode === '2D')} onClick={() => setSimulationMode('2D')}>2D Mode</button>
            <button style={btnStyle(simulationMode === '3D')} onClick={() => setSimulationMode('3D')}>3D Mode</button>
            <button style={btnStyle(simulationMode === 'Reference')} onClick={() => {setSimulationMode('Reference'); setCurrentSetup('projectile')}}>References</button>
          </div>
        </div>

        {/* 3D Viewport */}
        {simulationMode === '3D' && (
          <Canvas key={`canvas-3d-${simKey}`} shadows camera={{ position: [0, 8, 15], fov: 50 }}>
            <color attach="background" args={['#020205']} />
            <Sky distance={450000} sunPosition={[0, -1, 0]} inclination={0} azimuth={0.25} />
            <ambientLight intensity={0.3} />
            <directionalLight castShadow position={[10, 20, 10]} intensity={1.5} shadow-mapSize={[2048, 2048]} />
            
            <Physics allowSleep={false} gravity={[0, -gravity, 0]} isPaused={!isPlaying}>
              {['pendulum', 'cart-pendulum', 'spring', 'coupled-springs', 'ramp'].includes(currentSetup) && <Ground />}
              {currentSetup === 'pendulum' && <Pendulum position={[0, 5, 0]} length={length} mass={mass} />}
              {currentSetup === 'double-pendulum' && <DoublePendulum position={[0, 5, 0]} length1={length} length2={length2} mass1={mass} mass2={mass2} />}
              {currentSetup === 'cart-pendulum' && <CartPendulum position={[0, 5, 0]} length={length} pendulumMass={mass} cartMass={mass2} />}
              {currentSetup === 'spring' && <SpringMass position={[0, 8, 0]} stiffness={stiffness} damping={damping} mass={mass} />}
              {currentSetup === 'coupled-springs' && <CoupledSprings position={[0, 8, 0]} stiffness1={stiffness} stiffness2={stiffness2} mass1={mass} mass2={mass2} />}
              {currentSetup === 'billiards' && <Billiards restitution={restitution} />}
              {currentSetup === 'nbody' && <NBodyGravity gConstant={gravityConstant} />}
            </Physics>

            <Environment preset="city" />
            <OrbitControls makeDefault enableDamping dampingFactor={0.05} />
          </Canvas>
        )}

        {/* 2D Viewport */}
        {simulationMode === '2D' && (
          <Matter2DViewport
            currentSetup={currentSetup}
            isPlaying={isPlaying}
            gravity={gravity}
            mass={mass}
            mass2={mass2}
            length={length}
            length2={length2}
            stiffness={stiffness}
            stiffness2={stiffness2}
            damping={damping}
            restitution={restitution}
            simKey={simKey}
          />
        )}
        
        {/* Reference Viewport */}
        {simulationMode === 'Reference' && (
          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
             <SimulationPanel simulationType={currentSetup} color="#0ff" topic={{title: currentSetup}} />
          </div>
        )}
      </div>

      {/* RIGHT PANE: Control Center (myphysicslab style) */}
      <div className="adv-lab-controls">
        
        {/* Playback Controls */}
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
          <button style={controlBtnStyle} onClick={() => setIsPlaying(!isPlaying)}>
            {isPlaying ? '⏸ Pause' : '▶ Play'}
          </button>
          <button style={controlBtnStyle} onClick={handleReset}>
            🔄 Reset
          </button>
        </div>

        <hr style={{ borderColor: '#333', width: '100%' }} />

        {/* Setup Selector */}
        <div>
          <label style={labelStyle}>Simulation Setup</label>
          <select 
            style={selectStyle} 
            value={currentSetup} 
            onChange={(e) => { 
              setCurrentSetup(e.target.value); 
              handleReset(); 
              // Auto-switch mode based on setup selected if needed
              if (['pendulum', 'double-pendulum', 'cart-pendulum', 'spring', 'coupled-springs', 'billiards', 'nbody'].includes(e.target.value)) setSimulationMode('3D')
              else if (['cradle', 'ramp'].includes(e.target.value)) setSimulationMode('2D')
              else setSimulationMode('Reference')
            }}
          >
            <optgroup label="3D Interactive Physics">
              <option value="pendulum">Simple Pendulum</option>
              <option value="double-pendulum">Double Pendulum</option>
              <option value="cart-pendulum">Cart Pendulum</option>
              <option value="spring">Spring-Mass System</option>
              <option value="coupled-springs">Coupled Springs</option>
              <option value="billiards">Elastic Collisions (Billiards)</option>
              <option value="nbody">N-Body Gravity</option>
            </optgroup>
            <optgroup label="2D Matter Physics">
              <option value="cradle">Newton's Cradle</option>
              <option value="ramp">Inclined Plane</option>
            </optgroup>
            <optgroup label="Reference Simulations">
              <option value="projectile">Projectile Motion</option>
              <option value="forces">Forces & Friction</option>
              <option value="energy">Energy & Work</option>
              <option value="collision">Momentum & Collisions</option>
              <option value="rotation">Rotational Dynamics</option>
              <option value="gravity">Gravity & Kepler's Laws</option>
              <option value="orbit">Orbits</option>
              <option value="blackhole">Black Holes</option>
              <option value="gas">Ideal Gas Law</option>
              <option value="carnot">Thermodynamics (Carnot)</option>
              <option value="radiation">Blackbody Radiation</option>
              <option value="efield">Electric Fields</option>
              <option value="circuits">DC Circuits</option>
              <option value="magnetism">Magnetic Fields</option>
              <option value="optics">Geometric Optics</option>
              <option value="interference">Wave Interference</option>
              <option value="quantum">Quantum Wavefunction</option>
              <option value="orbitals">Hydrogen Orbitals</option>
              <option value="standard-model">Standard Model</option>
              <option value="stars">Stellar Evolution</option>
              <option value="universe">Cosmology</option>
              <option value="nuclear">Nuclear Physics</option>
              <option value="fluid">Fluid Mechanics</option>
              <option value="statmech">Statistical Mechanics</option>
              <option value="waves">Mechanical Waves</option>
              <option value="relativity">Special Relativity</option>
              <option value="bandtheory">Solid State Physics</option>
            </optgroup>
          </select>
        </div>

        {/* Dynamic Parameter Sliders */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          
          <ControlSlider label="Gravity (m/s²)" min={0} max={30} step={0.1} value={gravity} onChange={setGravity} />
          
          {['pendulum', 'double-pendulum', 'cart-pendulum', 'spring', 'coupled-springs', 'ramp'].includes(currentSetup) && (
            <ControlSlider label="Mass 1 (kg)" min={0.1} max={10} step={0.1} value={mass} onChange={setMass} />
          )}

          {['double-pendulum', 'cart-pendulum', 'coupled-springs'].includes(currentSetup) && (
            <ControlSlider label={currentSetup === 'cart-pendulum' ? "Cart Mass (kg)" : "Mass 2 (kg)"} min={0.1} max={10} step={0.1} value={mass2} onChange={setMass2} />
          )}

          {['pendulum', 'double-pendulum', 'cart-pendulum'].includes(currentSetup) && (
            <ControlSlider label="Rod Length 1 (m)" min={1} max={10} step={0.1} value={length} onChange={setLength} />
          )}

          {['double-pendulum'].includes(currentSetup) && (
            <ControlSlider label="Rod Length 2 (m)" min={1} max={10} step={0.1} value={length2} onChange={setLength2} />
          )}

          {['spring', 'coupled-springs'].includes(currentSetup) && (
            <>
              <ControlSlider label="Spring Stiffness 1 (k)" min={10} max={500} step={10} value={stiffness} onChange={setStiffness} />
            </>
          )}

          {['coupled-springs'].includes(currentSetup) && (
            <ControlSlider label="Spring Stiffness 2 (k)" min={10} max={500} step={10} value={stiffness2} onChange={setStiffness2} />
          )}

          {['spring', 'coupled-springs'].includes(currentSetup) && (
            <ControlSlider label="Damping" min={0} max={10} step={0.1} value={damping} onChange={setDamping} />
          )}
          
          {['billiards'].includes(currentSetup) && (
            <ControlSlider label="Restitution (Bounciness)" min={0.1} max={1.2} step={0.1} value={restitution} onChange={setRestitution} />
          )}

          {['nbody'].includes(currentSetup) && (
            <ControlSlider label="Gravity Constant (G)" min={0.1} max={20} step={0.1} value={gravityConstant} onChange={setGravityConstant} />
          )}

        </div>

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

export default AdvancedPhysicsLab

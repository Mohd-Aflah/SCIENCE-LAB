import React, { useState, useMemo, useEffect, useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import { Link } from 'react-router-dom'
import { OrbitControls, Environment, Lightformer } from '@react-three/drei'
import { Physics } from '@react-three/cannon'
import { Pendulum, SpringMass, DoublePendulum, CartPendulum, CoupledSprings, Billiards, NBodyGravity, GroundBody } from './AdvancedPhysicsModules'
import Matter2DViewport from './Matter2DViewport'
import { SimulationPanel } from '../ScienceTopicViewer'
import { ProjectileLauncher, InclinedPlane, projectileTheory } from './physics3d/NewSetups'
import { SimClock, TimeScale, CameraRig, StudioFloor, PHYSICS_STEP, MAX_SUBSTEPS, SOLVER_ITERATIONS } from './physics3d/sceneUtils'
import { createTelemetry, resetTelemetry, rebaseTelemetry } from './physics3d/telemetry'
import { TelemetryReadout, TelemetryChart, SetupInfoCard } from './physics3d/TelemetryPanel'
import { MobileLabHeader, MobileSheet, LAB_MOBILE_QUERY } from './physics3d/MobileSheet'
import useIsMobile from '../../../hooks/useIsMobile'

// --- Main App ---

const SETUPS_3D = ['pendulum', 'double-pendulum', 'cart-pendulum', 'spring', 'coupled-springs', 'billiards', 'nbody', 'launcher', 'incline']
const SETUPS_2D = ['pendulum', 'double-pendulum', 'cart-pendulum', 'spring', 'coupled-springs', 'billiards', 'nbody', 'cradle', 'ramp']
const GROUND_SETUPS = ['pendulum', 'cart-pendulum', 'spring', 'coupled-springs', 'launcher', 'incline']
const SPRING_POS = [0, 8, 0]
const CAMERA = { position: [0, 8, 15], fov: 50, near: 0.1, far: 500 }
const DPR = [1, 2]
const SHADOW_MAP_SIZE = [2048, 2048]
const DPR_MOBILE = [1, 1.5]
const SHADOW_MAP_SIZE_MOBILE = [1024, 1024]
const TIME_SCALES = [0.25, 0.5, 1, 2]
const DEG = Math.PI / 180

const pivotHeight = (reach) => Math.max(5, reach + 1.5)

// Camera framing per setup. `key` changes only when the framing should jump.
const computeView = (setup, s) => {
  switch (setup) {
    case 'pendulum': {
      const Y = pivotHeight(s.length)
      const ty = Y - s.length * 0.55
      return { key: `p${s.length}`, target: [0, ty, 0], position: [0, ty + 1.5, Math.max(11, 2.4 * s.length + 5)] }
    }
    case 'double-pendulum': {
      const R = s.length + s.length2
      const Y = pivotHeight(R)
      const ty = Y - R * 0.5
      return { key: `dp${R}`, target: [0, ty, 0], position: [0, ty + 1.5, Math.max(12, 2.2 * R + 5)] }
    }
    case 'cart-pendulum': {
      const Y = pivotHeight(s.length)
      const ty = Y - s.length * 0.4
      return { key: `cp${s.length}`, target: [0, ty, 0], position: [0, ty + 2, Math.max(18, 2.2 * s.length + 8)] }
    }
    case 'spring': return { key: 's', target: [0, 5, 0], position: [0, 6, 13] }
    case 'coupled-springs': return { key: 'cs', target: [0, 3.5, 0], position: [0, 5, 16] }
    case 'billiards': return { key: 'b', target: [0, 1, 0], position: [0, 15, 13] }
    case 'nbody': return { key: 'nb', target: [0, 8, 0], position: [0, 20, 24] }
    case 'launcher': {
      const a = s.launch.id ? s.launch.angle : s.launchAngle
      const v = s.launch.id ? s.launch.speed : s.launchSpeed
      const { R, H } = projectileTheory(v, a, Math.max(s.gravity, 0.5))
      const span = Math.max(R, 2 * H, 6)
      const tx = Math.max(R, 4) / 2
      const ty = Math.max(H, 1) / 2 + 0.5
      const d = 0.75 * span + 6
      return { key: `l${s.launch.id}`, target: [tx, ty, 0], position: [tx, ty + d * 0.25, d] }
    }
    case 'incline': return { key: 'i', target: [0, 2.5, 0], position: [3, 5, 15] }
    default: return { key: 'default', target: [0, 3, 0], position: [0, 8, 15] }
  }
}

const AdvancedPhysicsLab = () => {
  const isMobile = useIsMobile(LAB_MOBILE_QUERY)
  const [sheetOpen, setSheetOpen] = useState(false)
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
  const [damping, setDamping] = useState(0)
  const [restitution, setRestitution] = useState(0.9)
  const [gravityConstant, setGravityConstant] = useState(5.0)
  const [isPlaying, setIsPlaying] = useState(true)
  const [timeScale, setTimeScale] = useState(1)

  // Initial conditions (changing one re-keys / restarts that setup)
  const [pendAngle, setPendAngle] = useState(30)
  const [dpAngle, setDpAngle] = useState(120)
  const [cartAngle, setCartAngle] = useState(30)
  const [springX0, setSpringX0] = useState(1.0)
  const [coupledX0, setCoupledX0] = useState(1.0)
  const [cueSpeed, setCueSpeed] = useState(20)

  // New setups
  const [launchAngle, setLaunchAngle] = useState(45)
  const [launchSpeed, setLaunchSpeed] = useState(12)
  const [launch, setLaunch] = useState({ id: 0, angle: 45, speed: 12 })
  const [rampAngle, setRampAngle] = useState(30)
  const [mu, setMu] = useState(0.3)

  // Shared, mutable telemetry store (read by the panel at 10 Hz and by the chart's rAF loop)
  const [telemetry] = useState(createTelemetry)

  // Force re-render of physics engine when params change significantly
  const [simKey, setSimKey] = useState(0)

  const handleReset = () => {
    setSimKey(prev => prev + 1)
    setLaunch(l => (l.id === 0 ? l : { ...l, id: 0 }))
  }
  const resetRef = useRef(handleReset)
  resetRef.current = handleReset

  // Switch view mode; fall back to a setup the chosen mode can actually render
  const selectMode = (mode) => {
    setSimulationMode(mode)
    if (mode === 'Reference') setCurrentSetup('projectile')
    else if (!(mode === '3D' ? SETUPS_3D : SETUPS_2D).includes(currentSetup)) setCurrentSetup('pendulum')
  }

  const onSetupChange = (value) => {
    setCurrentSetup(value)
    handleReset()
    // Auto-switch mode based on the setup; stay in 2D if the 2D viewport supports it
    if (simulationMode === '2D' && SETUPS_2D.includes(value)) return
    if (SETUPS_3D.includes(value)) setSimulationMode('3D')
    else if (SETUPS_2D.includes(value)) setSimulationMode('2D')
    else setSimulationMode('Reference')
  }

  const launchNow = () => {
    setLaunch(l => ({ id: l.id + 1, angle: launchAngle, speed: launchSpeed }))
    setIsPlaying(true)
  }

  // Stable prop arrays so memoized scene components don't re-render on unrelated UI changes.
  // Pivots are raised so the bobs can never swing into the ground plane.
  const pendulumPos = useMemo(() => [0, pivotHeight(length), 0], [length])
  const doublePendulumPos = useMemo(() => [0, pivotHeight(length + length2), 0], [length, length2])
  const gravityVec = useMemo(() => [0, currentSetup === 'nbody' ? 0 : -gravity, 0], [gravity, currentSetup])

  // Body-creation parameters per setup: a change re-keys the setup component
  const structKey = {
    pendulum: `p-${length}-${pendAngle}`,
    'double-pendulum': `dp-${length}-${length2}-${dpAngle}`,
    'cart-pendulum': `cp-${length}-${cartAngle}`,
    spring: `s-${springX0}`,
    'coupled-springs': `cs-${coupledX0}`,
    billiards: `b-${restitution}-${cueSpeed}`,
    nbody: 'nb',
    launcher: 'l',
    incline: `i-${rampAngle}`,
  }[currentSetup] || currentSetup

  // Any restart → wipe telemetry (history, baseline, period timer)
  const resetKey = `${simulationMode}|${currentSetup}|${simKey}|${structKey}|${launch.id}`
  useEffect(() => { resetTelemetry(telemetry) }, [resetKey, telemetry])
  // Live parameter changes alter the energy function itself → new drift baseline
  useEffect(() => { rebaseTelemetry(telemetry) }, [gravity, mass, mass2, stiffness, stiffness2, damping, gravityConstant, mu, telemetry])

  const params = {
    gravity, mass, mass2, length, length2, stiffness, stiffness2, damping, restitution, gravityConstant,
    theta0: (currentSetup === 'cart-pendulum' ? cartAngle : pendAngle) * DEG,
    launchAngle, launchSpeed, launch, rampAngle, mu,
  }
  const view = computeView(currentSetup, params)

  // Keyboard: Space = play/pause, R = reset (ignored while typing in a field)
  useEffect(() => {
    const isField = (el) => !!el && (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) || el.isContentEditable)
    const onKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isField(e.target)) return
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault() // no page scroll / no button activation
        if (!e.repeat) setIsPlaying(p => !p)
      } else if (e.key === 'r' || e.key === 'R') {
        if (!e.repeat) resetRef.current()
      }
    }
    // A focused <button> is activated by Space on keyup; cancel that so Space never double-toggles
    const onKeyUp = (e) => {
      if ((e.code === 'Space' || e.key === ' ') && e.target?.tagName === 'BUTTON') e.preventDefault()
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [])

  const is3D = simulationMode === '3D'
  const showInit = is3D && ['pendulum', 'double-pendulum', 'cart-pendulum', 'spring', 'coupled-springs', 'billiards'].includes(currentSetup)

  const scenes = (
    <>
      {/* 3D Viewport */}
      {is3D && (
        <Canvas shadows dpr={isMobile ? DPR_MOBILE : DPR} camera={CAMERA}>
          <color attach="background" args={['#0b0e14']} />
          <hemisphereLight args={['#b8c7e0', '#0b0e14', 0.35]} />
          <ambientLight intensity={0.15} />
          <directionalLight
            castShadow
            position={[12, 24, 12]}
            intensity={1.6}
            shadow-mapSize={isMobile ? SHADOW_MAP_SIZE_MOBILE : SHADOW_MAP_SIZE}
            shadow-camera-left={-24}
            shadow-camera-right={24}
            shadow-camera-top={24}
            shadow-camera-bottom={-24}
            shadow-camera-far={80}
            shadow-bias={-0.0004}
          />
          <StudioFloor />
          <TimeScale scale={isMobile ? 1 : timeScale} />
          <CameraRig view={view} viewKey={`${currentSetup}|${view.key}`} />

          {/* Physics is re-keyed on reset (cheap) instead of re-creating the whole WebGL context.
              Rod lengths / restitution / initial conditions are body-creation params, so those
              setups re-key on change; mass, stiffness, damping, gravity, G and μ update live.
              Fixed 1/120 s step at every time scale; the time-scale control scales the delta
              handed to the provider (see TimeScale). */}
          <Physics
            key={simKey}
            allowSleep={false}
            gravity={gravityVec}
            isPaused={!isPlaying}
            stepSize={PHYSICS_STEP}
            maxSubSteps={MAX_SUBSTEPS}
            iterations={SOLVER_ITERATIONS}
          >
            <SimClock telemetry={telemetry} />
            {GROUND_SETUPS.includes(currentSetup) && <GroundBody />}
            {currentSetup === 'pendulum' && <Pendulum key={structKey} position={pendulumPos} length={length} mass={mass} theta0={pendAngle * DEG} gravity={gravity} telemetry={telemetry} />}
            {currentSetup === 'double-pendulum' && <DoublePendulum key={structKey} position={doublePendulumPos} length1={length} length2={length2} mass1={mass} mass2={mass2} theta0={dpAngle * DEG} gravity={gravity} telemetry={telemetry} />}
            {currentSetup === 'cart-pendulum' && <CartPendulum key={structKey} position={pendulumPos} length={length} pendulumMass={mass} cartMass={mass2} theta0={cartAngle * DEG} gravity={gravity} telemetry={telemetry} />}
            {currentSetup === 'spring' && <SpringMass key={structKey} position={SPRING_POS} stiffness={stiffness} damping={damping} mass={mass} x0={springX0} gravity={gravity} telemetry={telemetry} />}
            {currentSetup === 'coupled-springs' && <CoupledSprings key={structKey} position={SPRING_POS} stiffness1={stiffness} stiffness2={stiffness2} damping={damping} mass1={mass} mass2={mass2} x0={coupledX0} gravity={gravity} telemetry={telemetry} />}
            {currentSetup === 'billiards' && <Billiards key={structKey} restitution={restitution} cueSpeed={cueSpeed} telemetry={telemetry} />}
            {currentSetup === 'nbody' && <NBodyGravity gConstant={gravityConstant} paused={!isPlaying} telemetry={telemetry} />}
            {currentSetup === 'launcher' && <ProjectileLauncher angleDeg={launchAngle} speed={launchSpeed} launch={launch} gravity={gravity} telemetry={telemetry} />}
            {currentSetup === 'incline' && <InclinedPlane key={structKey} angleDeg={rampAngle} mu={mu} mass={mass} gravity={gravity} telemetry={telemetry} />}
          </Physics>

          {/* Local light-former environment for reflections: no runtime HDR download from a CDN */}
          <Environment resolution={isMobile ? 64 : 128}>
            <Lightformer intensity={2} position={[0, 5, -9]} scale={[10, 10, 1]} />
            <Lightformer intensity={1} rotation-y={Math.PI / 2} position={[-6, 1, 0]} scale={[20, 1, 1]} />
            <Lightformer intensity={1} rotation-y={-Math.PI / 2} position={[6, 1, 0]} scale={[20, 1, 1]} />
            <Lightformer intensity={0.6} rotation-x={Math.PI / 2} position={[0, 8, 0]} scale={[10, 10, 1]} />
          </Environment>
          <OrbitControls makeDefault enableDamping dampingFactor={0.05} />
        </Canvas>
      )}

      {/* 2D Viewport */}
      {simulationMode === '2D' && (
        <Matter2DViewport
          currentSetup={currentSetup}
          isPlaying={isPlaying}
          gravity={gravity}
          gravityConstant={gravityConstant}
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
        <div className="adv-lab-ref" style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
          <SimulationPanel simulationType={currentSetup} color="#0ff" topic={{title: currentSetup}} />
        </div>
      )}
    </>
  )

  const setupSelect = (style, className) => (
    <select
      className={className}
      aria-label="Simulation setup"
      style={style}
      value={currentSetup}
      onChange={(e) => onSetupChange(e.target.value)}
    >
      <optgroup label="3D Interactive Physics">
        <option value="pendulum">Simple Pendulum</option>
        <option value="double-pendulum">Double Pendulum</option>
        <option value="cart-pendulum">Cart Pendulum</option>
        <option value="spring">Spring-Mass System</option>
        <option value="coupled-springs">Coupled Springs</option>
        <option value="billiards">Elastic Collisions (Billiards)</option>
        <option value="nbody">N-Body Gravity</option>
        <option value="launcher">Projectile Launcher</option>
        <option value="incline">Inclined Plane (Friction)</option>
      </optgroup>
      <optgroup label="2D Matter Physics">
        <option value="cradle">Newton's Cradle</option>
        <option value="ramp">Inclined Plane (2D)</option>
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
  )

  // Reference simulations bring their own controls; the lab sliders would do nothing there
  const sliders = simulationMode !== 'Reference' && (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>

      {currentSetup !== 'nbody' && !(simulationMode === '2D' && currentSetup === 'billiards') && (
        <ControlSlider label="Gravity (m/s²)" min={0} max={30} step={0.1} value={gravity} onChange={setGravity} />
      )}

      {['pendulum', 'double-pendulum', 'cart-pendulum', 'spring', 'coupled-springs', 'ramp', 'incline'].includes(currentSetup) && (
        <ControlSlider label={currentSetup === 'incline' ? 'Block Mass (kg)' : currentSetup === 'ramp' ? 'Ball Mass (kg)' : 'Mass 1 (kg)'} min={0.1} max={10} step={0.1} value={mass} onChange={setMass} />
      )}

      {['double-pendulum', 'cart-pendulum', 'coupled-springs', 'ramp'].includes(currentSetup) && (
        <ControlSlider label={currentSetup === 'cart-pendulum' ? "Cart Mass (kg)" : currentSetup === 'ramp' ? "Box Mass (kg)" : "Mass 2 (kg)"} min={0.1} max={10} step={0.1} value={mass2} onChange={setMass2} />
      )}

      {['pendulum', 'double-pendulum', 'cart-pendulum'].includes(currentSetup) && (
        <ControlSlider label="Rod Length 1 (m)" min={1} max={10} step={0.1} value={length} onChange={setLength} />
      )}

      {['double-pendulum'].includes(currentSetup) && (
        <ControlSlider label="Rod Length 2 (m)" min={1} max={10} step={0.1} value={length2} onChange={setLength2} />
      )}

      {['spring', 'coupled-springs'].includes(currentSetup) && (
        <ControlSlider label="Spring Stiffness 1 (k, N/m)" min={10} max={500} step={10} value={stiffness} onChange={setStiffness} />
      )}

      {['coupled-springs'].includes(currentSetup) && (
        <ControlSlider label="Spring Stiffness 2 (k, N/m)" min={10} max={500} step={10} value={stiffness2} onChange={setStiffness2} />
      )}

      {['spring', 'coupled-springs'].includes(currentSetup) && (
        <ControlSlider label="Damping c (N·s/m)" min={0} max={10} step={0.1} value={damping} onChange={setDamping} />
      )}

      {['billiards', 'cradle', 'ramp'].includes(currentSetup) && (
        <ControlSlider label="Restitution e (Bounciness)" min={0.1} max={1} step={0.1} value={restitution} onChange={setRestitution} />
      )}

      {['nbody'].includes(currentSetup) && (
        <ControlSlider label="Gravity Constant (G)" min={0.1} max={20} step={0.1} value={gravityConstant} onChange={setGravityConstant} />
      )}

      {is3D && currentSetup === 'launcher' && (
        <>
          <ControlSlider label="Launch Angle (°)" min={5} max={85} step={1} value={launchAngle} onChange={setLaunchAngle} />
          <ControlSlider label="Launch Speed (m/s)" min={2} max={25} step={0.5} value={launchSpeed} onChange={setLaunchSpeed} />
          <button style={{ ...controlBtnStyle, background: '#0a5d6b', borderColor: '#0ff' }} onClick={launchNow}>🚀 Launch</button>
        </>
      )}

      {is3D && currentSetup === 'incline' && (
        <>
          <ControlSlider label="Ramp Angle θ (°)" min={0} max={60} step={1} value={rampAngle} onChange={setRampAngle} />
          <ControlSlider label="Friction Coefficient μ" min={0} max={1.2} step={0.01} value={mu} onChange={setMu} />
        </>
      )}

    </div>
  )

  const initBlock = showInit && (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
      <label style={{ ...labelStyle, marginBottom: 0, color: '#8fdcff' }}>Initial conditions (restarts the run)</label>
      {currentSetup === 'pendulum' && <ControlSlider label="Initial Angle θ₀ (°)" min={1} max={170} step={1} value={pendAngle} onChange={setPendAngle} />}
      {currentSetup === 'double-pendulum' && <ControlSlider label="Initial Angle θ₀, both rods (°)" min={1} max={179} step={1} value={dpAngle} onChange={setDpAngle} />}
      {currentSetup === 'cart-pendulum' && <ControlSlider label="Initial Angle θ₀ (°)" min={1} max={170} step={1} value={cartAngle} onChange={setCartAngle} />}
      {currentSetup === 'spring' && <ControlSlider label="Initial Displacement x₀ (m)" min={-2} max={2} step={0.1} value={springX0} onChange={setSpringX0} />}
      {currentSetup === 'coupled-springs' && <ControlSlider label="Mass 1 Initial Displacement (m)" min={-2} max={2} step={0.1} value={coupledX0} onChange={setCoupledX0} />}
      {currentSetup === 'billiards' && <ControlSlider label="Cue Ball Speed (m/s)" min={2} max={40} step={1} value={cueSpeed} onChange={setCueSpeed} />}
    </div>
  )

  if (isMobile) {
    // Phones: full-screen viewport, compact header, controls in a bottom sheet with fewer details
    return (
      <div className={`advanced-physics-lab is-mobile${is3D ? ' is-3d' : ''}`}>
        <div className="adv-lab-viewport">{scenes}</div>
        <MobileLabHeader title="Physics Lab" mode={simulationMode} onMode={selectMode} />
        <MobileSheet
          open={sheetOpen}
          onToggle={() => setSheetOpen(o => !o)}
          bar={(
            <>
              <button type="button" className="adv-m-btn adv-m-icon" onClick={() => setIsPlaying(p => !p)} aria-label={isPlaying ? 'Pause' : 'Play'}>
                {isPlaying ? '⏸' : '▶'}
              </button>
              <button type="button" className="adv-m-btn adv-m-icon" onClick={handleReset} aria-label="Reset">⟲</button>
              {is3D && currentSetup === 'launcher' && (
                <button type="button" className="adv-m-btn adv-m-icon is-accent" onClick={launchNow} aria-label="Launch">🚀</button>
              )}
              {setupSelect(undefined, 'adv-m-select')}
            </>
          )}
        >
          {is3D && <SetupInfoCard setup={currentSetup} compact />}
          {is3D && <TelemetryReadout telemetry={telemetry} setup={currentSetup} params={params} compact />}
          {sliders}
          {initBlock}
        </MobileSheet>
      </div>
    )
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
            <button style={btnStyle(simulationMode === '2D')} onClick={() => selectMode('2D')}>2D Mode</button>
            <button style={btnStyle(simulationMode === '3D')} onClick={() => selectMode('3D')}>3D Mode</button>
            <button style={btnStyle(simulationMode === 'Reference')} onClick={() => selectMode('Reference')}>References</button>
          </div>
        </div>

        {scenes}
      </div>

      {/* RIGHT PANE: Control Center (myphysicslab style) */}
      <div className="adv-lab-controls">

        {/* Playback Controls */}
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
          <button style={controlBtnStyle} onClick={() => setIsPlaying(!isPlaying)} title="Space">
            {isPlaying ? '⏸ Pause' : '▶ Play'}
          </button>
          <button style={controlBtnStyle} onClick={handleReset} title="R">
            🔄 Reset
          </button>
        </div>

        {is3D && (
          <div>
            <label style={labelStyle}>Time scale</label>
            <div className="adv3d-seg adv3d-seg-wide">
              {TIME_SCALES.map((s) => (
                <button key={s} type="button" className={timeScale === s ? 'active' : ''} onClick={() => setTimeScale(s)}>{s}×</button>
              ))}
            </div>
            <div className="adv3d-note"><kbd className="adv3d-kbd">Space</kbd> play/pause · <kbd className="adv3d-kbd">R</kbd> reset</div>
          </div>
        )}

        <hr style={{ borderColor: '#333', width: '100%' }} />

        {/* Setup Selector */}
        <div>
          <label style={labelStyle}>Simulation Setup</label>
          {setupSelect(selectStyle)}
        </div>

        {is3D && <SetupInfoCard setup={currentSetup} />}

        {sliders}

        {initBlock}

        {is3D && (
          <>
            <TelemetryReadout telemetry={telemetry} setup={currentSetup} params={params} />
            <TelemetryChart telemetry={telemetry} setup={currentSetup} />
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

export default AdvancedPhysicsLab

import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import ProjectileSim from './simulations/ProjectileSim'
import PendulumSim from './simulations/PendulumSim'
import GravitySim from './simulations/GravitySim'
import GasLawSim from './simulations/GasLawSim'
import EFieldSim from './simulations/EFieldSim'
import ForcesSim from './simulations/ForcesSim'
import EnergySim from './simulations/EnergySim'
import CollisionSim from './simulations/CollisionSim'
import RotationSim from './simulations/RotationSim'
import OrbitSim from './simulations/OrbitSim'
import BlackholeSim from './simulations/BlackholeSim'
import CarnotSim from './simulations/CarnotSim'
import RadiationSim from './simulations/RadiationSim'
import CircuitsSim from './simulations/CircuitsSim'
import MagnetismSim from './simulations/MagnetismSim'
import QuantumSim from './simulations/QuantumSim'
import OrbitalsSim from './simulations/OrbitalsSim'
import StandardModelSim from './simulations/StandardModelSim'
import StarsSim from './simulations/StarsSim'
import UniverseSim from './simulations/UniverseSim'
import OpticsSim from './simulations/OpticsSim'
import InterferenceSim from './simulations/InterferenceSim'
import NuclearSim from './simulations/NuclearSim'
import FluidSim from './simulations/FluidSim'
import StatMechSim from './simulations/StatMechSim'
import WavesSim from './simulations/WavesSim'
import RelativitySim from './simulations/RelativitySim'
import BandTheorySim from './simulations/BandTheorySim'

import MoleSim from './simulations/MoleSim'
import ElectronConfigSim from './simulations/ElectronConfigSim'
import BondingSim from './simulations/BondingSim'
import ThermochemSim from './simulations/ThermochemSim'
import KineticsSim from './simulations/KineticsSim'
import EquilibriumSim from './simulations/EquilibriumSim'
import OrganicSim from './simulations/OrganicSim'

// ============================================================
// Formula Card
// ============================================================
const FormulaCard = ({ formula, color }) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    style={{
      padding: '0.75rem 1rem',
      borderRadius: 10,
      background: 'var(--panel)',
      border: `1px solid var(--border)`,
      marginBottom: '0.5rem',
      display: 'grid',
      gridTemplateColumns: '1fr auto',
      gap: '0.5rem',
      alignItems: 'start',
    }}
  >
    <div>
      <div style={{ color: 'var(--text)', fontSize: '0.75rem', opacity: 0.7, marginBottom: '0.15rem' }}>{formula.name}</div>
      <div style={{
        fontFamily: 'monospace', fontSize: '0.95rem', color, fontWeight: 600,
        background: 'var(--bg)', borderRadius: 6, padding: '0.3rem 0.6rem', display: 'inline-block', border: '1px solid var(--border)'
      }}>{formula.eq}</div>
      {formula.desc && (
        <div style={{ fontSize: '0.72rem', color: 'var(--text)', opacity: 0.8, marginTop: '0.2rem' }}>{formula.desc}</div>
      )}
    </div>
  </motion.div>
)

// ============================================================
// Concept Card
// ============================================================
const ConceptCard = ({ concept, color, index }) => {
  const [open, setOpen] = useState(false)
  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
      style={{
        borderRadius: 10, overflow: 'hidden',
        border: `1px solid ${open ? color : 'var(--border)'}`,
        marginBottom: '0.5rem',
        background: open ? 'var(--bg)' : 'var(--panel)',
        boxShadow: open ? '0 2px 8px var(--shadow)' : 'none',
        transition: 'all 0.2s',
      }}
    >
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '0.65rem 0.9rem', background: 'transparent', border: 'none', cursor: 'pointer',
          color: open ? color : 'var(--text)', textAlign: 'left',
        }}
      >
        <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{concept.title}</span>
        <span style={{ fontSize: '0.8rem', opacity: 0.7, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>▾</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{ overflow: 'hidden' }}
          >
            <div style={{ padding: '0 0.9rem 0.75rem', fontSize: '0.82rem', lineHeight: 1.7, color: 'var(--text)' }}>
              {concept.body}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

// ============================================================
// Constants Panel
// ============================================================
const ConstantsPanel = ({ constants, color }) => {
  if (!constants?.length) return null
  return (
    <div style={{ marginTop: '1rem', padding: '0.75rem', borderRadius: 10, background: 'var(--panel)', border: `1px solid var(--border)` }}>
      <div style={{ fontSize: '0.7rem', color, opacity: 0.9, marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Key Constants</div>
      {constants.map(c => (
        <div key={c.symbol} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.25rem 0', borderBottom: '1px solid var(--border)', fontSize: '0.8rem' }}>
          <span style={{ fontFamily: 'monospace', color }}>{c.symbol}</span>
          <span style={{ color: 'var(--text)', textAlign: 'right', maxWidth: '60%' }}>{c.value}</span>
          <span style={{ opacity: 0.5, fontSize: '0.7rem', display: 'none' }}>{c.name}</span>
        </div>
      ))}
    </div>
  )
}

// ============================================================
// Simulation Switcher
// ============================================================
export const SimulationPanel = ({ simulationType, color, topic }) => {
  switch (simulationType) {
    case 'projectile': return <ProjectileSim color={color} />
    case 'forces': return <ForcesSim color={color} />
    case 'energy': return <EnergySim color={color} />
    case 'collision': return <CollisionSim color={color} />
    case 'rotation': return <RotationSim color={color} />
    case 'pendulum': return <PendulumSim color={color} />
    case 'gravity': return <GravitySim color={color} />
    case 'orbit': return <OrbitSim color={color} />
    case 'blackhole': return <BlackholeSim color={color} />
    case 'gas': return <GasLawSim color={color} />
    case 'carnot': return <CarnotSim color={color} />
    case 'radiation': return <RadiationSim color={color} />
    case 'efield': return <EFieldSim color={color} />
    case 'circuits': return <CircuitsSim color={color} />
    case 'magnetism': return <MagnetismSim color={color} />
    case 'quantum': return <QuantumSim color={color} />
    case 'orbitals': return <OrbitalsSim color={color} />
    case 'standard-model': return <StandardModelSim color={color} />
    case 'stars': return <StarsSim color={color} />
    case 'universe': return <UniverseSim color={color} />
    case 'optics': return <OpticsSim color={color} />
    case 'interference': return <InterferenceSim color={color} />
    case 'nuclear': return <NuclearSim color={color} />
    case 'fluid': return <FluidSim color={color} />
    case 'statmech': return <StatMechSim color={color} />
    case 'waves': return <WavesSim color={color} />
    case 'relativity': return <RelativitySim color={color} />
    case 'bandtheory': return <BandTheorySim color={color} />
    
    // Chemistry Simulations
    case 'mole': return <MoleSim color={color} />
    case 'electron-config': 
    case 'periodic': return <ElectronConfigSim color={color} />
    case 'bonding': 
    case 'materials': return <BondingSim color={color} />
    case 'thermochem': return <ThermochemSim color={color} />
    case 'kinetics': return <KineticsSim color={color} />
    case 'equilibrium': 
    case 'electrochemistry': return <EquilibriumSim color={color} />
    case 'organic': 
    case 'biochem': return <OrganicSim color={color} />
    // nuclear is already handled by NuclearSim from Physics!
    case 'nuclear-chem': return <NuclearSim color={color} />
    case 'spectroscopy': return (
        <div style={{ padding: '2rem', textAlign: 'center', opacity: 0.5, fontSize: '0.85rem', border: `1px dashed ${color}40`, borderRadius: 10 }}>
          <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🌈</div>
          Interactive spectroscopy analysis for <strong>{topic?.title}</strong>
        </div>
      )
    default:
      return (
        <div style={{ padding: '2rem', textAlign: 'center', opacity: 0.5, fontSize: '0.85rem', border: `1px dashed ${color}40`, borderRadius: 10 }}>
          <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🔬</div>
          Interactive simulation for <strong>{topic?.title}</strong>
          <div style={{ fontSize: '0.75rem', marginTop: '0.5rem' }}>Explore the formulas and concepts above</div>
        </div>
      )
  }
}

// ============================================================
// Topic Viewer - Main Component
// ============================================================
const ScienceTopicViewer = ({ topic, color }) => {
  const [tab, setTab] = useState('formulas')

  const tabs = [
    ...(topic?.formulas?.length ? [{ id: 'formulas', label: '📐 Formulas', count: topic.formulas.length }] : []),
    ...(topic?.concepts?.length ? [{ id: 'concepts', label: '💡 Concepts', count: topic.concepts.length }] : []),
    ...(topic?.applications?.length ? [{ id: 'applications', label: '🌍 Applications', count: topic.applications.length }] : []),
    ...(topic?.examples?.length ? [{ id: 'examples', label: '📝 Examples', count: topic.examples.length }] : []),
    ...(topic?.simulation ? [{ id: 'simulation', label: '🔬 Simulation' }] : []),
    ...(topic?.constants?.length ? [{ id: 'constants', label: '🔢 Constants', count: topic.constants.length }] : []),
  ];

  // If the current tab doesn't exist in the new tabs list, fallback to the first available tab
  React.useEffect(() => {
    if (tabs.length > 0 && !tabs.find(t => t.id === tab)) {
      setTab(tabs[0].id);
    }
  }, [topic, tab, tabs]);

  if (!topic) return (
    <div style={{ padding: '2rem', textAlign: 'center', opacity: 0.5 }}>
      Select a topic from the list to explore it here
    </div>
  )

  const activeTabContent = tabs.find(t => t.id === tab) ? tab : (tabs.length > 0 ? tabs[0].id : null);

  return (
    <div>
      {/* Topic header */}
      <div style={{ marginBottom: '1rem', padding: '1rem', borderRadius: 12, background: 'var(--panel)', border: `1px solid var(--border)` }}>
        <h3 style={{ color, margin: '0 0 0.25rem', fontSize: '1.1rem' }}>{topic.title}</h3>
        <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text)', opacity: 0.8 }}>{topic.subtitle}</p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            padding: '0.35rem 0.85rem', borderRadius: 16, cursor: 'pointer', fontSize: '0.78rem',
            border: activeTabContent === t.id ? `1.5px solid ${color}` : '1px solid var(--border)',
            background: activeTabContent === t.id ? 'var(--bg)' : 'var(--panel)',
            color: activeTabContent === t.id ? color : 'var(--text)', opacity: activeTabContent === t.id ? 1 : 0.7, transition: 'all 0.15s', fontWeight: activeTabContent === t.id ? 600 : 400,
          }}>
            {t.label}{t.count > 0 ? ` (${t.count})` : ''}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <AnimatePresence mode="wait">
        {activeTabContent === 'formulas' && (
          <motion.div key="formulas" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {topic.formulas?.map((f, i) => <FormulaCard key={i} formula={f} color={color} />)}
          </motion.div>
        )}
        {activeTabContent === 'concepts' && (
          <motion.div key="concepts" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {topic.concepts?.map((c, i) => <ConceptCard key={c.title} concept={c} color={color} index={i} />)}
          </motion.div>
        )}
        {activeTabContent === 'applications' && (
          <motion.div key="applications" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <h4 style={{ color, fontSize: '0.9rem', marginBottom: '1rem', marginTop: 0 }}>Real-World Applications</h4>
            {topic.applications?.map((a, i) => (
              <div key={i} style={{ marginBottom: '1rem', padding: '1rem', background: 'var(--panel)', borderRadius: 8, borderLeft: `3px solid ${color}`, borderTop: '1px solid var(--border)', borderRight: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
                <div style={{ fontWeight: 600, color: 'var(--text)', marginBottom: '0.4rem', fontSize: '0.85rem' }}>{a.title}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text)', opacity: 0.9, lineHeight: 1.6 }}>{a.body}</div>
              </div>
            ))}
          </motion.div>
        )}
        {activeTabContent === 'examples' && (
          <motion.div key="examples" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <h4 style={{ color, fontSize: '0.9rem', marginBottom: '1rem', marginTop: 0 }}>Worked Examples & Implementation</h4>
            {topic.examples?.map((ex, i) => (
              <div key={i} style={{ marginBottom: '1rem', padding: '1rem', background: 'var(--panel)', borderRadius: 8, border: '1px solid var(--border)' }}>
                <div style={{ fontWeight: 600, color, marginBottom: '0.4rem', fontSize: '0.85rem' }}>Example: {ex.title}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text)', marginBottom: '0.5rem', whiteSpace: 'pre-wrap', fontFamily: 'monospace', background: 'var(--bg)', padding: '0.5rem', borderRadius: 4, border: '1px solid var(--border)' }}>
                  {ex.problem}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text)', opacity: 0.9, whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                  <strong style={{color: 'var(--text)'}}>Solution:</strong><br/>
                  {ex.solution}
                </div>
              </div>
            ))}
          </motion.div>
        )}
        {activeTabContent === 'simulation' && (
          <motion.div key="sim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <SimulationPanel simulationType={topic.simulation} color={color} topic={topic} />
          </motion.div>
        )}
        {activeTabContent === 'constants' && (
          <motion.div key="constants" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <ConstantsPanel constants={topic.constants} color={color} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default ScienceTopicViewer

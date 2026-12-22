import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import ScientificCalculator from '../components/calculator/ScientificCalculator'
import UnitConverter from '../components/calculator/UnitConverter'

const menuItems = [
  {
    path: '/physics',
    title: 'Physics Reference',
    description: 'Mechanics, gravity, waves, fields, optics, nuclear physics, relativity, and worked formula examples.',
    icon: '⚛️',
    tags: ['Constants', 'Examples', 'Simulations'],
  },
  {
    path: '/chemistry',
    title: 'Chemistry Reference',
    description: 'Atomic structure, bonding, stoichiometry, thermochemistry, kinetics, equilibrium, and materials chemistry.',
    icon: '⚗️',
    tags: ['Moles', 'pH', 'Periodic Trends'],
  },
  {
    path: '/sandbox',
    title: 'Physics Sandbox',
    description: 'Fast 2D and 3D labs for pendulums, collisions, forces, gravity, energy, and classroom demonstrations.',
    icon: '🎯',
    tags: ['2D/3D', 'Controls', 'Telemetry'],
  },
  {
    path: '/chemistry-sandbox',
    title: 'Chemistry Sandbox',
    description: 'Build elements, molecules, formulas, and bond models with live molecular data and visual controls.',
    icon: '🧪',
    tags: ['Molecules', 'Elements', 'Bonds'],
  },
  {
    path: '/periodic-table',
    title: 'Periodic Table',
    description: 'All 118 elements with atomic masses, electron configurations, oxidation states, and category filters.',
    icon: '🧬',
    tags: ['Elements', 'Configs', 'Search'],
  },
]

const Home = () => {
  const [showCalculator, setShowCalculator] = useState(false)
  const [showConverter, setShowConverter] = useState(false)

  return (
    <main className="home-page">
      <header className="home-shell home-header">
        <Link to="/" className="brand-mark" aria-label="Science Lab home">
          <img src="/science-lab.svg" alt="" />
          <span>Science Lab</span>
        </Link>
        <nav className="home-nav" aria-label="Main sections">
          <Link className="btn" to="/physics">Physics</Link>
          <Link className="btn" to="/chemistry">Chemistry</Link>
          <Link className="btn" to="/sandbox">Sandbox</Link>
          <Link className="btn" to="/periodic-table">Elements</Link>
        </nav>
      </header>

      <section className="home-shell home-hero">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
          <p className="eyebrow">Science Lab</p>
          <h1>The Interactive STEM Sandbox.</h1>
          <p>
            Professional-grade physics and chemistry simulations, references, and tools — built for focused learning.
          </p>
          <div className="hero-cta">
            <Link className="btn btn-primary" to="/sandbox">Physics Sandbox</Link>
            <Link className="btn btn-success" to="/chemistry-sandbox">Chemistry Sandbox</Link>
            <button className="btn" onClick={() => setShowCalculator(true)}>Scientific Calculator</button>
            <button className="btn" onClick={() => setShowConverter(true)}>Unit Converter</button>
          </div>
        </motion.div>

        <motion.div className="lab-visual" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }} aria-hidden="true">
          <div className="lab-visual-top">
            <strong>Science Lab Console</strong>
            <span>Physics · Chemistry · Data</span>
          </div>
          <div className="lab-visual-stage">
            <div className="orbit-ring" />
            <div className="orbit-ring" />
            <div className="molecule-bond" />
            <div className="atom-node one" />
            <div className="atom-node two" />
            <div className="atom-node three" />
            <div className="mini-panel">
              <div><span>Projectile range</span><strong>91.7 m</strong></div>
              <div><span>Water angle</span><strong>104.5°</strong></div>
              <div><span>Gas law</span><strong>PV=nRT</strong></div>
            </div>
          </div>
        </motion.div>
      </section>

      <section className="home-shell lab-grid" aria-label="Science Lab sections">
        {menuItems.map((item, index) => (
          <motion.div key={item.path} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 * index }}>
            <Link className="lab-card" to={item.path}>
              <span className="lab-card-icon">{item.icon}</span>
              <h2>{item.title}</h2>
              <p>{item.description}</p>
              <div className="tag-list">
                {item.tags.map(tag => <span key={tag}>{tag}</span>)}
              </div>
            </Link>
          </motion.div>
        ))}
      </section>

      <footer className="home-footer">
        <div className="home-shell">
          <span>Copyright © 2026 <a href="https://aflah.xyz">Mohd-Aflah</a>. All rights reserved.</span>
          <span className="home-actions">
            <a href="mailto:support@aflah.xyz">support@aflah.xyz</a>
            <Link to="/legal/privacy">Privacy</Link>
            <Link to="/legal/terms">Terms</Link>
            <Link to="/legal/copyright">Copyright</Link>
          </span>
        </div>
      </footer>

      <AnimatePresence>
        {showCalculator && (
          <motion.div
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowCalculator(false)}
          >
            <ScientificCalculator color="#0f766e" onClose={() => setShowCalculator(false)} />
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {showConverter && (
          <motion.div
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowConverter(false)}
          >
            <UnitConverter color="#0f766e" onClose={() => setShowConverter(false)} />
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  )
}

export default Home

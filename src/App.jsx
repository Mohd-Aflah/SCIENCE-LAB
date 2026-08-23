import React, { useEffect, Suspense, lazy } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'

// Context providers
import { ThemeProvider } from './contexts/ThemeContext'
// Components
import ThemeToggle from './components/ThemeToggle'
import GlobalSearch from './components/GlobalSearch'

const Home = lazy(() => import('./pages/Home'))
const PhysicsPlayground = lazy(() => import('./pages/PhysicsPlayground'))
const ChemistryLab = lazy(() => import('./pages/ChemistryLab'))
const Legal = lazy(() => import('./pages/Legal'))
const AdvancedChemistryLab = lazy(() => import('./components/science/simulations/AdvancedChemistryLab'))
const AdvancedPhysicsLab = lazy(() => import('./components/science/simulations/AdvancedPhysicsLab'))

function App() {
  // Handle keyboard shortcuts globally
  useEffect(() => {
    const handleKeyPress = (e) => {
      // Global shortcuts
      if (e.altKey && e.key === 't') {
        e.preventDefault()
        // Theme toggle handled by ThemeContext
      }
      
      if (e.key === 'Escape') {
        // Close any open modals
        const modals = document.querySelectorAll('.modal-overlay')
        modals.forEach(modal => {
          if (modal.style.display !== 'none') {
            modal.click()
          }
        })
      }
    }

    document.addEventListener('keydown', handleKeyPress)
    return () => document.removeEventListener('keydown', handleKeyPress)
  }, [])

  return (
    <ThemeProvider>
        <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <div className="App">

            <div className="landscape-warning">
              <span style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔄</span>
              <h2 style={{ marginBottom: '1rem' }}>Landscape Required</h2>
              <p>Please rotate your device to landscape mode.</p>
              <p style={{ marginTop: '0.5rem', color: 'var(--muted)', fontSize: '0.9rem' }}>For the best experience, we highly recommend using a desktop screen.</p>
            </div>
            
            <div className="app-content">
              <GlobalSearch />
              <ThemeToggle />
              
              <Suspense fallback={<div style={{ display: 'flex', height: '100vh', alignItems: 'center', justifyContent: 'center', color: 'var(--text)', fontSize: '1.2rem' }}>Loading Interactive Lab...</div>}>
                <AnimatePresence mode="wait">
                  <Routes>
                    <Route 
                      path="/" 
                      element={
                        <motion.div
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -20 }}
                          transition={{ duration: 0.3 }}
                        >
                          <Home />
                        </motion.div>
                      } 
                    />
                    <Route 
                      path="/physics" 
                      element={
                        <motion.div
                          initial={{ opacity: 0, x: 100 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -100 }}
                          transition={{ duration: 0.3 }}
                        >
                          <PhysicsPlayground />
                        </motion.div>
                      } 
                    />
                    {/* Redirect unknown routes to home */}
                    <Route 
                      path="/chemistry" 
                      element={
                        <motion.div
                          initial={{ opacity: 0, y: 30 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -30 }}
                          transition={{ duration: 0.3 }}
                        >
                          <ChemistryLab />
                        </motion.div>
                      } 
                    />
                    <Route 
                      path="/sandbox" 
                      element={
                        <motion.div
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 1.05 }}
                          transition={{ duration: 0.3 }}
                          style={{ height: '100vh', width: '100vw' }}
                        >
                          <AdvancedPhysicsLab />
                        </motion.div>
                      } 
                    />
                    <Route 
                      path="/chemistry-sandbox" 
                      element={
                        <motion.div
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 1.05 }}
                          transition={{ duration: 0.3 }}
                          style={{ height: '100vh', width: '100vw' }}
                        >
                          <AdvancedChemistryLab />
                        </motion.div>
                      } 
                    />

                    <Route 
                      path="/legal/:page" 
                      element={
                        <motion.div
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -20 }}
                          transition={{ duration: 0.3 }}
                        >
                          <Legal />
                        </motion.div>
                      } 
                    />
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                  </AnimatePresence>
                </Suspense>
            </div>
          </div>
        </Router>
    </ThemeProvider>
  )
}

export default App

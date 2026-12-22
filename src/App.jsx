import React, { Suspense, lazy, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'

import { ThemeProvider } from './contexts/ThemeContext'
import ThemeToggle from './components/ThemeToggle'
import GlobalSearch from './components/GlobalSearch'

const Home = lazy(() => import('./pages/Home'))
const PhysicsPlayground = lazy(() => import('./pages/PhysicsPlayground'))
const ChemistryLab = lazy(() => import('./pages/ChemistryLab'))
const Legal = lazy(() => import('./pages/Legal'))
const PeriodicTable = lazy(() => import('./pages/PeriodicTable'))
const AdvancedChemistryLab = lazy(() => import('./components/science/simulations/AdvancedChemistryLab'))
const AdvancedPhysicsLab = lazy(() => import('./components/science/simulations/AdvancedPhysicsLab'))

const TRANSITION = { duration: 0.25 }
const FULLSCREEN = { height: '100dvh', width: '100%' }

const VARIANTS = {
  fadeUp: { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -20 } },
  slide: { initial: { opacity: 0, x: 60 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -60 } },
  zoom: { initial: { opacity: 0, scale: 0.97 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 1.02 } },
}

const PAGE_TITLES = {
  '/': 'Science Lab | Interactive Physics & Chemistry',
  '/physics': 'Physics Playground | Science Lab',
  '/chemistry': 'Chemistry Lab | Science Lab',
  '/sandbox': 'Physics Sandbox | Science Lab',
  '/chemistry-sandbox': 'Chemistry Sandbox | Science Lab',
  '/periodic-table': 'Periodic Table | Science Lab',
}

const Page = ({ variant = 'fadeUp', fullscreen = false, children }) => (
  <motion.div {...VARIANTS[variant]} transition={TRANSITION} style={fullscreen ? FULLSCREEN : undefined}>
    {children}
  </motion.div>
)

const Loading = () => (
  <div
    role="status"
    style={{ display: 'flex', height: '100dvh', alignItems: 'center', justifyContent: 'center', color: 'var(--text)', fontSize: '1.2rem' }}
  >
    Loading Interactive Lab...
  </div>
)

const AnimatedRoutes = () => {
  const location = useLocation()

  useEffect(() => {
    const { pathname } = location
    document.title = pathname.startsWith('/legal/')
      ? 'Legal | Science Lab'
      : PAGE_TITLES[pathname] || PAGE_TITLES['/']
  }, [location])

  // Keying Routes by pathname lets AnimatePresence run exit animations between pages
  return (
    <AnimatePresence mode="wait" initial={false}>
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Page><Home /></Page>} />
        <Route path="/physics" element={<Page variant="slide"><PhysicsPlayground /></Page>} />
        <Route path="/chemistry" element={<Page><ChemistryLab /></Page>} />
        <Route path="/sandbox" element={<Page variant="zoom" fullscreen><AdvancedPhysicsLab /></Page>} />
        <Route path="/chemistry-sandbox" element={<Page variant="zoom" fullscreen><AdvancedChemistryLab /></Page>} />
        <Route path="/periodic-table" element={<Page><PeriodicTable /></Page>} />
        <Route path="/legal/:page" element={<Page><Legal /></Page>} />
        {/* Redirect unknown routes to home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  )
}

// Full-screen sandboxes have their own controls in the top-right, so the floating buttons move aside
const SANDBOX_ROUTES = ['/sandbox', '/chemistry-sandbox']

const AppContent = ({ children }) => {
  const { pathname } = useLocation()
  return (
    <div className={`app-content${SANDBOX_ROUTES.includes(pathname) ? ' sandbox-route' : ''}`}>
      {children}
    </div>
  )
}

function App() {
  return (
    <ThemeProvider>
      <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <div className="App">

          <AppContent>
            <GlobalSearch />
            <ThemeToggle />
            <Suspense fallback={<Loading />}>
              <AnimatedRoutes />
            </Suspense>
          </AppContent>
        </div>
      </Router>
    </ThemeProvider>
  )
}

export default App

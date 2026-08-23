import React, { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'

const searchData = [
  { id: 1, title: "Physics Playground", path: "/physics", description: "Learn fundamental physics concepts.", category: "Pages" },
  { id: 2, title: "Chemistry Lab", path: "/chemistry", description: "Explore the periodic table and chemical reactions.", category: "Pages" },
  { id: 3, title: "Physics Sandbox", path: "/sandbox", description: "True 3D physics engine with gravity, collisions, and dominoes.", category: "Simulations" },
  { id: 4, title: "Chemistry Sandbox", path: "/chemistry-sandbox", description: "Procedural 3D molecular generation.", category: "Simulations" },
  { id: 8, title: "Periodic Table", path: "/chemistry-sandbox", description: "Spawn all 118 elements.", category: "Chemistry Tools" },
  { id: 9, title: "Compound Builder", path: "/chemistry-sandbox", description: "Type a formula like C6H12O6 to generate a molecule.", category: "Chemistry Tools" }
];

const GlobalSearch = () => {
  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [results, setResults] = useState([])
  const inputRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (query.trim() === '') {
      setResults(searchData.slice(0, 4)) // Show defaults
      return
    }

    const lowerQ = query.toLowerCase()
    const filtered = searchData.filter(item => 
      item.title.toLowerCase().includes(lowerQ) || 
      item.description.toLowerCase().includes(lowerQ) ||
      item.category.toLowerCase().includes(lowerQ)
    )
    setResults(filtered)
  }, [query])

  // Focus input when opened
  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current.focus(), 100)
    }
  }, [isOpen])

  // Handle escape key to close
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') setIsOpen(false)
    }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [])

  const handleSelect = (path) => {
    setIsOpen(false)
    setQuery('')
    navigate(path)
  }

  return (
    <>
      {/* Floating Button in Top Right (Offset for Theme Toggle) */}
      <div style={{ position: 'fixed', top: '16px', right: '80px', zIndex: 900 }}>
        <button 
          className="btn" 
          onClick={() => setIsOpen(true)}
          style={{ 
            borderRadius: '50%', width: '48px', height: '48px', padding: 0, 
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'var(--panel)', border: '1px solid rgba(0, 255, 255, 0.3)',
            boxShadow: '0 4px 15px rgba(0,0,0,0.3)'
          }}
          title="Global Search"
        >
          🔍
        </button>
      </div>

      {/* Full Screen Modal Overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            style={{
              position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
              background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(10px)',
              zIndex: 9999, display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
              paddingTop: '10vh'
            }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setIsOpen(false)
            }}
          >
            <motion.div
              initial={{ y: -50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -50, opacity: 0 }}
              style={{
                width: '100%', maxWidth: '600px', background: 'var(--panel)',
                borderRadius: '16px', border: '1px solid var(--border)',
                boxShadow: '0 20px 50px rgba(0,255,255,0.1)', overflow: 'hidden'
              }}
            >
              {/* Search Input */}
              <div style={{ padding: '20px', borderBottom: '1px solid var(--border)', display: 'flex', gap: '16px', alignItems: 'center' }}>
                <span style={{ fontSize: '1.5rem' }}>🔍</span>
                <input 
                  ref={inputRef}
                  type="text" 
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search labs, concepts, or tools..."
                  style={{
                    flex: 1, background: 'transparent', border: 'none', color: 'var(--text)', 
                    fontSize: '1.25rem', outline: 'none'
                  }}
                />
                <button 
                  onClick={() => setIsOpen(false)}
                  style={{ background: 'transparent', border: 'none', color: 'var(--text)', cursor: 'pointer', fontSize: '1.5rem', opacity: 0.5 }}
                >
                  ✖
                </button>
              </div>

              {/* Results List */}
              <div style={{ maxHeight: '60vh', overflowY: 'auto' }}>
                {results.length === 0 ? (
                  <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text)', opacity: 0.5 }}>
                    {`No results found for "${query}"`}
                  </div>
                ) : (
                  results.map((res, i) => (
                    <div 
                      key={res.id} 
                      onClick={() => handleSelect(res.path)}
                      style={{
                        padding: '16px 20px', borderBottom: i === results.length - 1 ? 'none' : '1px solid var(--border)',
                        cursor: 'pointer', transition: 'background 0.2s',
                      }}
                      onMouseOver={(e) => e.currentTarget.style.background = 'var(--bg)'}
                      onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3 style={{ margin: 0, color: 'var(--text)' }}>{res.title}</h3>
                        <span style={{ fontSize: '0.8rem', padding: '4px 10px', background: 'var(--bg)', borderRadius: '12px', color: 'var(--accent)' }}>
                          {res.category}
                        </span>
                      </div>
                      <p style={{ margin: '8px 0 0 0', fontSize: '0.9rem', color: 'var(--text)', opacity: 0.7 }}>
                        {res.description}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

export default GlobalSearch

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import useDismissable from '../hooks/useDismissable'

const PAGES = [
  { id: 'p-physics', title: 'Physics Playground', path: '/physics', description: 'Learn fundamental physics concepts.', category: 'Pages' },
  { id: 'p-chemistry', title: 'Chemistry Lab', path: '/chemistry', description: 'Explore the periodic table and chemical reactions.', category: 'Pages' },
  { id: 'p-sandbox', title: 'Physics Sandbox', path: '/sandbox', description: 'True 3D physics engine with gravity, collisions, and dominoes.', category: 'Simulations' },
  { id: 'p-chem-sandbox', title: 'Chemistry Sandbox', path: '/chemistry-sandbox', description: 'Procedural 3D molecular generation.', category: 'Simulations' },
  { id: 'p-periodic', title: 'Periodic Table', path: '/periodic-table', description: 'Interactive table of all 118 elements with masses and electron configurations.', category: 'Chemistry Tools' },
  { id: 'p-compound', title: 'Compound Builder', path: '/chemistry-sandbox', description: 'Type a formula like C6H12O6 to generate a molecule.', category: 'Chemistry Tools' },
]

const MAX_RESULTS = 12

// Topic data is large, so it's only fetched the first time search is opened.
let topicIndexPromise = null
const loadTopicIndex = () => {
  if (!topicIndexPromise) {
    topicIndexPromise = Promise.all([
      import('../data/physicsData'),
      import('../data/physicsDataExtended'),
      import('../data/chemistryData'),
    ])
      .then(([phys, physExt, chem]) => {
        const build = (categories, base, label) =>
          categories.flatMap(cat =>
            (cat.topics || []).map(t => ({
              id: `${base}-${cat.id}-${t.id}`,
              title: t.title,
              description: t.subtitle || cat.title,
              category: `${label} · ${cat.title}`,
              path: `${base}?cat=${encodeURIComponent(cat.id)}&topic=${encodeURIComponent(t.id)}`,
              haystack: [
                t.title,
                t.subtitle,
                cat.title,
                ...(t.formulas || []).map(f => f.name),
              ].filter(Boolean).join(' ').toLowerCase(),
            }))
          )
        return [
          ...build([...phys.physicsCategories, ...physExt.extendedPhysicsConcepts], '/physics', 'Physics'),
          ...build(chem.chemistryCategories, '/chemistry', 'Chemistry'),
        ]
      })
      .catch(() => {
        topicIndexPromise = null
        return []
      })
  }
  return topicIndexPromise
}

const PAGE_INDEX = PAGES.map(p => ({
  ...p,
  haystack: `${p.title} ${p.description} ${p.category}`.toLowerCase(),
}))

const GlobalSearch = () => {
  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [topics, setTopics] = useState([])
  const [active, setActive] = useState(0)
  const inputRef = useRef(null)
  const listRef = useRef(null)
  const dialogRef = useRef(null)
  const navigate = useNavigate()

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return PAGE_INDEX.slice(0, 4)
    const terms = q.split(/\s+/)
    const matches = item => terms.every(term => item.haystack.includes(term))
    return [...PAGE_INDEX.filter(matches), ...topics.filter(matches)].slice(0, MAX_RESULTS)
  }, [query, topics])

  const close = useCallback(() => {
    setIsOpen(false)
    setQuery('')
  }, [])

  // Load topic index lazily on first open
  useEffect(() => {
    if (!isOpen || topics.length) return
    let cancelled = false
    loadTopicIndex().then(index => { if (!cancelled) setTopics(index) })
    return () => { cancelled = true }
  }, [isOpen, topics.length])

  useEffect(() => { setActive(0) }, [query])

  // Keep the highlighted result in view
  useEffect(() => {
    listRef.current?.children[active]?.scrollIntoView?.({ block: 'nearest' })
  }, [active])

  // Escape closes (topmost layer only); Tab stays inside the dialog; focus returns on close
  useDismissable(isOpen, close, dialogRef)

  // Global shortcuts: Ctrl/Cmd+K or "/" opens
  useEffect(() => {
    const onKey = (e) => {
      if (e.defaultPrevented) return
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || e.target?.isContentEditable
      if ((e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) {
        e.preventDefault()
        setIsOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close])

  const handleSelect = (path) => {
    close()
    navigate(path)
  }

  const onInputKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive(i => (results.length ? (i + 1) % results.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive(i => (results.length ? (i - 1 + results.length) % results.length : 0))
    } else if (e.key === 'Enter' && results[active]) {
      e.preventDefault()
      handleSelect(results[active].path)
    }
  }

  return (
    <>
      {/* Floating button in top right (offset for theme toggle) */}
      <div className="search-fab" style={{ position: 'fixed', top: '16px', right: '80px', zIndex: 900 }}>
        <button
          className="btn"
          onClick={() => setIsOpen(true)}
          style={{
            borderRadius: '50%', width: '48px', height: '48px', padding: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'var(--panel)', border: '1px solid rgba(0, 255, 255, 0.3)',
            boxShadow: '0 4px 15px rgba(0,0,0,0.3)'
          }}
          title="Search (Ctrl+K)"
          aria-label="Open search"
          aria-haspopup="dialog"
        >
          <span aria-hidden="true">🔍</span>
        </button>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'fixed', inset: 0,
              background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(10px)',
              zIndex: 9999, display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
              padding: '10vh 1rem 0'
            }}
            onClick={(e) => { if (e.target === e.currentTarget) close() }}
          >
            <motion.div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-label="Search Science Lab"
              initial={{ y: -50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -50, opacity: 0 }}
              style={{
                width: '100%', maxWidth: '600px', background: 'var(--panel)',
                borderRadius: '16px', border: '1px solid var(--border)',
                boxShadow: '0 20px 50px rgba(0,255,255,0.1)', overflow: 'hidden'
              }}
            >
              <div style={{ padding: '20px', borderBottom: '1px solid var(--border)', display: 'flex', gap: '16px', alignItems: 'center' }}>
                <span style={{ fontSize: '1.5rem' }} aria-hidden="true">🔍</span>
                <input
                  ref={inputRef}
                  autoFocus
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={onInputKeyDown}
                  placeholder="Search labs, topics, or formulas..."
                  aria-label="Search"
                  aria-controls="global-search-results"
                  aria-activedescendant={results[active] ? `gs-${results[active].id}` : undefined}
                  style={{
                    flex: 1, minWidth: 0, background: 'transparent', border: 'none', color: 'var(--text)',
                    fontSize: '1.25rem', outline: 'none'
                  }}
                />
                <button
                  onClick={close}
                  aria-label="Close search"
                  style={{ background: 'transparent', border: 'none', color: 'var(--text)', cursor: 'pointer', fontSize: '1.5rem', opacity: 0.5 }}
                >
                  ✖
                </button>
              </div>

              <div id="global-search-results" role="listbox" ref={listRef} style={{ maxHeight: '60vh', overflowY: 'auto' }}>
                {results.length === 0 ? (
                  <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text)', opacity: 0.5 }}>
                    {`No results found for "${query}"`}
                  </div>
                ) : (
                  results.map((res, i) => (
                    <div
                      key={res.id}
                      id={`gs-${res.id}`}
                      role="option"
                      aria-selected={i === active}
                      onClick={() => handleSelect(res.path)}
                      onMouseMove={() => { if (i !== active) setActive(i) }}
                      style={{
                        padding: '16px 20px', borderBottom: i === results.length - 1 ? 'none' : '1px solid var(--border)',
                        cursor: 'pointer', transition: 'background 0.15s',
                        background: i === active ? 'var(--bg)' : 'transparent',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                        <h3 style={{ margin: 0, color: 'var(--text)', fontSize: '1.05rem' }}>{res.title}</h3>
                        <span style={{ flexShrink: 0, maxWidth: '50%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: '0.75rem', padding: '4px 10px', background: 'var(--bg)', borderRadius: '12px', color: 'var(--accent)' }}>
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

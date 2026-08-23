import React, { useState, useMemo, memo } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import ScienceTopicViewer from './ScienceTopicViewer'
import ScientificCalculator from '../calculator/ScientificCalculator'

// ============================================================
// Constants Table Overlay
// ============================================================
const ConstantsTable = memo(({ constants, onClose, accentColor }) => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 1000,
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
    }}
    onClick={onClose}
  >
    <motion.div
      initial={{ scale: 0.9, y: 20 }}
      animate={{ scale: 1, y: 0 }}
      exit={{ scale: 0.9, y: 20 }}
      onClick={e => e.stopPropagation()}
      style={{
        background: 'var(--panel)', border: `1px solid var(--border)`,
        borderRadius: 16, padding: '1.5rem', maxWidth: 500, width: '100%', maxHeight: '80vh', overflowY: 'auto',
        boxShadow: '0 8px 32px var(--shadow)'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h3 style={{ color: accentColor, margin: 0 }}>🔢 Constants Reference</h3>
        <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '1.2rem' }}>✕</button>
      </div>
      {constants.map(c => (
        <div key={c.symbol} style={{
          display: 'grid', gridTemplateColumns: '80px 1fr',
          padding: '0.5rem 0', borderBottom: '1px solid rgba(255,255,255,0.06)', gap: '0.5rem',
        }}>
          <span style={{ fontFamily: 'monospace', color: accentColor, fontWeight: 700, fontSize: '0.9rem' }}>{c.symbol}</span>
          <div>
            <div style={{ color: 'var(--text)', fontSize: '0.85rem', fontWeight: 500 }}>{c.value}</div>
            <div style={{ color: 'var(--text)', opacity: 0.7, fontSize: '0.75rem' }}>{c.name}</div>
          </div>
        </div>
      ))}
    </motion.div>
  </motion.div>
))
ConstantsTable.displayName = 'ConstantsTable'

// ============================================================
// Search Bar
// ============================================================
const SearchBar = memo(({ query, setQuery }) => (
  <div style={{ position: 'relative', marginBottom: '1rem' }}>
    <span style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', opacity: 0.5, fontSize: '0.85rem' }}>🔍</span>
    <input
      value={query}
      onChange={e => setQuery(e.target.value)}
      placeholder="Search topics, formulas..."
      style={{
        width: '100%', padding: '0.5rem 0.75rem 0.5rem 2.2rem',
        background: 'var(--panel)', border: `1px solid var(--border)`,
        borderRadius: 10, color: 'var(--text)', fontSize: '0.82rem', outline: 'none',
        fontFamily: 'Inter, sans-serif', boxSizing: 'border-box',
      }}
    />
  </div>
))
SearchBar.displayName = 'SearchBar'

// ============================================================
// ScienceLab - Main layout shared by Physics and Chemistry
// ============================================================
const ScienceLab = ({ title, categories, allConstants, accentColor, homeIcon }) => {
  const [selectedCategory, setSelectedCategory] = useState(categories[0]?.id)
  const [selectedTopic, setSelectedTopic] = useState(categories[0]?.topics[0]?.id)
  const [query, setQuery] = useState('')
  const [showConstants, setShowConstants] = useState(false)
  const [showCalculator, setShowCalculator] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)

  const category = categories.find(c => c.id === selectedCategory)
  const topic = category?.topics.find(t => t.id === selectedTopic)

  // Search
  const searchResults = useMemo(() => {
    if (!query.trim()) return []
    const q = query.toLowerCase()
    const results = []
    categories.forEach(cat => {
      cat.topics.forEach(t => {
        const match =
          t.title.toLowerCase().includes(q) ||
          t.subtitle?.toLowerCase().includes(q) ||
          t.formulas?.some(f => f.name?.toLowerCase().includes(q) || f.eq?.toLowerCase().includes(q)) ||
          t.concepts?.some(c => c.title?.toLowerCase().includes(q) || c.body?.toLowerCase().includes(q))
        if (match) results.push({ cat, topic: t })
      })
    })
    return results.slice(0, 8)
  }, [query, categories])

  const selectTopic = (catId, topicId) => {
    setSelectedCategory(catId)
    setSelectedTopic(topicId)
    setQuery('')
  }

  return (
    <div style={{
      display: 'flex', height: '100vh', overflow: 'hidden',
      background: 'var(--bg)',
      color: 'var(--text)', fontFamily: 'Inter, sans-serif',
    }}>
      {/* Sidebar */}
      <motion.div
        animate={{ width: sidebarOpen ? 260 : 0 }}
        transition={{ duration: 0.25 }}
        style={{
          height: '100%', overflow: 'hidden', flexShrink: 0,
          borderRight: '1px solid var(--border)',
          background: 'var(--panel)',
        }}
      >
        <div style={{ width: 260, height: '100%', overflowY: 'auto', padding: '0.75rem' }}>
          <div style={{ marginBottom: '1rem', padding: '0.75rem', borderRadius: 10, background: 'var(--bg)', border: `1px solid var(--border)`, textAlign: 'center' }}>
            <div style={{ fontSize: '1.5rem' }}>{homeIcon}</div>
            <div style={{ fontWeight: 700, color: accentColor, fontSize: '0.85rem' }}>{title}</div>
            <div style={{ fontSize: '0.7rem', opacity: 0.6 }}>{categories.length} major categories</div>
          </div>

          <SearchBar query={query} setQuery={setQuery} />

          {/* Search results */}
          <AnimatePresence>
            {query && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                style={{ marginBottom: '0.75rem' }}>
                {searchResults.length === 0 ? (
                  <div style={{ fontSize: '0.78rem', opacity: 0.5, textAlign: 'center', padding: '0.5rem' }}>No results found</div>
                ) : searchResults.map(({ cat, topic: t }) => (
                  <div key={`${cat.id}-${t.id}`} onClick={() => selectTopic(cat.id, t.id)}
                    style={{
                      padding: '0.4rem 0.6rem', borderRadius: 8, cursor: 'pointer', marginBottom: '0.25rem',
                      background: 'var(--bg)', border: `1px solid var(--border)`,
                      fontSize: '0.78rem',
                    }}>
                    <div style={{ color: cat.color, fontWeight: 600 }}>{t.title}</div>
                    <div style={{ opacity: 0.5, fontSize: '0.7rem' }}>{cat.title}</div>
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Category list */}
          {!query && categories.map(cat => (
            <div key={cat.id} style={{ marginBottom: '0.25rem' }}>
              <button
                onClick={() => { setSelectedCategory(cat.id); setSelectedTopic(cat.topics[0]?.id) }}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', gap: '0.5rem',
                  padding: '0.5rem 0.6rem', borderRadius: 8, cursor: 'pointer', textAlign: 'left',
                  background: selectedCategory === cat.id ? 'var(--bg)' : 'transparent',
                  border: selectedCategory === cat.id ? `1px solid var(--border)` : '1px solid transparent',
                  color: selectedCategory === cat.id ? cat.color : 'var(--text)',
                  transition: 'all 0.15s',
                }}
              >
                <span style={{ fontSize: '1rem' }}>{cat.icon}</span>
                <div style={{ flex: 1, minWidth: 0, opacity: selectedCategory === cat.id ? 1 : 0.7 }}>
                  <div style={{ fontWeight: selectedCategory === cat.id ? 600 : 400, fontSize: '0.8rem', lineHeight: 1.2 }}>{cat.title}</div>
                  <div style={{ fontSize: '0.65rem', opacity: 0.5 }}>{cat.topics.length} topic{cat.topics.length !== 1 ? 's' : ''}</div>
                </div>
              </button>

              {/* Sub-topics */}
              <AnimatePresence>
                {selectedCategory === cat.id && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    style={{ overflow: 'hidden', paddingLeft: '1.5rem' }}
                  >
                    {cat.topics.map(t => (
                      <button key={t.id} onClick={() => setSelectedTopic(t.id)}
                        style={{
                          width: '100%', display: 'block', padding: '0.3rem 0.5rem',
                          borderRadius: 6, cursor: 'pointer', textAlign: 'left', marginBottom: '0.1rem',
                          background: selectedTopic === t.id ? 'var(--panel)' : 'transparent',
                          border: selectedTopic === t.id ? `1px solid var(--border)` : '1px solid transparent',
                          color: selectedTopic === t.id ? cat.color : 'var(--text)',
                          opacity: selectedTopic === t.id ? 1 : 0.7,
                          fontSize: '0.76rem', transition: 'all 0.15s',
                        }}
                      >
                        {t.title}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}

          {/* Constants button */}
          <button onClick={() => setShowConstants(true)}
            style={{
              marginTop: '1rem', width: '100%', padding: '0.5rem', borderRadius: 8,
              background: 'var(--bg)', border: `1px solid var(--border)`,
              color: accentColor, cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600,
            }}>
            🔢 Constants Reference Table
          </button>
        </div>
      </motion.div>

      {/* Main content */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Topbar */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: '0.75rem',
          padding: '0.6rem 140px 0.6rem 1rem', borderBottom: '1px solid var(--border)',
          background: 'var(--panel)', flexShrink: 0,
        }}>
          <button onClick={() => setSidebarOpen(o => !o)} style={{
            padding: '0.3rem 0.6rem', borderRadius: 6, cursor: 'pointer',
            background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text)', fontSize: '0.8rem'
          }}>☰</button>
          <Link to="/" style={{
            padding: '0.3rem 0.7rem', borderRadius: 6, textDecoration: 'none',
            background: 'var(--bg)', border: '1px solid var(--border)',
            color: 'var(--text)', opacity: 0.8, fontSize: '0.78rem',
          }}>← Home</Link>

          {/* Breadcrumb */}
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '0.4rem', overflow: 'hidden' }}>
            <span style={{ color: category?.color, fontSize: '0.8rem', opacity: 0.9, whiteSpace: 'nowrap', fontWeight: 600 }}>{category?.icon} {category?.title}</span>
            {topic && <>
              <span style={{ opacity: 0.4, fontSize: '0.8rem', color: 'var(--text)' }}>›</span>
              <span style={{ color: 'var(--text)', fontSize: '0.8rem', fontWeight: 600, whiteSpace: 'nowrap' }}>{topic.title}</span>
            </>}
          </div>

          <button onClick={() => setShowConstants(true)} style={{
            padding: '0.3rem 0.7rem', borderRadius: 6, cursor: 'pointer',
            background: 'var(--bg)', border: `1px solid var(--border)`,
            color: accentColor, fontSize: '0.75rem', whiteSpace: 'nowrap',
          }}>🔢 Constants</button>
        </div>

        {/* Category header band */}
        {category && (
          <div style={{
            padding: '0.75rem 1.5rem', background: 'var(--panel)',
            borderBottom: `1px solid var(--border)`, flexShrink: 0,
            display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap',
          }}>
            <span style={{ fontSize: '1.5rem' }}>{category.icon}</span>
            <div>
              <div style={{ color: category.color, fontWeight: 700, fontSize: '0.95rem' }}>{category.title}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text)', opacity: 0.7 }}>{category.description}</div>
            </div>
          </div>
        )}

        {/* Scrollable content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem' }}>
          {category && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem', maxWidth: 1400 }}>
              {/* Topic selector cards */}
              <div>
                <div style={{ marginBottom: '1rem' }}>
                  <h3 style={{ color: category.color, fontSize: '0.9rem', margin: '0 0 0.75rem', opacity: 0.8 }}>📚 Topics in {category.title}</h3>
                  {category.topics.map((t, i) => (
                    <motion.div key={t.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      onClick={() => setSelectedTopic(t.id)}
                      style={{
                        padding: '0.75rem', borderRadius: 10, cursor: 'pointer', marginBottom: '0.5rem',
                        background: selectedTopic === t.id ? 'var(--bg)' : 'var(--panel)',
                        border: `1px solid ${selectedTopic === t.id ? category.color : 'var(--border)'}`,
                        boxShadow: selectedTopic === t.id ? '0 2px 8px var(--shadow)' : 'none',
                        transition: 'all 0.15s',
                      }}
                    >
                      <div style={{ color: selectedTopic === t.id ? category.color : 'var(--text)', fontWeight: 600, fontSize: '0.85rem' }}>{t.title}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text)', opacity: 0.6, marginTop: '0.1rem' }}>{t.subtitle}</div>
                      <div style={{ display: 'flex', gap: '0.35rem', marginTop: '0.35rem', flexWrap: 'wrap' }}>
                        {[
                          t.formulas?.length && `${t.formulas.length} formulas`,
                          t.concepts?.length && `${t.concepts.length} concepts`,
                          t.constants?.length && `${t.constants.length} constants`,
                        ].filter(Boolean).map(tag => (
                          <span key={tag} style={{ fontSize: '0.65rem', padding: '0.15rem 0.4rem', borderRadius: 8, background: `${category.color}15`, color: category.color }}>{tag}</span>
                        ))}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Topic content */}
              <div style={{ flex: 1 }}>
                <AnimatePresence mode="wait">
                  {topic && (
                    <motion.div key={topic.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                      <ScienceTopicViewer topic={topic} color={category.color} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Constants overlay */}
      <AnimatePresence>
        {showConstants && <ConstantsTable constants={allConstants} onClose={() => setShowConstants(false)} accentColor={accentColor} />}
      </AnimatePresence>

      {/* Calculator Floating Button */}
      <button 
        onClick={() => setShowCalculator(!showCalculator)}
        style={{
          position: 'fixed', bottom: '2rem', right: '2rem', zIndex: 900,
          width: 56, height: 56, borderRadius: 28, background: 'var(--panel)',
          color: 'var(--text)', border: '1px solid var(--border)', cursor: 'pointer', fontSize: '1.5rem',
          boxShadow: `0 4px 20px var(--shadow)`, display: 'flex', alignItems: 'center', justifyContent: 'center',
          transition: 'transform 0.2s'
        }}
      >
        🧮
      </button>

      {/* Floating Calculator Overlay */}
      <AnimatePresence>
        {showCalculator && (
          <div style={{ position: 'fixed', bottom: '5.5rem', right: '2rem', zIndex: 950 }}>
            <ScientificCalculator color={accentColor} onClose={() => setShowCalculator(false)} />
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default ScienceLab

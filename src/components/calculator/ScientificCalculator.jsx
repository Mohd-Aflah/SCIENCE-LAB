import React, { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import useDismissable from '../../hooks/useDismissable'

// CODATA 2018 values
const CONSTANTS = {
  'π': Math.PI,
  'e': Math.E,
  'c': 299792458,
  'h': 6.62607015e-34,
  'G': 6.6743e-11,
  'N_A': 6.02214076e23,
}

const OP_SYMBOL = { '+': '+', '-': '−', '*': '×', '/': '÷', '^': '^' }

const applyOp = (a, op, b) => {
  switch (op) {
    case '+': return a + b
    case '-': return a - b
    case '*': return a * b
    case '/': return a / b
    case '^': return Math.pow(a, b)
    default: return b
  }
}

// Trim binary floating-point noise (0.1 + 0.2 → 0.3) and keep huge/tiny numbers readable
const format = (n) => {
  if (!Number.isFinite(n)) return 'Error'
  if (n === 0) return '0'
  const abs = Math.abs(n)
  if (abs >= 1e15 || abs < 1e-9) return n.toExponential(9).replace(/\.?0+e/, 'e')
  return String(parseFloat(n.toPrecision(12)))
}

const ScientificCalculator = ({ color = '#00d4ff', onClose }) => {
  const [display, setDisplay] = useState('0')
  const [pending, setPending] = useState(null) // { a: number, op: string }
  const [isRad, setIsRad] = useState(true)
  const [history, setHistory] = useState([])
  const [newNumber, setNewNumber] = useState(true)
  // True once a value has been entered since the last operator (typed, or produced by a function/constant)
  const [entered, setEntered] = useState(false)
  const [ans, setAns] = useState(0)

  const isError = display === 'Error'
  // Display may hold scientific entry such as "6.02e23" or "1.6e-"
  const current = () => {
    if (isError) return 0
    const v = Number(display.replace(/e-?$/, ''))
    return Number.isFinite(v) ? v : 0
  }

  const handleNum = (d) => {
    setEntered(true)
    if (newNumber || isError) {
      setDisplay(d === '.' ? '0.' : d)
      setNewNumber(false)
      return
    }
    const [mant, exp] = display.split('e')
    if (d === '.' && (exp !== undefined || mant.includes('.'))) return
    if (exp !== undefined && exp.replace('-', '').length >= 3) return
    if (display.replace(/[-.e]/g, '').length >= 16) return
    setDisplay(display === '0' && d !== '.' ? d : display + d)
  }

  // EXP is part of number entry (6.02 EXP 23 = 6.02×10²³), so it binds tighter than any operator
  const handleExp = () => {
    if (isError) return
    if (newNumber) {
      const base = entered ? String(current()) : '1'
      if (base.includes('e')) return
      setDisplay(`${base}e`)
    } else if (!display.includes('e')) {
      setDisplay(display + 'e')
    } else return
    setEntered(true)
    setNewNumber(false)
  }

  const handleOp = (op) => {
    const b = current()
    // Chain operations: 2 + 3 × → evaluates 2 + 3 first
    if (pending && entered) {
      const res = applyOp(pending.a, pending.op, b)
      const shown = format(res)
      setDisplay(shown)
      setPending(Number.isFinite(res) ? { a: res, op } : null)
    } else {
      setPending({ a: b, op })
    }
    setNewNumber(true)
    setEntered(false)
  }

  const calculate = () => {
    if (!pending) return
    const b = current()
    const res = applyOp(pending.a, pending.op, b)
    const shown = format(res)
    setHistory(h => [`${format(pending.a)} ${OP_SYMBOL[pending.op]} ${format(b)} = ${shown}`, ...h].slice(0, 10))
    setDisplay(shown)
    if (Number.isFinite(res)) setAns(res)
    setPending(null)
    setNewNumber(true)
    setEntered(true)
  }

  const handleFunc = (func) => {
    const val = current()
    const toRad = isRad ? 1 : Math.PI / 180
    let res
    switch (func) {
      case 'sin': res = Math.sin(val * toRad); break
      case 'cos': res = Math.cos(val * toRad); break
      case 'tan': {
        // tan is undefined at odd multiples of 90°
        const c = Math.cos(val * toRad)
        res = Math.abs(c) < 1e-12 ? NaN : Math.tan(val * toRad)
        break
      }
      case 'asin': res = Math.asin(val) / toRad; break
      case 'acos': res = Math.acos(val) / toRad; break
      case 'atan': res = Math.atan(val) / toRad; break
      case 'log': res = Math.log10(val); break
      case 'ln': res = Math.log(val); break
      case '√': res = Math.sqrt(val); break
      case 'x²': res = val * val; break
      case '1/x': res = 1 / val; break
      case '±': {
        // While typing an exponent, ± flips the exponent's sign
        if (!newNumber && display.includes('e')) {
          const [m, x] = display.split('e')
          setDisplay(`${m}e${x.startsWith('-') ? x.slice(1) : '-' + x}`)
          return
        }
        res = -val
        break
      }
      default: res = val
    }
    // Snap values like sin(180°) = 1.2e-16 to 0
    if (Math.abs(res) < 1e-14 && func !== '±') res = 0
    setDisplay(format(res))
    setNewNumber(func !== '±')
    setEntered(true)
  }

  const handleConstant = (c) => {
    setDisplay(format(c === 'Ans' ? ans : CONSTANTS[c]))
    setNewNumber(true)
    setEntered(true)
  }

  const clearAll = () => {
    setDisplay('0')
    setPending(null)
    setNewNumber(true)
    setEntered(false)
  }

  const backspace = () => {
    if (newNumber || isError) return
    const next = display.slice(0, -1)
    setDisplay(next === '' || next === '-' ? '0' : next)
    if (next === '' || next === '-') setNewNumber(true)
  }

  // Keyboard support — handlers are read through a ref so the listener is attached once
  const keyRef = useRef(null)
  keyRef.current = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const t = e.target
    if (t && t !== document.body && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return
    const k = e.key
    // Enter/Space on a focused button or link must activate it, not press "="
    if ((k === 'Enter' || k === ' ') && t?.closest?.('button, a, [role="button"]')) return
    if (/^[0-9.]$/.test(k)) handleNum(k)
    else if (k === ',') handleNum('.')
    else if (['+', '-', '*', '/', '^'].includes(k)) handleOp(k)
    else if (k === 'x' || k === 'X') handleOp('*')
    else if (k === 'Enter' || k === '=') calculate()
    else if (k === 'Backspace') backspace()
    else if (k === 'Delete') clearAll()
    else if (k === 'e' || k === 'E') handleExp()
    else return
    e.preventDefault()
    // Keys the calculator used must not also trigger page shortcuts (e.g. "/" opens search)
    e.stopPropagation()
  }
  useEffect(() => {
    const onKey = (e) => keyRef.current(e)
    // Capture phase so the calculator sees keys before the page-level shortcuts
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  useDismissable(true, () => onClose?.())

  const btnStyle = (highlight = false) => ({
    padding: '0.7rem 0', border: `1px solid ${highlight ? color : 'var(--border)'}`,
    borderRadius: 8, background: highlight ? `${color}25` : 'var(--panel)', color: highlight ? color : 'var(--text)',
    cursor: 'pointer', fontSize: '0.9rem', fontWeight: highlight ? 600 : 400,
    display: 'flex', alignItems: 'center', justifyContent: 'center'
  })

  const keys = [
    ['sin', () => handleFunc('sin')], ['cos', () => handleFunc('cos')], ['tan', () => handleFunc('tan')], ['±', () => handleFunc('±')],
    ['sin⁻¹', () => handleFunc('asin')], ['cos⁻¹', () => handleFunc('acos')], ['tan⁻¹', () => handleFunc('atan')], ['1/x', () => handleFunc('1/x')],
    ['log', () => handleFunc('log')], ['ln', () => handleFunc('ln')], ['x²', () => handleFunc('x²')], ['xʸ', () => handleOp('^')],
    ['c', () => handleConstant('c'), false, 'Speed of light c = 299 792 458 m/s'], ['h', () => handleConstant('h'), false, 'Planck constant h = 6.626×10⁻³⁴ J·s'],
    ['G', () => handleConstant('G'), false, 'Gravitational constant G = 6.674×10⁻¹¹'], ['Nₐ', () => handleConstant('N_A'), false, 'Avogadro constant Nₐ = 6.022×10²³ /mol'],
    ['√', () => handleFunc('√')], ['π', () => handleConstant('π')], ['EXP', handleExp, false, '×10ⁿ (scientific entry, key E)'], ['÷', () => handleOp('/'), true],
    ['7', () => handleNum('7')], ['8', () => handleNum('8')], ['9', () => handleNum('9')], ['×', () => handleOp('*'), true],
    ['4', () => handleNum('4')], ['5', () => handleNum('5')], ['6', () => handleNum('6')], ['−', () => handleOp('-'), true],
    ['1', () => handleNum('1')], ['2', () => handleNum('2')], ['3', () => handleNum('3')], ['+', () => handleOp('+'), true],
  ]

  return (
    <motion.div
      role="dialog"
      aria-label="Scientific calculator"
      initial={{ opacity: 0, scale: 0.9, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9, y: 20 }}
      style={{
        width: 320, maxWidth: 'calc(100vw - 2rem)', background: 'var(--panel)', border: `1px solid var(--border)`,
        // Fits short phone screens: the keypad scrolls instead of the header going off-screen
        maxHeight: 'calc(100dvh - 6rem)', overflowY: 'auto',
        borderRadius: 16, boxShadow: `0 10px 40px -10px var(--shadow)`,
        display: 'flex', flexDirection: 'column'
      }}
      onClick={e => e.stopPropagation()}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 1rem', borderBottom: `1px solid var(--border)`, background: 'var(--bg)' }}>
        <div style={{ color, fontWeight: 600, fontSize: '0.85rem' }}>🧮 Scientific Calculator</div>
        <button onClick={onClose} aria-label="Close calculator" style={{ background: 'none', border: 'none', color: 'var(--text)', opacity: 0.6, cursor: 'pointer', padding: 0 }}>✕</button>
      </div>

      {/* Screen */}
      <div style={{ padding: '1rem', background: 'var(--bg)', textAlign: 'right' }}>
        <div style={{ minHeight: '1.2rem', color: 'var(--text)', opacity: 0.7, fontSize: '0.8rem', marginBottom: '0.2rem' }}>
          {pending ? `${format(pending.a)} ${OP_SYMBOL[pending.op]}` : ''}
        </div>
        <div aria-live="polite" style={{ color: isError ? '#ef4444' : 'var(--text)', fontSize: '2rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {display.includes('e') && display !== 'Error' ? display.replace(/e\+?/, ' × 10^') : display}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem' }}>
          <button onClick={() => setIsRad(r => !r)} title="Toggle radians / degrees" style={{
            background: 'none', border: `1px solid ${color}40`, color, borderRadius: 4, padding: '0.1rem 0.4rem',
            fontSize: '0.65rem', cursor: 'pointer', fontWeight: 600
          }}>
            {isRad ? 'RAD' : 'DEG'}
          </button>
          <span>
            <button onClick={backspace} aria-label="Backspace" style={{ background: 'none', border: 'none', color: 'var(--text)', opacity: 0.7, cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600, marginRight: '0.75rem' }}>⌫</button>
            <button onClick={clearAll} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600 }}>AC</button>
          </span>
        </div>
      </div>

      {/* History tape */}
      {history.length > 0 && (
        <div style={{ padding: '0.5rem 1rem', background: 'var(--bg)', borderTop: '1px solid var(--border)', fontSize: '0.7rem', color: 'var(--text)', opacity: 0.7, maxHeight: 60, overflowY: 'auto' }}>
          {history.map((h, i) => <div key={i}>{h}</div>)}
        </div>
      )}

      {/* Keypad */}
      <div style={{ padding: '0.75rem', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.4rem' }}>
        {keys.map(([label, onClick, hl, title]) => (
          <button key={label} onClick={onClick} style={btnStyle(hl)} title={title} aria-label={title}>{label}</button>
        ))}
        <button onClick={() => handleConstant('Ans')} style={btnStyle()} title="Last answer" aria-label={`Last answer, ${format(ans)}`}>Ans</button>
        <button onClick={() => handleNum('0')} style={btnStyle()}>0</button>
        <button onClick={() => handleNum('.')} style={btnStyle()}>.</button>
        <button onClick={calculate} style={{ ...btnStyle(true), background: color, color: '#fff' }}>=</button>
      </div>
    </motion.div>
  )
}

export default ScientificCalculator

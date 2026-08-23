import React, { useState } from 'react'
import { motion } from 'framer-motion'

const MATH_CONSTANTS = {
  'π': Math.PI,
  'e': Math.E,
  'c': 299792458,
  'h': 6.626e-34,
  'G': 6.674e-11,
  'N_A': 6.022e23
}

const ScientificCalculator = ({ color = '#00d4ff', onClose }) => {
  const [display, setDisplay] = useState('0')
  const [equation, setEquation] = useState('')
  const [isRad, setIsRad] = useState(true)
  const [history, setHistory] = useState([])
  const [newNumber, setNewNumber] = useState(true)

  const handleNum = (num) => {
    if (newNumber) {
      setDisplay(num)
      setNewNumber(false)
    } else {
      setDisplay(display === '0' && num !== '.' ? num : display + num)
    }
  }

  const handleOp = (op) => {
    setEquation(`${display} ${op}`)
    setNewNumber(true)
  }

  const calculate = () => {
    if (!equation) return
    try {
      const parts = equation.split(' ')
      if (parts.length < 2) return
      const a = parseFloat(parts[0])
      const b = parseFloat(display)
      const op = parts[1]
      let res = 0

      switch (op) {
        case '+': res = a + b; break
        case '-': res = a - b; break
        case '*': res = a * b; break
        case '/': res = a / b; break
        case '^': res = Math.pow(a, b); break
        case 'E': res = a * Math.pow(10, b); break
      }
      
      const newHist = [`${a} ${op} ${b} = ${res}`, ...history].slice(0, 10)
      setHistory(newHist)
      setDisplay(String(res))
      setEquation('')
      setNewNumber(true)
    } catch (e) {
      setDisplay('Error')
      setNewNumber(true)
    }
  }

  const handleFunc = (func) => {
    try {
      const val = parseFloat(display)
      let res = val
      const factor = isRad ? 1 : Math.PI / 180

      switch (func) {
        case 'sin': res = Math.sin(val * factor); break
        case 'cos': res = Math.cos(val * factor); break
        case 'tan': res = Math.tan(val * factor); break
        case 'asin': res = Math.asin(val) / factor; break
        case 'acos': res = Math.acos(val) / factor; break
        case 'atan': res = Math.atan(val) / factor; break
        case 'log': res = Math.log10(val); break
        case 'ln': res = Math.log(val); break
        case '√': res = Math.sqrt(val); break
        case '³√': res = Math.cbrt(val); break
        case 'x²': res = Math.pow(val, 2); break
        case '1/x': res = 1 / val; break
        case '±': res = -val; break
      }
      setDisplay(String(res))
      setNewNumber(true)
    } catch (e) {
      setDisplay('Error')
      setNewNumber(true)
    }
  }

  const handleConstant = (c) => {
    setDisplay(String(MATH_CONSTANTS[c]))
    setNewNumber(true)
  }

  const btnStyle = (bg = 'var(--panel)', highlight = false) => ({
    padding: '0.7rem 0', border: `1px solid ${highlight ? color : 'var(--border)'}`,
    borderRadius: 8, background: highlight ? `${color}25` : bg, color: highlight ? color : 'var(--text)',
    cursor: 'pointer', fontSize: '0.9rem', fontWeight: highlight ? 600 : 400,
    display: 'flex', alignItems: 'center', justifyContent: 'center'
  })

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9, y: 20 }}
      style={{
        width: 320, background: 'var(--panel)', border: `1px solid var(--border)`,
        borderRadius: 16, overflow: 'hidden', boxShadow: `0 10px 40px -10px var(--shadow)`,
        display: 'flex', flexDirection: 'column'
      }}
      onClick={e => e.stopPropagation()}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 1rem', borderBottom: `1px solid var(--border)`, background: 'var(--bg)' }}>
        <div style={{ color, fontWeight: 600, fontSize: '0.85rem' }}>🧮 Scientific Calculator</div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text)', opacity: 0.6, cursor: 'pointer', padding: 0 }}>✕</button>
      </div>

      {/* Screen */}
      <div style={{ padding: '1rem', background: 'var(--bg)', textAlign: 'right' }}>
        <div style={{ minHeight: '1.2rem', color: 'var(--text)', opacity: 0.7, fontSize: '0.8rem', marginBottom: '0.2rem' }}>{equation}</div>
        <div style={{ color: 'var(--text)', fontSize: '2rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {display}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem' }}>
          <button onClick={() => setIsRad(!isRad)} style={{
            background: 'none', border: `1px solid ${color}40`, color, borderRadius: 4, padding: '0.1rem 0.4rem',
            fontSize: '0.65rem', cursor: 'pointer', fontWeight: 600
          }}>
            {isRad ? 'RAD' : 'DEG'}
          </button>
          <button onClick={() => setDisplay('0') || setEquation('')} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600 }}>AC</button>
        </div>
      </div>

      {/* History tape (collapsible) */}
      {history.length > 0 && (
        <div style={{ padding: '0.5rem 1rem', background: 'var(--bg)', borderTop: '1px solid var(--border)', fontSize: '0.7rem', color: 'var(--text)', opacity: 0.7, maxHeight: 60, overflowY: 'auto' }}>
          {history.map((h, i) => <div key={i}>{h}</div>)}
        </div>
      )}

      {/* Keypad */}
      <div style={{ padding: '0.75rem', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.4rem' }}>
        {/* Row 1 - Scientific */}
        <button onClick={() => handleFunc('sin')} style={btnStyle()}>sin</button>
        <button onClick={() => handleFunc('cos')} style={btnStyle()}>cos</button>
        <button onClick={() => handleFunc('tan')} style={btnStyle()}>tan</button>
        <button onClick={() => handleFunc('±')} style={btnStyle()}>±</button>
        
        {/* Row 2 - Scientific */}
        <button onClick={() => handleFunc('asin')} style={btnStyle()}>sin⁻¹</button>
        <button onClick={() => handleFunc('acos')} style={btnStyle()}>cos⁻¹</button>
        <button onClick={() => handleFunc('atan')} style={btnStyle()}>tan⁻¹</button>
        <button onClick={() => handleFunc('1/x')} style={btnStyle()}>1/x</button>
        
        {/* Row 3 - Scientific */}
        <button onClick={() => handleFunc('log')} style={btnStyle()}>log</button>
        <button onClick={() => handleFunc('ln')} style={btnStyle()}>ln</button>
        <button onClick={() => handleFunc('x²')} style={btnStyle()}>x²</button>
        <button onClick={() => handleOp('^')} style={btnStyle()}>x^y</button>

        {/* Row 4 - Mixed */}
        <button onClick={() => handleFunc('√')} style={btnStyle()}>√</button>
        <button onClick={() => handleConstant('π')} style={btnStyle()}>π</button>
        <button onClick={() => handleOp('E')} style={btnStyle()}>EXP</button>
        <button onClick={() => handleOp('/')} style={btnStyle('var(--bg)', true)}>÷</button>

        {/* Row 5 - Nums */}
        <button onClick={() => handleNum('7')} style={btnStyle()}>7</button>
        <button onClick={() => handleNum('8')} style={btnStyle()}>8</button>
        <button onClick={() => handleNum('9')} style={btnStyle()}>9</button>
        <button onClick={() => handleOp('*')} style={btnStyle('var(--bg)', true)}>×</button>

        {/* Row 6 - Nums */}
        <button onClick={() => handleNum('4')} style={btnStyle()}>4</button>
        <button onClick={() => handleNum('5')} style={btnStyle()}>5</button>
        <button onClick={() => handleNum('6')} style={btnStyle()}>6</button>
        <button onClick={() => handleOp('-')} style={btnStyle('var(--bg)', true)}>-</button>

        {/* Row 7 - Nums */}
        <button onClick={() => handleNum('1')} style={btnStyle()}>1</button>
        <button onClick={() => handleNum('2')} style={btnStyle()}>2</button>
        <button onClick={() => handleNum('3')} style={btnStyle()}>3</button>
        <button onClick={() => handleOp('+')} style={btnStyle('var(--bg)', true)}>+</button>

        {/* Row 8 - Nums */}
        <button onClick={() => handleNum('0')} style={{...btnStyle(), gridColumn: 'span 2'}}>0</button>
        <button onClick={() => handleNum('.')} style={btnStyle()}>.</button>
        <button onClick={calculate} style={{...btnStyle(color, true), background: color, color: '#fff'}}>=</button>
      </div>
    </motion.div>
  )
}

export default ScientificCalculator

// Pure formula helpers (no React / three.js) — importable from Node for sanity checks.

// Parses formulas incl. parentheses/brackets, e.g. "Ca(OH)2" → [{Ca,1},{O,2},{H,2}].
// Element order follows first appearance. Returns null if invalid.
export const parseFormula = (formula) => {
  const tokens = (formula || '').replace(/\s+/g, '').match(/[A-Z][a-z]?|\d+|[()[\]]|./g) || []
  const stack = [new Map()]
  const add = (map, sym, n) => map.set(sym, (map.get(sym) || 0) + n)
  let i = 0
  const readCount = () => {
    if (i < tokens.length && /^\d+$/.test(tokens[i])) return parseInt(tokens[i++], 10)
    return 1
  }
  while (i < tokens.length) {
    const t = tokens[i++]
    if (/^[A-Z][a-z]?$/.test(t)) add(stack[stack.length - 1], t, readCount())
    else if (t === '(' || t === '[') stack.push(new Map())
    else if (t === ')' || t === ']') {
      if (stack.length < 2) return null
      const group = stack.pop()
      const n = readCount()
      group.forEach((c, sym) => add(stack[stack.length - 1], sym, c * n))
    } else return null
  }
  if (stack.length !== 1 || stack[0].size === 0) return null
  const parsed = [...stack[0]].map(([symbol, count]) => ({ symbol, count }))
  return parsed.some(p => p.count <= 0) ? null : parsed
}

// Composition key independent of how the formula was written (C2H5OH ≡ C2H6O ≡ CH3CH2OH)
export const canonicalKey = (parsed) => parsed.map(p => `${p.symbol}${p.count}`).sort().join('')

export const keyOf = (formula) => {
  const parsed = parseFormula(formula)
  return parsed ? canonicalKey(parsed) : null
}

// Hill order: C first, then H, then alphabetical (alphabetical throughout if there is no carbon)
export const hillOrder = (parsed) => {
  const hasC = parsed.some(p => p.symbol === 'C')
  const rank = (s) => (hasC ? (s === 'C' ? 0 : s === 'H' ? 1 : 2) : 2)
  return [...parsed].sort((a, b) => rank(a.symbol) - rank(b.symbol) || a.symbol.localeCompare(b.symbol))
}

export const hillFormula = (parsed) => hillOrder(parsed).map(p => `${p.symbol}${p.count > 1 ? p.count : ''}`).join('')

// Splits "C2H5OH" into [{text:'C'},{text:'2',sub:true},...] for subscript rendering
export const formulaParts = (formula) =>
  (String(formula).match(/\d+|[^\d]+/g) || []).map(text => ({ text, sub: /^\d+$/.test(text) }))

// True when a formula is written in condensed/structural form (an element repeats, or has
// parentheses), e.g. C2H5OH or CO(NH2)2 — then the molecular (Hill) formula is worth showing
export const isCondensed = (formula) => {
  const text = String(formula)
  if (/[()[\]]/.test(text)) return true
  const symbols = text.match(/[A-Z][a-z]?/g) || []
  return new Set(symbols).size !== symbols.length
}

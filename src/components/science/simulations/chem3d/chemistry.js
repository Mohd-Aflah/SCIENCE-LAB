// Molecule construction + molecule info (pure: three.js math only, no React/DOM).
// Positions are built in ångström, then centred and scaled to scene units.
import * as THREE from 'three'
import { periodicTable } from '../../../../data/elementsData.js'
import { atomicMass } from '../../../../data/atomicMasses.js'
import { parseFormula, canonicalKey, hillOrder, hillFormula } from './formula.js'
import { resolveInput, entryForKey } from './names.js'

export const MAX_ATOMS = 150 // per molecule (guards against e.g. "C100000" freezing the tab)
export const SCALE = 1.1     // scene units per ångström
export const LICORICE_RADIUS = 0.16
const DEG = Math.PI / 180

export const ELEMENT_BY_SYMBOL = new Map(periodicTable.map(el => [el.symbol, el]))
export const lookupElement = (symbol) =>
  ELEMENT_BY_SYMBOL.get(symbol) || { symbol, name: symbol, atomic: '?', color: '#cccccc', radius: 0.5 }

// --- Element data ---

// Single-bond covalent radii (Å, Cordero et al. 2008) — used for bond lengths
const COVALENT_RADIUS = {
  H: 0.31, Li: 1.28, Be: 0.96, B: 0.84, C: 0.76, N: 0.71, O: 0.66, F: 0.57,
  Na: 1.66, Mg: 1.41, Al: 1.21, Si: 1.11, P: 1.07, S: 1.05, Cl: 1.02,
  K: 2.03, Ca: 1.76, Ge: 1.20, As: 1.19, Se: 1.20, Br: 1.20, Kr: 1.16,
  Sn: 1.39, Sb: 1.39, Te: 1.38, I: 1.39, Xe: 1.40
}
const covalentRadius = (s) => COVALENT_RADIUS[s] ?? 1.3

// Van der Waals radii (Å, Bondi 1964 / Alvarez 2013) — space-filling mode
const VDW_RADIUS = {
  H: 1.20, He: 1.40, Li: 1.82, Be: 1.53, B: 1.92, C: 1.70, N: 1.55, O: 1.52, F: 1.47, Ne: 1.54,
  Na: 2.27, Mg: 1.73, Al: 1.84, Si: 2.10, P: 1.80, S: 1.80, Cl: 1.75, Ar: 1.88,
  K: 2.75, Ca: 2.31, Fe: 2.04, Ni: 1.63, Cu: 1.40, Zn: 1.39, Ga: 1.87, Ge: 2.11, As: 1.85, Se: 1.90,
  Br: 1.85, Kr: 2.02, Ag: 1.72, Sn: 2.17, Sb: 2.06, Te: 2.06, I: 1.98, Xe: 2.16,
  Pt: 1.75, Au: 1.66, Hg: 1.55, Pb: 2.02, U: 1.86
}
export const vdwRadius = (s) => VDW_RADIUS[s] ?? 2.0

// Valence electrons of main-group elements (undefined for transition metals)
const VALENCE_ELECTRONS = {
  H: 1, Li: 1, Be: 2, B: 3, C: 4, N: 5, O: 6, F: 7, Ne: 8,
  Na: 1, Mg: 2, Al: 3, Si: 4, P: 5, S: 6, Cl: 7, Ar: 8,
  K: 1, Ca: 2, Ga: 3, Ge: 4, As: 5, Se: 6, Br: 7, Kr: 8,
  Rb: 1, Sr: 2, In: 3, Sn: 4, Sb: 5, Te: 6, I: 7, Xe: 8,
  Cs: 1, Ba: 2, Tl: 3, Pb: 4, Bi: 5, Po: 6, At: 7, Rn: 8
}
const PERIOD_2 = new Set(['Li', 'Be', 'B', 'C', 'N', 'O', 'F'])
const S_BLOCK_METALS = new Set(['Li', 'Na', 'K', 'Rb', 'Cs', 'Mg', 'Ca', 'Sr', 'Ba'])
const HALOGENS = new Set(['F', 'Cl', 'Br', 'I'])

// Pauling electronegativity — the least electronegative non-H atom is the central atom
const ELECTRONEGATIVITY = {
  H: 2.2, Li: 0.98, Be: 1.57, B: 2.04, C: 2.55, N: 3.04, O: 3.44, F: 3.98,
  Na: 0.93, Mg: 1.31, Al: 1.61, Si: 1.9, P: 2.19, S: 2.58, Cl: 3.16,
  K: 0.82, Ca: 1.0, Ge: 2.01, As: 2.18, Se: 2.55, Br: 2.96, Kr: 3.0,
  Sn: 1.96, Sb: 2.05, Te: 2.1, I: 2.66, Xe: 2.6
}
export const electronegativity = (s) => ELECTRONEGATIVITY[s] ?? 1.8

// Electrons the central atom typically shares with a terminal atom (H/halogen 1, =O/=S 2, ≡N 3)
const TERMINAL_BOND = { O: 2, S: 2, Se: 2, N: 3 }

// Experimental bond angles for common molecules (degrees)
const KNOWN_ANGLES = {
  'O:H2': 104.5, 'S:H2': 92.1, 'Se:H2': 91, 'O:F2': 103.1, 'O:Cl2': 110.9,
  'N:H3': 107.0, 'P:H3': 93.5, 'As:H3': 92.1, 'N:F3': 102.2, 'N:Cl3': 107.1, 'P:Cl3': 100.3,
  'S:O2': 119.5, 'N:O2': 134.3, 'Cl:O2': 117.6
}

const HYBRID = { 2: 'sp', 3: 'sp²', 4: 'sp³', 5: 'sp³d', 6: 'sp³d²', 7: 'sp³d³' }
const SUB = '₀₁₂₃₄₅₆₇₈₉'
const sub = (n) => String(n).replace(/\d/g, d => SUB[d])
// AXₙEₘ notation: AX₄, AX₃E, AX₂E₂ …
export const axeNotation = (n, lone) => `AX${n > 1 ? sub(n) : ''}${lone ? `E${lone > 1 ? sub(lone) : ''}` : ''}`

// --- Geometry construction (positions in Å) ---

const vec = (x, y, z) => new THREE.Vector3(x, y, z)
const D0 = vec(0, 1, 0)   // dummy reference point for the first dihedrals

// NeRF: place D bonded to C with |CD| = len, ∠BCD = ang, dihedral A–B–C–D = dih
export const nerf = (A, B, C, len, angDeg, dihDeg) => {
  const bc = C.clone().sub(B).normalize()
  const n = B.clone().sub(A).cross(bc).normalize()
  const m = n.clone().cross(bc)
  const t = angDeg * DEG
  const p = dihDeg * DEG
  return C.clone()
    .addScaledVector(bc, -len * Math.cos(t))
    .addScaledVector(m, len * Math.sin(t) * Math.cos(p))
    .addScaledVector(n, len * Math.sin(t) * Math.sin(p))
}

const createBuilder = () => {
  const atoms = []
  const bonds = []
  const b = {
    atoms,
    bonds,
    add(symbol, pos) { atoms.push({ symbol, pos }); return atoms.length - 1 },
    bond(i, j, order = 1) { bonds.push({ a: i, b: j, order }) },
    pos(i) { return typeof i === 'number' ? atoms[i].pos : i },
    // Z-matrix style: new atom bonded to c; refs may be atom indices or Vector3 dummies
    z(symbol, c, len, bRef, ang, aRef, dih, order = 1) {
      const idx = b.add(symbol, nerf(b.pos(aRef), b.pos(bRef), b.pos(c), len, ang, dih))
      b.bond(c, idx, order)
      return idx
    }
  }
  return b
}

const anyPerpendicular = (d) => {
  const ref = Math.abs(d.x) < 0.9 ? vec(1, 0, 0) : vec(0, 1, 0)
  return ref.cross(d).normalize()
}

// Three unit vectors at 109.47° to the bond pointing back along `dir` (sp3 substituents)
const tetraCaps = (dir) => {
  const u = anyPerpendicular(dir)
  const w = dir.clone().cross(u).normalize()
  const c = Math.cos(70.53 * DEG)
  const s = Math.sin(70.53 * DEG)
  return [0, 1, 2].map(k => {
    const t = (k * 2 * Math.PI) / 3
    return dir.clone().multiplyScalar(c).addScaledVector(u, s * Math.cos(t)).addScaledVector(w, s * Math.sin(t))
  })
}

// The sp3 cap position on atom `o` (bonded along `dir`) that stays furthest from all other atoms
const farthestCap = (b, o, dir, len) => {
  let best = null
  let bestScore = -Infinity
  tetraCaps(dir).forEach(cap => {
    const p = b.pos(o).clone().addScaledVector(cap, len)
    const score = Math.min(...b.atoms.map((a, k) => (k === o ? Infinity : a.pos.distanceTo(p))))
    if (score > bestScore) { bestScore = score; best = p }
  })
  return best
}

const TETRAHEDRAL = [vec(1, 1, 1), vec(1, -1, -1), vec(-1, 1, -1), vec(-1, -1, 1)].map(v => v.normalize())

// Bonds about the -y axis with a given X–A–X angle (bent / pyramidal)
const bentDirs = (angle) => [vec(Math.sin(angle * DEG / 2), -Math.cos(angle * DEG / 2), 0), vec(-Math.sin(angle * DEG / 2), -Math.cos(angle * DEG / 2), 0)]
const pyramidalDirs = (angle) => {
  const theta = Math.asin(Math.sqrt((1 - Math.cos(angle * DEG)) / 1.5))
  return [0, 120, 240].map(phi => vec(Math.sin(theta) * Math.cos(phi * DEG), -Math.cos(theta), Math.sin(theta) * Math.sin(phi * DEG)))
}
const ringDirs = (n, startDeg = 0) => Array.from({ length: n }, (_, k) => {
  const t = (startDeg + (k * 360) / n) * DEG
  return vec(Math.cos(t), 0, Math.sin(t))
})

// VSEPR: AXnEm → bond directions, lone-pair directions, shape name and bond-angle label
export const vseprLayout = (n, lone, knownAngle) => {
  const steric = n + lone
  const fmt = (a) => `${a}°`
  if (n === 1) return { dirs: [vec(1, 0, 0)], lone: [], name: 'Linear', angle: '—' }
  switch (steric) {
    case 2:
      return { dirs: [vec(1, 0, 0), vec(-1, 0, 0)], lone: [], name: 'Linear', angle: '180°' }
    case 3: {
      const tri = [90, 210, 330].map(a => vec(Math.cos(a * DEG), Math.sin(a * DEG), 0))
      if (lone === 0) return { dirs: tri, lone: [], name: 'Trigonal planar', angle: '120°' }
      const a = knownAngle ?? 118
      return { dirs: bentDirs(a), lone: [vec(0, 1, 0)], name: 'Bent', angle: knownAngle ? fmt(a) : '<120°' }
    }
    case 4: {
      if (lone === 0) return { dirs: TETRAHEDRAL, lone: [], name: 'Tetrahedral', angle: '109.5°' }
      if (lone === 1) {
        const a = knownAngle ?? 107
        return { dirs: pyramidalDirs(a), lone: [vec(0, 1, 0)], name: 'Trigonal pyramidal', angle: knownAngle ? fmt(a) : '<109.5°' }
      }
      const a = knownAngle ?? 104.5
      const h = 57.5 * DEG // lone pair–lone pair angle ≈ 115°
      return {
        dirs: bentDirs(a),
        lone: [vec(0, Math.cos(h), Math.sin(h)), vec(0, Math.cos(h), -Math.sin(h))],
        name: 'Bent',
        angle: knownAngle ? fmt(a) : '<109.5°'
      }
    }
    case 5: {
      // Lone pairs occupy equatorial positions
      const axial = [vec(0, 1, 0), vec(0, -1, 0)]
      const eq = ringDirs(3)
      const names = ['Trigonal bipyramidal', 'Seesaw', 'T-shaped', 'Linear']
      const angles = ['90°, 120°', '<90°, <120°', '<90°', '180°']
      return { dirs: [...axial, ...eq.slice(0, 3 - lone)], lone: eq.slice(3 - lone), name: names[lone], angle: angles[lone] }
    }
    case 6: {
      const all = [vec(1, 0, 0), vec(-1, 0, 0), vec(0, 0, 1), vec(0, 0, -1), vec(0, 1, 0), vec(0, -1, 0)]
      const names = ['Octahedral', 'Square pyramidal', 'Square planar', 'T-shaped']
      const angles = ['90°', '<90°', '90°', '<90°']
      if (lone > 3) return null
      return { dirs: all.slice(0, 6 - lone), lone: all.slice(6 - lone), name: names[lone], angle: angles[lone] }
    }
    case 7: {
      if (lone > 1) return null
      const dirs = [vec(0, 1, 0), ...ringDirs(5)]
      if (lone === 0) dirs.push(vec(0, -1, 0))
      return {
        dirs,
        lone: lone ? [vec(0, -1, 0)] : [],
        name: lone === 0 ? 'Pentagonal bipyramidal' : 'Pentagonal pyramidal',
        angle: lone === 0 ? '72°, 90°' : '≈72°, 90°'
      }
    }
    default:
      return null
  }
}

const bondLength = (a, b, order) => covalentRadius(a) + covalentRadius(b) - (order >= 3 ? 0.3 : order >= 2 ? 0.2 : order > 1 ? 0.1 : 0)

// Polarity of a single-centre molecule from bond-dipole vectors + lone-pair asymmetry
const vseprPolarity = (center, terminals, dirs, loneDirs) => {
  const loneSum = new THREE.Vector3()
  loneDirs.forEach(d => loneSum.add(d))
  const bondSum = new THREE.Vector3()
  let maxDiff = 0
  terminals.forEach((t, i) => {
    const diff = electronegativity(t) - electronegativity(center)
    maxDiff = Math.max(maxDiff, Math.abs(diff))
    bondSum.addScaledVector(dirs[i], diff)
  })
  if (loneSum.length() > 1e-3) return { label: 'Polar', reason: 'Lone pair(s) on the central atom make the shape asymmetric, so bond dipoles cannot cancel.' }
  if (bondSum.length() > 0.05) return { label: 'Polar', reason: 'Different terminal atoms — the bond dipoles do not cancel.' }
  if (maxDiff < 0.05) return { label: 'Nonpolar', reason: 'All bonds are between atoms of equal electronegativity.' }
  return { label: 'Nonpolar', reason: `Symmetric shape — the polar bonds (ΔEN ${maxDiff.toFixed(2)}) cancel out.` }
}

const hybridFor = (center, steric) => {
  if (VALENCE_ELECTRONS[center] === undefined) return { hybridization: '—', hybridNote: 'Transition-metal centre: VSEPR/hybridization labels are not reliable here.' }
  return {
    hybridization: `${HYBRID[steric] ?? '—'} (${center})`,
    hybridNote: steric >= 5 ? 'Textbook label; modern bonding models describe hypervalent atoms without d-orbital hybrids.' : undefined
  }
}

// One central atom + terminal atoms (H2O, NH3, CH4, CO2, SF6, XeF4, PCl5 ...)
const buildVsepr = (parsed) => {
  const heavySingles = parsed.filter(p => p.count === 1 && p.symbol !== 'H')
  if (heavySingles.length === 0) return null
  const center = heavySingles.reduce((a, b) => (electronegativity(b.symbol) < electronegativity(a.symbol) ? b : a)).symbol
  const terminals = []
  parsed.forEach(p => {
    const n = p.symbol === center ? p.count - 1 : p.count
    for (let i = 0; i < n; i++) terminals.push(p.symbol)
  })
  const n = terminals.length
  if (n === 0 || (PERIOD_2.has(center) && n > 4)) return null // period-2 atoms cannot exceed an octet
  if (S_BLOCK_METALS.has(center) && n > 1) return null         // ionic solids, e.g. Ca(OH)2 — not VSEPR
  if (HALOGENS.has(center) && terminals.some(t => t !== 'O' && !HALOGENS.has(t))) return null // e.g. C2H5Cl
  // Atoms that need ≥3 bonds can't be terminal when H is present (the H would sit on them)
  if (terminals.some(t => ['C', 'Si', 'B'].includes(t)) || (terminals.includes('H') && terminals.includes('N'))) return null

  const valence = VALENCE_ELECTRONS[center]
  let orders = terminals.map(t => (t === 'H' ? 1 : TERMINAL_BOND[t] ?? 1))
  let shared = orders.reduce((a, b) => a + b, 0)
  if (valence !== undefined && shared > valence) {
    // H next to O/N terminals that over-saturate the centre means H belongs on those atoms (oxoacids)
    if (terminals.includes('H')) return null
    // Not enough electrons for all multiple bonds: delocalised (resonance) bonds, e.g. CO3, SO4
    orders = orders.map(o => (o > 1 ? 1.5 : o))
    shared = valence
  }
  const lone = valence === undefined ? 0 : Math.max(0, Math.ceil((valence - shared) / 2))
  const terminalKey = [...new Set(terminals)].length === 1 ? `${center}:${terminals[0]}${n > 1 ? n : ''}` : null
  const knownAngle = terminalKey ? KNOWN_ANGLES[terminalKey] : undefined
  const layout = vseprLayout(n, lone, knownAngle)
  if (!layout) return null

  const b = createBuilder()
  const c = b.add(center, vec(0, 0, 0))
  terminals.forEach((t, i) => {
    const idx = b.add(t, layout.dirs[i].clone().multiplyScalar(bondLength(center, t, orders[i])))
    b.bond(c, idx, orders[i])
  })
  const steric = n + lone
  const { hybridization, hybridNote } = hybridFor(center, steric)
  const lonePairsText = lone > 0 ? ` · ${lone} lone pair${lone > 1 ? 's' : ''}` : ''
  return {
    builder: b,
    lonePairs: layout.lone.map(d => ({ atom: c, dir: d })),
    lonePairAtoms: [c],
    meta: {
      source: 'vsepr',
      geometry: `${layout.name}${lonePairsText}`,
      shape: layout.name,
      center,
      axe: `${axeNotation(n, lone)} (central ${center})`,
      steric,
      angle: layout.angle,
      hybridization,
      hybridNote: knownAngle && knownAngle < 95
        ? `Bond angle ≈90°: ${center} uses almost pure p orbitals, so “sp³” is only the textbook label.`
        : hybridNote,
      polarity: vseprPolarity(center, terminals, layout.dirs, layout.lone)
    }
  }
}

const buildDiatomic = (a, bSym) => {
  const diff = Math.abs(electronegativity(bSym) - electronegativity(a))
  const ionic = diff > 1.7
  const key = [a, bSym].sort().join('')
  const order = { NN: 3, CO: 3, OO: 2, NO: 2 }[key] ?? 1
  const b = createBuilder()
  const i = b.add(a, vec(0, 0, 0))
  const len = ionic ? covalentRadius(a) + covalentRadius(bSym) - 0.3 : bondLength(a, bSym, order)
  const j = b.add(bSym, vec(len, 0, 0))
  b.bond(i, j, order)
  let polarity
  if (ionic) polarity = { label: 'Ionic', reason: `ΔEN = ${diff.toFixed(2)} (> 1.7): electron transfer, not sharing. The solid forms a lattice.` }
  else if (diff < 0.01) polarity = { label: 'Nonpolar', reason: 'Identical atoms share the electrons equally.' }
  else polarity = { label: 'Polar', reason: `ΔEN = ${diff.toFixed(2)} — the electrons are pulled toward ${electronegativity(a) > electronegativity(bSym) ? a : bSym}.${diff < 0.5 ? ' (only weakly polar)' : ''}` }
  return {
    builder: b,
    meta: {
      source: 'diatomic',
      geometry: ionic ? 'Ionic pair (solid: rock-salt lattice)' : 'Linear (diatomic)',
      shape: ionic ? 'Ion pair' : 'Linear (diatomic)',
      axe: '—',
      angle: '—',
      hybridization: '—',
      polarity
    }
  }
}

// --- Curated structures (experimental bond lengths/angles) ---

const curatedMeta = (m) => ({ source: 'curated', geometry: m.shape, ...m })

const buildSulfuricAcid = () => {
  const b = createBuilder()
  const s = b.add('S', vec(0, 0, 0))
  TETRAHEDRAL.forEach((d, k) => {
    if (k < 2) {
      b.bond(s, b.add('O', d.clone().multiplyScalar(1.43)), 2)
    } else {
      const o = b.add('O', d.clone().multiplyScalar(1.57))
      b.bond(s, o)
      b.bond(o, b.add('H', b.pos(o).clone().addScaledVector(tetraCaps(d)[0], 0.97)))
    }
  })
  return {
    builder: b,
    meta: curatedMeta({
      shape: 'Tetrahedral at S', center: 'S', axe: 'S: AX₄ · O(H): AX₂E₂', angle: '≈109.5° at S',
      hybridization: 'sp³ (S, textbook)', polarity: { label: 'Polar', reason: 'Polar S=O and O–H bonds in an unsymmetrical arrangement.' }
    })
  }
}

const buildBenzene = () => {
  const b = createBuilder()
  const ring = []
  for (let k = 0; k < 6; k++) {
    const t = k * 60 * DEG
    const dir = vec(Math.cos(t), Math.sin(t), 0)
    const c = b.add('C', dir.clone().multiplyScalar(1.39))
    b.bond(c, b.add('H', dir.clone().multiplyScalar(1.39 + 1.09)))
    ring.push(c)
  }
  ring.forEach((c, k) => b.bond(c, ring[(k + 1) % 6], 1.5))
  return {
    builder: b,
    meta: curatedMeta({
      shape: 'Planar hexagonal ring (aromatic)', center: 'C', axe: 'AX₃ (each C)', angle: '120°',
      hybridization: 'sp² (all C)', polarity: { label: 'Nonpolar', reason: 'Highly symmetric (D6h) — C–H dipoles cancel.' },
      extraNote: 'All six C–C bonds are equal (1.39 Å): the π electrons are delocalised around the ring.'
    })
  }
}

// β-D-glucopyranose, 4C1 chair: all ring substituents equatorial, ring H axial
const buildGlucose = () => {
  const b = createBuilder()
  const rho = 1.446
  const h = 0.25
  const tilt = 19.5 * DEG
  const ring = ['C', 'C', 'C', 'C', 'C', 'O'].map((sym, k) => {
    const t = k * 60 * DEG
    return b.add(sym, vec(rho * Math.cos(t), rho * Math.sin(t), k % 2 === 0 ? h : -h))
  })
  ring.forEach((idx, k) => b.bond(idx, ring[(k + 1) % 6]))
  const up = (k) => (k % 2 === 0 ? 1 : -1)
  const axial = (k) => vec(0, 0, up(k))
  const equatorial = (k) => {
    const t = k * 60 * DEG
    return vec(Math.cos(t) * Math.cos(tilt), Math.sin(t) * Math.cos(tilt), -up(k) * Math.sin(tilt)).normalize()
  }
  const addHydroxyl = (parent, dir) => {
    const o = b.add('O', b.pos(parent).clone().addScaledVector(dir, 1.43))
    b.bond(parent, o)
    b.bond(o, b.add('H', farthestCap(b, o, dir, 0.96)))
  }
  for (let k = 0; k < 5; k++) {
    if (k < 4) addHydroxyl(ring[k], equatorial(k))
    b.bond(ring[k], b.add('H', b.pos(ring[k]).clone().addScaledVector(axial(k), 1.09)))
  }
  // C6 (CH2OH) on C5
  const d6 = equatorial(4)
  const c6 = b.add('C', b.pos(ring[4]).clone().addScaledVector(d6, 1.53))
  b.bond(ring[4], c6)
  const caps = tetraCaps(d6)
  addHydroxyl(c6, caps[0])
  b.bond(c6, b.add('H', b.pos(c6).clone().addScaledVector(caps[1], 1.09)))
  b.bond(c6, b.add('H', b.pos(c6).clone().addScaledVector(caps[2], 1.09)))
  return {
    builder: b,
    meta: curatedMeta({
      shape: 'β-D-Glucopyranose (chair)', center: 'C', axe: 'C: AX₄ · O: AX₂E₂', angle: '≈109.5°',
      hybridization: 'sp³ (all C and O)', polarity: { label: 'Polar', reason: 'Five O–H groups — very soluble in water.' }
    })
  }
}

// Caffeine (1,3,7-trimethylxanthine): planar fused 6+5 purine ring system
const buildCaffeine = () => {
  const b = createBuilder()
  const R = 1.4
  const hexAt = (deg) => vec(R * Math.cos(deg * DEG), R * Math.sin(deg * DEG), 0)
  const pc = vec(R * Math.cos(30 * DEG) + R / (2 * Math.tan(36 * DEG)), 0, 0)
  const Rp = R / (2 * Math.sin(36 * DEG))
  const pentAt = (deg) => pc.clone().add(vec(Rp * Math.cos(deg * DEG), Rp * Math.sin(deg * DEG), 0))
  const hc = vec(0, 0, 0)

  const N1 = b.add('N', hexAt(150))
  const C2 = b.add('C', hexAt(210))
  const N3 = b.add('N', hexAt(270))
  const C4 = b.add('C', hexAt(330))
  const C5 = b.add('C', hexAt(30))
  const C6 = b.add('C', hexAt(90))
  const N7 = b.add('N', pentAt(72))
  const C8 = b.add('C', pentAt(0))
  const N9 = b.add('N', pentAt(288))
  ;[[N1, C2], [C2, N3], [N3, C4], [C5, C6], [C6, N1], [C5, N7], [N7, C8], [N9, C4]].forEach(([x, y]) => b.bond(x, y))
  b.bond(C4, C5, 2)
  b.bond(C8, N9, 2)

  const outward = (i, center) => b.pos(i).clone().sub(center).normalize()
  const addSub = (i, center, sym, len, order = 1) => {
    const dir = outward(i, center)
    const j = b.add(sym, b.pos(i).clone().addScaledVector(dir, len))
    b.bond(i, j, order)
    return { j, dir }
  }
  const addMethyl = (i, center) => {
    const { j, dir } = addSub(i, center, 'C', 1.47)
    tetraCaps(dir).forEach(d => b.bond(j, b.add('H', b.pos(j).clone().addScaledVector(d, 1.09))))
  }
  addSub(C2, hc, 'O', 1.22, 2)
  addSub(C6, hc, 'O', 1.22, 2)
  addMethyl(N1, hc)
  addMethyl(N3, hc)
  addMethyl(N7, pc)
  addSub(C8, pc, 'H', 1.08)
  return {
    builder: b,
    meta: curatedMeta({
      shape: 'Planar purine (caffeine)', center: 'C/N', axe: 'Ring C, N: AX₃ · CH₃: AX₄', angle: '≈120° (6-ring) / 108° (5-ring)',
      hybridization: 'sp² (ring atoms), sp³ (CH₃)', polarity: { label: 'Polar', reason: 'Two C=O groups and ring nitrogens (μ ≈ 3.6 D).' }
    })
  }
}

const buildMethanol = () => {
  const b = createBuilder()
  const c = b.add('C', vec(0, 0, 0))
  const o = b.add('O', vec(1.427, 0, 0))
  b.bond(c, o)
  const ho = b.z('H', o, 0.956, c, 108.9, D0, 180)
  ;[180, 60, -60].forEach(d => b.z('H', c, 1.094, o, 109.9, ho, d))
  return {
    builder: b,
    meta: curatedMeta({
      shape: 'Tetrahedral at C · bent at O', center: 'C, O', axe: 'C: AX₄ · O: AX₂E₂', angle: 'C–O–H 108.9°, H–C–O ≈110°',
      hybridization: 'sp³ (C and O)', polarity: { label: 'Polar', reason: 'Polar C–O and O–H bonds on a bent oxygen (μ ≈ 1.7 D).' }
    })
  }
}

const buildEthanol = () => {
  const b = createBuilder()
  const c1 = b.add('C', vec(0, 0, 0))
  const c2 = b.add('C', vec(1.512, 0, 0))
  b.bond(c1, c2)
  const o = b.z('O', c2, 1.431, c1, 107.8, D0, 0)
  b.z('H', o, 0.971, c2, 108.9, c1, 180)                       // anti conformer
  ;[180, 60, -60].forEach(d => b.z('H', c1, 1.094, c2, 110.5, o, d)) // staggered CH3
  ;[120, -120].forEach(d => b.z('H', c2, 1.094, o, 109.5, c1, d))
  return {
    builder: b,
    meta: curatedMeta({
      shape: 'Tetrahedral at both C · bent at O', center: 'C, O', axe: 'C: AX₄ · O: AX₂E₂', angle: 'C–C–O 107.8°, C–O–H 108.9°',
      hybridization: 'sp³ (both C and O)', polarity: { label: 'Polar', reason: 'The O–H group gives a net dipole (μ ≈ 1.7 D) and hydrogen bonding.' }
    })
  }
}

const buildEthane = () => {
  const b = createBuilder()
  const c1 = b.add('C', vec(0, 0, 0))
  const c2 = b.add('C', vec(1.535, 0, 0))
  b.bond(c1, c2)
  const h1 = b.z('H', c1, 1.094, c2, 111.2, D0, 180)
  ;[120, -120].forEach(d => b.z('H', c1, 1.094, c2, 111.2, D0, 180 + d))
  ;[180, 60, -60].forEach(d => b.z('H', c2, 1.094, c1, 111.2, h1, d)) // staggered
  return {
    builder: b,
    meta: curatedMeta({
      shape: 'Tetrahedral at each C (staggered)', center: 'C', axe: 'AX₄ (each C)', angle: 'H–C–C 111.2°, H–C–H 107.7°',
      hybridization: 'sp³ (both C)', polarity: { label: 'Nonpolar', reason: 'Symmetric (D3d); C–H bonds are almost nonpolar (ΔEN 0.35).' }
    })
  }
}

const buildEthylene = () => {
  const b = createBuilder()
  const c1 = b.add('C', vec(0, 0, 0))
  const c2 = b.add('C', vec(1.339, 0, 0))
  b.bond(c1, c2, 2)
  ;[0, 180].forEach(d => b.z('H', c1, 1.087, c2, 121.3, D0, d))
  ;[0, 180].forEach(d => b.z('H', c2, 1.087, c1, 121.3, D0, d))
  return {
    builder: b,
    meta: curatedMeta({
      shape: 'Trigonal planar at each C (flat molecule)', center: 'C', axe: 'AX₃ (each C)', angle: 'H–C–H 117.4°, H–C=C 121.3°',
      hybridization: 'sp² (both C)', polarity: { label: 'Nonpolar', reason: 'Symmetric (D2h) — C–H dipoles cancel.' },
      extraNote: 'The C=C π bond locks the molecule flat (no rotation about C=C).'
    })
  }
}

const buildAcetylene = () => {
  const b = createBuilder()
  const h1 = b.add('H', vec(-1.063, 0, 0))
  const c1 = b.add('C', vec(0, 0, 0))
  const c2 = b.add('C', vec(1.203, 0, 0))
  const h2 = b.add('H', vec(1.203 + 1.063, 0, 0))
  b.bond(h1, c1); b.bond(c1, c2, 3); b.bond(c2, h2)
  return {
    builder: b,
    meta: curatedMeta({
      shape: 'Linear', center: 'C', axe: 'AX₂ (each C)', angle: '180°',
      hybridization: 'sp (both C)', polarity: { label: 'Nonpolar', reason: 'Linear and symmetric — dipoles cancel.' }
    })
  }
}

const buildHCN = () => {
  const b = createBuilder()
  const h = b.add('H', vec(-1.066, 0, 0))
  const c = b.add('C', vec(0, 0, 0))
  const n = b.add('N', vec(1.156, 0, 0))
  b.bond(h, c); b.bond(c, n, 3)
  return {
    builder: b,
    meta: curatedMeta({
      shape: 'Linear', center: 'C', axe: 'AX₂ (central C)', angle: '180°',
      hybridization: 'sp (C)', polarity: { label: 'Polar', reason: 'Linear but unsymmetrical: the C≡N dipole is not cancelled (μ ≈ 3.0 D).' }
    })
  }
}

const buildAceticAcid = () => {
  const b = createBuilder()
  const c1 = b.add('C', vec(0, 0, 0))
  const c2 = b.add('C', vec(1.52, 0, 0))
  b.bond(c1, c2)
  const od = b.z('O', c2, 1.214, c1, 126.6, D0, 0, 2)
  const oh = b.z('O', c2, 1.364, c1, 111.0, D0, 180)
  b.z('H', oh, 0.97, c2, 106.3, od, 0) // syn (H toward C=O), the stable conformer
  ;[0, 120, -120].forEach(d => b.z('H', c1, 1.09, c2, 109.5, od, d))
  return {
    builder: b,
    meta: curatedMeta({
      shape: 'Tetrahedral CH₃ · trigonal planar COOH', center: 'C', axe: 'CH₃: AX₄ · C(=O): AX₃ · O(H): AX₂E₂', angle: 'O=C–O 122.4°, C–O–H 106.3°',
      hybridization: 'sp³ (CH₃ carbon), sp² (carboxyl C)', polarity: { label: 'Polar', reason: 'Polar carboxyl group (μ ≈ 1.7 D); forms hydrogen-bonded dimers.' }
    })
  }
}

const buildFormicAcid = () => {
  const b = createBuilder()
  const hc = b.add('H', vec(-1.097, 0, 0))
  const c = b.add('C', vec(0, 0, 0))
  b.bond(hc, c)
  const od = b.z('O', c, 1.202, hc, 124.6, D0, 0, 2)
  const oh = b.z('O', c, 1.343, hc, 110.8, D0, 180)
  b.z('H', oh, 0.97, c, 106.3, od, 0)
  return {
    builder: b,
    meta: curatedMeta({
      shape: 'Trigonal planar at C (flat molecule)', center: 'C', axe: 'C: AX₃ · O(H): AX₂E₂', angle: 'O=C–O 124.6°, C–O–H 106.3°',
      hybridization: 'sp² (C)', polarity: { label: 'Polar', reason: 'Polar C=O and O–H bonds (μ ≈ 1.4 D).' }
    })
  }
}

const buildFormaldehyde = () => {
  const b = createBuilder()
  const c = b.add('C', vec(0, 0, 0))
  const o = b.add('O', vec(1.205, 0, 0))
  b.bond(c, o, 2)
  ;[0, 180].forEach(d => b.z('H', c, 1.111, o, 121.8, D0, d))
  return {
    builder: b,
    meta: curatedMeta({
      shape: 'Trigonal planar', center: 'C', axe: 'AX₃ (central C)', angle: 'H–C–H 116.5°, H–C=O 121.8°',
      hybridization: 'sp² (C)', polarity: { label: 'Polar', reason: 'The C=O bond dipole is not cancelled (μ ≈ 2.3 D).' }
    })
  }
}

const buildUrea = () => {
  const b = createBuilder()
  const c = b.add('C', vec(0, 0, 0))
  const o = b.add('O', vec(0, 1.26, 0))
  b.bond(c, o, 2)
  const side = vec(1, 1.26, 0)
  ;[0, 180].forEach(d => {
    const n = b.z('N', c, 1.37, o, 121.6, side, d)
    ;[0, 180].forEach(e => b.z('H', n, 1.01, c, 119, o, e))
  })
  return {
    builder: b,
    meta: curatedMeta({
      shape: 'Trigonal planar at C · near-planar N', center: 'C', axe: 'C: AX₃ · N: AX₃E (flattened by resonance)', angle: 'N–C–N 116.8°, O=C–N 121.6°',
      hybridization: 'sp² (C; N ≈ sp² via amide resonance)', polarity: { label: 'Polar', reason: 'C=O and N–H bonds (μ ≈ 4.6 D); very water-soluble.' }
    })
  }
}

const buildOzone = () => {
  const b = createBuilder()
  const c = b.add('O', vec(0, 0, 0))
  bentDirs(116.8).forEach(d => b.bond(c, b.add('O', d.multiplyScalar(1.278)), 1.5))
  return {
    builder: b,
    meta: curatedMeta({
      shape: 'Bent', center: 'O', axe: 'AX₂E (central O)', angle: '116.8°',
      hybridization: 'sp² (central O)', polarity: { label: 'Polar', reason: 'Bent, and the central O differs electronically from the end O atoms (μ ≈ 0.53 D).' },
      extraNote: 'Resonance: both O–O bonds are identical (1.278 Å), between single and double.'
    })
  }
}

const buildNitricAcid = () => {
  const b = createBuilder()
  const n = b.add('N', vec(0, 0, 0))
  const at = (deg, len) => vec(Math.cos(deg * DEG) * len, Math.sin(deg * DEG) * len, 0)
  const oh = b.add('O', at(180, 1.406))
  const oa = b.add('O', at(64.1, 1.211))
  const ob = b.add('O', at(-66.1, 1.199))
  b.bond(n, oh); b.bond(n, oa, 1.5); b.bond(n, ob, 1.5)
  b.z('H', oh, 0.964, n, 102.2, oa, 0)
  return {
    builder: b,
    meta: curatedMeta({
      shape: 'Trigonal planar at N (flat molecule)', center: 'N', axe: 'N: AX₃ · O(H): AX₂E₂', angle: 'O–N–O 130.3°, HO–N–O 115.9° / 113.9°',
      hybridization: 'sp² (N)', polarity: { label: 'Polar', reason: 'Unsymmetrical NO₂ and O–H groups (μ ≈ 2.2 D).' }
    })
  }
}

const buildPeroxide = () => {
  const b = createBuilder()
  const o1 = b.add('O', vec(0, 0, 0))
  const o2 = b.add('O', vec(1.475, 0, 0))
  b.bond(o1, o2)
  const h1 = b.z('H', o1, 0.95, o2, 94.8, D0, 0)
  b.z('H', o2, 0.95, o1, 94.8, h1, 111.5)
  return {
    builder: b,
    meta: curatedMeta({
      shape: 'Bent at each O · “open book” (dihedral 111.5°)', center: 'O', axe: 'AX₂E₂ (each O)', angle: 'O–O–H 94.8°',
      hybridization: 'sp³ (each O, textbook)', polarity: { label: 'Polar', reason: 'The skewed (non-planar) shape leaves the O–H dipoles uncancelled (μ ≈ 1.6 D).' }
    })
  }
}

const buildNitrousOxide = () => {
  const b = createBuilder()
  const n1 = b.add('N', vec(-1.128, 0, 0))
  const n2 = b.add('N', vec(0, 0, 0))
  const o = b.add('O', vec(1.184, 0, 0))
  b.bond(n1, n2, 3); b.bond(n2, o, 1.5)
  return {
    builder: b,
    meta: curatedMeta({
      shape: 'Linear', center: 'N', axe: 'AX₂ (central N)', angle: '180°',
      hybridization: 'sp (central N)', polarity: { label: 'Polar', reason: 'Linear but unsymmetrical N–N–O (weakly polar, μ ≈ 0.17 D).' }
    })
  }
}

const CURATED = new Map([
  ['H2SO4', buildSulfuricAcid],
  ['C6H6', buildBenzene],
  ['C6H12O6', buildGlucose],
  ['C8H10N4O2', buildCaffeine],
  ['CH3OH', buildMethanol],
  ['C2H5OH', buildEthanol],
  ['C2H6', buildEthane],
  ['C2H4', buildEthylene],
  ['C2H2', buildAcetylene],
  ['HCN', buildHCN],
  ['CH3COOH', buildAceticAcid],
  ['HCOOH', buildFormicAcid],
  ['CH2O', buildFormaldehyde],
  ['CO(NH2)2', buildUrea],
  ['O3', buildOzone],
  ['HNO3', buildNitricAcid],
  ['H2O2', buildPeroxide],
  ['N2O', buildNitrousOxide]
].map(([f, fn]) => [canonicalKey(parseFormula(f)), fn]))

// --- Straight-chain alkanes, 1-alcohols and 1-haloalkanes (zig-zag, all-anti) ---

const PREFIX = ['', 'meth', 'eth', 'prop', 'but', 'pent', 'hex', 'hept', 'oct', 'non', 'dec', 'undec', 'dodec']
const ALKANE_ISOMERS = [0, 1, 1, 1, 2, 3, 5, 9, 18, 35, 75]
const HALO_PREFIX = { F: 'fluoro', Cl: 'chloro', Br: 'bromo', I: 'iodo' }
const C_X_LENGTH = { O: 1.43, F: 1.35, Cl: 1.78, Br: 1.94, I: 2.14 }

const matchChain = (parsed) => {
  const count = Object.fromEntries(parsed.map(p => [p.symbol, p.count]))
  const n = count.C || 0
  const others = parsed.filter(p => p.symbol !== 'C' && p.symbol !== 'H')
  if (n < 2 || n > 20) return null
  if (others.length === 0 && count.H === 2 * n + 2) return { n, x: null }
  if (others.length === 1 && others[0].count === 1) {
    const x = others[0].symbol
    if (x === 'O' && count.H === 2 * n + 2) return { n, x }
    if (HALOGENS.has(x) && count.H === 2 * n + 1) return { n, x }
  }
  return null
}

const buildChain = ({ n, x }) => {
  const b = createBuilder()
  const heavy = []
  const symbols = [...Array(n).fill('C'), ...(x ? [x] : [])]
  symbols.forEach((sym, k) => {
    const len = sym === 'C' ? 1.53 : C_X_LENGTH[sym]
    let idx
    if (k === 0) idx = b.add(sym, vec(0, 0, 0))
    else if (k === 1) { idx = b.add(sym, vec(len, 0, 0)); b.bond(heavy[0], idx) }
    else if (k === 2) idx = b.z(sym, heavy[1], len, heavy[0], sym === 'C' ? 112 : 109.5, D0, 0)
    else idx = b.z(sym, heavy[k - 1], len, heavy[k - 2], sym === 'C' ? 112 : 109.5, heavy[k - 3], 180)
    heavy.push(idx)
  })
  for (let i = 0; i < n; i++) {
    const prev = heavy[i - 1]
    const next = heavy[i + 1]
    if (prev !== undefined && next !== undefined) {
      [120, -120].forEach(d => b.z('H', heavy[i], 1.09, prev, 109.5, next, d))
    } else if (next !== undefined) {
      const ref = heavy[2] ?? D0
      ;[180, 60, -60].forEach(d => b.z('H', heavy[i], 1.09, next, 110.5, ref, d))
    } else {
      [180, 60, -60].forEach(d => b.z('H', heavy[i], 1.09, prev, 110.5, heavy[i - 2] ?? D0, d))
    }
  }
  if (x === 'O') b.z('H', heavy[n], 0.96, heavy[n - 1], 108.5, heavy[n - 2], 180)

  const stem = PREFIX[n] || `C${n}-`
  let name
  let note
  let polarity
  if (!x) {
    name = `${stem.charAt(0).toUpperCase()}${stem.slice(1)}ane`
    const iso = ALKANE_ISOMERS[n]
    if (n >= 4) note = `Straight-chain isomer shown${iso ? ` — ${iso} structural isomers share this formula` : '; many branched isomers exist'}.`
    polarity = { label: 'Nonpolar', reason: 'Only C–C and C–H bonds (ΔEN ≤ 0.35).' }
  } else if (x === 'O') {
    name = `${stem.charAt(0).toUpperCase()}${stem.slice(1)}an-1-ol`
    note = `Straight-chain primary alcohol shown; isomers exist (e.g. ${stem}an-2-ol and ethers).`
    polarity = { label: 'Polar', reason: 'The O–H group gives a net dipole and hydrogen bonding.' }
  } else {
    name = `1-${HALO_PREFIX[x]}${stem}ane`
    if (n >= 3) note = `Halogen on the chain end shown; positional isomers exist (e.g. 2-${HALO_PREFIX[x]}${stem}ane).`
    polarity = { label: 'Polar', reason: `The polar C–${x} bond is not cancelled.` }
  }
  return {
    builder: b,
    meta: {
      source: 'chain',
      name,
      note,
      geometry: 'Zig-zag chain · tetrahedral at each C',
      shape: 'Zig-zag chain · tetrahedral at each C',
      center: 'C',
      axe: x === 'O' ? 'C: AX₄ · O: AX₂E₂' : 'AX₄ (each C)',
      angle: n >= 3 ? 'C–C–C ≈112°, H–C–H ≈107–109.5°' : '≈109.5°',
      hybridization: 'sp³ (all C)',
      polarity
    }
  }
}

// --- Oxoacids: one central atom, n oxygens, m of them carrying H (H3PO4, H2SO3, HNO2, HClO4 …) ---

const OXO_SINGLE = { B: 1.36, C: 1.34, N: 1.41, P: 1.57, S: 1.57, Cl: 1.64, Se: 1.73, As: 1.71, Br: 1.80, I: 1.95, Si: 1.63 }
const OXO_DOUBLE = { C: 1.21, N: 1.20, P: 1.48, S: 1.42, Cl: 1.41, Se: 1.61, As: 1.65, Br: 1.61, I: 1.78 }

const buildOxoacid = (parsed) => {
  if (parsed.length !== 3) return null
  const count = Object.fromEntries(parsed.map(p => [p.symbol, p.count]))
  const center = parsed.find(p => p.symbol !== 'O' && p.symbol !== 'H')
  const n = count.O
  const m = count.H
  if (!center || center.count !== 1 || !n || !m || n < 2 || m > n) return null
  const X = center.symbol
  const v = VALENCE_ELECTRONS[X]
  if (v === undefined || OXO_SINGLE[X] === undefined) return null
  if (X === 'C' && !(m === 2 && n === 3)) return null // only carbonic acid; HCOOH etc. have C–H
  const oxo = n - m
  const r = v - m
  let oxoOrder = 2
  let lone = 0
  if (r >= 2 * oxo) {
    lone = Math.ceil((r - 2 * oxo) / 2)
    if (PERIOD_2.has(X) && m + 2 * oxo > 4 && oxo > 0) oxoOrder = (4 - m) / oxo // octet: resonance (HNO3)
  } else {
    oxoOrder = oxo ? Math.max(1, r / oxo) : 1
  }
  const layout = vseprLayout(n, lone)
  if (!layout) return null

  const b = createBuilder()
  const c = b.add(X, vec(0, 0, 0))
  const oxygens = layout.dirs.map((d, i) => {
    const protonated = i < m
    const order = protonated ? 1 : oxoOrder
    const len = protonated ? OXO_SINGLE[X] : (OXO_DOUBLE[X] ?? bondLength(X, 'O', order))
    const o = b.add('O', d.clone().multiplyScalar(len))
    b.bond(c, o, order)
    return { o, d, protonated }
  })
  // O–H directions chosen to stay furthest from the other atoms
  oxygens.filter(x => x.protonated).forEach(({ o, d }) => b.bond(o, b.add('H', farthestCap(b, o, d, 0.97))))
  const steric = n + lone
  const { hybridization, hybridNote } = hybridFor(X, steric)
  const symmetric = m === n && lone === 0 && n === 3
  return {
    builder: b,
    lonePairs: layout.lone.map(d => ({ atom: c, dir: d })),
    lonePairAtoms: [c],
    meta: {
      source: 'oxoacid',
      geometry: `${layout.name} at ${X}`,
      shape: `${layout.name} at ${X}`,
      center: X,
      axe: `${X}: ${axeNotation(n, lone)} · O(H): AX₂E₂`,
      steric,
      angle: `${layout.angle} at ${X}`,
      hybridization,
      hybridNote,
      polarity: symmetric
        ? { label: 'Nonpolar', reason: 'Three identical O–H groups around a planar centre (C3h) — dipoles cancel.' }
        : { label: 'Polar', reason: 'Polar X–O and O–H bonds in an unsymmetrical arrangement.' }
    }
  }
}

// Last resort for formulas without a known template: atoms spread around the first
// heavy atom. Clearly flagged as approximate — it is not the real connectivity.
const buildApproximate = (parsed) => {
  const symbols = []
  parsed.forEach(p => { for (let i = 0; i < p.count; i++) symbols.push(p.symbol) })
  const centerIdx = Math.max(0, symbols.findIndex(s => s !== 'H'))
  const [center] = symbols.splice(centerIdx, 1)
  const b = createBuilder()
  const c = b.add(center, vec(0, 0, 0))
  const n = symbols.length
  const golden = Math.PI * (3 - Math.sqrt(5))
  const radius = 1.45 * Math.max(1, Math.cbrt(n / 4))
  symbols.forEach((sym, i) => {
    const y = n > 1 ? 1 - (i / (n - 1)) * 2 : 0
    const r = Math.sqrt(1 - y * y)
    const j = b.add(sym, vec(Math.cos(golden * i) * r, y, Math.sin(golden * i) * r).multiplyScalar(radius))
    b.bond(c, j)
  })
  const ionic = parsed.some(p => S_BLOCK_METALS.has(p.symbol))
  return {
    builder: b,
    meta: {
      source: 'approximate',
      ...(ionic ? {
        polarity: { label: 'Ionic', reason: 'Contains a group 1/2 metal: an ionic solid (crystal lattice), not a discrete molecule.' }
      } : {}),
      geometry: 'Approximate layout (not true structure)',
      shape: 'Unknown — approximate layout',
      axe: '—',
      angle: '—',
      hybridization: '—',
      ...(ionic ? {} : { polarity: { label: 'Unknown', reason: 'No structural template for this formula.' } }),
      extraNote: 'No template for this formula: atoms are spread around the first heavy atom and the sticks are not the real bonds.'
    }
  }
}

// Lone pairs on non-terminal atoms of multi-centre molecules (e.g. O in alcohols, ring O in glucose)
const autoLonePairs = (builder, skip) => {
  const neighbours = builder.atoms.map(() => [])
  const orderSum = builder.atoms.map(() => 0)
  builder.bonds.forEach(({ a, b, order }) => {
    neighbours[a].push(b); neighbours[b].push(a)
    orderSum[a] += order; orderSum[b] += order
  })
  const out = []
  builder.atoms.forEach((atom, i) => {
    const v = VALENCE_ELECTRONS[atom.symbol]
    if (v === undefined || skip.has(i) || neighbours[i].length < 2 || atom.symbol === 'H') return
    const lone = Math.floor((v - orderSum[i]) / 2 + 1e-6)
    if (lone < 1 || lone > 2) return
    const units = neighbours[i].map(j => builder.atoms[j].pos.clone().sub(atom.pos).normalize())
    const sum = units.reduce((s, u) => s.add(u), new THREE.Vector3())
    if (sum.length() < 0.25) return // planar / linear: lone pair sits in a p orbital, skip
    const back = sum.clone().negate().normalize()
    if (lone === 1) {
      out.push({ atom: i, dir: back })
    } else if (units.length === 2) {
      const normal = units[0].clone().cross(units[1]).normalize()
      const h = 54.75 * DEG
      out.push({ atom: i, dir: back.clone().multiplyScalar(Math.cos(h)).addScaledVector(normal, Math.sin(h)) })
      out.push({ atom: i, dir: back.clone().multiplyScalar(Math.cos(h)).addScaledVector(normal, -Math.sin(h)) })
    }
  })
  return out
}

// Builds the 3D structure for already-parsed formula
const buildStructure = (parsed) => {
  const total = parsed.reduce((a, p) => a + p.count, 0)
  if (total === 1) {
    const b = createBuilder()
    b.add(parsed[0].symbol, vec(0, 0, 0))
    return { builder: b, meta: { source: 'atom', geometry: 'Single atom', shape: 'Single atom', axe: '—', angle: '—', hybridization: '—', polarity: { label: '—', reason: 'A single atom has no bonds.' } } }
  }
  if (total === 2) {
    const syms = parsed.flatMap(p => Array(p.count).fill(p.symbol))
    return buildDiatomic(syms[0], syms[1])
  }
  const curated = CURATED.get(canonicalKey(parsed))
  if (curated) return curated()
  const chain = matchChain(parsed)
  if (chain) return buildChain(chain)
  return buildOxoacid(parsed) || buildVsepr(parsed) || buildApproximate(parsed)
}

// Info for the side panel
const describe = (parsed, builder, meta, entry, displayFormula) => {
  const composition = hillOrder(parsed).map(p => {
    const el = lookupElement(p.symbol)
    return { symbol: p.symbol, count: p.count, color: el.color, mass: p.count * atomicMass(el.atomic) }
  })
  const molarMass = composition.reduce((s, c) => s + c.mass, 0)
  composition.forEach(c => { c.percent = molarMass > 0 ? (100 * c.mass) / molarMass : 0 })
  const bondCounts = { single: 0, double: 0, triple: 0, delocalised: 0 }
  builder.bonds.forEach(({ order }) => {
    if (order >= 3) bondCounts.triple++
    else if (order === 2) bondCounts.double++
    else if (order > 1) bondCounts.delocalised++
    else bondCounts.single++
  })
  const notes = [entry?.note || meta.note, meta.extraNote].filter(Boolean)
  // A lone atom (e.g. "C") has no compound name: call it "Carbon atom"
  const loneAtom = builder.atoms.length === 1 ? lookupElement(builder.atoms[0].symbol) : null
  return {
    name: entry?.name || meta.name || (loneAtom ? `${loneAtom.name} atom` : null),
    formula: displayFormula,
    hill: hillFormula(parsed),
    molarMass,
    composition,
    shape: meta.shape,
    axe: meta.axe,
    center: meta.center,
    angle: meta.angle,
    hybridization: meta.hybridization,
    hybridNote: meta.hybridNote,
    polarity: meta.polarity,
    atomCount: builder.atoms.length,
    bondCount: builder.bonds.length,
    bondCounts,
    notes,
    source: meta.source,
    approximate: meta.source === 'approximate'
  }
}

// Display-mode dependent sizes (scene units)
export const atomRadiusFor = (atom, mode) => (mode === 'space' ? atom.vdw : mode === 'licorice' ? LICORICE_RADIUS : atom.radius)
export const extentFor = (data, mode) => (mode === 'space' ? data.extent.vdw : mode === 'licorice' ? data.extent.licorice : data.extent.ball)

// Returns { atoms, bonds, lonePairs, geometry, angle, extent, info, formula } or { error }
// Validate a name/formula without building anything. Shared by the 3D builder and the 2D
// sandbox so both report the same message. → { formula, entry, parsed } or { error }
export const checkCompoundInput = (input) => {
  const { formula, entry } = resolveInput(input)
  const parsed = parseFormula(formula)
  if (!parsed) return { error: 'Unknown name or invalid formula (try H2O, Ca(OH)2, "ethanol")' }
  const unknown = parsed.find(p => !ELEMENT_BY_SYMBOL.has(p.symbol))
  if (unknown) return { error: `Unknown element: ${unknown.symbol}` }
  return { formula, entry, parsed }
}

export const generateCompound = (input) => {
  const checked = checkCompoundInput(input)
  if (checked.error) return { error: checked.error }
  const { formula, entry, parsed } = checked
  const total = parsed.reduce((a, p) => a + p.count, 0)
  if (total > MAX_ATOMS) return { error: `Too many atoms (${total}); max ${MAX_ATOMS}` }

  const result = buildStructure(parsed)
  const { builder, meta } = result
  const skip = new Set(result.lonePairAtoms || [])
  const lonePairs = [...(result.lonePairs || []), ...autoLonePairs(builder, skip)]

  const centroid = new THREE.Vector3()
  builder.atoms.forEach(a => centroid.add(a.pos))
  centroid.divideScalar(builder.atoms.length)
  const extent = { ball: 0, vdw: 0, licorice: 0 }
  const atoms = builder.atoms.map(a => {
    const el = lookupElement(a.symbol)
    const p = a.pos.clone().sub(centroid).multiplyScalar(SCALE)
    const vdw = vdwRadius(a.symbol) * SCALE
    const d = p.length()
    extent.ball = Math.max(extent.ball, d + el.radius)
    extent.vdw = Math.max(extent.vdw, d + vdw)
    extent.licorice = Math.max(extent.licorice, d + LICORICE_RADIUS)
    return { pos: p.toArray(), symbol: a.symbol, color: el.color, radius: el.radius, vdw, data: el }
  })
  const bonds = builder.bonds.map(({ a, b, order }) => ({ a, b, start: atoms[a].pos, end: atoms[b].pos, order }))
  const entryForThis = entry || entryForKey(canonicalKey(parsed))
  const displayFormula = entryForThis ? entryForThis.formula : formula.replace(/\s+/g, '')
  const info = describe(parsed, builder, meta, entryForThis, displayFormula)
  return {
    formula: displayFormula,
    atoms,
    bonds,
    lonePairs: lonePairs.map(lp => ({ atom: lp.atom, dir: lp.dir.toArray() })),
    geometry: meta.geometry,
    angle: meta.angle,
    extent,
    info
  }
}

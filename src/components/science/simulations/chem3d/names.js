// Common-name ↔ formula lookup. Formulas are written in their usual condensed form; lookup
// by composition goes through canonicalKey, so "C2H6O", "C2H5OH" and "ethanol" all match.
import { keyOf } from './formula.js'

// [condensed formula, name, aliases, isomer / identity note]
const ENTRIES = [
  ['H2O', 'Water', ['dihydrogen monoxide']],
  ['NH3', 'Ammonia', []],
  ['CH4', 'Methane', []],
  ['CO2', 'Carbon dioxide', []],
  ['CO', 'Carbon monoxide', []],
  ['O2', 'Oxygen', ['dioxygen']],
  ['N2', 'Nitrogen', ['dinitrogen']],
  ['H2', 'Hydrogen', ['dihydrogen']],
  ['Cl2', 'Chlorine', []],
  ['F2', 'Fluorine', []],
  ['O3', 'Ozone', []],
  ['HCl', 'Hydrogen chloride', ['hydrochloric acid']],
  ['HF', 'Hydrogen fluoride', ['hydrofluoric acid']],
  ['HBr', 'Hydrogen bromide', []],
  ['H2S', 'Hydrogen sulfide', []],
  ['H2O2', 'Hydrogen peroxide', ['peroxide']],
  ['SO2', 'Sulfur dioxide', []],
  ['SO3', 'Sulfur trioxide', []],
  ['SF4', 'Sulfur tetrafluoride', []],
  ['SF6', 'Sulfur hexafluoride', []],
  ['PCl3', 'Phosphorus trichloride', []],
  ['PCl5', 'Phosphorus pentachloride', []],
  ['PH3', 'Phosphine', []],
  ['SiH4', 'Silane', []],
  ['BF3', 'Boron trifluoride', []],
  ['BeCl2', 'Beryllium chloride', ['beryllium dichloride']],
  ['CCl4', 'Carbon tetrachloride', ['tetrachloromethane']],
  ['CHCl3', 'Chloroform', ['trichloromethane']],
  ['CH2Cl2', 'Dichloromethane', ['methylene chloride']],
  ['CH3Cl', 'Chloromethane', ['methyl chloride']],
  ['CS2', 'Carbon disulfide', []],
  ['XeF2', 'Xenon difluoride', []],
  ['XeF4', 'Xenon tetrafluoride', []],
  ['ClF3', 'Chlorine trifluoride', []],
  ['BrF5', 'Bromine pentafluoride', []],
  ['NO2', 'Nitrogen dioxide', [], 'A radical: N carries one unpaired electron, which opens the angle to ≈134°.'],
  ['N2O', 'Nitrous oxide', ['laughing gas', 'dinitrogen monoxide'], 'Connectivity is N–N–O (not N–O–N).'],
  ['HCN', 'Hydrogen cyanide', ['prussic acid']],
  ['HNO3', 'Nitric acid', []],
  ['HNO2', 'Nitrous acid', []],
  ['H2SO4', 'Sulfuric acid', []],
  ['H2SO3', 'Sulfurous acid', []],
  ['H3PO4', 'Phosphoric acid', ['orthophosphoric acid']],
  ['H2CO3', 'Carbonic acid', []],
  ['H3BO3', 'Boric acid', []],
  ['HClO4', 'Perchloric acid', []],
  ['CH3OH', 'Methanol', ['methyl alcohol', 'wood alcohol']],
  ['C2H5OH', 'Ethanol', ['ethyl alcohol', 'alcohol'], 'C₂H₆O also fits dimethyl ether (CH₃OCH₃); ethanol, the common isomer, is shown.'],
  ['C2H6', 'Ethane', []],
  ['C2H4', 'Ethylene', ['ethene']],
  ['C2H2', 'Acetylene', ['ethyne']],
  ['C3H8', 'Propane', []],
  ['C4H10', 'Butane', ['n-butane'], 'C₄H₁₀ also fits isobutane (2-methylpropane); straight-chain butane is shown.'],
  ['CH3COOH', 'Acetic acid', ['ethanoic acid', 'vinegar'], 'C₂H₄O₂ also fits methyl formate (HCOOCH₃); acetic acid, the common isomer, is shown.'],
  ['HCOOH', 'Formic acid', ['methanoic acid']],
  ['CH2O', 'Formaldehyde', ['methanal']],
  ['CO(NH2)2', 'Urea', ['carbamide'], 'CH₄N₂O also fits ammonium cyanate (NH₄OCN, an ionic salt); urea is shown.'],
  ['C6H6', 'Benzene', []],
  ['C6H12O6', 'Glucose', ['dextrose', 'β-d-glucose', 'beta-d-glucose'], 'C₆H₁₂O₆ is shared by many sugars (fructose, galactose…); β-D-glucopyranose is shown.'],
  ['C8H10N4O2', 'Caffeine', [], 'Shown as 1,3,7-trimethylxanthine; other C₈H₁₀N₄O₂ structures exist, but caffeine is by far the most common.'],
  ['NaCl', 'Sodium chloride', ['salt', 'table salt']],
]

const entries = ENTRIES.map(([formula, name, aliases = [], note]) => ({ formula, name, aliases, note, key: keyOf(formula) }))

const BY_KEY = new Map()
const BY_NAME = new Map()
entries.forEach(e => {
  if (!BY_KEY.has(e.key)) BY_KEY.set(e.key, e)
  ;[e.name, ...e.aliases].forEach(n => BY_NAME.set(n.toLowerCase(), e))
})

export const entryForKey = (key) => BY_KEY.get(key) || null
export const entryForName = (text) => BY_NAME.get(String(text || '').trim().toLowerCase()) || null

// Datalist suggestions: primary names, alphabetical
export const NAME_SUGGESTIONS = entries.map(e => ({ name: e.name, formula: e.formula })).sort((a, b) => a.name.localeCompare(b.name))

// Resolves user input (name or formula) → { formula, entry }
export const resolveInput = (input) => {
  const text = String(input || '').trim()
  const byName = entryForName(text)
  if (byName) return { formula: byName.formula, entry: byName, byName: true }
  const key = keyOf(text)
  return { formula: text, entry: key ? entryForKey(key) : null, byName: false }
}

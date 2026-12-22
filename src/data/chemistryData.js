// ============================================================
// COMPREHENSIVE CHEMISTRY DATA - Scientific Level
// ============================================================

export const chemistryCategories = [
  {
    id: 'general-chemistry',
    title: 'General Chemistry',
    icon: '⚗️',
    color: '#00d4ff',
    description: 'Atoms, molecules, compounds, stoichiometry, the mole concept, and chemical equations',
    topics: [
      {
        id: 'stoichiometry',
        title: 'Stoichiometry & Mole Concept',
        subtitle: 'Quantitative chemistry and chemical equations',
        formulas: [
          { name: 'Mole', eq: 'n = m/M = N/N_A', desc: 'Moles from mass or number of particles' },
          { name: 'Avogadro', eq: 'N_A = 6.022×10²³ mol⁻¹', desc: 'Particles per mole' },
          { name: 'Molar Concentration', eq: 'c = n/V', desc: 'Moles per liter (mol/L = M)' },
          { name: 'Mass-Mole', eq: 'n = m/M_r', desc: 'n = moles, m = mass (g), Mr = molar mass' },
          { name: 'Gas Volume (STP)', eq: 'V = n × 22.4 L', desc: '1 mol ideal gas at 0 °C and 1 atm (at IUPAC STP, 0 °C and 100 kPa, it is 22.7 L)' },
          { name: 'Limiting Reagent', eq: 'Calculate n/stoich coeff for each reactant', desc: 'Smallest ratio = limiting reagent' },
          { name: 'Yield', eq: '% yield = (actual/theoretical) × 100', desc: 'Experimental yield efficiency' },
          { name: 'Dilution', eq: 'c₁V₁ = c₂V₂', desc: 'Conservation of moles on dilution' },
        ],
        concepts: [
          { title: 'The Mole', body: 'SI unit for amount of substance. 1 mol = 6.022×10²³ particles. Molar mass (g/mol) numerically equals atomic/molecular mass (u). 12 g of ¹²C contains 1 mol of atoms (exactly, before the 2019 SI redefinition).' },
          { title: 'Balancing Equations', body: 'Conservation of mass: atoms of each element must balance. Steps: (1) Balance metals. (2) Balance nonmetals. (3) Balance H. (4) Balance O. (5) Verify. Never change subscripts - only coefficients!' },
          { title: 'Empirical vs Molecular Formula', body: 'Empirical: simplest whole-number ratio (CH₂O). Molecular: actual formula (C₆H₁₂O₆). Molecular = n × empirical. n = M_molecular/M_empirical.' },
          { title: 'Oxidation States', body: 'Rules: Elements = 0. Monatomic ions = charge. H = +1 (usually). O = -2 (usually). Sum = charge of species. Used in balancing redox reactions and naming ionic compounds.' },
        ],
        applications: [
          { title: 'Pharmaceutical Manufacturing', body: 'Stoichiometry is critical in drug synthesis to calculate the exact amount of reactants needed to produce a specific yield of active pharmaceutical ingredient (API), minimizing waste.' },
          { title: 'Space Exploration', body: 'Calculating the precise ratio of liquid oxygen to liquid hydrogen needed for rocket boosters. If the ratio is wrong, the rocket either carries dead weight or fails to achieve thrust.' }
        ],
        examples: [
          {
            title: 'Limiting Reagent Calculation',
            problem: 'If 5.0 g of H₂ reacts with 10.0 g of O₂ to form water (2H₂ + O₂ → 2H₂O), which is the limiting reagent?',
            solution: 'Step 1: Molar masses: H₂ = 2.016 g/mol, O₂ = 32.00 g/mol.\nStep 2: Moles of H₂ = 5.0 / 2.016 = 2.48 mol.\nStep 3: Moles of O₂ = 10.0 / 32.00 = 0.3125 mol.\nStep 4: Stoichiometric ratio required is 2 H₂ : 1 O₂.\nStep 5: We have 2.48 mol H₂, which would need 1.24 mol O₂. We only have 0.3125 mol O₂.\nConclusion: O₂ is the limiting reagent.'
          }
        ],
        simulation: 'mole',
        constants: [{ symbol: 'N_A', value: '6.022×10²³ mol⁻¹', name: 'Avogadro constant' }],
      },
    ],
  },
  {
    id: 'atomic-structure-chem',
    title: 'Atomic Structure',
    icon: '⚛️',
    color: '#b000ff',
    description: 'Atomic models, electron configurations, quantum numbers, and orbital shapes',
    topics: [
      {
        id: 'electron-config',
        title: 'Electron Configuration',
        subtitle: 'Quantum numbers and orbital filling',
        formulas: [
          { name: 'Quantum Numbers', eq: 'n, l, ml, ms', desc: 'n=1,2,...; l=0 to n-1; ml=-l to +l; ms=±½' },
          { name: 'Max Electrons per Shell', eq: '2n²', desc: 'Shell n can hold 2n² electrons' },
          { name: 'Orbital Capacity', eq: 's:2, p:6, d:10, f:14', desc: 'Electrons in each subshell' },
          { name: 'Aufbau Principle', eq: '1s 2s 2p 3s 3p 4s 3d 4p 5s 4d...', desc: 'Fill lowest energy orbitals first' },
          { name: 'Hund\'s Rule', eq: 'Max multiplicity in degenerate orbitals', desc: 'Electrons fill singly before pairing' },
          { name: 'Pauli Exclusion', eq: 'No two electrons share same 4 QNs', desc: 'Max 2 electrons per orbital (opposite spin)' },
        ],
        concepts: [
          { title: 'Atomic Models', body: 'Dalton (1803): solid sphere. Thomson (1904): plum pudding. Rutherford (1911): nuclear model (gold foil). Bohr (1913): quantized orbits. Schrödinger (1926): wave function/probability cloud.' },
          { title: 'Orbital Shapes', body: 's: spherical (1 per subshell). p: dumbbell along x,y,z (3 per subshell). d: complex 4-lobed shapes (5 per subshell). f: complex 7 per subshell. Shape determines bonding geometry.' },
          { title: 'Effective Nuclear Charge', body: 'Z_eff = Z - S (S = shielding constant). Inner electrons shield outer electrons from full nuclear charge. Determines atomic size, ionization energy, electronegativity.' },
          { title: 'Periodic Exceptions', body: 'Cr: [Ar]3d⁵4s¹ (not 3d⁴4s²). Cu: [Ar]3d¹⁰4s¹ (not 3d⁹4s²). Half-filled and fully-filled d subshells are extra stable - exchange energy.' },
        ],
        applications: [
          { title: 'Chemical Bonding', body: 'Valence electrons determine how atoms bond to form molecules and compounds.' },
          { title: 'Material Properties', body: 'Electron configuration explains whether a material is a conductor, semiconductor, or insulator.' }
        ],
        examples: [
          {
            title: 'Electron Configuration of Oxygen',
            problem: 'Write the electron configuration for Oxygen (Z=8).',
            solution: 'Step 1: Oxygen has 8 electrons.\nStep 2: Fill shells according to Aufbau principle.\nStep 3: 1s², 2s², 2p⁴.'
          }
        ],
        simulation: 'electron-config',
        constants: [{ symbol: 'k', value: 'Varies', name: 'System Constant' }],
      },
    ],
  },
  {
    id: 'periodic-chem',
    title: 'Periodic Table & Trends',
    icon: '🧬',
    color: '#ffd93d',
    description: 'All 118 elements, periodic trends, groups, blocks, and properties',
    topics: [
      {
        id: 'periodic-trends',
        title: 'Periodic Trends',
        subtitle: 'Atomic radius, ionization energy, electronegativity',
        formulas: [
          { name: 'Atomic Radius Trend', eq: '↓ group: increases (more shells). → period: decreases (Z_eff↑)', desc: '' },
          { name: 'Ionization Energy', eq: 'IE: ↓ group: decreases. → period: increases', desc: 'Energy to remove electron from gaseous atom' },
          { name: 'Electron Affinity', eq: 'EA: ↓ group: generally decreases', desc: 'Energy released when atom gains electron' },
          { name: 'Electronegativity', eq: 'χ: F=3.98 (highest), Cs=0.79 / Fr≈0.7 (lowest)', desc: 'Pauling scale: ability to attract electrons in bond' },
          { name: 'Ionic Radius', eq: 'Cations: smaller than atom. Anions: larger', desc: 'Removing e⁻ contracts; adding e⁻ expands' },
        ],
        concepts: [
          { title: 'Block Organization', body: 's-block (groups 1-2): 1s-7s. p-block (groups 13-18): 2p-7p. d-block (transition metals, groups 3-12): 3d-6d. f-block (lanthanides/actinides): 4f-5f.' },
          { title: 'Metallic Character', body: 'Increases down groups, decreases across periods. Metals: lose electrons easily, conduct heat/electricity, malleable. Metalloids (Si, Ge, As): intermediate properties. Used in semiconductors.' },
          { title: 'Group Properties', body: 'Group 1 (Alkali): highly reactive, 1 valence e⁻. Group 2 (Alkaline earth): 2 valence e⁻. Group 17 (Halogens): highest EA. Group 18 (Noble gases): full shells, very stable, low reactivity.' },
          { title: 'Transition Metals', body: 'Groups 3-12. Partially filled d orbitals → multiple oxidation states, colored compounds, magnetic properties, catalytic activity. Fe: +2,+3. Mn: +2 to +7. Cu: +1,+2.' },
        ],
        applications: [
          { title: 'Predicting Reactions', body: 'Electronegativity trends help predict the polarity of bonds and the outcome of chemical reactions.' },
          { title: 'Material Selection', body: 'Knowing atomic radii and ionization energies is crucial when doping semiconductors or designing alloys.' }
        ],
        examples: [
          {
            title: 'Ionization Energy Comparison',
            problem: 'Which has a higher first ionization energy: Sodium (Na) or Chlorine (Cl)?',
            solution: 'Step 1: Locate elements. Both are in period 3.\nStep 2: Trend: Ionization energy increases across a period.\nStep 3: Cl is further right than Na, so Cl has a higher ionization energy.'
          }
        ],
        simulation: 'periodic',
        constants: [{ symbol: 'k', value: 'Varies', name: 'System Constant' }],
      },
    ],
  },
  {
    id: 'bonding-chem',
    title: 'Chemical Bonding',
    icon: '🔗',
    color: '#00ff88',
    description: 'Ionic, covalent, metallic, hydrogen bonds - VSEPR, hybridization, and MO theory',
    topics: [
      {
        id: 'bond-types',
        title: 'Bond Types & Theory',
        subtitle: 'Ionic, covalent, metallic, and intermolecular',
        formulas: [
          { name: 'Ionic Bond', eq: 'ΔEN > 1.7 → ionic (usually)', desc: 'Electronegativity difference > 1.7' },
          { name: 'Bond Energy', eq: 'ΔH_rxn = ΣBE(broken) - ΣBE(formed)', desc: 'Enthalpy from bond energies' },
          { name: 'Bond Order', eq: 'BO = (bonding - antibonding)/2', desc: 'From MO theory (fractional possible)' },
          { name: 'Formal Charge', eq: 'FC = V - N - B/2', desc: 'V=valence e⁻, N=nonbonding, B=bonding' },
          { name: 'VSEPR', eq: 'Minimize e⁻ pair repulsion', desc: 'Predict molecular geometry' },
          { name: 'Dipole Moment', eq: 'μ = q·d (in Debye, D)', desc: 'Measure of polarity (H₂O: 1.85 D)' },
        ],
        concepts: [
          { title: 'VSEPR Geometries', body: '2 e⁻ pairs: linear (180°). 3: trigonal planar (120°). 4: tetrahedral (109.5°). 5: trigonal bipyramidal. 6: octahedral. Lone pairs reduce angles (H₂O: ~104.5°, NH₃: ~107°).' },
          { title: 'Hybridization', body: 'sp: linear, 180° (C₂H₂). sp²: trigonal, 120° (BF₃, C₂H₄). sp³: tetrahedral, 109.5° (CH₄, H₂O). sp³d: trigonal bipyramidal. sp³d²: octahedral. Unhybridized p orbitals form π bonds.' },
          { title: 'MO Theory', body: 'Atomic orbitals combine to form σ (bonding), σ* (antibonding), π, π* MOs. Filling MOs: bond order = (bonding-antibonding)/2. O₂: 2 unpaired electrons → paramagnetic (VB theory fails here).' },
          { title: 'Intermolecular Forces', body: 'London dispersion: all molecules (temporary dipoles). Dipole-dipole: polar molecules. Hydrogen bonding: N-H, O-H, F-H with lone pairs (strongest IMF). Ion-dipole: ions in polar solvents.' },
        ],
        applications: [
          { title: 'Drug Design & Receptors', body: 'The 3D geometry of a molecule (VSEPR) and its polarity determine whether it will successfully bind to a target protein receptor in the body. (Lock and key model).' },
          { title: 'Water\'s Anomalous Properties', body: 'Due to extensive hydrogen bonding, water has high surface tension, high specific heat, and expands upon freezing (ice floats), which is essential for aquatic life to survive winters.' }
        ],
        examples: [
          {
            title: 'Predicting Molecular Geometry',
            problem: 'Predict the electron geometry, molecular geometry, and bond angle of Ammonia (NH₃).',
            solution: 'Step 1: Draw Lewis Structure. N has 5 valence e⁻, 3 H give 3 e⁻ = 8 e⁻ total (4 pairs).\nStep 2: N is central atom bonded to 3 H atoms, leaving 1 lone pair.\nStep 3: 4 electron pairs means Tetrahedral electron geometry.\nStep 4: 3 bonding pairs + 1 lone pair = Trigonal Pyramidal molecular geometry.\nStep 5: Due to lone pair repulsion, bond angle is compressed from 109.5° to ~107°.'
          }
        ],
        simulation: 'bonding',
        constants: [{ symbol: 'k', value: 'Varies', name: 'System Constant' }],
      },
    ],
  },
  {
    id: 'thermo-chem',
    title: 'Thermochemistry',
    icon: '🌡️',
    color: '#ff6b6b',
    description: 'Enthalpy, entropy, Gibbs free energy, calorimetry, Hess\'s Law, and spontaneity',
    topics: [
      {
        id: 'enthalpy-entropy',
        title: 'Enthalpy, Entropy & Gibbs Energy',
        subtitle: 'Thermodynamic state functions and spontaneity',
        formulas: [
          { name: 'Enthalpy', eq: 'ΔH = ΣΔHf°(products) - ΣΔHf°(reactants)', desc: "Hess's Law using formation enthalpies" },
          { name: 'Hess\'s Law', eq: 'ΔH_overall = ΣΔHᵢ (path-independent)', desc: 'Enthalpy is a state function' },
          { name: 'Entropy Change', eq: 'ΔS = ΔH/T (at equilibrium)', desc: 'Clausius definition at constant T' },
          { name: 'Gibbs Free Energy', eq: 'ΔG = ΔH - TΔS', desc: 'Spontaneity criterion at constant T,P' },
          { name: 'Spontaneity', eq: 'ΔG < 0: spontaneous, ΔG > 0: non-spontaneous', desc: 'Direction of chemical processes' },
          { name: 'Standard Cell Potential', eq: 'ΔG° = -nFE°', desc: 'Relates to electrochemical potential' },
          { name: 'Equilibrium Constant', eq: 'ΔG° = -RT ln(K)', desc: 'Gibbs energy and equilibrium constant' },
          { name: 'Calorimetry', eq: 'q = mcΔT, ΔH = -q_calorimeter/n', desc: 'Heat measurement in calorimeter' },
        ],
        concepts: [
          { title: 'Spontaneity Rules', body: 'ΔH<0 and ΔS>0: always spontaneous. ΔH>0 and ΔS<0: never spontaneous. ΔH<0 and ΔS<0: spontaneous at low T. ΔH>0 and ΔS>0: spontaneous at high T. T_crossover = ΔH/ΔS.' },
          { title: 'Standard Formation Enthalpies', body: 'ΔHf° of elements in standard state = 0. Stable allotropes: C(graphite)=0 (not diamond). Use Hess\'s Law: ΔH_rxn = ΣΔHf°(products) - ΣΔHf°(reactants). NIST tables.' },
          { title: 'Bond Enthalpy Method', body: 'ΔH_rxn = ΣBE(reactant bonds broken) - ΣBE(product bonds formed). Approximate method - uses average bond enthalpies. More accurate: Hess\'s Law with tabulated ΔHf°.' },
        ],
        applications: [
          { title: 'Heat Packs', body: 'Exothermic reactions (like rusting iron) release enthalpy to provide warmth.' },
          { title: 'Industrial Synthesis', body: 'Understanding Gibbs free energy is essential for optimizing conditions (temperature, pressure) in processes like the Haber-Bosch synthesis of ammonia.' }
        ],
        examples: [
          {
            title: 'Gibbs Free Energy Calculation',
            problem: 'A reaction has ΔH = -50 kJ/mol and ΔS = -100 J/(mol·K) at 300 K. Is it spontaneous?',
            solution: 'Step 1: ΔG = ΔH - TΔS.\nStep 2: Convert ΔH to J: -50,000 J/mol.\nStep 3: ΔG = -50,000 - (300 × -100) = -50,000 + 30,000 = -20,000 J/mol.\nStep 4: ΔG < 0, so the reaction is spontaneous.'
          }
        ],
        simulation: 'thermochem',
        constants: [{ symbol: 'F', value: '96485 C/mol', name: 'Faraday constant' }],
      },
    ],
  },
  {
    id: 'kinetics-chem',
    title: 'Chemical Kinetics',
    icon: '⏱️',
    color: '#00d4ff',
    description: 'Reaction rates, rate laws, activation energy, Arrhenius equation, and catalysis',
    topics: [
      {
        id: 'rate-laws',
        title: 'Rate Laws & Mechanisms',
        subtitle: 'Rate equations, order, and activation energy',
        formulas: [
          { name: 'Rate Law', eq: 'rate = k[A]^m[B]^n', desc: 'Determined experimentally, not from equation' },
          { name: '1st Order', eq: '[A] = [A]₀e^(-kt), t½ = ln2/k', desc: 'Exponential decay (radioactive, many reactions)' },
          { name: '2nd Order', eq: '1/[A] = 1/[A]₀ + kt, t½ = 1/(k[A]₀)', desc: 'Inverse concentration' },
          { name: 'Zero Order', eq: '[A] = [A]₀ - kt, t½ = [A]₀/2k', desc: 'Rate independent of concentration' },
          { name: 'Arrhenius', eq: 'k = Ae^(-Ea/RT)', desc: 'Rate constant vs temperature' },
          { name: 'Ea from k values', eq: 'ln(k₂/k₁) = -Ea/R(1/T₂ - 1/T₁)', desc: 'Activation energy from two temperatures' },
          { name: 'Rate-Determining Step', eq: 'rate = k[reactants of slow step]', desc: 'Slowest step determines overall rate' },
        ],
        concepts: [
          { title: 'Collision Theory', body: 'Reaction requires: (1) Collision. (2) Sufficient energy (Ea). (3) Correct orientation. Rate = Z·f·p where Z=collision frequency, f=fraction with Ea, p=steric factor (geometry).' },
          { title: 'Transition State Theory', body: 'Reaction passes through transition state (activated complex) at energy maximum. ΔG‡ = activation energy. Eyring equation: k = (k_BT/h)·exp(-ΔG‡/RT). Explains temperature dependence.' },
          { title: 'Catalysis', body: 'Catalyst provides alternative pathway with lower Ea. Homogeneous: same phase. Heterogeneous: different phase (e.g. Pt surface). Enzymes: biological catalysts. Does NOT appear in overall equation. Does NOT change ΔG.' },
          { title: 'Enzyme Kinetics', body: 'Michaelis-Menten: v = V_max[S]/(K_m+[S]). K_m = substrate conc for half V_max. V_max = k_cat[E]_total. Inhibition: competitive (raises K_m), noncompetitive (lowers V_max).' },
        ],
        applications: [
          { title: 'Drug Metabolism', body: 'Pharmacokinetics uses rate laws to determine how long a drug stays active in the body (usually first-order kinetics).' },
          { title: 'Catalytic Converters', body: 'Use catalysts to lower the activation energy of toxic exhaust gases breaking down into safer compounds.' }
        ],
        examples: [
          {
            title: 'First-Order Half-Life',
            problem: 'A reactant decays with a first-order rate constant k = 0.05 s⁻¹. Find its half-life.',
            solution: 'Step 1: For first-order, t_1/2 = ln(2)/k.\nStep 2: t_1/2 = 0.693 / 0.05.\nStep 3: t_1/2 = 13.86 seconds.'
          }
        ],
        simulation: 'kinetics',
        constants: [{ symbol: 'k', value: 'Varies', name: 'System Constant' }],
      },
    ],
  },
  {
    id: 'equilibrium-chem',
    title: 'Chemical Equilibrium',
    icon: '⚖️',
    color: '#ffd93d',
    description: 'Equilibrium constants, Le Chatelier\'s principle, and solubility equilibria',
    topics: [
      {
        id: 'equilibrium-constants',
        title: 'Equilibrium & Le Chatelier',
        subtitle: 'Kc, Kp, Kw, Ksp, and reaction quotient',
        formulas: [
          { name: 'Kc', eq: 'Kc = [products]^coeff / [reactants]^coeff', desc: 'Equilibrium constant in concentration terms' },
          { name: 'Kp', eq: 'Kp = Kc(RT)^Δn', desc: 'Equilibrium constant in pressure terms' },
          { name: 'Reaction Quotient', eq: 'Q < K: forward. Q > K: reverse', desc: 'Compare Q to K for direction' },
          { name: 'Kw', eq: 'Kw = [H⁺][OH⁻] = 10⁻¹⁴ (at 25°C)', desc: 'Water equilibrium constant' },
          { name: 'Ksp', eq: 'For MX: Ksp = [M⁺][X⁻]', desc: 'Solubility product constant' },
          { name: 'Ka·Kb', eq: 'Ka × Kb = Kw = 10⁻¹⁴', desc: 'Conjugate acid-base pair relationship' },
          { name: "Van't Hoff", eq: 'ln(K₂/K₁) = -ΔH°/R(1/T₂ - 1/T₁)', desc: 'Effect of temperature on K' },
        ],
        concepts: [
          { title: "Le Chatelier's Principle", body: 'System at equilibrium disturbed → shifts to counteract disturbance. Concentration increase: shift away from added species. Pressure increase: shift to fewer moles of gas. Temperature increase: shift endothermic.' },
          { title: 'ICE Tables', body: 'Initial-Change-Equilibrium table for solving equilibrium problems. I: initial concentrations. C: changes (stoichiometric ratios, unknown x). E: equilibrium expressions. Substitute into K expression.' },
          { title: 'Solubility & Common Ion', body: 'Common ion effect: adding an ion already in equilibrium decreases solubility (Q > Ksp → precipitation). pH effect: CaCO₃ more soluble in acid (removes CO₃²⁻). Complex ion formation increases solubility.' },
          { title: 'Buffer Systems', body: 'Henderson-Hasselbalch: pH = pKa + log([A⁻]/[HA]). Buffer works best when pH ≈ pKa. Physiological buffer: HCO₃⁻/H₂CO₃ (blood pH 7.4). Phosphate buffer in intracellular fluid.' },
        ],
        applications: [
          { title: 'Acid-Base Buffers', body: 'Blood pH is maintained by a carbonic acid-bicarbonate buffer system relying on chemical equilibrium.' },
          { title: 'Chemical Manufacturing', body: 'Le Chatelier\'s principle is used to maximize product yield by constantly removing product or altering pressure.' }
        ],
        examples: [
          {
            title: 'Equilibrium Expression',
            problem: 'Write the Kc expression for N₂(g) + 3H₂(g) ⇌ 2NH₃(g).',
            solution: 'Step 1: Kc = [Products]^coefficients / [Reactants]^coefficients.\nStep 2: Kc = [NH₃]² / ([N₂][H₂]³).' 
          }
        ],
        simulation: 'equilibrium',
        constants: [{ symbol: 'Kw', value: '1.0×10⁻¹⁴', name: 'Water equilibrium constant (25°C)' }],
      },
    ],
  },
  {
    id: 'electrochemistry-chem',
    title: 'Electrochemistry',
    icon: '🔋',
    color: '#00ff88',
    description: 'Electrode potentials, Nernst equation, galvanic cells, electrolysis, and batteries',
    topics: [
      {
        id: 'electrode-potential',
        title: 'Electrode Potential & Cells',
        subtitle: 'SHE, cell potential, Nernst equation',
        formulas: [
          { name: 'Cell Potential', eq: 'E°_cell = E°_cathode - E°_anode', desc: 'Standard cell potential (SRP values)' },
          { name: 'Nernst Equation', eq: 'E = E° - (RT/nF)ln(Q)', desc: 'Cell potential at non-standard conditions' },
          { name: 'Nernst (25°C)', eq: 'E = E° - (0.0592/n)log(Q)', desc: 'Simplified Nernst at 25°C' },
          { name: 'Gibbs-Cell', eq: 'ΔG° = -nFE°', desc: 'Free energy from cell potential' },
          { name: 'Faraday Electrolysis', eq: 'm = (M·I·t)/(n·F)', desc: 'Mass deposited by electrolysis' },
          { name: 'Equilibrium from E°', eq: 'log K = nE°/0.0592', desc: 'Equilibrium constant from standard potential' },
        ],
        concepts: [
          { title: 'Standard Hydrogen Electrode', body: 'Reference: H⁺(1M) + e⁻ → ½H₂(g), E° = 0.000 V exactly by definition. All SRPs measured relative to SHE. Positive E°: species is reduced more readily than H⁺ (stronger oxidizing agent).' },
          { title: 'Galvanic vs Electrolytic', body: 'Galvanic: spontaneous reaction generates electricity (ΔG<0, E>0). Battery, fuel cell. Electrolytic: electrical energy drives non-spontaneous reaction (ΔG>0, E<0). Electroplating, electrolysis of water.' },
          { title: 'Lithium-Ion Battery', body: 'Cathode: LiCoO₂. Anode: graphite (LiC₆). Electrolyte: LiPF₆ in organic solvent. Li⁺ shuttles between electrodes. E ≈ 3.7V. Energy density: ~200 Wh/kg. Reversible intercalation reaction.' },
          { title: 'Fuel Cells', body: 'H₂ + ½O₂ → H₂O, E° = 1.23V. H₂ oxidized at anode: H₂ → 2H⁺ + 2e⁻. O₂ reduced at cathode: ½O₂ + 2H⁺ + 2e⁻ → H₂O. Efficiency up to 60% (vs ~35% for combustion engine).' },
        ],
        applications: [
          { title: 'Batteries', body: 'Lithium-ion batteries use electrochemical cells to store and release electrical energy through redox reactions.' },
          { title: 'Electroplating', body: 'Using electrolytic cells to coat objects with a thin layer of metal like gold or chrome.' }
        ],
        examples: [
          {
            title: 'Standard Cell Potential',
            problem: 'A cell has a cathode with E° = 0.34 V and an anode with E° = -0.76 V. Find the standard cell potential.',
            solution: 'Step 1: E°_cell = E°_cathode - E°_anode.\nStep 2: E°_cell = 0.34 - (-0.76).\nStep 3: E°_cell = 1.10 V.'
          }
        ],
        simulation: 'electrochemistry',
        constants: [{ symbol: 'F', value: '96485 C/mol', name: 'Faraday constant' }],
      },
    ],
  },
  {
    id: 'organic-chem',
    title: 'Organic Chemistry',
    icon: '🔬',
    color: '#ff8c42',
    description: 'Functional groups, reaction mechanisms, stereochemistry, and named reactions',
    topics: [
      {
        id: 'functional-groups',
        title: 'Functional Groups & Reactions',
        subtitle: 'Hydrocarbons, mechanisms, and organic synthesis',
        formulas: [
          { name: 'Degree of Unsaturation', eq: 'DoU = (2C+2+N-H-X)/2', desc: 'Number of rings + π bonds' },
          { name: 'SN2 Rate', eq: 'rate = k[substrate][nucleophile]', desc: 'Bimolecular nucleophilic substitution' },
          { name: 'SN1 Rate', eq: 'rate = k[substrate]', desc: 'Unimolecular (carbocation intermediate)' },
          { name: 'E2', eq: 'Anti-periplanar elimination, rate = k[base][substrate]', desc: 'Bimolecular elimination' },
          { name: "Markovnikov's Rule", eq: 'H adds to C with more H (less substituted)', desc: 'Regioselectivity in addition to alkenes' },
        ],
        concepts: [
          { title: 'Major Functional Groups', body: 'Alkane (C-C), Alkene (C=C), Alkyne (C≡C), Alcohol (-OH), Aldehyde (-CHO), Ketone (C=O), Carboxylic acid (-COOH), Ester (-COO-), Amine (-NH₂), Amide (-CONH₂), Ether (-O-), Halide (-X).' },
          { title: 'SN1 vs SN2', body: 'SN2: backside attack, inversion (Walden inversion), methyl/1° substrates favored, 2° only with good nucleophile. SN1: 3° substrate, carbocation intermediate, racemization possible, polar protic solvent favored.' },
          { title: 'Aromatic Chemistry', body: 'Benzene: delocalized π electrons (6e⁻ Hückel: 4n+2 rule). EAS (electrophilic aromatic substitution): nitration, halogenation, sulfonation, Friedel-Crafts. Directing groups: o/p-directors (+M or +I groups).' },
          { title: 'Stereochemistry', body: 'Chirality: non-superimposable mirror images (enantiomers). R/S configuration (CIP rules). Diastereomers: stereocenters, not mirror images. Optical activity: plane-polarized light rotation. Racemic mixture: equal R+S.' },
          { title: 'Named Reactions', body: 'Diels-Alder (diene+dienophile→cyclohexene). Grignard (RMgX+carbonyl). Wittig (ylide+carbonyl→alkene). Aldol (enolate+carbonyl). Robinson annulation. Sharpless epoxidation. Suzuki coupling (Pd-catalyzed).' },
        ],
        applications: [
          { title: 'Pharmaceuticals', body: 'Most drugs are organic molecules; functional groups determine how they bind to receptors in the body.' },
          { title: 'Polymers', body: 'Plastics like PET and PVC are built by polymerizing small organic molecules with specific functional groups.' }
        ],
        examples: [
          {
            title: 'Identifying Functional Groups',
            problem: 'Identify the functional group in CH₃COOH.',
            solution: 'Step 1: The formula contains a -COOH group.\nStep 2: This is a carboxylic acid group.\nStep 3: The molecule is acetic acid.'
          }
        ],
        simulation: 'organic',
        constants: [{ symbol: 'k', value: 'Varies', name: 'System Constant' }],
      },
    ],
  },
  {
    id: 'biochemistry-chem',
    title: 'Biochemistry',
    icon: '🧬',
    color: '#00d4ff',
    description: 'Proteins, enzymes, DNA, carbohydrates, lipids, ATP, and metabolic pathways',
    topics: [
      {
        id: 'biomolecules',
        title: 'Biomolecules & Metabolism',
        subtitle: 'Proteins, nucleic acids, carbohydrates, and energy',
        formulas: [
          { name: 'ATP Hydrolysis', eq: 'ATP + H₂O → ADP + Pᵢ, ΔG° = -30.5 kJ/mol', desc: 'Universal energy currency' },
          { name: 'Glycolysis Net', eq: 'Glucose → 2 Pyruvate + 2ATP + 2NADH', desc: 'Anaerobic glucose breakdown' },
          { name: 'Krebs Cycle', eq: 'Acetyl-CoA + 3NAD⁺ + FAD + GDP → 3NADH + FADH₂ + GTP + 2CO₂', desc: 'Per turn of citric acid cycle' },
          { name: 'OXPHOS', eq: 'NADH → ~2.5 ATP, FADH₂ → ~1.5 ATP', desc: 'Chemiosmosis in mitochondria' },
          { name: 'Isoelectric Point', eq: 'pI = (pKa₁ + pKa₂)/2', desc: 'pH where amino acid has zero net charge' },
          { name: 'Henderson-Hasselbalch', eq: 'pH = pKa + log([A⁻]/[HA])', desc: 'Buffer equation for amino acids' },
        ],
        concepts: [
          { title: 'Amino Acids & Proteins', body: '20 standard amino acids. Peptide bond: -CO-NH- (amide). Primary → Secondary (α-helix, β-sheet, H-bonds) → Tertiary (3D folding, disulfide bridges) → Quaternary (subunit assembly). Denaturation unfolds structure.' },
          { title: 'DNA & RNA', body: 'DNA: deoxyribose, A-T (2H-bonds), G-C (3H-bonds), double helix, antiparallel. RNA: ribose, A-U. Transcription: DNA→mRNA. Translation: mRNA→protein (ribosome, tRNA, codons). Replication: semiconservative.' },
          { title: 'Cellular Respiration', body: 'Glycolysis (cytoplasm): 2ATP net per glucose. Pyruvate → Acetyl-CoA (mitochondria). Krebs cycle: 6NADH + 2FADH₂ + 2GTP per glucose (+2NADH from pyruvate oxidation). OXPHOS: ~28-34 ATP via electron transport chain + ATP synthase (chemiosmosis).' },
          { title: 'Enzymes', body: 'Biological catalysts, protein-based (except ribozymes). Active site: specific binding to substrate (lock and key / induced fit). Cofactors (metal ions), coenzymes (NAD⁺, FAD, CoA). Allosteric regulation - feedback inhibition.' },
        ],
        applications: [
          { title: 'Enzyme Action', body: 'Proteins act as biological catalysts, accelerating necessary reactions in living cells.' },
          { title: 'Genetic Engineering', body: 'Manipulating DNA (a nucleic acid) allows for the production of modified organisms and targeted gene therapies.' }
        ],
        examples: [
          {
            title: 'Base Pairing',
            problem: 'If a DNA strand has the sequence A-T-G-C, what is the complementary strand?',
            solution: 'Step 1: A pairs with T, and G pairs with C.\nStep 2: The sequence is T-A-C-G.'
          }
        ],
        simulation: 'biochem',
        constants: [{ symbol: 'k', value: 'Varies', name: 'System Constant' }],
      },
    ],
  },
  {
    id: 'analytical-chem',
    title: 'Analytical Chemistry',
    icon: '📊',
    color: '#00ff88',
    description: 'Spectroscopy, chromatography, mass spectrometry, titration, and quantitative analysis',
    topics: [
      {
        id: 'spectroscopy',
        title: 'Spectroscopic Methods',
        subtitle: 'UV-Vis, IR, NMR, mass spectrometry, and chromatography',
        formulas: [
          { name: 'Beer-Lambert Law', eq: 'A = εcl = log(I₀/I)', desc: 'Absorbance proportional to concentration' },
          { name: 'Energy of Photon', eq: 'E = hc/λ', desc: 'Photon energy for spectral absorption' },
          { name: 'NMR Chemical Shift', eq: 'δ = (ν_sample - ν_ref)/ν_spectrometer × 10⁶ ppm', desc: 'Shielding effect on chemical shift' },
          { name: 'Mass-to-Charge', eq: 'm/z = mass/charge', desc: 'Mass spectrometry - fragmentations' },
          { name: 'van Deemter', eq: 'H = A + B/u + Cu', desc: 'Plate height in chromatography' },
          { name: 'Retention Factor', eq: 'k = (t_R - t_M)/t_M', desc: 'Chromatographic retention' },
        ],
        concepts: [
          { title: 'UV-Visible Spectroscopy', body: 'Electronic transitions: σ→σ* (VUV), n→σ* (UV), n→π* (near UV), π→π* (UV-visible). Chromophores: C=O (n→π*, ~280nm), benzene (π→π*, ~254nm). Used for concentration, structure, kinetics.' },
          { title: 'IR Spectroscopy', body: 'Molecular vibrations: stretching and bending. Functional group region: 4000-1500 cm⁻¹ (O-H 3200-3600, C=O ~1700, N-H ~3300). Fingerprint region: 500-1500 cm⁻¹. Used for bond identification.' },
          { title: 'NMR Spectroscopy', body: '¹H NMR: proton environments. Chemical shift: shielding by electron density. Multiplicity: n+1 rule (n adjacent H atoms → n+1 peaks). Coupling constant J (Hz). Integration ∝ number of protons. ¹³C NMR, 2D NMR (COSY, NOESY).' },
          { title: 'Mass Spectrometry', body: 'Ionization (EI, ESI, MALDI) → mass selection → detection. Molecular ion peak M⁺ gives molecular mass. Fragmentation pattern: fingerprint for structure. High-resolution MS: exact formula. Used in metabolomics, proteomics, drug analysis.' },
        ],
        applications: [
          { title: 'Forensics', body: 'Mass spectrometry and IR spectroscopy are used to identify unknown substances at crime scenes.' },
          { title: 'Astronomy', body: 'Analyzing the emission spectra of stars helps determine their chemical composition and distance (redshift).' }
        ],
        examples: [
          {
            title: 'Beer-Lambert Law',
            problem: 'If absorbance A=1.0, path length l=1cm, and concentration c=0.1M, find the molar absorptivity ε.',
            solution: 'Step 1: A = εlc.\nStep 2: 1.0 = ε(1)(0.1).\nStep 3: ε = 10 L/(mol·cm).'
          }
        ],
        simulation: 'spectroscopy',
        constants: [{ symbol: 'N_A', value: '6.022×10²³ mol⁻¹', name: 'Avogadro constant' }],
      },
    ],
  },
  {
    id: 'materials-chem',
    title: 'Materials Chemistry',
    icon: '🏗️',
    color: '#b000ff',
    description: 'Polymers, nanomaterials, ceramics, semiconductors, and smart materials',
    topics: [
      {
        id: 'materials',
        title: 'Materials & Nanotechnology',
        subtitle: 'Polymers, nanomaterials, crystals, and band theory',
        formulas: [
          { name: 'Band Gap', eq: 'E_g = hc/λ_threshold', desc: 'Photon energy to excite across band gap' },
          { name: 'Degree of Polymerization', eq: 'DP = M_n / M₀', desc: 'Average chain length (M₀ = monomer mass)' },
          { name: 'Bragg\'s Law', eq: 'nλ = 2d sin(θ)', desc: 'X-ray diffraction from crystal planes' },
          { name: 'Hall-Petch', eq: 'σ_y = σ₀ + k/√d', desc: 'Yield strength vs grain size d' },
          { name: 'de Broglie (nano)', eq: 'Confinement E ∝ 1/L²', desc: 'Quantum confinement in nanoparticles' },
        ],
        concepts: [
          { title: 'Band Theory', body: 'Metals: overlapping bands, free e⁻. Insulators: large Eg > 5eV. Semiconductors: Eg = 0.5-3eV (Si: 1.1eV, GaAs: 1.4eV). Doping: n-type (donor, extra e⁻), p-type (acceptor, holes). Used in transistors, LEDs, solar cells.' },
          { title: 'Nanomaterials', body: 'Quantum dots: size-tunable emission (CdSe: 2-8nm). Carbon nanotubes: metallic or semiconductor (depends on chirality). Graphene: 2D, highest conductivity/strength. Surface-to-volume ratio ∝ 1/r - dramatically enhanced reactivity.' },
          { title: 'Polymers', body: 'Addition polymerization: vinyl monomers (PE, PP, PVC, PTFE). Condensation: elimination of small molecule (nylon, polyester, polycarbonate, DNA!). Tacticity: isotactic/syndiotactic/atactic - affects crystallinity.' },
          { title: 'Crystal Structures', body: 'Simple cubic (52% packing). FCC/CCP (74%, Cu, Al, Au). BCC (68%, Fe, W). HCP (74%, Mg, Ti). Unit cells contain fraction of atoms at corners, edges, faces. X-ray diffraction (Bragg) reveals structure.' },
        ],
        applications: [
          { title: 'Semiconductors', body: 'Silicon doped with other elements creates n-type and p-type materials, the basis of all modern electronics.' },
          { title: 'Alloys', body: 'Mixing metals (like iron and carbon to make steel) dramatically improves strength and resistance to corrosion.' }
        ],
        examples: [
          {
            title: 'Bragg\'s Law',
            problem: 'X-rays of λ=0.154 nm hit a crystal at θ=20° (n=1). Find the interplanar distance d.',
            solution: 'Step 1: nλ = 2d sin(θ).\nStep 2: 1 × 0.154 = 2d sin(20°).\nStep 3: 0.154 = 2d(0.342) \u27f9 d ≈ 0.225 nm.'
          }
        ],
        simulation: 'materials',
        constants: [{ symbol: 'k', value: 'Varies', name: 'System Constant' }],
      },
    ],
  },
  {
    id: 'nuclear-chem',
    title: 'Nuclear Chemistry',
    icon: '☢️',
    color: '#ff6b6b',
    description: 'Radioactive decay, half-life, nuclear reactions, radiochemistry, and nuclear medicine',
    topics: [
      {
        id: 'radioactivity',
        title: 'Radioactivity & Nuclear Reactions',
        subtitle: 'Decay modes, half-life, fission, fusion, and dating',
        formulas: [
          { name: 'Decay Law', eq: 'N(t) = N₀e^(-λt), A = λN', desc: 'Radioactive decay (λ = decay constant)' },
          { name: 'Half-Life', eq: 't½ = ln2/λ = 0.693/λ', desc: 'Time for half of sample to decay' },
          { name: 'Radiocarbon Dating', eq: 't = (t½/ln2)·ln(A₀/A)', desc: 'Age from ¹⁴C activity ratio' },
          { name: 'Nuclear Binding Energy', eq: 'BE = Δm·c² (Δm = mass defect)', desc: 'Energy from mass-energy equivalence' },
          { name: 'Q-value', eq: 'Q = (m_reactants - m_products)c²', desc: 'Energy released in nuclear reaction' },
          { name: 'Dose', eq: 'Absorbed dose (Gy) = J/kg; Effective (Sv) = Gy × Q', desc: 'Radiation dose units' },
        ],
        concepts: [
          { title: 'Types of Radiation', body: 'α (⁴₂He): +2 charge, low penetration (paper), high ionization. β⁻ (electron): medium penetration (Al foil). β⁺ (positron): annihilates → 2 γ photons. γ (photon): high penetration (lead/concrete), low ionization. Neutron: very penetrating, uncharged.' },
          { title: 'Carbon-14 Dating', body: '¹⁴C produced by cosmic rays: ¹⁴N + n → ¹⁴C + p. t½ = 5,730 years. Organic materials incorporate ¹⁴C while alive. After death: ratio ¹⁴C/¹²C decreases. Range: ~50,000 years. Calibrated with dendrochronology.' },
          { title: 'Nuclear Medicine', body: 'PET scan: ¹⁸F-FDG (t½=110 min). SPECT: ⁹⁹ᵐTc (t½=6h, γ emitter). Cancer treatment: I-131 (thyroid), Sm-153 (bone). Brachytherapy: seeds implanted in tumor. Proton therapy: Bragg peak for precision.' },
          { title: 'Nuclear Power', body: 'Fission: ²³⁵U + n → fission products + 2-3n + ~200 MeV. Critical mass: self-sustaining chain reaction (k=1). Moderator (H₂O, D₂O) slows neutrons. Control rods (B, Cd) absorb neutrons. Cooling: water loop to steam turbine.' },
        ],
        applications: [
          { title: 'Radiometric Dating', body: 'Carbon-14 dating helps archeologists determine the age of ancient organic materials.' },
          { title: 'Nuclear Medicine', body: 'Radioisotopes like Technetium-99m are used as tracers in medical imaging.' }
        ],
        examples: [
          {
            title: 'Alpha Decay Equation',
            problem: 'Uranium-238 undergoes alpha decay. Write the reaction.',
            solution: 'Step 1: Alpha particle is ⁴₂He.\nStep 2: ²³⁸₉₂U → ⁴₂He + ᴬZ X.\nStep 3: A = 238-4 = 234. Z = 92-2 = 90. Element 90 is Thorium (Th).\nStep 4: ²³⁸₉₂U → ⁴₂He + ²³⁴₉₀Th.'
          }
        ],
        simulation: 'nuclear-chem',
        constants: [{ symbol: 't½(¹⁴C)', value: '5730 years', name: 'Carbon-14 half-life' }, { symbol: 'u', value: '931.5 MeV/c²', name: 'Atomic mass unit energy' }],
      },
    ],
  },
]

export const chemistryConstants = [
  { symbol: 'N_A', value: '6.022×10²³ mol⁻¹', name: 'Avogadro constant' },
  { symbol: 'R', value: '8.314 J/mol·K', name: 'Universal gas constant' },
  { symbol: 'k_B', value: '1.381×10⁻²³ J/K', name: 'Boltzmann constant' },
  { symbol: 'F', value: '96485 C/mol', name: 'Faraday constant' },
  { symbol: 'h', value: '6.626×10⁻³⁴ J·s', name: 'Planck constant' },
  { symbol: 'c', value: '2.998×10⁸ m/s', name: 'Speed of light' },
  { symbol: 'Kw', value: '1.0×10⁻¹⁴', name: 'Water autoionization constant (25°C)' },
  { symbol: 'e', value: '1.602×10⁻¹⁹ C', name: 'Elementary charge' },
  { symbol: 'STP', value: '0 °C, 100 kPa', name: 'Standard temperature and pressure (IUPAC; older texts use 1 atm = 101.325 kPa)' },
  { symbol: 'SATP', value: '25°C, 100 kPa', name: 'Standard ambient temp & pressure' },
  { symbol: '1 atm', value: '101325 Pa = 760 mmHg', name: 'Atmospheric pressure' },
  { symbol: '1 cal', value: '4.184 J', name: 'Calorie (thermochemical)' },
]

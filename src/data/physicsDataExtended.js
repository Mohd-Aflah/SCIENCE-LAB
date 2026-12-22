// Extended Physics Data: Advanced Topics, Formulas, and Concepts
// This data populates the advanced sections of the physics playground.

export const extendedPhysicsConcepts = [
  {
    id: 'advanced-mechanics-gravity',
    title: 'Advanced Mechanics & Gravity',
    icon: '🌌',
    color: '#8e44ad',
    description: 'Advanced formulations of mechanics and general relativity.',
    topics: [
      {
        id: 'mechanics-extended',
        title: 'Advanced Classical Mechanics',
        subtitle: 'Lagrangian & Hamiltonian formulations',
        formulas: [
          { name: 'Lagrangian', eq: 'L = T - V', desc: 'Difference between kinetic and potential energy.' },
          { name: 'Euler-Lagrange', eq: 'd/dt(∂L/∂q̇_i) - ∂L/∂q_i = 0', desc: 'Equations of motion.' },
          { name: 'Hamiltonian', eq: 'H = Σ(p_i q̇_i) - L', desc: 'Total energy in generalized coordinates.' }
        ],
        concepts: [
          { title: 'Principle of Least Action', body: 'The path taken is the one where action is stationary.' },
          { title: 'Phase Space', body: 'Space representing all possible states of a system.' }
        ],
        applications: [
          { title: 'Orbital Mechanics', body: 'Spacecraft trajectory optimization.' },
          { title: 'Robotics', body: 'Inverse kinematics and dynamics simulation.' }
        ],
        examples: [
          { title: 'Double Pendulum', problem: 'Find the equations of motion for a double pendulum.', solution: 'Construct the Lagrangian L=T-V using angles θ1, θ2 and apply Euler-Lagrange.' }
        ],
        simulation: 'pendulum',
        constants: []
      },
      {
        id: 'gravitation-extended',
        title: 'General Relativity',
        subtitle: 'Spacetime curvature and black holes',
        formulas: [
          { name: 'Einstein Field Equations', eq: 'G_μν + Λg_μν = (8πG/c⁴)T_μν', desc: 'Curvature relates to energy.' },
          { name: 'Schwarzschild Radius', eq: 'r_s = 2GM / c²', desc: 'Radius of event horizon.' }
        ],
        concepts: [
          { title: 'Equivalence Principle', body: 'Gravity and acceleration are locally indistinguishable.' },
          { title: 'Spacetime Curvature', body: 'Matter tells spacetime how to curve.' }
        ],
        applications: [
          { title: 'GPS', body: 'Satellite time correction uses GR.' },
          { title: 'Cosmology', body: 'Modeling universe expansion.' }
        ],
        examples: [
          { title: 'Time Dilation', problem: 'Calculate time dilation near a black hole.', solution: 'Use Δt = Δt_0 / √(1 - r_s/r).' }
        ],
        simulation: 'blackhole',
        constants: [
          { symbol: 'G', value: '6.674×10⁻¹¹ m³⋅kg⁻¹⋅s⁻²', name: 'Gravitational Constant' },
          { symbol: 'c', value: '299,792,458 m/s', name: 'Speed of Light' }
        ]
      }
    ]
  },
  {
    id: 'thermo-fluids',
    title: 'Thermodynamics & Fluids',
    icon: '🌊',
    color: '#e67e22',
    description: 'Complex flows, statistical mechanics, and advanced thermodynamics.',
    topics: [
      {
        id: 'fluid-physics',
        title: 'Fluid Dynamics',
        subtitle: 'Navier-Stokes and turbulence',
        formulas: [
          { name: 'Continuity', eq: '∂ρ/∂t + ∇·(ρv) = 0', desc: 'Conservation of mass.' },
          { name: 'Navier-Stokes', eq: 'ρ(∂v/∂t + v·∇v) = -∇p + μ∇²v + f', desc: 'Motion of viscous fluids.' }
        ],
        concepts: [
          { title: 'Laminar vs Turbulent', body: 'Laminar is smooth; turbulent is chaotic with eddies.' },
          { title: 'Boundary Layer', body: 'Fluid layer near a surface where viscosity is dominant.' }
        ],
        applications: [
          { title: 'Aerodynamics', body: 'Aircraft wing design.' },
          { title: 'Weather', body: 'Climate and weather forecasting.' }
        ],
        examples: [
          { title: 'Reynolds Number', problem: 'Determine if flow is turbulent.', solution: 'Calculate Re = ρvL/μ. In pipe flow, Re > ~4000 is turbulent (< ~2300 laminar).' },
          { title: 'Bernoulli Equation', problem: 'Find fluid speed from pressure drop.', solution: 'Use P1 + 1/2ρv1² = P2 + 1/2ρv2² (horizontal flow).' }
        ],
        simulation: 'fluid',
        constants: [
          { symbol: 'ρ_air', value: '1.225 kg/m³', name: 'Density of Air' }
        ]
      },
      {
        id: 'statistical-physics',
        title: 'Statistical Mechanics',
        subtitle: 'Microstates and ensembles',
        formulas: [
          { name: 'Boltzmann Entropy', eq: 'S = k_B ln(Ω)', desc: 'Entropy relates to microstates.' },
          { name: 'Maxwell-Boltzmann', eq: 'f(v) ∝ v² exp(-mv² / 2k_B T)', desc: 'Speed distribution.' }
        ],
        concepts: [
          { title: 'Microstate vs Macrostate', body: 'Microstate is a specific configuration; macrostate is bulk properties.' }
        ],
        applications: [
          { title: 'Materials Science', body: 'Specific heat of solids.' }
        ],
        examples: [
          { title: 'Gas Speeds', problem: 'Find RMS speed of O2 at 300K.', solution: 'v_rms = √(3RT/M).' }
        ],
        simulation: 'statmech',
        constants: [
          { symbol: 'k_B', value: '1.38×10⁻²³ J/K', name: 'Boltzmann Constant' }
        ]
      }
    ]
  },
  {
    id: 'quantum-modern',
    title: 'Quantum & Modern Physics',
    icon: '⚛️',
    color: '#9b59b6',
    description: 'Quantum mechanics, particle physics, and condensed matter.',
    topics: [
      {
        id: 'modern-physics',
        title: 'Quantum Foundations',
        subtitle: 'Wave-particle duality',
        formulas: [
          { name: 'De Broglie Wavelength', eq: 'λ = h / p', desc: 'Wavelength of matter.' },
          { name: 'Schrödinger Eq', eq: 'iℏ(∂Ψ/∂t) = ĤΨ', desc: 'Wave function evolution.' }
        ],
        concepts: [
          { title: 'Wave-Particle Duality', body: 'Entities exhibit both wave and particle properties.' }
        ],
        applications: [
          { title: 'Electron Microscopy', body: 'Using small electron wavelengths for high resolution.' }
        ],
        examples: [
          { title: 'Particle in a Box', problem: 'Find energy levels.', solution: 'E_n = n²h² / (8mL²).' },
          { title: 'Photoelectric Effect', problem: 'Calculate max kinetic energy of emitted electrons.', solution: 'K_max = hf - Φ, where Φ is the work function.' }
        ],
        simulation: 'quantum',
        constants: [
          { symbol: 'h', value: '6.626×10⁻³⁴ J⋅s', name: 'Planck Constant' }
        ]
      },
      {
        id: 'nuclear-particle-extended',
        title: 'Nuclear & Particle Physics',
        subtitle: 'Decay, binding energy, and quarks',
        formulas: [
          { name: 'Radioactive Decay', eq: 'N(t) = N₀ e^(-λt)', desc: 'Remaining nuclei over time.' },
          { name: 'Binding Energy', eq: 'BE = (Δm)c²', desc: 'Energy from mass defect.' }
        ],
        concepts: [
          { title: 'Quarks and Gluons', body: 'Constituents of hadrons bound by strong force.' }
        ],
        applications: [
          { title: 'Nuclear Power', body: 'Fission reactors.' }
        ],
        examples: [
          { title: 'Half-Life', problem: 'Calculate time for 75% decay.', solution: 'Use N(t) = N₀(1/2)^(t/T_half).' }
        ],
        simulation: 'standard-model',
        constants: [
          { symbol: 'm_p', value: '938.27 MeV/c²', name: 'Proton Mass' }
        ]
      }
    ]
  },
  {
    id: 'interdisciplinary',
    title: 'Interdisciplinary Physics',
    icon: '🧬',
    color: '#2c3e50',
    description: 'Waves, electromagnetism, and theoretical frameworks.',
    topics: [
      {
        id: 'waves-acoustics',
        title: 'Advanced Waves',
        subtitle: 'Doppler and acoustics',
        formulas: [
          { name: 'Doppler Effect', eq: 'f = f₀(v ± v_o)/(v ∓ v_s)', desc: 'Frequency shift.' }
        ],
        concepts: [
          { title: 'Resonance', body: 'Oscillating with greater amplitude at specific frequencies.' }
        ],
        applications: [
          { title: 'Ultrasound', body: 'Medical imaging.' }
        ],
        examples: [
          { title: 'Siren Pitch', problem: 'Car approaching at 30m/s.', solution: 'Apply Doppler formula with v_s = 30.' }
        ],
        simulation: 'waves',
        constants: []
      },
      {
        id: 'quantum-relativity',
        title: 'Special Relativity',
        subtitle: 'Lorentz transformations',
        formulas: [
          { name: 'Time Dilation', eq: 'Δt = γΔτ', desc: 'Moving clocks run slow.' },
          { name: 'Lorentz Factor', eq: 'γ = 1/√(1-v²/c²)', desc: 'Relativistic scaling.' }
        ],
        concepts: [
          { title: 'Length Contraction', body: 'Moving objects are shorter along direction of motion.' }
        ],
        applications: [
          { title: 'Particle Accelerators', body: 'Particle energy and momentum grow as γ, requiring relativistic design.' }
        ],
        examples: [
          { title: 'Twin Paradox', problem: 'One twin travels at 0.8c.', solution: 'Calculate γ = 1/√(1-0.64) ≈ 1.67 and apply to proper time.' }
        ],
        simulation: 'relativity',
        constants: []
      },
      {
        id: 'condensed-plasma',
        title: 'Condensed Matter',
        subtitle: 'Band theory and semiconductors',
        formulas: [
          { name: 'Bragg Law', eq: 'nλ = 2d sin θ', desc: 'X-ray diffraction.' }
        ],
        concepts: [
          { title: 'Band Gap', body: 'Energy difference between valence and conduction bands.' }
        ],
        applications: [
          { title: 'Transistors', body: 'Modern electronics foundation.' }
        ],
        examples: [
          { title: 'Conductivity', problem: 'Compare metal and insulator.', solution: 'Look at the Fermi level and band gap size.' }
        ],
        simulation: 'bandtheory',
        constants: []
      }
    ]
  }
]

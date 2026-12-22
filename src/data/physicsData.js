// ============================================================
// COMPREHENSIVE PHYSICS DATA - Scientific Level
// ============================================================

export const physicsCategories = [
  {
    id: 'classical-mechanics',
    title: 'Classical Mechanics',
    icon: '🎯',
    color: '#00d4ff',
    description: 'The foundation of physics - motion, forces, energy and interactions at everyday scales',
    topics: [
      {
        id: 'kinematics',
        title: 'Kinematics',
        subtitle: 'Motion without forces',
        formulas: [
          { name: 'Displacement', eq: 's = ut + ½at²', desc: 'Position as function of time' },
          { name: 'Velocity', eq: 'v = u + at', desc: 'Final velocity from initial velocity and acceleration' },
          { name: 'Velocity-Displacement', eq: 'v² = u² + 2as', desc: 'Velocity without time' },
          { name: 'Average Velocity', eq: 'v̄ = (u + v)/2', desc: 'For uniform acceleration only' },
          { name: 'Projectile Range', eq: 'R = v₀²sin(2θ)/g', desc: 'Horizontal range of projectile' },
          { name: 'Max Height', eq: 'H = v₀²sin²(θ)/2g', desc: 'Peak height of projectile' },
        ],
        concepts: [
          { title: 'Scalars vs Vectors', body: 'Speed is scalar (magnitude only). Velocity is vector (magnitude + direction). Displacement ≠ distance for curved paths.' },
          { title: 'Uniform Acceleration', body: 'SUVAT equations apply. Free fall: a = g = 9.81 m/s². Acceleration due to gravity is constant near Earth\'s surface.' },
          { title: 'Projectile Motion', body: 'Horizontal: constant velocity (no air resistance). Vertical: uniform acceleration g downward. Both are independent. Maximum range at 45°.' },
          { title: 'Relative Motion', body: 'Velocity of A relative to B: v_AB = v_A - v_B. Used in relative velocity problems (rain, river crossing, aircraft navigation).' },
        ],
        applications: [
          { title: 'Ballistics & Sports', body: 'Calculating the trajectory of a basketball to make a perfect three-pointer, or determining the optimal launch angle for an artillery shell. All rely on projectile motion.' },
          { title: 'Traffic Accident Reconstruction', body: 'Using skid marks (displacement and friction) to calculate the initial velocity of a vehicle before a crash using v² = u² + 2as.' }
        ],
        examples: [
          { 
            title: 'Projectile Range Calculation', 
            problem: 'A cannon fires a ball at 30 m/s at an angle of 45° to the horizontal. Calculate the maximum range (R) assuming g = 9.81 m/s².', 
            solution: 'Step 1: Identify given variables: v₀ = 30 m/s, θ = 45°, g = 9.81 m/s².\nStep 2: Use the range formula R = v₀²sin(2θ)/g.\nStep 3: Calculate sin(2×45°) = sin(90°) = 1.\nStep 4: R = (30)²(1) / 9.81 = 900 / 9.81 ≈ 91.74 meters.' 
          }
        ],
        simulation: 'projectile',
        constants: [{ symbol: 'g', value: '9.81 m/s²', name: 'Gravitational acceleration (Earth)' }],
      },
      {
        id: 'newtons-laws',
        title: "Newton's Laws",
        subtitle: 'Force and motion',
        formulas: [
          { name: '1st Law', eq: 'ΣF = 0 ⟹ a = 0', desc: 'Inertia - objects resist changes in motion' },
          { name: '2nd Law', eq: 'F = ma', desc: 'Net force equals mass times acceleration' },
          { name: '3rd Law', eq: 'F₁₂ = -F₂₁', desc: 'Action and reaction are equal and opposite' },
          { name: 'Weight', eq: 'W = mg', desc: 'Gravitational force on a mass' },
          { name: 'Friction', eq: 'f = μN', desc: 'Friction force proportional to normal force' },
          { name: 'Centripetal', eq: 'Fc = mv²/r', desc: 'Force for circular motion' },
        ],
        concepts: [
          { title: 'Inertia', body: 'Mass is a measure of inertia - resistance to acceleration. Larger mass requires more force for same acceleration.' },
          { title: 'Free Body Diagrams', body: 'Identify all forces on an object: weight (down), normal (perpendicular to surface), friction (opposing motion), tension, applied forces.' },
          { title: 'Static vs Kinetic Friction', body: 'Static friction (μₛ) prevents motion; kinetic friction (μₖ) opposes sliding. Generally μₛ > μₖ. Friction acts along the surface.' },
          { title: "Atwood's Machine", body: 'Two masses over a pulley: a = (m₁-m₂)g/(m₁+m₂). Tension T = 2m₁m₂g/(m₁+m₂). Classic lab for measuring g.' },
        ],
        applications: [
          { title: 'Automotive Safety', body: 'Seatbelts and airbags are designed using Newton\'s laws to maximize the time of impact and counteract the inertia of passengers.' },
          { title: 'Rocket Launches', body: 'Rockets work on the principle of Newton\'s third law, expelling mass downwards to generate an equal and opposite upward thrust force.' }
        ],
        examples: [
          {
            title: 'Calculating Acceleration',
            problem: 'A net force of 50 N is applied to a 10 kg box. What is the acceleration?',
            solution: 'Step 1: F = 50 N, m = 10 kg.\nStep 2: F = ma \u27f9 a = F/m.\nStep 3: a = 50 / 10 = 5 m/s².'
          }
        ],
        simulation: 'forces',
        constants: [{ symbol: 'k', value: 'Varies', name: 'System Constant' }],
      },
      {
        id: 'work-energy',
        title: 'Work, Energy & Power',
        subtitle: 'Energy conservation',
        formulas: [
          { name: 'Work', eq: 'W = F·d·cos(θ)', desc: 'Work done by force at angle θ' },
          { name: 'Kinetic Energy', eq: 'KE = ½mv²', desc: 'Energy of motion' },
          { name: 'Gravitational PE', eq: 'GPE = mgh', desc: 'Energy stored in height' },
          { name: 'Elastic PE', eq: 'EPE = ½kx²', desc: 'Energy in stretched spring' },
          { name: 'Work-Energy Theorem', eq: 'W_net = ΔKE', desc: 'Net work equals change in kinetic energy' },
          { name: 'Power', eq: 'P = W/t = Fv', desc: 'Rate of energy transfer' },
          { name: 'Efficiency', eq: 'η = W_out/W_in × 100%', desc: 'Ratio of useful to total energy' },
        ],
        concepts: [
          { title: 'Conservation of Energy', body: 'Total mechanical energy E = KE + PE is conserved when only conservative forces act. Energy is never created or destroyed - only converted.' },
          { title: 'Conservative Forces', body: 'Gravity and springs are conservative - work done is path-independent. Friction is non-conservative - converts mechanical energy to heat.' },
          { title: 'Elastic vs Inelastic Collisions', body: 'Elastic: KE conserved (billiard balls). Perfectly inelastic: objects stick together (maximum KE loss). Momentum always conserved.' },
        ],
        applications: [
          { title: 'Roller Coasters', body: 'Relies on conservation of energy, converting gravitational potential energy at the peak into kinetic energy at the bottom.' },
          { title: 'Hydroelectric Dams', body: 'Water stored at a height has gravitational potential energy, which converts to kinetic energy as it falls to turn turbines.' }
        ],
        examples: [
          {
            title: 'Kinetic Energy Calculation',
            problem: 'What is the kinetic energy of a 1000 kg car traveling at 20 m/s?',
            solution: 'Step 1: m = 1000 kg, v = 20 m/s.\nStep 2: KE = ½mv².\nStep 3: KE = 0.5 × 1000 × 20² = 200,000 J = 200 kJ.'
          }
        ],
        simulation: 'energy',
        constants: [{ symbol: 'k', value: 'Varies', name: 'System Constant' }],
      },
      {
        id: 'momentum',
        title: 'Momentum & Impulse',
        subtitle: 'Conservation laws in collisions',
        formulas: [
          { name: 'Momentum', eq: 'p = mv', desc: 'Mass times velocity (vector quantity)' },
          { name: 'Impulse', eq: 'J = FΔt = Δp', desc: 'Change in momentum equals impulse' },
          { name: 'Conservation', eq: 'Σpᵢ = Σpf', desc: 'Total momentum conserved (no external forces)' },
          { name: 'Elastic Collision', eq: 'v₁f = (m₁-m₂)v₁ᵢ/(m₁+m₂)', desc: 'Final velocity in 1D elastic collision (m₂ initially at rest)' },
          { name: 'Inelastic', eq: 'v_f = (m₁v₁+m₂v₂)/(m₁+m₂)', desc: 'Common velocity after perfectly inelastic collision' },
          { name: 'Coefficient of Restitution', eq: 'e = |v_rel after|/|v_rel before|', desc: 'e=1 elastic, e=0 perfectly inelastic' },
        ],
        concepts: [
          { title: 'Why Impulse Matters', body: 'Airbags increase collision time → same Δp over longer Δt → smaller F. Car bumpers, helmets, padding all reduce peak force via impulse.' },
          { title: 'Rocket Propulsion', body: 'Thrust = exhaust velocity × fuel flow rate. Tsiolkovsky equation: Δv = ve·ln(m₀/m_f). Momentum conservation explains rockets in vacuum.' },
        ],
        applications: [
          { title: 'Crash Cushions', body: 'Highway crash cushions are designed to prolong a collision over a greater time, thus reducing the average impact force.' },
          { title: 'Sports Equipment', body: 'Tennis rackets and golf clubs are designed to optimize the transfer of momentum to the ball.' }
        ],
        examples: [
          {
            title: 'Conservation of Momentum',
            problem: 'A 2 kg ball at 3 m/s hits a stationary 1 kg ball, and they stick together. Find final velocity.',
            solution: 'Step 1: p_initial = m₁v₁ = 2×3 = 6 kg·m/s.\nStep 2: p_final = (m₁+m₂)v_f = 3v_f.\nStep 3: 6 = 3v_f \u27f9 v_f = 2 m/s.'
          }
        ],
        simulation: 'collision',
        constants: [{ symbol: 'k', value: 'Varies', name: 'System Constant' }],
      },
      {
        id: 'rotation',
        title: 'Rotational Dynamics',
        subtitle: 'Torque, angular momentum, moment of inertia',
        formulas: [
          { name: 'Torque', eq: 'τ = r × F = rF sin(θ)', desc: 'Rotational equivalent of force' },
          { name: 'Angular Momentum', eq: 'L = Iω = r × p', desc: 'Rotational momentum' },
          { name: "Newton's 2nd (rotation)", eq: 'τ_net = Iα', desc: 'Torque equals moment of inertia × angular acceleration' },
          { name: 'Moment of Inertia', eq: 'I = Σmᵢrᵢ²', desc: 'Rotational inertia (depends on mass distribution)' },
          { name: 'Solid Sphere', eq: 'I = 2/5 mr²', desc: 'Moment of inertia about diameter' },
          { name: 'Solid Cylinder', eq: 'I = 1/2 mr²', desc: 'About central axis' },
          { name: 'Rotational KE', eq: 'KE_rot = ½Iω²', desc: 'Kinetic energy of rotation' },
          { name: 'Rolling', eq: 'v = rω, KE_total = ½mv²(1 + I/mr²)', desc: 'Rolling without slipping' },
        ],
        concepts: [
          { title: 'Conservation of Angular Momentum', body: 'L = Iω is conserved when no external torque. Ice skater pulling arms in → smaller I → larger ω. Explains gyroscopes, precession.' },
          { title: 'Parallel Axis Theorem', body: 'I = I_cm + md². Moment of inertia about any axis = I_cm (through center of mass) + mass × distance². Useful for compound objects.' },
        ],
        applications: [
          { title: 'Gyroscopes', body: 'Used in navigation systems (aircraft, spacecraft) because angular momentum conservation keeps the rotation axis stable.' },
          { title: 'Flywheels', body: 'Used to store rotational kinetic energy and provide continuous power output in engines.' }
        ],
        examples: [
          {
            title: 'Torque Calculation',
            problem: 'A force of 10 N is applied perpendicularly 0.5 m from a pivot. Find the torque.',
            solution: 'Step 1: F = 10 N, r = 0.5 m, θ = 90°.\nStep 2: τ = rF sin(θ).\nStep 3: τ = 0.5 × 10 × 1 = 5 N·m.'
          }
        ],
        simulation: 'rotation',
        constants: [{ symbol: 'k', value: 'Varies', name: 'System Constant' }],
      },
      {
        id: 'oscillations',
        title: 'Oscillations & SHM',
        subtitle: 'Simple harmonic motion and resonance',
        formulas: [
          { name: 'SHM Equation', eq: 'x = A·cos(ωt + φ)', desc: 'Position as function of time' },
          { name: 'Angular Frequency', eq: 'ω = 2π/T = 2πf', desc: 'Relates period to frequency' },
          { name: 'Simple Pendulum', eq: 'T = 2π√(L/g)', desc: 'Period of pendulum (small angles)' },
          { name: 'Mass-Spring', eq: 'T = 2π√(m/k)', desc: 'Period of spring oscillator' },
          { name: 'SHM Velocity', eq: 'v = ω√(A²-x²)', desc: 'Speed at position x' },
          { name: 'SHM Energy', eq: 'E = ½kA² = ½mω²A²', desc: 'Total energy is constant' },
          { name: 'Damping', eq: 'x = Ae^(-γt)cos(ω\'t)', desc: 'Damped oscillation (γ = damping coefficient)' },
        ],
        concepts: [
          { title: 'Resonance', body: 'System oscillates with maximum amplitude when driven at natural frequency ω₀. Examples: Tacoma Narrows Bridge, glass breaking, MRI machines.' },
          { title: 'Damping Types', body: 'Underdamped: oscillates with decreasing amplitude. Critically damped: returns to equilibrium fastest without oscillating. Overdamped: slow return, no oscillation.' },
        ],
        applications: [
          { title: 'Clock Mechanisms', body: 'Grandfather clocks use simple pendulums. Because the period T = 2π√(L/g) depends only on length and gravity, it provides a highly stable timekeeping mechanism for small swing amplitudes.' },
          { title: 'Seismometers', body: 'Instruments used to measure earthquakes rely on a damped mass-spring oscillator. When the ground shakes, the mass tends to stay still due to inertia, allowing the displacement to be recorded.' }
        ],
        examples: [
          {
            title: 'Pendulum Period',
            problem: 'A Foucault pendulum in a museum is 15 meters long. Calculate its period of oscillation.',
            solution: 'Step 1: Given L = 15 m, g = 9.81 m/s².\nStep 2: Use formula T = 2π√(L/g).\nStep 3: T = 2π√(15 / 9.81) = 2π√(1.529) = 2π × 1.236 ≈ 7.77 seconds.'
          }
        ],
        simulation: 'pendulum',
        constants: [{ symbol: 'k', value: 'Varies', name: 'System Constant' }],
      },
    ],
  },
  {
    id: 'gravitation',
    title: 'Gravitation',
    icon: '🌍',
    color: '#ff8c42',
    description: 'Universal gravity from Newtonian mechanics to black holes and spacetime curvature',
    topics: [
      {
        id: 'universal-gravitation',
        title: 'Universal Gravitation',
        subtitle: "Newton's law of gravitation",
        formulas: [
          { name: "Newton's Law", eq: 'F = Gm₁m₂/r²', desc: 'Gravitational force between two masses' },
          { name: 'Gravitational Field', eq: 'g = GM/r²', desc: 'Field strength at distance r from mass M' },
          { name: 'Potential Energy', eq: 'U = -GMm/r', desc: 'Gravitational PE (zero at infinity)' },
          { name: 'Escape Velocity', eq: 'v_esc = √(2GM/r)', desc: 'Minimum speed to escape gravitational field' },
          { name: 'Gravitational Potential', eq: 'V = -GM/r', desc: 'Potential per unit mass' },
          { name: 'g at surface', eq: 'g = GM/R²', desc: 'Surface gravity from mass and radius' },
        ],
        concepts: [
          { title: 'Inverse Square Law', body: 'Gravity weakens as 1/r². At twice the distance, force is ¼. Same law governs electric force, light intensity, sound - fundamental to waves/fields.' },
          { title: 'Gravitational Fields', body: 'Field lines point toward mass. Field strength g (N/kg = m/s²) is acceleration experienced by any test mass. Earth: g = 9.81 m/s² at surface.' },
          { title: 'Shell Theorem', body: 'Uniform spherical shell exerts NO net force on masses inside it. Outside, shell acts as if all mass is at center. Explains Earth\'s internal gravity profile.' },
          { title: 'Escape Velocity', body: 'Earth: 11.2 km/s. Moon: 2.4 km/s. Sun: 617 km/s. Black hole: v_esc > c (speed of light). Requires KE = |GPE|: ½mv² = GMm/r.' },
        ],
        applications: [
          { title: 'Satellite Navigation (GPS)', body: 'Satellites orbit Earth at specific altitudes. Due to weaker gravity further from Earth, general relativity predicts their clocks tick slightly faster than on the surface, which must be corrected to calculate position accurately.' }
        ],
        examples: [
          {
            title: 'Earth Escape Velocity',
            problem: 'Calculate the escape velocity from the surface of the Earth.',
            solution: 'Step 1: Given M = 5.972×10²⁴ kg, r = 6.371×10⁶ m, G = 6.674×10⁻¹¹.\nStep 2: v = √(2GM/r).\nStep 3: v = √(2 × 6.674×10⁻¹¹ × 5.972×10²⁴ / 6.371×10⁶)\nStep 4: v ≈ 11186 m/s or 11.2 km/s.'
          }
        ],
        simulation: 'gravity',
        constants: [{ symbol: 'G', value: '6.674×10⁻¹¹ N·m²/kg²', name: 'Gravitational constant' }],
      },
      {
        id: 'orbital-mechanics',
        title: 'Orbital Mechanics',
        subtitle: "Kepler's laws and satellite motion",
        formulas: [
          { name: "Kepler's 1st", eq: 'r = a(1-e²)/(1+e·cosθ)', desc: 'Elliptical orbit (e = eccentricity)' },
          { name: "Kepler's 2nd", eq: 'dA/dt = L/(2m) = const', desc: 'Equal areas in equal times' },
          { name: "Kepler's 3rd", eq: 'T² ∝ a³ → T² = 4π²a³/GM', desc: 'Period squared ∝ semi-major axis cubed' },
          { name: 'Orbital Velocity', eq: 'v = √(GM/r)', desc: 'Circular orbital speed' },
          { name: 'Orbital Energy', eq: 'E = -GMm/(2a)', desc: 'Total energy of elliptical orbit' },
          { name: 'GEO Altitude', eq: 'r = (GMe·T²/4π²)^(1/3)', desc: 'Geostationary orbit radius' },
        ],
        concepts: [
          { title: 'Geostationary Orbit', body: 'T = 24h → r = 42,164 km from Earth\'s center (35,786 km altitude). Satellite appears stationary. Used for TV, weather, communications.' },
          { title: 'Orbital Energy', body: 'Bound orbit: E < 0. Escape: E = 0. Hyperbolic (escape): E > 0. Increasing orbit altitude requires energy; paradoxically, orbital speed decreases.' },
          { title: 'Hohmann Transfer', body: 'Most fuel-efficient transfer between circular orbits. Two burns: first at periapsis to raise apoapsis; second at apoapsis to circularize. Used by spacecraft.' },
          { title: 'Tidal Forces', body: 'Gradient of gravitational field stretches objects. Moon\'s tidal force creates ocean tides. Tidal locking occurs when rotation period = orbital period.' },
        ],
        applications: [
          { title: 'Satellites', body: 'Weather, communications, and GPS satellites are placed in specific orbits based on Kepler\'s laws to ensure desired coverage.' },
          { title: 'Space Exploration', body: 'Gravity assists and Hohmann transfer orbits are utilized to save fuel while reaching other planets.' }
        ],
        examples: [
          {
            title: 'Orbital Velocity',
            problem: 'Find the orbital velocity of a satellite orbiting 400 km above Earth.',
            solution: 'Step 1: r = Re + 400 km = 6.771×10⁶ m.\nStep 2: v = √(GM/r).\nStep 3: v = √(6.674×10⁻¹¹ × 5.972×10²⁴ / 6.771×10⁶) ≈ 7670 m/s.'
          }
        ],
        simulation: 'orbit',
        constants: [{ symbol: 'Me', value: '5.972×10²⁴ kg', name: 'Mass of Earth' }, { symbol: 'Re', value: '6.371×10⁶ m', name: 'Radius of Earth' }],
      },
      {
        id: 'black-holes',
        title: 'Black Holes',
        subtitle: 'Extreme gravity and spacetime curvature',
        formulas: [
          { name: 'Schwarzschild Radius', eq: 'rs = 2GM/c²', desc: 'Event horizon radius' },
          { name: 'Surface Gravity', eq: 'κ = c⁴/(4GM)', desc: 'Surface gravity at event horizon' },
          { name: 'Hawking Temperature', eq: 'T = ℏc³/(8πGMk_B)', desc: 'Temperature of Hawking radiation' },
          { name: 'Tidal Force', eq: 'Δg = 2GMΔr/r³', desc: 'Tidal disruption near black hole' },
        ],
        concepts: [
          { title: 'Schwarzschild Black Hole', body: 'Non-rotating black hole. Event horizon at r_s = 2GM/c². Sun\'s Schwarzschild radius: ~3 km. Earth\'s: ~9 mm. Nothing escapes from within.' },
          { title: 'Hawking Radiation', body: 'Quantum effect: virtual particle pairs near horizon; one escapes, one falls in. Black hole slowly evaporates. Temperature inversely proportional to mass.' },
          { title: 'Types of Black Holes', body: 'Stellar (3-20 M☉): stellar collapse. Supermassive (10⁶-10⁹ M☉): galactic centers. Primordial: formed in early universe. Intermediate: recently discovered.' },
          { title: 'Singularities', body: 'At center, density → ∞ and GR breaks down. The singularity is a point in spacetime, not space. Penrose-Hawking singularity theorems prove their existence under GR.' },
        ],
        applications: [
          { title: 'Astrophysical Observations', body: 'Detecting black holes via X-ray emissions from accretion disks and observing gravitational waves from mergers.' },
          { title: 'Testing General Relativity', body: 'The extreme gravitational fields around black holes offer natural laboratories for testing Einstein\'s theories.' }
        ],
        examples: [
          {
            title: 'Schwarzschild Radius',
            problem: 'Calculate the Schwarzschild radius for a black hole with the mass of the Earth (5.972×10²⁴ kg).',
            solution: 'Step 1: rs = 2GM/c².\nStep 2: rs = (2 × 6.674×10⁻¹¹ × 5.972×10²⁴) / (3×10⁸)². \nStep 3: rs ≈ 8.87×10⁻³ m (approx 8.9 mm).' 
          }
        ],
        simulation: 'blackhole',
        constants: [{ symbol: 'rs☉', value: '2.95 km', name: 'Schwarzschild radius of Sun' }],
      },
    ],
  },
  {
    id: 'thermodynamics',
    title: 'Thermodynamics',
    icon: '🔥',
    color: '#ff6b6b',
    description: 'Heat, energy, and entropy - from gas laws to statistical mechanics and heat engines',
    topics: [
      {
        id: 'gas-laws',
        title: 'Gas Laws & Kinetic Theory',
        subtitle: 'Behavior of ideal gases',
        formulas: [
          { name: 'Ideal Gas Law', eq: 'PV = nRT = NkT', desc: 'Macroscopic gas state equation' },
          { name: "Boyle's Law", eq: 'PV = const (at T)', desc: 'Pressure-volume at constant temperature' },
          { name: "Charles's Law", eq: 'V/T = const (at P)', desc: 'Volume-temperature at constant pressure' },
          { name: "Gay-Lussac's", eq: 'P/T = const (at V)', desc: 'Pressure-temperature at constant volume' },
          { name: 'Dalton\'s Law', eq: 'P_total = ΣPᵢ', desc: 'Total pressure = sum of partial pressures' },
          { name: 'RMS Speed', eq: 'v_rms = √(3RT/M)', desc: 'Root-mean-square speed of gas molecules' },
          { name: 'Mean KE', eq: '⟨KE⟩ = 3/2 kT', desc: 'Average kinetic energy per molecule' },
          { name: 'Mean Free Path', eq: 'λ = kT/(√2 πd²P)', desc: 'Average distance between collisions' },
        ],
        concepts: [
          { title: 'Kinetic Theory Assumptions', body: '1) Molecules are point masses. 2) Elastic collisions only. 3) No intermolecular forces (except during collision). 4) Volume of molecules negligible. Real gases deviate - Van der Waals equation corrects.' },
          { title: 'Maxwell-Boltzmann Distribution', body: 'Gas molecules have a distribution of speeds. Most probable speed v_p = √(2RT/M). Mean speed v̄ = √(8RT/πM). v_rms > v̄ > v_p.' },
          { title: 'Degrees of Freedom', body: 'Monatomic: 3 translational (f=3, Cv=3/2R). Diatomic: +2 rotational (f=5, Cv=5/2R). Polyatomic: +3 vibrational at high T. Equipartition: ½kT per degree of freedom.' },
        ],
        applications: [
          { title: 'Internal Combustion Engines', body: 'Car engines rely on the rapid expansion of hot gases. By igniting the fuel mixture, the temperature T spikes, which dramatically increases the pressure P (since volume is temporarily fixed), forcing the piston down.' },
          { title: 'Hot Air Balloons', body: "Rely on Charles's Law (V ∝ T). Heating the air inside the balloon causes it to expand. This lowers the density of the air inside compared to the outside, generating buoyant force." }
        ],
        examples: [
          {
            title: 'Ideal Gas Calculation',
            problem: 'A balloon contains 2.0 moles of Helium at 298 K and 1 atm (101.3 kPa). Calculate its volume.',
            solution: 'Step 1: Use PV = nRT. (R = 8.314 J/mol·K)\nStep 2: Convert P to Pascals: 101325 Pa.\nStep 3: V = nRT/P = (2.0 × 8.314 × 298) / 101325\nStep 4: V = 0.0489 m³ = 48.9 Liters.'
          }
        ],
        simulation: 'gas',
        constants: [{ symbol: 'R', value: '8.314 J/mol·K', name: 'Universal gas constant' }, { symbol: 'k_B', value: '1.381×10⁻²³ J/K', name: 'Boltzmann constant' }],
      },
      {
        id: 'laws-thermo',
        title: 'Laws of Thermodynamics',
        subtitle: 'Fundamental principles of energy and entropy',
        formulas: [
          { name: '1st Law', eq: 'ΔU = Q - W', desc: 'Internal energy change = heat in - work out' },
          { name: '2nd Law (Entropy)', eq: 'dS ≥ δQ/T', desc: 'Entropy of isolated system never decreases' },
          { name: 'Entropy', eq: 'S = k_B ln(Ω)', desc: 'Boltzmann definition (Ω = microstates)' },
          { name: 'Gibbs Free Energy', eq: 'G = H - TS', desc: 'Available energy for work at constant T,P' },
          { name: 'Helmholtz Free Energy', eq: 'F = U - TS', desc: 'Available work at constant T,V' },
          { name: 'Carnot Efficiency', eq: 'η_max = 1 - T_cold/T_hot', desc: 'Maximum possible heat engine efficiency' },
          { name: '3rd Law', eq: 'S → 0 as T → 0 K', desc: 'Entropy approaches zero at absolute zero' },
        ],
        concepts: [
          { title: 'Carnot Cycle', body: '4 processes: isothermal expansion → adiabatic expansion → isothermal compression → adiabatic compression. No real engine exceeds Carnot efficiency. Fundamental thermodynamic limit.' },
          { title: 'Entropy and Disorder', body: 'Entropy measures the number of accessible microstates Ω. Processes proceed toward higher entropy (probability). Ice melting, gas expanding - all entropy increases.' },
          { title: 'Thermodynamic Processes', body: 'Isothermal (T=const, ΔU=0). Adiabatic (Q=0, ΔU=-W). Isobaric (P=const, W=PΔV). Isochoric (V=const, W=0). Each follows different path on PV diagram.' },
        ],
        applications: [
          { title: 'Power Plants', body: 'Thermal power plants (coal, nuclear) operate on thermodynamic cycles like the Rankine cycle, limited by the second law.' },
          { title: 'Refrigerators', body: 'Work as heat pumps, using electrical energy to move heat from a cold reservoir to a hot one, decreasing local entropy.' }
        ],
        examples: [
          {
            title: 'Carnot Efficiency',
            problem: 'A heat engine operates between 600 K and 300 K. What is its maximum theoretical efficiency?',
            solution: 'Step 1: T_hot = 600 K, T_cold = 300 K.\nStep 2: η_max = 1 - T_cold/T_hot.\nStep 3: η_max = 1 - 300/600 = 0.5 = 50%.'
          }
        ],
        simulation: 'carnot',
        constants: [{ symbol: 'k', value: 'Varies', name: 'System Constant' }],
      },
      {
        id: 'heat-transfer',
        title: 'Heat Transfer',
        subtitle: 'Conduction, convection, and radiation',
        formulas: [
          { name: 'Fourier Conduction', eq: 'Q/t = -kA(dT/dx)', desc: 'Heat flow by conduction (k = thermal conductivity)' },
          { name: 'Newton Cooling', eq: 'Q/t = hA(T-T∞)', desc: 'Convective heat transfer (h = convection coefficient)' },
          { name: 'Stefan-Boltzmann', eq: 'P = εσAT⁴', desc: 'Radiation power from blackbody' },
          { name: 'Wien\'s Law', eq: 'λ_max·T = 2.898×10⁻³ m·K', desc: 'Peak wavelength of thermal emission' },
          { name: 'Thermal Resistance', eq: 'R_th = L/(kA)', desc: 'Resistance to heat flow' },
        ],
        concepts: [
          { title: 'Blackbody Radiation', body: 'Perfect absorber and emitter. Planck distribution gives spectrum. Wien\'s law: Sun (5778 K) peaks at ~500 nm (visible green). Human body (310 K) peaks at ~9.3 μm (infrared).' },
          { title: 'Greenhouse Effect', body: 'Earth absorbs solar UV/visible. Re-radiates IR. CO₂, H₂O, CH₄ absorb IR - trap heat. Enhanced greenhouse: anthropogenic GHGs increase Earth\'s T.' },
        ],
        applications: [
          { title: 'Insulation', body: 'Building materials with low thermal conductivity (low k) are used to minimize heat loss in winter and heat gain in summer.' },
          { title: 'Thermal Imaging', body: 'Infrared cameras detect the radiant heat emitted by objects based on the Stefan-Boltzmann law.' }
        ],
        examples: [
          {
            title: 'Heat Conduction',
            problem: 'A window has k=0.8 W/(m·K), area 2m², and thickness 0.01m. Temperature difference is 15°C. Find heat transfer rate.',
            solution: 'Step 1: Q/t = kA(ΔT)/L.\nStep 2: Q/t = 0.8 × 2 × 15 / 0.01.\nStep 3: Q/t = 24 / 0.01 = 2400 W.'
          }
        ],
        simulation: 'radiation',
        constants: [{ symbol: 'σ', value: '5.67×10⁻⁸ W/m²K⁴', name: 'Stefan-Boltzmann constant' }],
      },
    ],
  },
  {
    id: 'electromagnetism',
    title: 'Electromagnetism',
    icon: '⚡',
    color: '#ffd93d',
    description: 'Electric fields, magnetic fields, circuits, and Maxwell\'s equations - the unified theory',
    topics: [
      {
        id: 'electrostatics',
        title: 'Electrostatics',
        subtitle: 'Electric charges and fields at rest',
        formulas: [
          { name: "Coulomb's Law", eq: 'F = kq₁q₂/r² = q₁q₂/(4πε₀r²)', desc: 'Force between point charges' },
          { name: 'Electric Field', eq: 'E = F/q₀ = kQ/r²', desc: 'Field strength (N/C = V/m)' },
          { name: "Gauss's Law", eq: 'Φ_E = ∮E·dA = Q_enc/ε₀', desc: 'Electric flux through closed surface' },
          { name: 'Electric Potential', eq: 'V = kQ/r = W/q', desc: 'Potential energy per unit charge' },
          { name: 'Potential Difference', eq: 'ΔV = -∫E·dl', desc: 'Voltage related to field' },
          { name: 'Capacitance', eq: 'C = Q/V = ε₀A/d', desc: 'Parallel plate capacitor' },
          { name: 'Energy in Capacitor', eq: 'U = ½CV² = Q²/2C', desc: 'Energy stored in electric field' },
        ],
        concepts: [
          { title: 'Electric Field Lines', body: 'Lines from + to -. Density ∝ field strength. Never cross. Perpendicular to conducting surfaces. Between parallel plates: uniform field E = σ/ε₀ = V/d.' },
          { title: "Gauss's Law Applications", body: 'Spherical symmetry: E = Q/(4πε₀r²). Infinite line: E = λ/(2πε₀r). Infinite plane: E = σ/(2ε₀). Conductor surface: E = σ/ε₀. Zero inside conductor.' },
          { title: 'Dielectrics', body: 'Insulating material between capacitor plates. Polarization reduces effective field. C = κε₀A/d where κ is dielectric constant (water κ≈80, vacuum κ=1).' },
        ],
        applications: [
          { title: 'Laser Printers', body: 'Use electrostatic charges to attract toner powder onto specific areas of the paper. A laser writes the image onto a photoreceptor drum by selectively discharging it.' },
          { title: 'Defibrillators', body: 'Operate using large capacitors that store electrical energy (U = ½CV²). They discharge this energy through the heart in a fraction of a second to reset the electrical rhythm.' }
        ],
        examples: [
          {
            title: 'Electric Force Calculation',
            problem: 'Two point charges of +2 μC and -3 μC are separated by 0.1 meters. Calculate the electrostatic force between them.',
            solution: 'Step 1: Coulomb\'s Law F = k|q₁q₂|/r².\nStep 2: Convert to Coulombs (μ = 10⁻⁶).\nStep 3: F = (8.99×10⁹) × (2×10⁻⁶) × (3×10⁻⁶) / (0.1)²\nStep 4: F = 53.94 × 10⁻³ / 0.01 = 5.394 Newtons (attractive).'
          }
        ],
        simulation: 'efield',
        constants: [{ symbol: 'k', value: '8.99×10⁹ N·m²/C²', name: "Coulomb's constant" }, { symbol: 'ε₀', value: '8.85×10⁻¹² C²/N·m²', name: 'Permittivity of free space' }],
      },
      {
        id: 'circuits',
        title: 'DC Circuits',
        subtitle: "Ohm's law, Kirchhoff's laws, RC circuits",
        formulas: [
          { name: "Ohm's Law", eq: 'V = IR', desc: 'Voltage = Current × Resistance' },
          { name: 'Power', eq: 'P = IV = I²R = V²/R', desc: 'Electrical power dissipated' },
          { name: 'KVL', eq: 'ΣV = 0 (around any loop)', desc: "Kirchhoff's Voltage Law" },
          { name: 'KCL', eq: 'ΣI_in = ΣI_out (at node)', desc: "Kirchhoff's Current Law" },
          { name: 'Series Resistance', eq: 'R_total = R₁+R₂+...', desc: 'Resistors in series' },
          { name: 'Parallel Resistance', eq: '1/R_total = 1/R₁+1/R₂+...', desc: 'Resistors in parallel' },
          { name: 'RC Time Constant', eq: 'τ = RC, V(t) = V₀e^(-t/τ)', desc: 'Charging/discharging of capacitor' },
          { name: 'Resistivity', eq: 'R = ρL/A', desc: 'Resistance from material properties' },
        ],
        concepts: [
          { title: 'Microscopic Ohm\'s Law', body: 'J = σE (current density = conductivity × field). Drift velocity: v_d = I/(nqA) ≈ mm/s. Electrons are slow! Signal travels at ~c due to EM fields propagating.' },
          { title: 'RC Circuits', body: 'Charging: V_C = V₀(1-e^(-t/RC)). Discharging: V_C = V₀e^(-t/RC). At t=τ=RC, voltage reaches 63% of final value. Used in timing, signal smoothing, filters.' },
        ],
        applications: [
          { title: 'Electronic Devices', body: 'Almost all modern appliances contain DC circuits utilizing resistors, capacitors, and semiconductors to function.' },
          { title: 'Power Grids', body: 'Kirchhoff\'s laws are used extensively to analyze and distribute electrical power across complex networks.' }
        ],
        examples: [
          {
            title: 'Ohm\'s Law',
            problem: 'A 12V battery is connected to a 4Ω resistor. What is the current?',
            solution: 'Step 1: V = 12V, R = 4Ω.\nStep 2: V = IR \u27f9 I = V/R.\nStep 3: I = 12 / 4 = 3 A.'
          }
        ],
        simulation: 'circuits',
        constants: [{ symbol: 'k', value: 'Varies', name: 'System Constant' }],
      },
      {
        id: 'magnetism',
        title: 'Magnetism',
        subtitle: 'Magnetic fields, forces, and induction',
        formulas: [
          { name: 'Magnetic Force', eq: 'F = q(v×B) = qvB sin(θ)', desc: 'Lorentz force on moving charge' },
          { name: 'Force on Wire', eq: 'F = IL×B = BIL sin(θ)', desc: 'Force on current-carrying conductor' },
          { name: 'Biot-Savart', eq: 'dB = μ₀I(dl×r̂)/(4πr²)', desc: 'Magnetic field from current element' },
          { name: "Ampere's Law", eq: '∮B·dl = μ₀I_enc', desc: 'Magnetic field around current loop' },
          { name: 'Solenoid', eq: 'B = μ₀nI', desc: 'Field inside solenoid (n = turns/m)' },
          { name: "Faraday's Law", eq: 'ε = -dΦ_B/dt', desc: 'EMF induced by changing magnetic flux' },
          { name: "Lenz's Law", eq: 'Induced current opposes flux change', desc: 'Direction of induced current' },
          { name: 'Inductance', eq: 'V = -L(dI/dt), L = NΦ/I', desc: 'Self-inductance of coil' },
        ],
        concepts: [
          { title: 'Electromagnetic Induction', body: 'Changing B field induces E field (and current in conductor). Transformers: V₁/V₂ = N₁/N₂. Generators convert mechanical to electrical energy via flux change.' },
          { title: "Maxwell's Equations", body: '∇·E = ρ/ε₀ (Gauss-E). ∇·B = 0 (no monopoles). ∇×E = -∂B/∂t (Faraday). ∇×B = μ₀J + μ₀ε₀∂E/∂t (Ampere-Maxwell). Predict EM waves!' },
        ],
        applications: [
          { title: 'Electric Motors', body: 'Use the magnetic force on current-carrying wires to convert electrical energy into mechanical rotation.' },
          { title: 'MRI Machines', body: 'Use strong superconducting electromagnets to align protons in the body and construct detailed internal images.' }
        ],
        examples: [
          {
            title: 'Magnetic Force on Charge',
            problem: 'An electron moves at 10⁶ m/s perpendicularly through a 0.5 T magnetic field. Find the force.',
            solution: 'Step 1: q = 1.6×10⁻¹⁹ C, v = 10⁶ m/s, B = 0.5 T, θ = 90°.\nStep 2: F = qvB sin(θ).\nStep 3: F = (1.6×10⁻¹⁹)(10⁶)(0.5)(1) = 8×10⁻¹⁴ N.'
          }
        ],
        simulation: 'magnetism',
        constants: [{ symbol: 'μ₀', value: '1.2566×10⁻⁶ T·m/A (≈ 4π×10⁻⁷)', name: 'Permeability of free space' }],
      },
    ],
  },
  {
    id: 'quantum-physics',
    title: 'Quantum Physics',
    icon: '🌊',
    color: '#b000ff',
    description: 'Wave-particle duality, uncertainty, superposition, and the quantum nature of reality',
    topics: [
      {
        id: 'quantum-foundations',
        title: 'Quantum Foundations',
        subtitle: 'Quantization, photons, and wave-particle duality',
        formulas: [
          { name: 'Planck Energy', eq: 'E = hf = ℏω', desc: 'Energy of a photon' },
          { name: 'de Broglie', eq: 'λ = h/p = h/mv', desc: 'Matter wavelength' },
          { name: 'Photoelectric Effect', eq: 'KE_max = hf - φ', desc: 'Max kinetic energy of ejected electron' },
          { name: "Heisenberg's Uncertainty", eq: 'ΔxΔp ≥ ℏ/2, ΔEΔt ≥ ℏ/2', desc: 'Fundamental quantum uncertainty' },
          { name: 'Schrödinger Equation', eq: 'iℏ∂ψ/∂t = Ĥψ', desc: 'Time-dependent Schrödinger equation' },
          { name: 'Probability Density', eq: 'P = |ψ|²', desc: 'Probability of finding particle' },
          { name: 'Bohr Energy Levels', eq: 'E_n = -13.6/n² eV', desc: 'Hydrogen energy levels' },
          { name: 'Commutator', eq: '[x̂, p̂] = iℏ', desc: 'Fundamental commutation relation' },
        ],
        concepts: [
          { title: 'Wave Function', body: 'ψ(x,t) contains all information about quantum state. |ψ|² is probability density. Must be normalized: ∫|ψ|²dx = 1. Collapses on measurement (Copenhagen interpretation).' },
          { title: 'Tunneling', body: 'Particle can penetrate classically forbidden barrier. Probability ∝ e^(-2κL) where κ = √(2m(V-E))/ℏ. Explains: alpha decay, nuclear fusion in stars, tunnel diodes, STM microscopy.' },
          { title: 'Superposition & Entanglement', body: 'Superposition: system in multiple states simultaneously until measured. Entanglement: correlated quantum systems, measuring one instantly affects other regardless of distance. Bell inequalities proven.' },
        ],
        applications: [
          { title: 'Semiconductors', body: 'Quantum mechanics explains the band structure of solids, which is the basis for transistors, diodes, and computer chips.' },
          { title: 'Quantum Computing', body: 'Utilizes qubits and quantum entanglement to perform calculations exponentially faster than classical computers for certain tasks.' }
        ],
        examples: [
          {
            title: 'Photon Energy',
            problem: 'Calculate the energy of a photon of light with a frequency of 5×10¹⁴ Hz.',
            solution: 'Step 1: h = 6.626×10⁻³⁴ J·s, f = 5×10¹⁴ Hz.\nStep 2: E = hf.\nStep 3: E = (6.626×10⁻³⁴)(5×10¹⁴) = 3.31×10⁻¹⁹ J.'
          }
        ],
        simulation: 'quantum',
        constants: [{ symbol: 'h', value: '6.626×10⁻³⁴ J·s', name: 'Planck constant' }, { symbol: 'ℏ', value: '1.055×10⁻³⁴ J·s', name: 'Reduced Planck constant' }],
      },
      {
        id: 'atomic-spectra',
        title: 'Atomic & Molecular Physics',
        subtitle: 'Electron orbitals, spectra, and molecular bonds',
        formulas: [
          { name: 'Rydberg Formula', eq: '1/λ = R_∞(1/n₁² - 1/n₂²)', desc: 'Hydrogen spectral line wavelengths' },
          { name: 'Bohr Model', eq: 'r_n = n²a₀, E_n = -13.6/n² eV', desc: 'Bohr hydrogen atom' },
          { name: 'Quantum Numbers', eq: 'n, l, m_l, m_s', desc: 'Principal, angular, magnetic, spin' },
          { name: 'Orbital Angular Momentum', eq: 'L = ℏ√(l(l+1))', desc: 'Magnitude of orbital angular momentum' },
          { name: 'Spin', eq: 'S = ℏ√(s(s+1)), s = ½', desc: 'Intrinsic angular momentum' },
        ],
        concepts: [
          { title: 'Quantum Numbers', body: 'n (1,2,3,...): principal - energy and shell. l (0 to n-1): angular - subshell (s,p,d,f). m_l (-l to +l): orientation. m_s (±½): spin. Pauli: no two electrons same 4 quantum numbers.' },
          { title: 'Spectral Series', body: 'Lyman (UV): n→1. Balmer (visible): n→2. Paschen (IR): n→3. Each transition emits photon E = hf = ΔE. Spectroscopy identifies elements by unique spectral fingerprint.' },
          { title: 'Zeeman Effect', body: 'Magnetic field splits spectral lines due to different m_l values. Normal: 3 lines. Anomalous (spin): more complex splitting. Fundamental evidence for quantum numbers.' },
        ],
        applications: [
          { title: 'Spectroscopy', body: 'Used to identify the elemental composition of distant stars or unknown substances based on their unique emission lines.' },
          { title: 'Medical Imaging', body: 'X-rays and PET scans rely on atomic physics and electron transitions to penetrate tissues or detect anomalies.' }
        ],
        examples: [
          {
            title: 'Hydrogen Energy Levels',
            problem: 'Find the energy of an electron in the n=2 state of hydrogen.',
            solution: 'Step 1: Use E_n = -13.6 / n² eV.\nStep 2: Substitute n = 2.\nStep 3: E_2 = -13.6 / 4 = -3.4 eV.'
          }
        ],
        simulation: 'orbitals',
        constants: [{ symbol: 'a₀', value: '5.292×10⁻¹¹ m', name: 'Bohr radius' }, { symbol: 'R_∞', value: '1.097×10⁷ m⁻¹', name: 'Rydberg constant' }],
      },
    ],
  },
  {
    id: 'particle-physics',
    title: 'Particle Physics',
    icon: '🔬',
    color: '#00ff88',
    description: 'Quarks, leptons, bosons, and the Standard Model - the ultimate theory of matter',
    topics: [
      {
        id: 'standard-model',
        title: 'Standard Model',
        subtitle: 'Fundamental particles and forces',
        formulas: [
          { name: 'Rest Energy', eq: 'E = mc²', desc: 'Einstein mass-energy equivalence' },
          { name: 'Feynman Propagator', eq: 'G = i/(p² - m²)', desc: 'Particle propagator in quantum field theory' },
          { name: 'Fine Structure Constant', eq: 'α = e²/(4πε₀ℏc) ≈ 1/137', desc: 'Electromagnetic coupling strength' },
          { name: 'Breit-Wigner', eq: 'σ = σ_max / [1 + 4(E-E₀)²/Γ²]', desc: 'Resonance cross-section near particle mass' },
        ],
        concepts: [
          { title: 'Quarks', body: '6 flavors: up (u), down (d), charm (c), strange (s), top (t), bottom (b). Charges: u,c,t = +2/3e; d,s,b = -1/3e. Proton = uud. Neutron = udd. Held by gluons (color force).' },
          { title: 'Leptons', body: '6 leptons: electron (e⁻), muon (μ⁻), tau (τ⁻), electron neutrino (νₑ), muon neutrino (νμ), tau neutrino (ντ). Lepton number conserved in each family. Neutrinos oscillate between flavors.' },
          { title: 'Force Carriers (Bosons)', body: 'Photon (γ): EM force, massless. W±/Z⁰: weak force, massive (~80-91 GeV). Gluons (8): strong force, massless. Graviton (theoretical): gravity. Higgs (H): mass mechanism.' },
          { title: 'Higgs Mechanism', body: 'Higgs field permeates all space. Particles acquire mass by coupling to this field. Higgs boson (125 GeV) is excitation of this field. Discovered at LHC in 2012.' },
          { title: 'Color Charge', body: 'Quarks carry color charge (red, green, blue). Gluons carry color and anticolor. Hadrons are always color-neutral. Quark confinement: quarks cannot exist in isolation.' },
          { title: 'Antimatter', body: 'Every particle has an antiparticle (opposite charge/quantum numbers). Annihilation: particle + antiparticle → 2 photons (or other bosons). Matter-antimatter asymmetry: unsolved problem.' },
        ],
        applications: [
          { title: 'Particle Accelerators', body: 'Facilities like the LHC smash particles at near-light speeds to search for new physics beyond the Standard Model.' },
          { title: 'Cosmology connections', body: 'Understanding fundamental particles is key to explaining the early conditions of the Big Bang and dark matter.' }
        ],
        examples: [
          {
            title: 'Mass-Energy Equivalence',
            problem: 'Calculate the rest energy of an electron in Joules.',
            solution: 'Step 1: m = 9.11×10⁻³¹ kg, c = 3×10⁸ m/s.\nStep 2: E = mc².\nStep 3: E = (9.11×10⁻³¹)(9×10¹⁶) = 8.2×10⁻¹⁴ J.'
          }
        ],
        simulation: 'standard-model',
        constants: [{ symbol: 'α', value: '1/137.036', name: 'Fine structure constant' }, { symbol: 'mₑ', value: '0.511 MeV/c²', name: 'Electron mass' }, { symbol: 'mp', value: '938.3 MeV/c²', name: 'Proton mass' }],
      },
    ],
  },
  {
    id: 'astrophysics',
    title: 'Astrophysics & Cosmology',
    icon: '🌌',
    color: '#ff8c42',
    description: 'Stars, galaxies, dark matter, the Big Bang, and the large-scale structure of the universe',
    topics: [
      {
        id: 'stellar-physics',
        title: 'Stellar Physics',
        subtitle: 'Stars, nuclear fusion, and stellar evolution',
        formulas: [
          { name: 'Luminosity', eq: 'L = 4πR²σT⁴', desc: 'Stellar luminosity (Stefan-Boltzmann)' },
          { name: 'Main Sequence', eq: 'L ∝ M^3.5', desc: 'Mass-luminosity relation for main sequence' },
          { name: 'Chandrasekhar Limit', eq: 'M_Ch ≈ 1.4 M☉', desc: 'Maximum mass of white dwarf' },
          { name: 'Schwarzschild Radius', eq: 'rs = 2GM/c²', desc: 'Event horizon of black hole' },
          { name: 'Saha Equation', eq: 'n_e·n_ion/n_atom = f(T)', desc: 'Ionization equilibrium in stellar plasma' },
        ],
        concepts: [
          { title: 'H-R Diagram', body: 'Hertzsprung-Russell diagram: luminosity vs temperature. Main sequence (stable fusion), Red giants (post-MS), White dwarfs (remnants), Supergiants. Star\'s lifetime position determines classification.' },
          { title: 'Stellar Nucleosynthesis', body: 'Main sequence: H→He (proton-proton chain, CNO cycle). Red giant: He→C,O (triple-alpha). Massive stars: up to Fe. Supernova: elements heavier than Fe. "We are stardust."' },
          { title: 'Types of Supernovae', body: 'Type Ia: white dwarf exceeds Chandrasekhar limit (standard candle for distance). Type II: core collapse of massive star (M > 8M☉) → neutron star or black hole + supernova explosion.' },
          { title: 'Dark Matter Evidence', body: 'Galactic rotation curves: flat instead of Keplerian falloff. Gravitational lensing: more mass than visible. Large-scale structure: CMB anisotropies. Candidate: WIMPs, axions, sterile neutrinos.' },
        ],
        applications: [
          { title: 'Stellar Age Dating', body: 'Using the turn-off point on an H-R diagram for a star cluster to determine its precise age.' },
          { title: 'Nucleosynthesis', body: 'Explaining how heavy elements like gold or uranium were forged in supernova explosions and distributed across the galaxy.' }
        ],
        examples: [
          {
            title: 'Luminosity Relation',
            problem: 'If a main sequence star has 2 times the mass of the Sun, how does its luminosity compare?',
            solution: 'Step 1: L ∝ M^3.5.\nStep 2: L / L☉ = (2 M☉ / M☉)^3.5.\nStep 3: L = 2^3.5 L☉ ≈ 11.3 L☉.'
          }
        ],
        simulation: 'stars',
        constants: [{ symbol: 'L☉', value: '3.828×10²⁶ W', name: 'Luminosity of Sun' }, { symbol: 'M☉', value: '1.989×10³⁰ kg', name: 'Mass of Sun' }],
      },
      {
        id: 'cosmology',
        title: 'Cosmology',
        subtitle: 'Big Bang, cosmic expansion, and the fate of the universe',
        formulas: [
          { name: "Hubble's Law", eq: 'v = H₀d', desc: 'Recession velocity proportional to distance' },
          { name: 'Friedmann Equation', eq: '(ȧ/a)² = H² = 8πGρ/3 - kc²/a²', desc: 'Expansion of the universe' },
          { name: 'Critical Density', eq: 'ρ_c = 3H₀²/(8πG)', desc: 'Density for flat universe' },
          { name: 'CMB Temperature', eq: 'T_CMB = 2.725 K', desc: 'Cosmic Microwave Background temperature' },
          { name: 'Age of Universe', eq: 't₀ ≈ 1/H₀ ≈ 14.5 Gyr (ΛCDM: 13.8 Gyr)', desc: 'Hubble time approximates the age; ΛCDM fit gives 13.8 Gyr' },
        ],
        concepts: [
          { title: 'Big Bang Timeline', body: 't=0: Singularity. 10⁻⁴³s: Planck epoch. 10⁻³⁵s: Inflation (rapid expansion). 10⁻⁶s: Quark-hadron transition. 3 min: Nucleosynthesis (H+He). 380,000 yr: Recombination (CMB). 200 Myr: First stars.' },
          { title: 'Dark Energy', body: 'Universe expansion is accelerating (Riess, Perlmutter 1998 - Nobel 2011). Dark energy (Λ, cosmological constant) ≈ 68% of universe. Causes antigravity repulsion at large scales. Nature unknown.' },
          { title: 'Cosmic Microwave Background', body: 'Remnant radiation from recombination epoch. Nearly perfect blackbody at 2.725K. Anisotropies (ΔT/T ≈ 10⁻⁵) reveal density fluctuations seeding galaxy formation. Measured by WMAP, Planck satellites.' },
          { title: 'Fate of the Universe', body: 'Ω > 1: Big Crunch (recollapse). Ω = 1: flat, expansion decelerates. Ω < 1: open, expands forever. With Λ: accelerating expansion → Big Freeze (heat death) or Big Rip. Current: Ω ≈ 1, accelerating.' },
        ],
        applications: [
          { title: 'Distance Measurement', body: 'Using Type Ia supernovae and Hubble\'s Law to measure vast cosmic distances and map the structure of the universe.' },
          { title: 'CMB Analysis', body: 'Studying variations in the Cosmic Microwave Background to understand dark matter density and the universe\'s initial conditions.' }
        ],
        examples: [
          {
            title: 'Hubble\'s Law',
            problem: 'A galaxy is observed to be receding at 6740 km/s. Estimate its distance.',
            solution: 'Step 1: v = 6740 km/s, H₀ = 67.4 km/s/Mpc.\nStep 2: v = H₀d \u27f9 d = v / H₀.\nStep 3: d = 6740 / 67.4 = 100 Mpc.'
          }
        ],
        simulation: 'universe',
        constants: [{ symbol: 'H₀', value: '67.4 km/s/Mpc', name: 'Hubble constant' }, { symbol: 'ρ_c', value: '8.53×10⁻²⁷ kg/m³', name: 'Critical density' }],
      },
    ],
  },
  {
    id: 'optics',
    title: 'Optics & Light',
    icon: '🌈',
    color: '#00d4ff',
    description: 'Reflection, refraction, lenses, diffraction, polarization, lasers, and fiber optics',
    topics: [
      {
        id: 'geometric-optics',
        title: 'Geometric Optics',
        subtitle: 'Reflection, refraction, and lenses',
        formulas: [
          { name: 'Law of Reflection', eq: 'θᵢ = θᵣ', desc: 'Angle of incidence = angle of reflection' },
          { name: "Snell's Law", eq: 'n₁sin(θ₁) = n₂sin(θ₂)', desc: 'Refraction at interface' },
          { name: 'Refractive Index', eq: 'n = c/v', desc: 'Speed of light in medium' },
          { name: 'Critical Angle', eq: 'sin(θ_c) = n₂/n₁', desc: 'Angle for total internal reflection' },
          { name: 'Thin Lens', eq: '1/f = 1/do + 1/di', desc: 'Lens equation' },
          { name: 'Magnification', eq: 'm = -di/do = hi/ho', desc: 'Image to object size ratio' },
          { name: 'Lensmaker\'s', eq: '1/f = (n-1)(1/R₁ - 1/R₂)', desc: 'Focal length from surface curvature' },
          { name: 'Mirror Equation', eq: '1/f = 1/do + 1/di, f = R/2', desc: 'Curved mirror formula' },
        ],
        concepts: [
          { title: 'Total Internal Reflection', body: 'When θ > θ_c, all light reflects internally. Used in optical fibers (glass n≈1.5, water n=1.33 → TIR basis). Diamonds cut for maximum TIR → brilliance.' },
          { title: 'Aberrations', body: 'Spherical: paraxial approximation fails for large angles. Chromatic: different λ refract differently → colored fringes. Corrected by aspherical lenses and lens doublets (crown + flint glass).' },
        ],
        applications: [
          { title: 'Corrective Lenses', body: 'Glasses and contact lenses use convex or concave lenses to adjust the focal point on the retina, correcting myopia or hyperopia.' },
          { title: 'Telescopes & Microscopes', body: 'Combinations of lenses and mirrors magnify distant or microscopic objects for observation.' }
        ],
        examples: [
          {
            title: 'Snell\'s Law',
            problem: 'Light travels from air (n=1) into water (n=1.33) at an angle of incidence of 30°. Find the angle of refraction.',
            solution: 'Step 1: n₁sin(θ₁) = n₂sin(θ₂).\nStep 2: 1×sin(30°) = 1.33×sin(θ₂).\nStep 3: 0.5 = 1.33×sin(θ₂) \u27f9 sin(θ₂) = 0.376.\nStep 4: θ₂ ≈ 22.1°.'
          }
        ],
        simulation: 'optics',
        constants: [{ symbol: 'c', value: '2.998×10⁸ m/s', name: 'Speed of light in vacuum' }],
      },
      {
        id: 'wave-optics',
        title: 'Wave Optics',
        subtitle: 'Interference, diffraction, and polarization',
        formulas: [
          { name: 'Double Slit', eq: 'd sin(θ) = mλ (bright)', desc: 'Young\'s double slit maxima' },
          { name: 'Single Slit', eq: 'a sin(θ) = mλ (dark)', desc: 'Single slit diffraction minima' },
          { name: 'Diffraction Grating', eq: 'd sin(θ) = mλ', desc: 'Grating equation (d = slit spacing)' },
          { name: 'Thin Film', eq: '2nt = (m + ½)λ (constructive)', desc: 'Thin film in air, reflected rays (one π phase shift)' },
          { name: 'Rayleigh Criterion', eq: 'θ_min = 1.22λ/D', desc: 'Angular resolution limit' },
          { name: 'Brewster\'s Angle', eq: 'tan(θ_B) = n₂/n₁', desc: 'Angle for complete polarization by reflection' },
        ],
        concepts: [
          { title: 'Coherence', body: 'Interference requires coherent sources (same frequency, constant phase difference). Laser: highly coherent. White light: low coherence. Temporal coherence length = c·τ_c (measured by interferometer).' },
          { title: 'Lasers', body: 'Light Amplification by Stimulated Emission of Radiation. Population inversion → stimulated emission → coherent, monochromatic, collimated beam. Types: He-Ne (632.8nm), CO₂ (10.6μm), semiconductor (diode lasers).' },
        ],
        applications: [
          { title: 'Anti-Reflective Coatings', body: 'Camera lenses use thin-film interference to cancel out reflections and maximize light transmission.' },
          { title: 'LCD Screens', body: 'Liquid crystal displays use polarized light and polarizing filters to control pixel brightness.' }
        ],
        examples: [
          {
            title: 'Double Slit Interference',
            problem: 'Light of 600 nm passes through two slits separated by 0.1 mm. Find the angle for the first bright fringe.',
            solution: 'Step 1: d = 10⁻⁴ m, λ = 600×10⁻⁹ m, m = 1.\nStep 2: d sin(θ) = mλ.\nStep 3: sin(θ) = (1×6×10⁻⁷) / 10⁻⁴ = 6×10⁻³.\nStep 4: θ ≈ 0.34°.'
          }
        ],
        simulation: 'interference',
        constants: [{ symbol: 'k', value: 'Varies', name: 'System Constant' }],
      },
    ],
  },
  {
    id: 'nuclear-physics',
    title: 'Nuclear Physics',
    icon: '☢️',
    color: '#00ff88',
    description: 'Nuclear structure, radioactive decay, fission, fusion, and nuclear energy',
    topics: [
      {
        id: 'nuclear-structure',
        title: 'Nuclear Structure',
        subtitle: 'Nucleons, binding energy, and nuclear forces',
        formulas: [
          { name: 'Binding Energy', eq: 'BE = (Zm_p + Nm_n - M_nucleus)c²', desc: 'Energy to disassemble nucleus' },
          { name: 'BE per nucleon', eq: 'BE/A ≈ 8.7 MeV (for stable nuclei)', desc: 'Peaks at Iron-56' },
          { name: 'SEMF (Bethe-Weizsäcker)', eq: 'B = aᵥA - aₛA^(2/3) - a_c·Z²/A^(1/3) - aₐ(A-2Z)²/A', desc: 'Semi-empirical mass formula' },
          { name: 'Q-value', eq: 'Q = (m_reactants - m_products)c²', desc: 'Energy released in nuclear reaction' },
          { name: 'Nuclear Radius', eq: 'R = r₀A^(1/3), r₀ = 1.2 fm', desc: 'Nuclear size from mass number' },
        ],
        concepts: [
          { title: 'Nuclear Forces', body: 'Strong force: short range (~2fm), charge-independent, 100× stronger than EM at 1fm. Residual strong force (pion exchange) binds protons+neutrons. Repulsive EM vs attractive nuclear → stability curve.' },
          { title: 'Magic Numbers', body: 'Nuclei with N or Z = 2, 8, 20, 28, 50, 82, 126 are particularly stable (nuclear shell model). ⁴₂He, ¹⁶₈O, ⁴⁰₂₀Ca, ²⁰⁸₈₂Pb are doubly magic.' },
          { title: 'Nuclear Fission', body: 'Heavy nucleus splits: ²³⁵₉₂U + n → Kr + Ba + 2-3n + ~200 MeV. Chain reaction requires critical mass. Enriched uranium/plutonium. Moderator slows neutrons for thermal fission.' },
          { title: 'Nuclear Fusion', body: 'Light nuclei merge: ²H + ³H → ⁴He + n + 17.6 MeV. Powers the Sun (proton-proton chain). ITER project (tokamak) aims for net energy gain. Requires T > 10⁷ K (plasma confinement).' },
        ],
        applications: [
          { title: 'Nuclear Reactors', body: 'Controlled fission chain reactions are used to heat water, create steam, and turn turbines for clean energy production.' },
          { title: 'Radiometric Dating', body: 'Using the known half-lives of isotopes like Carbon-14 to determine the age of archaeological artifacts or rocks.' }
        ],
        examples: [
          {
            title: 'Mass Defect & Energy',
            problem: 'A reaction has a mass defect of 0.01 atomic mass units (u). Find the energy released.',
            solution: 'Step 1: 1 u = 931.5 MeV/c².\nStep 2: E = Δm × c².\nStep 3: E = 0.01 u × 931.5 MeV/u = 9.315 MeV.'
          }
        ],
        simulation: 'nuclear',
        constants: [{ symbol: 'u', value: '1.661×10⁻²⁷ kg = 931.5 MeV/c²', name: 'Atomic mass unit' }, { symbol: '1 fm', value: '10⁻¹⁵ m', name: 'Femtometer (nuclear scale)' }],
      },
    ],
  },
]

export const physicsConstants = [
  { symbol: 'c', value: '2.998×10⁸ m/s', name: 'Speed of light' },
  { symbol: 'h', value: '6.626×10⁻³⁴ J·s', name: 'Planck constant' },
  { symbol: 'ℏ', value: '1.055×10⁻³⁴ J·s', name: 'Reduced Planck constant' },
  { symbol: 'G', value: '6.674×10⁻¹¹ N·m²/kg²', name: 'Gravitational constant' },
  { symbol: 'k_B', value: '1.381×10⁻²³ J/K', name: 'Boltzmann constant' },
  { symbol: 'e', value: '1.602×10⁻¹⁹ C', name: 'Elementary charge' },
  { symbol: 'mₑ', value: '9.109×10⁻³¹ kg', name: 'Electron mass' },
  { symbol: 'mp', value: '1.673×10⁻²⁷ kg', name: 'Proton mass' },
  { symbol: 'N_A', value: '6.022×10²³ mol⁻¹', name: 'Avogadro constant' },
  { symbol: 'ε₀', value: '8.854×10⁻¹² F/m', name: 'Permittivity of free space' },
  { symbol: 'μ₀', value: '1.2566×10⁻⁶ N/A² (≈ 4π×10⁻⁷)', name: 'Permeability of free space' },
  { symbol: 'σ', value: '5.670×10⁻⁸ W/m²K⁴', name: 'Stefan-Boltzmann constant' },
  { symbol: 'R', value: '8.314 J/mol·K', name: 'Universal gas constant' },
  { symbol: 'α', value: '1/137.036', name: 'Fine structure constant' },
  { symbol: 'g', value: '9.807 m/s²', name: 'Standard gravity' },
]

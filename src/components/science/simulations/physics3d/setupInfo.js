// Per-setup info cards, chart axis labels and live readout rows (measured vs theory).
import { agm } from './telemetry'
import { projectileTheory, inclineTheory } from './NewSetups'

const TAU = 2 * Math.PI
const DEG = 180 / Math.PI
const BOB_R = 0.6 // must match AdvancedPhysicsModules BOB_RADIUS

export const SETUP_INFO = {
  pendulum: {
    title: 'Simple Pendulum',
    text: 'A bob on a rigid, massless rod swings under gravity; for small angles the motion is simple harmonic and the period does not depend on the mass.',
    eqs: ['θ¨ = −(g/L)·sin θ', 'T ≈ 2π√(L/g)  (small θ)', 'E = ½mv² + mgh'],
  },
  'double-pendulum': {
    title: 'Double Pendulum',
    text: 'Two pendulums joined end to end: fully deterministic yet chaotic — a tiny change of θ₀ gives a completely different path, while total energy stays constant.',
    eqs: ['E = Σ ½mᵢvᵢ² + mᵢ g hᵢ = const', 'no closed-form period (chaotic)'],
  },
  'cart-pendulum': {
    title: 'Cart Pendulum',
    text: 'A pendulum hangs from a cart on a frictionless track: no horizontal external force acts, so the horizontal momentum of cart + bob is conserved.',
    eqs: ['p_x = M·v_cart + m·v_bob,x = const', 'ω² ≈ g(M + m)/(M·L)  (small θ)'],
  },
  spring: {
    title: 'Spring–Mass Oscillator',
    text: "A mass on a Hooke's-law spring with viscous damping c; gravity only shifts the equilibrium down by mg/k.",
    eqs: ['m·x¨ = −k·x − c·x˙', 'T = 2π√(m/k)', 'PE = ½k·x²  (about equilibrium)'],
  },
  'coupled-springs': {
    title: 'Coupled Springs',
    text: 'Two masses and two springs in series: the motion is a superposition of two normal modes with different frequencies, so it is generally not periodic.',
    eqs: ['M·x¨ = −K·x', 'det(K − ω²M) = 0 → ω₁, ω₂'],
  },
  billiards: {
    title: 'Collisions (Billiards)',
    text: 'Momentum is exchanged in every ball–ball collision; with restitution e < 1 each impact turns some kinetic energy into heat (the felt drag and rails also remove energy/momentum).',
    eqs: ['m₁u₁ + m₂u₂ = m₁v₁ + m₂v₂', 'e = −(v₂ − v₁)/(u₂ − u₁)'],
  },
  nbody: {
    title: 'Orbits (Central Gravity)',
    text: "Planets start on circular orbits around a fixed star and move under its inverse-square pull (planet–planet attraction is neglected).",
    eqs: ['F = G·M·m / r²', 'v_circ = √(GM/r),  T = 2π√(r³/GM)', 'E = ½mv² − GMm/r'],
  },
  launcher: {
    title: 'Projectile Launcher',
    text: 'With no air resistance the horizontal velocity stays constant while gravity decelerates the vertical velocity uniformly, giving a parabola.',
    eqs: ['R = v²·sin2θ / g', 'H = v²·sin²θ / 2g', 'T = 2v·sinθ / g'],
  },
  incline: {
    title: 'Inclined Plane with Friction',
    text: 'The block slips only when the down-slope pull mg·sinθ beats the maximum friction μ·mg·cosθ, i.e. when tanθ > μ (one coefficient is used for static and kinetic friction).',
    eqs: ['a = g(sinθ − μ·cosθ)', 'slips if tanθ > μ'],
  },
}

export const PHASE_LABELS = {
  pendulum: ['θ (rad)', 'ω (rad/s)'],
  'double-pendulum': ['θ₁ (rad)', 'ω₁ (rad/s)'],
  'cart-pendulum': ['θ (rad)', 'ω (rad/s)'],
  spring: ['x (m)', 'v (m/s)'],
  'coupled-springs': ['x₁ (m)', 'v₁ (m/s)'],
  billiards: ['cue x (m)', 'cue vₓ (m/s)'],
  nbody: ['r₁ (m)', 'v_r (m/s)'],
  launcher: ['y (m)', 'v_y (m/s)'],
  incline: ['s (m)', 'v (m/s)'],
}

// --- formatting ---
const fin = (v) => typeof v === 'number' && Number.isFinite(v)
export const fmt = (v, d = 2, unit = '') => (fin(v) ? `${v.toFixed(d)}${unit ? ' ' + unit : ''}` : '—')
const deg = (rad) => (fin(rad) ? `${(rad * DEG).toFixed(1)}°` : '—')
const pct = (a, b) => (fin(a) && fin(b) && Math.abs(b) > 1e-9 ? `${(((a - b) / b) * 100).toFixed(1)} %` : '')

// --- theory helpers ---
export const pendulumPeriods = (L, g, theta0) => {
  if (!(g > 0)) return { small: NaN, exact: NaN }
  const small = TAU * Math.sqrt(L / g)
  // physical pendulum with a solid bob (I = mL² + ⅖mr²), exact for amplitude θ₀
  const phys = TAU * Math.sqrt((L * L + 0.4 * BOB_R * BOB_R) / (g * L))
  return { small, exact: phys / agm(1, Math.cos(Math.abs(theta0) / 2)) }
}

const cartPendulumPeriod = (L, g, m, M) => {
  if (!(g > 0)) return NaN
  const Ic = 0.4 * m * BOB_R * BOB_R
  // linearised: [[M+m, mL], [mL, mL²+Ic]]·q¨ + [[0,0],[0,mgL]]·q = 0
  const w2 = (m * g * L * (M + m)) / ((M + m) * (m * L * L + Ic) - m * m * L * L)
  return TAU / Math.sqrt(w2)
}

const springPeriods = (m, k, c) => {
  const w0 = Math.sqrt(k / m)
  const gamma = c / (2 * m)
  return { T: TAU / w0, Td: gamma < w0 ? TAU / Math.sqrt(w0 * w0 - gamma * gamma) : NaN, over: gamma >= w0 }
}

const normalModes = (m1, m2, k1, k2) => {
  // m1·m2·ω⁴ − (m1·k2 + m2·(k1 + k2))·ω² + k1·k2 = 0
  const a = m1 * m2
  const b = -(m1 * k2 + m2 * (k1 + k2))
  const c = k1 * k2
  const disc = Math.sqrt(Math.max(0, b * b - 4 * a * c))
  const w2a = (-b - disc) / (2 * a)
  const w2b = (-b + disc) / (2 * a)
  return [TAU / Math.sqrt(w2a), TAU / Math.sqrt(w2b)]
}

/**
 * Rows for the readout table: { label, value, tone } with tone 'theory' | 'measured' | undefined.
 * `snap` is the 10 Hz telemetry snapshot, `p` the current UI parameters.
 */
export const buildReadouts = (setup, snap, p) => {
  const ex = snap.extra
  const rows = []
  const add = (label, value, tone) => rows.push({ label, value, tone })
  const measuredPeriod = (theory) => {
    if (!fin(snap.period)) return add('Period (measured)', snap.started ? 'timing…' : '—', 'measured')
    add('Period (measured)', `${snap.period.toFixed(3)} s ${pct(snap.period, theory) ? `(${pct(snap.period, theory)} vs theory)` : ''}`, 'measured')
  }

  switch (setup) {
    case 'pendulum': {
      const { small, exact } = pendulumPeriods(p.length, p.gravity, p.theta0)
      add('θ', deg(ex.theta))
      add('ω', fmt(ex.omega, 3, 'rad/s'))
      measuredPeriod(exact)
      add('T theory 2π√(L/g)', fmt(small, 3, 's'), 'theory')
      add(`T theory at θ₀ = ${(p.theta0 * DEG).toFixed(0)}° (solid bob)`, fmt(exact, 3, 's'), 'theory')
      break
    }
    case 'double-pendulum':
      add('θ₁ / θ₂', `${deg(ex.theta1)} / ${deg(ex.theta2)}`)
      add('ω₁ / ω₂', `${fmt(ex.omega1, 2)} / ${fmt(ex.omega2, 2)} rad/s`)
      add('Period', 'none — chaotic', 'theory')
      break
    case 'cart-pendulum': {
      const T = cartPendulumPeriod(p.length, p.gravity, p.mass, p.mass2)
      add('θ', deg(ex.theta))
      add('ω', fmt(ex.omega, 3, 'rad/s'))
      add('Cart x / vₓ', `${fmt(ex.cartX, 2, 'm')} / ${fmt(ex.cartV, 2, 'm/s')}`)
      add('Total pₓ (conserved)', fmt(ex.momentumX, 4, 'kg·m/s'))
      measuredPeriod(T)
      add('T theory (small θ)', fmt(T, 3, 's'), 'theory')
      break
    }
    case 'spring': {
      const { T, Td, over } = springPeriods(p.mass, p.stiffness, p.damping)
      add('Displacement x', fmt(ex.x, 3, 'm'))
      add('Velocity v', fmt(ex.v, 3, 'm/s'))
      measuredPeriod(p.damping > 0 ? Td : T)
      add('T theory 2π√(m/k)', fmt(T, 3, 's'), 'theory')
      if (p.damping > 0) add('T damped 2π/√(ω₀² − γ²)', over ? 'overdamped' : fmt(Td, 3, 's'), 'theory')
      break
    }
    case 'coupled-springs': {
      const [Ta, Tb] = normalModes(p.mass, p.mass2, p.stiffness, p.stiffness2)
      add('x₁ / x₂', `${fmt(ex.x1, 3)} / ${fmt(ex.x2, 3)} m`)
      add('v₁ / v₂', `${fmt(ex.v1, 3)} / ${fmt(ex.v2, 3)} m/s`)
      add('Normal-mode periods', `${fmt(Ta, 3)} s, ${fmt(Tb, 3)} s`, 'theory')
      add('Period (measured)', 'n/a — mixture of two modes', 'measured')
      break
    }
    case 'billiards':
      add('Total |p|', fmt(ex.momentum, 3, 'kg·m/s'))
      add('Total KE', snap.started ? fmt(snap.ke, 2, 'J') : '—')
      add('KE change since break', fin(snap.drift) ? `${snap.drift.toFixed(1)} %` : '—', 'measured')
      add('Restitution e', fmt(p.restitution, 2), 'theory')
      break
    case 'nbody': {
      const GM = p.gravityConstant * 100
      add('Bodies', fin(ex.count) ? `${ex.count} (1 star + ${ex.count - 1} planets)` : '4 (1 star + 3 planets)')
      add('Total energy', snap.started ? fmt(snap.total, 2, 'J') : '—')
      add('Planet 1 radius r', fmt(ex.r1, 2, 'm'))
      add('Planet 1 orbit T = 2π√(r³/GM)', fmt(TAU * Math.sqrt(512 / GM), 2, 's'), 'theory')
      break
    }
    case 'launcher': {
      const a = p.launch.id ? p.launch.angle : p.launchAngle
      const v = p.launch.id ? p.launch.speed : p.launchSpeed
      const th = projectileTheory(v, a, p.gravity)
      add('Launch', `${v.toFixed(1)} m/s at ${a.toFixed(0)}°`)
      if (!ex.launched) {
        add('Status', 'press Launch', 'measured')
      } else {
        add('Position x / y', `${fmt(ex.x, 2)} / ${fmt(ex.y, 2)} m`)
        add('Range R', ex.landed ? `${fmt(ex.range, 3, 'm')} ${pct(ex.range, th.R) ? `(${pct(ex.range, th.R)})` : ''}` : 'in flight…', 'measured')
        add('Max height H', ex.landed ? `${fmt(ex.maxH, 3, 'm')} ${pct(ex.maxH, th.H) ? `(${pct(ex.maxH, th.H)})` : ''}` : fmt(ex.liveMaxH, 2, 'm'), 'measured')
        add('Time of flight', ex.landed ? `${fmt(ex.tof, 3, 's')} ${pct(ex.tof, th.T) ? `(${pct(ex.tof, th.T)})` : ''}` : '…', 'measured')
      }
      add('Theory R / H / T', `${fmt(th.R, 2)} m / ${fmt(th.H, 2)} m / ${fmt(th.T, 2)} s`, 'theory')
      add('Air resistance', 'none (vacuum)', 'theory')
      break
    }
    case 'incline': {
      const th = inclineTheory(p.rampAngle, p.mu, p.gravity)
      const rad = p.rampAngle / DEG
      add('tanθ vs μ', `${Math.tan(rad).toFixed(3)} vs ${p.mu.toFixed(2)}`)
      add('Down-slope speed', fmt(ex.u, 3, 'm/s'))
      let meas = '—'
      if (snap.started) {
        if (!ex.onRamp) meas = fin(ex.aMeas) ? `${ex.aMeas.toFixed(3)} m/s² (left ramp)` : 'left ramp'
        else if (fin(ex.aMeas) && Math.abs(ex.aMeas) < 0.02 && Math.abs(ex.u) < 0.02) meas = 'static (holding)'
        else meas = fin(ex.aMeas) ? `${ex.aMeas.toFixed(3)} m/s²` : 'measuring…'
      }
      add('Acceleration (measured)', meas, 'measured')
      add('Theory a = g(sinθ − μcosθ)', th.slips ? `${th.a.toFixed(3)} m/s²` : 'static — friction holds', 'theory')
      if (snap.started && fin(snap.E0) && ex.onRamp) {
        const theoryHeat = p.mu * p.mass * p.gravity * Math.cos(rad) * (ex.sSince || 0)
        add('Heat from friction E₀ − E', fmt(snap.E0 - snap.total, 2, 'J'), 'measured')
        add('Theory μmg·cosθ·s', fmt(theoryHeat, 2, 'J'), 'theory')
      }
      break
    }
    default:
      break
  }
  return rows
}

// Shared, allocation-free telemetry store for the 3D physics sandbox.
//
// Data flow (no React state on the hot path):
//   cannon worker --(api.*.subscribe)--> per-body holder objects (plain mutable objects)
//   setup useFrame --(once per physics frame)--> recordSample(tel, ...) writes scalars + ring buffer
//   TelemetryReadout (10 Hz setInterval) --> takeSnapshot(tel) --> React state
//   TelemetryChart (own rAF loop) --> reads the ring buffer directly
//
// Time base: `tel.clockT` is the cannon world's own simulated time, read from a kinematic
// "clock" body moving at exactly 1 m/s (see SimClock). It is therefore immune to dropped
// frames, the provider's maxSubSteps cap and the time-scale control.

export const HISTORY_CAP = 2048 // >10 s of samples even on a 165 Hz display
export const CHART_WINDOW = 10 // seconds shown in the energy chart

const createHistory = () => ({
  n: 0,
  head: 0, // index of the next write
  t: new Float64Array(HISTORY_CAP),
  ke: new Float32Array(HISTORY_CAP),
  pe: new Float32Array(HISTORY_CAP),
  tot: new Float32Array(HISTORY_CAP),
  px: new Float32Array(HISTORY_CAP),
  pv: new Float32Array(HISTORY_CAP),
})

const createPeriodDetector = () => ({
  prevVal: NaN,
  prevT: NaN,
  lastCross: NaN,
  minSince: 0,
  last: NaN, // most recent measured period (s)
  count: 0, // number of measured periods since the last rebase
})

export const createTelemetry = () => ({
  clockT: null, // cannon world time (s) of the latest frame message
  lastClock: null, // clockT of the latest recorded sample
  t0: null, // clockT of the first sample after a reset
  t: 0, // elapsed simulated time since reset
  ke: 0,
  pe: 0,
  total: 0,
  E0: null, // baseline energy for drift (re-taken on rebase)
  drift: NaN, // (E - E0)/|E0| in %
  px: 0, // phase-space coordinate (θ or x)
  pv: 0, // phase-space velocity (ω or v)
  extra: {}, // setup-specific scalar readouts (mutated in place)
  hist: createHistory(),
  period: createPeriodDetector(),
  seq: 0, // increments on every recorded sample (chart redraw trigger)
  epoch: 0, // increments on every reset (chart/readout clear trigger)
})

// Full reset: new setup, re-keyed bodies, Reset button, new launch, etc.
export const resetTelemetry = (tel) => {
  tel.lastClock = null
  tel.t0 = null
  tel.t = 0
  tel.ke = 0
  tel.pe = 0
  tel.total = 0
  tel.E0 = null
  tel.drift = NaN
  tel.px = 0
  tel.pv = 0
  tel.extra = {}
  tel.hist.n = 0
  tel.hist.head = 0
  tel.period = createPeriodDetector()
  tel.seq++
  tel.epoch++
}

// Soft reset after a live parameter change (mass, k, g, G, μ…): the energy function itself
// changed, so take a new drift baseline and restart period timing, but keep the history.
export const rebaseTelemetry = (tel) => {
  tel.E0 = null
  tel.drift = NaN
  tel.period = createPeriodDetector()
}

// Returns the new physics time if a fresh physics frame arrived since `lastSeen`, else null.
export const freshClock = (tel, lastSeen) => {
  const c = tel.clockT
  if (c === null || c === lastSeen) return null
  return c
}

// Upward zero crossings of `osc` (θ or x) give one period each. Linear interpolation between
// samples; a small hysteresis (the signal must dip below -eps between crossings) rejects noise
// around a nearly stopped oscillator.
const detectPeriod = (pd, t, val, eps) => {
  if (Number.isNaN(val)) return
  if (!Number.isNaN(pd.prevVal)) {
    if (val < pd.minSince) pd.minSince = val
    if (pd.prevVal < 0 && val >= 0 && pd.minSince < -eps) {
      const tc = pd.prevT + ((0 - pd.prevVal) * (t - pd.prevT)) / (val - pd.prevVal)
      if (!Number.isNaN(pd.lastCross)) {
        pd.last = tc - pd.lastCross
        pd.count++
      }
      pd.lastCross = tc
      pd.minSince = 0
    }
  }
  pd.prevVal = val
  pd.prevT = t
}

/**
 * Record one sample. `clock` must come from freshClock().
 * osc: signed oscillation coordinate for period timing (NaN to disable).
 */
export const recordSample = (tel, clock, ke, pe, px, pv, osc = NaN, oscEps = 1e-3) => {
  if (tel.lastClock !== null && clock < tel.lastClock) {
    // A new cannon world (time went backwards) — never mix two worlds in one trace.
    resetTelemetry(tel)
  }
  if (tel.t0 === null) tel.t0 = clock
  tel.lastClock = clock
  const t = clock - tel.t0
  const total = ke + pe
  tel.t = t
  tel.ke = ke
  tel.pe = pe
  tel.total = total
  tel.px = px
  tel.pv = pv
  if (tel.E0 === null) tel.E0 = total
  tel.drift = Math.abs(tel.E0) > 1e-9 ? ((total - tel.E0) / Math.abs(tel.E0)) * 100 : NaN

  detectPeriod(tel.period, t, osc, oscEps)

  const h = tel.hist
  const i = h.head
  h.t[i] = t
  h.ke[i] = ke
  h.pe[i] = pe
  h.tot[i] = total
  h.px[i] = px
  h.pv[i] = pv
  h.head = (i + 1) % HISTORY_CAP
  if (h.n < HISTORY_CAP) h.n++
  tel.seq++
}

export const takeSnapshot = (tel) => ({
  started: tel.t0 !== null,
  t: tel.t,
  ke: tel.ke,
  pe: tel.pe,
  total: tel.total,
  E0: tel.E0,
  drift: tel.drift,
  period: tel.period.last,
  periodCount: tel.period.count,
  extra: { ...tel.extra },
  epoch: tel.epoch,
})

// --- small math helpers shared by the setups (allocation-free) ---

// Rotate the local vector (lx, ly, lz) by quaternion q = [x, y, z, w]; writes into out.
export const rotateByQuat = (q, lx, ly, lz, out) => {
  const [qx, qy, qz, qw] = q
  // t = 2 * cross(q.xyz, v)
  const tx = 2 * (qy * lz - qz * ly)
  const ty = 2 * (qz * lx - qx * lz)
  const tz = 2 * (qx * ly - qy * lx)
  out[0] = lx + qw * tx + (qy * tz - qz * ty)
  out[1] = ly + qw * ty + (qz * tx - qx * tz)
  out[2] = lz + qw * tz + (qx * ty - qy * tx)
  return out
}

export const sq3 = (v) => v[0] * v[0] + v[1] * v[1] + v[2] * v[2]

// Planar pendulum angle from the downward vertical (+ toward +x) and its rate, from the
// relative position (dx, dy) and relative velocity (vx, vy) of bob w.r.t. pivot.
export const pendulumAngle = (dx, dy) => Math.atan2(dx, -dy)
export const pendulumOmega = (dx, dy, vx, vy) => {
  const r2 = dx * dx + dy * dy
  return r2 > 1e-12 ? (dx * vy - dy * vx) / r2 : 0
}

// Arithmetic–geometric mean: exact large-amplitude pendulum period T = T0 / AGM(1, cos(θ0/2))
export const agm = (a, b) => {
  for (let i = 0; i < 12; i++) {
    const an = (a + b) / 2
    b = Math.sqrt(a * b)
    a = an
  }
  return a
}

import React, { memo, useState } from 'react'
import { useBox, useSphere, useContactMaterial } from '@react-three/cannon'
import { Html } from '@react-three/drei'
import { useBodyState, useSampler, TrailLine, PHYSICS_STEP } from './sceneUtils'
import { recordSample, sq3 } from './telemetry'

const DEG = Math.PI / 180
const NO_DAMPING = { linearDamping: 0, angularDamping: 0 }

// ============================================================================
// Projectile Launcher
// ============================================================================
export const PROJ_RADIUS = 0.25
const PROJ_MASS = 1
const PROJ_INERTIA = 0.4 * PROJ_RADIUS * PROJ_RADIUS * PROJ_MASS
// Launch point = ball centre just above the floor. Landing is timed when the centre returns
// to this same height, which is exactly what R = v²·sin2θ/g describes.
export const LAUNCH_ORIGIN = [0, PROJ_RADIUS + 0.01, 0]

export const projectileTheory = (speed, angleDeg, g) => {
  const th = angleDeg * DEG
  if (g <= 0) return { R: Infinity, H: Infinity, T: Infinity }
  return {
    R: (speed * speed * Math.sin(2 * th)) / g,
    H: (speed * speed * Math.sin(th) ** 2) / (2 * g),
    T: (2 * speed * Math.sin(th)) / g,
  }
}

const LauncherModel = ({ angleDeg }) => (
  <group position={LAUNCH_ORIGIN}>
    <mesh position={[0, -0.12, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.1, 0.24, 1.1]} />
      <meshStandardMaterial color="#2a3240" roughness={0.5} metalness={0.5} />
    </mesh>
    <group rotation={[0, 0, angleDeg * DEG]}>
      {/* barrel along +x of this group (cylinder axis is +y, so rotate it by -90°) */}
      <mesh position={[0.45, 0, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.32, 0.36, 1.3, 24, 1, true]} />
        <meshStandardMaterial color="#8fa3bf" roughness={0.35} metalness={0.8} side={2} />
      </mesh>
    </group>
  </group>
)

const RING_ROT = [-Math.PI / 2, 0, 0]
const TheoryMarkers = ({ R, H }) => {
  if (!Number.isFinite(R) || R <= 0.05) return null
  return (
    <group>
      <mesh position={[R, 0.02, 0]} rotation={RING_ROT}>
        <ringGeometry args={[0.35, 0.5, 40]} />
        <meshBasicMaterial color="#ffd23f" transparent opacity={0.85} />
      </mesh>
      <mesh position={[R / 2, LAUNCH_ORIGIN[1] + H, 0]}>
        <sphereGeometry args={[0.08, 12, 12]} />
        <meshBasicMaterial color="#ffd23f" />
      </mesh>
      <Html position={[R, 0.6, 0]} center className="adv3d-tag">theory R = {R.toFixed(2)} m</Html>
      <Html position={[R / 2, LAUNCH_ORIGIN[1] + H + 0.6, 0]} center className="adv3d-tag">theory H = {H.toFixed(2)} m</Html>
    </group>
  )
}

// One body per launch (re-keyed by launch.id). id 0 = waiting on the launcher (static).
const ProjectileBall = ({ launch, gravity, telemetry }) => {
  const launched = launch.id > 0
  const [vel] = useState(() => {
    const th = launch.angle * DEG
    return launched ? [launch.speed * Math.cos(th), launch.speed * Math.sin(th), 0] : [0, 0, 0]
  })
  const [ref, api] = useSphere(() => ({
    type: launched ? 'Dynamic' : 'Static',
    mass: launched ? PROJ_MASS : 0,
    position: LAUNCH_ORIGIN,
    velocity: vel,
    args: [PROJ_RADIUS],
    material: { restitution: 0.35, friction: 0.4 },
    ...NO_DAMPING,
  }))
  const ball = useBodyState(api, LAUNCH_ORIGIN, { angular: true, initVel: vel })
  // Flight bookkeeping (plain mutable object, no React state)
  const [m] = useState(() => ({ tL: NaN, prevT: NaN, prevX: 0, prevY: 0, maxH: 0, landed: false }))

  useSampler(launched ? telemetry : null, (clock) => {
    const t = telemetry.t0 === null ? 0 : clock - telemetry.t0
    const [x, y] = ball.p
    const y0 = LAUNCH_ORIGIN[1]
    if (Number.isNaN(m.tL) && ball.v[0] > 1e-6) {
      // Launch instant from this first sample: x(t) = x0 + vx (t − tL), vx is constant in flight
      m.tL = t - (x - LAUNCH_ORIGIN[0]) / ball.v[0]
    }
    if (!m.landed) {
      m.maxH = Math.max(m.maxH, y - y0)
      if (!Number.isNaN(m.prevT) && m.prevY >= y0 && y < y0) {
        const f = (m.prevY - y0) / (m.prevY - y) // interpolate the crossing of launch height
        const tLand = m.prevT + f * (t - m.prevT)
        const xLand = m.prevX + f * (x - m.prevX)
        m.landed = true
        telemetry.extra.range = xLand - LAUNCH_ORIGIN[0]
        telemetry.extra.tof = tLand - m.tL
        telemetry.extra.maxH = m.maxH
      }
    }
    m.prevT = t
    m.prevX = x
    m.prevY = y
    const ex = telemetry.extra
    ex.launched = 1
    ex.landed = m.landed ? 1 : 0
    ex.x = x - LAUNCH_ORIGIN[0]
    ex.y = y - y0
    ex.liveMaxH = m.maxH
    const ke = 0.5 * PROJ_MASS * sq3(ball.v) + 0.5 * PROJ_INERTIA * sq3(ball.w)
    const pe = PROJ_MASS * gravity * (y - y0) // zero at launch height
    recordSample(telemetry, clock, ke, pe, y - y0, ball.v[1])
  })

  return (
    <group>
      <mesh ref={ref} castShadow>
        <sphereGeometry args={[PROJ_RADIUS, 24, 24]} />
        <meshStandardMaterial color="#ff8a3d" roughness={0.3} metalness={0.2} emissive="#ff5a00" emissiveIntensity={0.25} />
      </mesh>
      {launched && <TrailLine target={ref} color="#ffb070" length={1500} rolling={false} minStep={0.05} />}
    </group>
  )
}

export const ProjectileLauncher = memo(({ angleDeg, speed, launch, gravity, telemetry }) => {
  // Before the first launch the theory follows the sliders; afterwards it shows the
  // parameters the ball was actually launched with.
  const a = launch.id ? launch.angle : angleDeg
  const v = launch.id ? launch.speed : speed
  const { R, H } = projectileTheory(v, a, gravity)
  return (
    <group>
      <LauncherModel angleDeg={angleDeg} />
      <TheoryMarkers R={R} H={H} />
      <ProjectileBall key={launch.id} launch={launch} gravity={gravity} telemetry={telemetry} />
    </group>
  )
})
ProjectileLauncher.displayName = 'ProjectileLauncher'

// ============================================================================
// Inclined Plane with Coulomb friction
// ============================================================================
// Friction calibration (verified offline against cannon-es 0.20, the version bundled in the
// worker): cannon combines materials and builds two tangent friction equations per contact,
// but it clamps the friction *impulse* per step at μ_c·|g|·m instead of μ_c·|g|·m·Δt. With a
// single contact point on a ramp tilted by θ the resulting maximum friction force comes out as
// (μ_c / Δt)·m·g·cosθ — i.e. Coulomb friction μ·N with μ = μ_c / Δt. So the contact material
// gets μ_c = μ·Δt (PHYSICS_STEP is fixed, the time-scale control never changes it).
// The block uses a non-rotating sphere collider so there is exactly one contact point
// (a box would get up to four, each with its own friction clamp).
const RAMP_LEN = 12
const RAMP_THICK = 0.5
const RAMP_WIDTH = 3
const BLOCK_HALF = 0.5
const RAMP_MAT = 'incline-ramp'
const BLOCK_MAT = 'incline-block'

export const inclineGeometry = (angleDeg) => {
  const th = angleDeg * DEG
  const c = Math.cos(th)
  const s = Math.sin(th)
  const center = [0, (RAMP_LEN / 2) * s + (RAMP_THICK / 2) * c, 0]
  const up = [c, s, 0] // up-slope unit vector
  const n = [-s, c, 0] // surface normal
  const lift = RAMP_THICK / 2 + BLOCK_HALF
  const s0 = RAMP_LEN / 2 - 1.2 // start position, up-slope from the ramp centre
  const start = [center[0] + s0 * up[0] + lift * n[0], center[1] + s0 * up[1] + lift * n[1], 0]
  const sLow = -RAMP_LEN / 2 + BLOCK_HALF // block centre at the lower end
  const bottomY = center[1] + sLow * up[1] + lift * n[1]
  return { th, center, up, start, slideLength: s0 - sLow, bottomY }
}

export const inclineTheory = (angleDeg, mu, g) => {
  const th = angleDeg * DEG
  const slips = Math.tan(th) > mu
  return { slips, a: slips ? g * (Math.sin(th) - mu * Math.cos(th)) : 0 }
}

export const InclinedPlane = memo(({ angleDeg, mu, mass, gravity, telemetry }) => {
  const [geo] = useState(() => inclineGeometry(angleDeg)) // angle changes re-key this component
  const [rampRef] = useBox(() => ({
    type: 'Static',
    position: geo.center,
    rotation: [0, 0, geo.th],
    args: [RAMP_LEN, RAMP_THICK, RAMP_WIDTH],
    material: RAMP_MAT,
  }))
  const [blockRef, blockApi] = useSphere(() => ({
    mass,
    position: geo.start,
    rotation: [0, 0, geo.th],
    args: [BLOCK_HALF],
    fixedRotation: true,
    material: BLOCK_MAT,
    ...NO_DAMPING,
  }))
  useContactMaterial(RAMP_MAT, BLOCK_MAT, { friction: mu * PHYSICS_STEP, restitution: 0 }, [mu])
  // mass is live (it cancels out of a = g(sinθ − μcosθ), a nice thing to try)
  React.useEffect(() => { blockApi.mass.set(mass) }, [blockApi, mass])

  const block = useBodyState(blockApi, geo.start)
  const [m] = useState(() => ({ sBase: 0, tA: NaN, uA: 0, aMeas: NaN }))

  useSampler(telemetry, (clock) => {
    const t = telemetry.t0 === null ? 0 : clock - telemetry.t0
    const { up, start, slideLength, bottomY } = geo
    const sDown = -((block.p[0] - start[0]) * up[0] + (block.p[1] - start[1]) * up[1])
    const u = -(block.v[0] * up[0] + block.v[1] * up[1]) // down-slope speed
    const onRamp = sDown < slideLength - 0.05
    if (telemetry.E0 === null) {
      // (re)baseline after reset or a live μ/g/mass change
      m.sBase = sDown
      m.tA = NaN
      m.aMeas = NaN
    }
    if (onRamp) {
      if (Number.isNaN(m.tA)) {
        m.tA = t
        m.uA = u
      } else if (t - m.tA > 0.1) {
        m.aMeas = (u - m.uA) / (t - m.tA)
      }
    }
    const ke = 0.5 * mass * sq3(block.v)
    const pe = mass * gravity * (block.p[1] - bottomY) // zero at the bottom of the ramp
    const ex = telemetry.extra
    ex.s = sDown
    ex.u = u
    ex.aMeas = m.aMeas
    ex.onRamp = onRamp ? 1 : 0
    ex.sSince = sDown - m.sBase
    recordSample(telemetry, clock, ke, pe, sDown, u)
  })

  return (
    <group>
      <mesh ref={rampRef} castShadow receiveShadow>
        <boxGeometry args={[RAMP_LEN, RAMP_THICK, RAMP_WIDTH]} />
        <meshStandardMaterial color="#3a4658" roughness={0.75} metalness={0.15} />
      </mesh>
      <mesh ref={blockRef} castShadow receiveShadow>
        <boxGeometry args={[BLOCK_HALF * 2, BLOCK_HALF * 2, BLOCK_HALF * 2]} />
        <meshStandardMaterial color="#ffb020" roughness={0.45} metalness={0.2} />
      </mesh>
    </group>
  )
})
InclinedPlane.displayName = 'InclinedPlane'

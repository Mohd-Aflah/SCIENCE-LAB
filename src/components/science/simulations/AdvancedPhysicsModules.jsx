import React, { memo, useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { useBox, usePlane, useSphere, usePointToPointConstraint, useSpring } from '@react-three/cannon'
import { useBodyState, createBodyState, useSampler, TrailLine, Rod, PHYSICS_STEP, MAX_SUBSTEPS } from './physics3d/sceneUtils'
import { recordSample, rotateByQuat, sq3, pendulumAngle, pendulumOmega } from './physics3d/telemetry'

// Collision groups (cannon bit masks). Everything defaults to group 1 / mask -1.
export const GROUP_DEFAULT = 1
const GROUP_TRACK = 2
const GROUP_BOB = 4

const ORIGIN = [0, 0, 0]
// cannon's default linear/angular damping is 0.01 (a hidden ~2 %/s energy loss). Every body
// that should conserve energy sets both to zero explicitly.
const NO_DAMPING = { linearDamping: 0, angularDamping: 0 }

// Pendulum bob: solid sphere, I = 2/5 m r² about its centre (cannon uses the same inertia).
export const BOB_RADIUS = 0.6
export const BOB_INERTIA_FACTOR = 0.4 * BOB_RADIUS * BOB_RADIUS // × m
const CUBE_INERTIA_FACTOR = 1 / 6 // unit cube: I = m(a² + a²)/12 = m/6

// Cannon body props are only read on mount; push live mass changes to the worker.
export const useLiveMass = (api, mass) => {
  useEffect(() => {
    api.mass.set(mass)
  }, [api, mass])
}

// Invisible infinite ground plane (the visible floor is the shared StudioFloor).
export const GroundBody = memo(() => {
  const [ref] = usePlane(() => ({ rotation: [-Math.PI / 2, 0, 0] }))
  return <group ref={ref} />
})
GroundBody.displayName = 'GroundBody'

const Anchor = ({ anchorRef }) => (
  <mesh ref={anchorRef} castShadow>
    <boxGeometry args={[0.5, 0.5, 0.5]} />
    <meshStandardMaterial color="#e8edf5" roughness={0.4} metalness={0.3} />
  </mesh>
)

// --- 0a. Simple Pendulum ---
// Starts at rest at angle theta0 (rad) from the downward vertical.
export const Pendulum = memo(({ position, color = '#ff2d6f', length, mass, theta0, gravity, telemetry }) => {
  const s = Math.sin(theta0)
  const c = Math.cos(theta0)
  const [bobStart] = useState(() => [position[0] + length * s, position[1] - length * c, position[2]])
  const [anchorRef] = useBox(() => ({ type: 'Static', position, args: [0.5, 0.5, 0.5] }))
  const [bobRef, bobApi] = useSphere(() => ({ mass, position: bobStart, args: [BOB_RADIUS], ...NO_DAMPING }))

  // pivotB = vector from bob centre to the pivot, in the bob's (initially unrotated) frame
  usePointToPointConstraint(anchorRef, bobRef, {
    pivotA: [0, 0, 0],
    pivotB: [-length * s, length * c, 0],
    collideConnected: false
  })
  useLiveMass(bobApi, mass)
  const bob = useBodyState(bobApi, bobStart, { angular: true })

  useSampler(telemetry, (clock) => {
    const dx = bob.p[0] - position[0]
    const dy = bob.p[1] - position[1]
    const th = pendulumAngle(dx, dy)
    const om = pendulumOmega(dx, dy, bob.v[0], bob.v[1])
    const ke = 0.5 * mass * sq3(bob.v) + 0.5 * BOB_INERTIA_FACTOR * mass * sq3(bob.w)
    const pe = mass * gravity * (bob.p[1] - (position[1] - length)) // zero at the lowest point
    telemetry.extra.theta = th
    telemetry.extra.omega = om
    recordSample(telemetry, clock, ke, pe, th, om, th)
  })

  return (
    <group>
      <Anchor anchorRef={anchorRef} />
      <Rod a={position} b={bobRef} />
      <mesh ref={bobRef} castShadow receiveShadow onClick={(e) => { e.stopPropagation(); bobApi.applyImpulse([mass * 3, 0, 0], ORIGIN) }}>
        <sphereGeometry args={[BOB_RADIUS, 32, 32]} />
        <meshStandardMaterial color={color} roughness={0.25} metalness={0.4} />
      </mesh>
      <TrailLine target={bobRef} color={color} length={160} />
    </group>
  )
})
Pendulum.displayName = 'Pendulum'

// --- 0b. Spring-mass ---
const SPRING_REST = 3
export const SpringMass = memo(({ position, color = '#22e4ff', stiffness, damping, mass, x0, gravity, telemetry }) => {
  // Start x0 below the equilibrium stretch mg/k (x0 > 0 = pulled down), at rest.
  const [bobStart] = useState(() => {
    const yEq = position[1] - 0.25 - (SPRING_REST + (mass * gravity) / stiffness) - 0.5
    return [position[0], Math.max(0.6, yEq - x0), position[2]]
  })
  const [anchorRef] = useBox(() => ({ type: 'Static', position, args: [0.5, 0.5, 0.5] }))
  const [bobRef, bobApi] = useBox(() => ({ mass, position: bobStart, args: [1, 1, 1], ...NO_DAMPING }))

  const [, , springApi] = useSpring(anchorRef, bobRef, {
    restLength: SPRING_REST,
    stiffness,
    damping,
    localAnchorA: [0, -0.25, 0],
    localAnchorB: [0, 0.5, 0]
  })

  // Spring/body options are only read on mount — push slider changes live
  useEffect(() => { springApi.setStiffness(stiffness) }, [springApi, stiffness])
  useEffect(() => { springApi.setDamping(damping) }, [springApi, damping])
  useLiveMass(bobApi, mass)
  const bob = useBodyState(bobApi, bobStart, { angular: true, quaternion: true })
  const [tmp] = useState(() => [0, 0, 0])

  useSampler(telemetry, (clock) => {
    // Spring extension from the actual world anchor points (bob may tilt slightly)
    rotateByQuat(bob.q, 0, 0.5, 0, tmp)
    const ax = position[0]
    const ay = position[1] - 0.25
    const bx = bob.p[0] + tmp[0] - ax
    const by = bob.p[1] + tmp[1] - ay
    const bz = bob.p[2] + tmp[2] - position[2]
    const ext = Math.sqrt(bx * bx + by * by + bz * bz) - SPRING_REST
    const extEq = (mass * gravity) / stiffness
    const yEq = position[1] - 0.25 - (SPRING_REST + extEq) - 0.5
    // PE zero at equilibrium: ½k·ext² + mg(y − y_eq) − ½k·ext_eq²  (= ½k·x² exactly)
    const pe = 0.5 * stiffness * ext * ext + mass * gravity * (bob.p[1] - yEq) - 0.5 * stiffness * extEq * extEq
    const ke = 0.5 * mass * sq3(bob.v) + 0.5 * CUBE_INERTIA_FACTOR * mass * sq3(bob.w)
    const x = ext - extEq // displacement from equilibrium, + = below
    const v = -bob.v[1]
    telemetry.extra.x = x
    telemetry.extra.v = v
    recordSample(telemetry, clock, ke, pe, x, v, x, 2e-3)
  })

  return (
    <group>
      <Anchor anchorRef={anchorRef} />
      <Rod a={[position[0], position[1] - 0.25, position[2]]} b={bobRef} color="#22e4ff" />
      <mesh ref={bobRef} castShadow receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={color} roughness={0.3} metalness={0.6} />
      </mesh>
    </group>
  )
})
SpringMass.displayName = 'SpringMass'

// --- 1. Double Pendulum ---
// Both rods start in a straight line at angle theta0 from the vertical, at rest.
export const DoublePendulum = memo(({ position, color1 = '#ff2d6f', color2 = '#22e4ff', length1 = 2, length2 = 2, mass1 = 1, mass2 = 1, theta0 = Math.PI / 2, gravity, telemetry }) => {
  const s = Math.sin(theta0)
  const c = Math.cos(theta0)
  const [starts] = useState(() => {
    const b1 = [position[0] + length1 * s, position[1] - length1 * c, position[2]]
    return [b1, [b1[0] + length2 * s, b1[1] - length2 * c, position[2]]]
  })
  const [anchorRef] = useBox(() => ({ type: 'Static', position, args: [0.5, 0.5, 0.5] }))
  const [bob1Ref, bob1Api] = useSphere(() => ({ mass: mass1, position: starts[0], args: [BOB_RADIUS], ...NO_DAMPING }))
  const [bob2Ref, bob2Api] = useSphere(() => ({ mass: mass2, position: starts[1], args: [BOB_RADIUS], ...NO_DAMPING }))

  // collideConnected: false — the bobs overlap when a rod is shorter than 1.2 m,
  // and contact between constrained bodies makes the solver jitter/explode.
  usePointToPointConstraint(anchorRef, bob1Ref, {
    pivotA: [0, 0, 0],
    pivotB: [-length1 * s, length1 * c, 0],
    collideConnected: false
  })

  usePointToPointConstraint(bob1Ref, bob2Ref, {
    pivotA: [0, 0, 0],
    pivotB: [-length2 * s, length2 * c, 0],
    collideConnected: false
  })

  useLiveMass(bob1Api, mass1)
  useLiveMass(bob2Api, mass2)
  const b1 = useBodyState(bob1Api, starts[0], { angular: true })
  const b2 = useBodyState(bob2Api, starts[1], { angular: true })

  useSampler(telemetry, (clock) => {
    const dx1 = b1.p[0] - position[0]
    const dy1 = b1.p[1] - position[1]
    const dx2 = b2.p[0] - b1.p[0]
    const dy2 = b2.p[1] - b1.p[1]
    const th1 = pendulumAngle(dx1, dy1)
    const th2 = pendulumAngle(dx2, dy2)
    const om1 = pendulumOmega(dx1, dy1, b1.v[0], b1.v[1])
    const om2 = pendulumOmega(dx2, dy2, b2.v[0] - b1.v[0], b2.v[1] - b1.v[1])
    const ke = 0.5 * mass1 * sq3(b1.v) + 0.5 * mass2 * sq3(b2.v) +
      0.5 * BOB_INERTIA_FACTOR * (mass1 * sq3(b1.w) + mass2 * sq3(b2.w))
    // zero at the hanging-straight-down configuration
    const pe = mass1 * gravity * (b1.p[1] - (position[1] - length1)) +
      mass2 * gravity * (b2.p[1] - (position[1] - length1 - length2))
    const ex = telemetry.extra
    ex.theta1 = th1
    ex.theta2 = th2
    ex.omega1 = om1
    ex.omega2 = om2
    recordSample(telemetry, clock, ke, pe, th1, om1)
  })

  return (
    <group>
      <Anchor anchorRef={anchorRef} />
      <Rod a={position} b={bob1Ref} />
      <Rod a={bob1Ref} b={bob2Ref} />
      <mesh ref={bob1Ref} castShadow receiveShadow onClick={(e) => { e.stopPropagation(); bob1Api.applyImpulse([mass1 * 5, 0, 0], ORIGIN) }}>
        <sphereGeometry args={[BOB_RADIUS, 32, 32]} />
        <meshStandardMaterial color={color1} roughness={0.25} metalness={0.4} />
      </mesh>
      <mesh ref={bob2Ref} castShadow receiveShadow onClick={(e) => { e.stopPropagation(); bob2Api.applyImpulse([mass2 * 5, 0, 0], ORIGIN) }}>
        <sphereGeometry args={[BOB_RADIUS, 32, 32]} />
        <meshStandardMaterial color={color2} roughness={0.25} metalness={0.4} />
      </mesh>
      <TrailLine target={bob1Ref} color={color1} length={120} opacity={0.5} />
      <TrailLine target={bob2Ref} color={color2} length={360} />
    </group>
  )
})
DoublePendulum.displayName = 'DoublePendulum'

// --- 2. Cart Pendulum ---
// Frictionless materials: cannon multiplies the two bodies' friction coefficients when both
// are set (≥ 0), so 0 on both gives an ideal frictionless track.
const FRICTIONLESS = { friction: 0, restitution: 0 }

export const CartPendulum = memo(({ position, cartMass = 2, pendulumMass = 1, length = 3, theta0 = Math.PI / 6, gravity, telemetry }) => {
  // The cart rides on a static track. Cannon has no prismatic joint, so the cart is a
  // dynamic box with fixed rotation and its motion locked to the X/Y plane.
  const s = Math.sin(theta0)
  const c = Math.cos(theta0)
  // Cart resting exactly on the track top (track top = position.y, cart half-height 0.5)
  const [starts] = useState(() => {
    const cart = [position[0], position[1] + 0.5, position[2]]
    return [cart, [cart[0] + length * s, cart[1] - length * c, cart[2]]]
  })

  // Track: only collides with the cart (not the swinging bob)
  const [trackRef] = useBox(() => ({
    type: 'Static',
    position: [position[0], position[1] - 0.5, position[2]],
    args: [20, 1, 1],
    material: FRICTIONLESS,
    collisionFilterGroup: GROUP_TRACK,
    collisionFilterMask: GROUP_DEFAULT
  }))

  // Cart
  const [cartRef, cartApi] = useBox(() => ({
    mass: cartMass,
    position: starts[0],
    args: [2, 1, 1],
    material: FRICTIONLESS,
    ...NO_DAMPING,
    linearFactor: [1, 1, 0],
    fixedRotation: true // keep it from tumbling
  }))

  // Pendulum Bob: passes through the track, still lands on the ground
  const [bobRef, bobApi] = useSphere(() => ({
    mass: pendulumMass,
    position: starts[1],
    args: [BOB_RADIUS],
    ...NO_DAMPING,
    collisionFilterGroup: GROUP_BOB,
    collisionFilterMask: GROUP_DEFAULT
  }))

  // Attach pendulum to cart
  usePointToPointConstraint(cartRef, bobRef, {
    pivotA: [0, 0, 0],
    pivotB: [-length * s, length * c, 0],
    collideConnected: false
  })

  useLiveMass(cartApi, cartMass)
  useLiveMass(bobApi, pendulumMass)
  const cart = useBodyState(cartApi, starts[0])
  const bob = useBodyState(bobApi, starts[1], { angular: true })

  useSampler(telemetry, (clock) => {
    const dx = bob.p[0] - cart.p[0]
    const dy = bob.p[1] - cart.p[1]
    const th = pendulumAngle(dx, dy)
    const om = pendulumOmega(dx, dy, bob.v[0] - cart.v[0], bob.v[1] - cart.v[1])
    const ke = 0.5 * cartMass * sq3(cart.v) + 0.5 * pendulumMass * sq3(bob.v) +
      0.5 * BOB_INERTIA_FACTOR * pendulumMass * sq3(bob.w)
    const pe = pendulumMass * gravity * (bob.p[1] - (starts[0][1] - length)) +
      cartMass * gravity * (cart.p[1] - starts[0][1])
    const ex = telemetry.extra
    ex.theta = th
    ex.omega = om
    ex.cartX = cart.p[0] - starts[0][0]
    ex.cartV = cart.v[0]
    ex.momentumX = cartMass * cart.v[0] + pendulumMass * bob.v[0]
    recordSample(telemetry, clock, ke, pe, th, om, th)
  })

  return (
    <group>
      <mesh ref={trackRef} receiveShadow>
        <boxGeometry args={[20, 1, 1]} />
        <meshStandardMaterial color="#2a3240" roughness={0.6} metalness={0.4} />
      </mesh>
      <mesh ref={cartRef} castShadow onClick={(e) => { e.stopPropagation(); cartApi.applyImpulse([cartMass * 3, 0, 0], ORIGIN) }}>
        <boxGeometry args={[2, 1, 1]} />
        <meshStandardMaterial color="#19e68c" roughness={0.35} metalness={0.3} />
      </mesh>
      <Rod a={cartRef} b={bobRef} />
      <mesh ref={bobRef} castShadow receiveShadow onClick={(e) => { e.stopPropagation(); bobApi.applyImpulse([pendulumMass * 3, 0, 0], ORIGIN) }}>
        <sphereGeometry args={[BOB_RADIUS, 32, 32]} />
        <meshStandardMaterial color="#ff2d9a" roughness={0.25} metalness={0.4} />
      </mesh>
      <TrailLine target={bobRef} color="#ff2d9a" length={200} />
    </group>
  )
})
CartPendulum.displayName = 'CartPendulum'

// --- 3. Coupled Springs ---
// anchor —k1— m1 —k2— m2, hanging vertically. Mass 1 starts x0 below its equilibrium.
export const CoupledSprings = memo(({ position, mass1 = 1, mass2 = 1, stiffness1 = 100, stiffness2 = 100, damping = 1, x0 = 1, gravity, telemetry }) => {
  const eq = (m1, m2, k1, k2) => {
    const e1 = ((m1 + m2) * gravity) / k1
    const e2 = (m2 * gravity) / k2
    const y1 = position[1] - 0.25 - (SPRING_REST + e1) - 0.5
    const y2 = y1 - 0.5 - (SPRING_REST + e2) - 0.5
    return { e1, e2, y1, y2 }
  }
  const [starts] = useState(() => {
    const q = eq(mass1, mass2, stiffness1, stiffness2)
    return [[position[0], Math.max(2.2, q.y1 - x0), position[2]], [position[0], Math.max(0.6, q.y2), position[2]]]
  })
  const [anchorRef] = useBox(() => ({ type: 'Static', position, args: [0.5, 0.5, 0.5] }))
  const [mass1Ref, mass1Api] = useBox(() => ({ mass: mass1, position: starts[0], args: [1, 1, 1], ...NO_DAMPING }))
  const [mass2Ref, mass2Api] = useBox(() => ({ mass: mass2, position: starts[1], args: [1, 1, 1], ...NO_DAMPING }))

  const [, , spring1] = useSpring(anchorRef, mass1Ref, {
    restLength: SPRING_REST, stiffness: stiffness1, damping,
    localAnchorA: [0, -0.25, 0], localAnchorB: [0, 0.5, 0]
  })

  const [, , spring2] = useSpring(mass1Ref, mass2Ref, {
    restLength: SPRING_REST, stiffness: stiffness2, damping,
    localAnchorA: [0, -0.5, 0], localAnchorB: [0, 0.5, 0]
  })

  // Spring options are only read on mount — push slider changes live
  useEffect(() => { spring1.setStiffness(stiffness1) }, [spring1, stiffness1])
  useEffect(() => { spring2.setStiffness(stiffness2) }, [spring2, stiffness2])
  useEffect(() => {
    spring1.setDamping(damping)
    spring2.setDamping(damping)
  }, [spring1, spring2, damping])
  useLiveMass(mass1Api, mass1)
  useLiveMass(mass2Api, mass2)
  const b1 = useBodyState(mass1Api, starts[0], { angular: true, quaternion: true })
  const b2 = useBodyState(mass2Api, starts[1], { angular: true, quaternion: true })
  const [tmp] = useState(() => ({ t1: [0, 0, 0], b1: [0, 0, 0], t2: [0, 0, 0] }))

  useSampler(telemetry, (clock) => {
    rotateByQuat(b1.q, 0, 0.5, 0, tmp.t1)
    rotateByQuat(b1.q, 0, -0.5, 0, tmp.b1)
    rotateByQuat(b2.q, 0, 0.5, 0, tmp.t2)
    // spring 1: anchor bottom → mass 1 top
    let dx = b1.p[0] + tmp.t1[0] - position[0]
    let dy = b1.p[1] + tmp.t1[1] - (position[1] - 0.25)
    let dz = b1.p[2] + tmp.t1[2] - position[2]
    const ext1 = Math.sqrt(dx * dx + dy * dy + dz * dz) - SPRING_REST
    // spring 2: mass 1 bottom → mass 2 top
    dx = b2.p[0] + tmp.t2[0] - (b1.p[0] + tmp.b1[0])
    dy = b2.p[1] + tmp.t2[1] - (b1.p[1] + tmp.b1[1])
    dz = b2.p[2] + tmp.t2[2] - (b1.p[2] + tmp.b1[2])
    const ext2 = Math.sqrt(dx * dx + dy * dy + dz * dz) - SPRING_REST
    const q = eq(mass1, mass2, stiffness1, stiffness2)
    const pe = 0.5 * stiffness1 * ext1 * ext1 + 0.5 * stiffness2 * ext2 * ext2 +
      mass1 * gravity * (b1.p[1] - q.y1) + mass2 * gravity * (b2.p[1] - q.y2) -
      (0.5 * stiffness1 * q.e1 * q.e1 + 0.5 * stiffness2 * q.e2 * q.e2)
    const ke = 0.5 * mass1 * sq3(b1.v) + 0.5 * mass2 * sq3(b2.v) +
      0.5 * CUBE_INERTIA_FACTOR * (mass1 * sq3(b1.w) + mass2 * sq3(b2.w))
    const x1 = q.y1 - b1.p[1] // + = below equilibrium
    const v1 = -b1.v[1]
    const ex = telemetry.extra
    ex.x1 = x1
    ex.x2 = q.y2 - b2.p[1]
    ex.v1 = v1
    ex.v2 = -b2.v[1]
    recordSample(telemetry, clock, ke, pe, x1, v1)
  })

  return (
    <group>
      <Anchor anchorRef={anchorRef} />
      <Rod a={[position[0], position[1] - 0.25, position[2]]} b={mass1Ref} color="#22e4ff" />
      <Rod a={mass1Ref} b={mass2Ref} color="#ff4dff" />
      <mesh ref={mass1Ref} castShadow receiveShadow onClick={(e) => { e.stopPropagation(); mass1Api.applyImpulse([0, -mass1 * 3, 0], ORIGIN) }}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#22e4ff" roughness={0.3} metalness={0.6} />
      </mesh>
      <mesh ref={mass2Ref} castShadow receiveShadow onClick={(e) => { e.stopPropagation(); mass2Api.applyImpulse([0, -mass2 * 3, 0], ORIGIN) }}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#ff4dff" roughness={0.3} metalness={0.6} />
      </mesh>
    </group>
  )
})
CoupledSprings.displayName = 'CoupledSprings'

// --- 4. Billiards (Elastic Collisions) ---
// cannon-es combines two body materials by multiplying their restitutions, so each body
// gets sqrt(e) to make the effective coefficient of restitution equal the slider value.
const BALL_RADIUS = 0.5
const BALL_INERTIA_FACTOR = 0.4 * BALL_RADIUS * BALL_RADIUS
const BilliardBall = memo(({ position, color, mass = 1, restitution = 0.9, initialVelocity = ORIGIN, holder }) => {
  const [ref, api] = useSphere(() => ({
    mass,
    position,
    velocity: initialVelocity,
    args: [BALL_RADIUS],
    material: { restitution: Math.sqrt(restitution), friction: 0.1 },
    linearDamping: 0.2, // Simulate felt friction
    angularDamping: 0.2
  }))
  useBodyState(api, position, { angular: true }, holder)

  return (
    <mesh ref={ref} castShadow receiveShadow onClick={(e) => { e.stopPropagation(); api.applyImpulse([mass * 15, 0, (Math.random() - 0.5) * 5], ORIGIN) }}>
      <sphereGeometry args={[BALL_RADIUS, 32, 32]} />
      <meshStandardMaterial color={color} roughness={0.1} metalness={0.1} />
    </mesh>
  )
})
BilliardBall.displayName = 'BilliardBall'

const RAILS = [
  { position: [0, 1.5, -5.5], args: [20, 1, 1] },
  { position: [0, 1.5, 5.5], args: [20, 1, 1] },
  { position: [-10.5, 1.5, 0], args: [1, 1, 12] },
  { position: [10.5, 1.5, 0], args: [1, 1, 12] }
]

const Rail = ({ position, args, restitution }) => {
  const [ref] = useBox(() => ({ type: 'Static', position, args, material: { restitution: Math.sqrt(restitution) } }))
  return (
    <mesh ref={ref} castShadow receiveShadow>
      <boxGeometry args={args} />
      <meshStandardMaterial color="#4a2b14" roughness={0.7} />
    </mesh>
  )
}

const RACK = [
  { position: [2, 1.5, 0], color: '#ff0000' },
  { position: [3, 1.5, 0.55], color: '#ffff00' },
  { position: [3, 1.5, -0.55], color: '#0000ff' },
  { position: [4, 1.5, 1.1], color: '#ff00ff' },
  { position: [4, 1.5, 0], color: '#000000' },
  { position: [4, 1.5, -1.1], color: '#ff8800' }
]
const CUE_POSITION = [-6, 1.5, 0]
const CUE_MASS = 1.5
const BALL_MASSES = [...RACK.map(() => 1), CUE_MASS] // cue ball is the last holder

// Restitution and cue speed are body-creation props: the parent re-keys this component.
export const Billiards = memo(({ restitution = 0.9, cueSpeed = 20, telemetry }) => {
  const e = Math.min(Math.max(restitution, 0), 1) // e > 1 creates energy and blows up
  const [tableRef] = useBox(() => ({ type: 'Static', position: [0, 0.5, 0], args: [20, 1, 10], material: { friction: 0.1, restitution: Math.sqrt(e) } }))
  const [holders] = useState(() => [
    ...RACK.map((b) => createBodyState(b.position)),
    createBodyState(CUE_POSITION, [cueSpeed, 0, 0])
  ])
  const [cueVelocity] = useState(() => [cueSpeed, 0, 0])

  useSampler(telemetry, (clock) => {
    let px = 0
    let pz = 0
    let ke = 0
    for (let i = 0; i < holders.length; i++) {
      const h = holders[i]
      const m = BALL_MASSES[i]
      px += m * h.v[0]
      pz += m * h.v[2]
      ke += 0.5 * m * sq3(h.v) + 0.5 * BALL_INERTIA_FACTOR * m * sq3(h.w)
    }
    const cue = holders[holders.length - 1]
    telemetry.extra.momentum = Math.hypot(px, pz)
    // Balls stay on the table: gravitational PE is constant, so PE ≡ 0 here.
    recordSample(telemetry, clock, ke, 0, cue.p[0], cue.v[0])
  })

  return (
    <group>
      <mesh ref={tableRef} receiveShadow>
        <boxGeometry args={[20, 1, 10]} />
        <meshStandardMaterial color="#0b6623" roughness={0.8} />
      </mesh>

      {RAILS.map((rail, i) => <Rail key={i} position={rail.position} args={rail.args} restitution={e} />)}

      {/* Rack of balls */}
      {RACK.map((ball, i) => <BilliardBall key={ball.color} position={ball.position} color={ball.color} restitution={e} holder={holders[i]} />)}

      {/* Cue ball */}
      <BilliardBall position={CUE_POSITION} color="#ffffff" restitution={e} mass={CUE_MASS} initialVelocity={cueVelocity} holder={holders[holders.length - 1]} />
    </group>
  )
})
Billiards.displayName = 'Billiards'

// --- 5. N-Body Gravity (Attractor) ---
// Central-force gravity applied from useFrame. Forces are integrated as impulses (F·dt) so the
// result is frame-rate independent, and nothing is applied while the simulation is paused
// (queued forces would otherwise fire all at once on resume). `delta` is the (time-scaled)
// frame delta the physics provider also feeds to the worker, capped like its maxSubSteps.
export const NBODY_CENTER = [0, 8, 0]
export const CENTRAL_MASS = 100
const MAX_IMPULSE_DT = MAX_SUBSTEPS * PHYSICS_STEP

const AttractingBody = ({ position, color, mass, gravityConstant, paused, holder }) => {
  const radius = mass * 0.5
  const [init] = useState(() => {
    // Start on a circular orbit: v = sqrt(G·M / r), tangential in the XZ plane
    const dx = position[0] - NBODY_CENTER[0]
    const dz = position[2] - NBODY_CENTER[2]
    const r = Math.hypot(dx, dz) || 1
    const v = Math.sqrt((gravityConstant * CENTRAL_MASS) / r)
    const vel = [(dz / r) * v, 0, (-dx / r) * v]
    if (holder) holder.v = vel // telemetry sees the launch velocity before the first frame
    return vel
  })
  const [ref, api] = useSphere(() => ({
    mass,
    position,
    args: [radius],
    velocity: init,
    ...NO_DAMPING
  }))

  const state = useBodyState(api, position, { initVel: init }, holder)
  const impulse = useRef([0, 0, 0])

  useFrame((_, delta) => {
    if (paused) return
    const dt = Math.min(delta, MAX_IMPULSE_DT)
    const p = state.p
    const dx = NBODY_CENTER[0] - p[0]
    const dy = NBODY_CENTER[1] - p[1]
    const dz = NBODY_CENTER[2] - p[2]
    const distanceSq = dx * dx + dy * dy + dz * dz
    if (distanceSq < 0.1) return
    // F = G·m·M / r²  →  J = F·dt along the unit direction
    const scale = (gravityConstant * mass * CENTRAL_MASS * dt) / (distanceSq * Math.sqrt(distanceSq))
    const j = impulse.current
    j[0] = dx * scale
    j[1] = dy * scale
    j[2] = dz * scale
    api.applyImpulse(j, ORIGIN)
  })

  return (
    <group>
      <mesh ref={ref} castShadow onClick={(e) => { e.stopPropagation(); api.applyImpulse([(Math.random() - 0.5) * mass * 30, (Math.random() - 0.5) * mass * 30, (Math.random() - 0.5) * mass * 30], ORIGIN) }}>
        <sphereGeometry args={[radius, 32, 32]} />
        <meshStandardMaterial color={color} roughness={0.4} />
      </mesh>
      <TrailLine target={ref} color={color} length={300} opacity={0.6} />
    </group>
  )
}

export const ORBITERS = [
  { position: [8, 8, 0], color: '#00aaff', mass: 0.5 },
  { position: [-6, 8, -6], color: '#ff00aa', mass: 1 },
  { position: [0, 8, 10], color: '#aaff00', mass: 0.8 }
]

export const NBodyGravity = memo(({ gConstant = 5, paused = false, telemetry }) => {
  // Central massive object (static for stability)
  const [centerRef] = useSphere(() => ({ type: 'Static', position: NBODY_CENTER, args: [2] }))
  const [holders] = useState(() => ORBITERS.map((o) => createBodyState(o.position)))

  useSampler(telemetry, (clock) => {
    let ke = 0
    let pe = 0
    for (let i = 0; i < ORBITERS.length; i++) {
      const h = holders[i]
      const m = ORBITERS[i].mass
      const dx = h.p[0] - NBODY_CENTER[0]
      const dy = h.p[1] - NBODY_CENTER[1]
      const dz = h.p[2] - NBODY_CENTER[2]
      ke += 0.5 * m * sq3(h.v)
      pe -= (gConstant * CENTRAL_MASS * m) / Math.sqrt(dx * dx + dy * dy + dz * dz) // zero at r → ∞
    }
    // Phase space of planet 1: radial distance r vs radial velocity v_r
    const h = holders[0]
    const dx = h.p[0] - NBODY_CENTER[0]
    const dy = h.p[1] - NBODY_CENTER[1]
    const dz = h.p[2] - NBODY_CENTER[2]
    const r = Math.sqrt(dx * dx + dy * dy + dz * dz)
    const vr = (dx * h.v[0] + dy * h.v[1] + dz * h.v[2]) / r
    telemetry.extra.r1 = r
    telemetry.extra.count = ORBITERS.length + 1
    recordSample(telemetry, clock, ke, pe, r, vr)
  })

  return (
    <group>
      <mesh ref={centerRef} castShadow>
        <sphereGeometry args={[2, 32, 32]} />
        <meshStandardMaterial color="#ffaa00" emissive="#ffaa00" emissiveIntensity={0.8} />
      </mesh>

      {/* Orbiting bodies */}
      {ORBITERS.map((o, i) => (
        <AttractingBody key={o.color} position={o.position} color={o.color} mass={o.mass} gravityConstant={gConstant} paused={paused} holder={holders[i]} />
      ))}
    </group>
  )
})
NBodyGravity.displayName = 'NBodyGravity'

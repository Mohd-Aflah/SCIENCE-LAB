import React, { memo } from 'react'
import { useFrame } from '@react-three/fiber'
import { useBox, useSphere, usePointToPointConstraint, useSpring } from '@react-three/cannon'
import * as THREE from 'three'

// --- 1. Double Pendulum ---
export const DoublePendulum = memo(({ position, color1 = "#ff0055", color2 = "#00ffff", length1 = 2, length2 = 2, mass1 = 1, mass2 = 1 }) => {
  const [anchorRef] = useBox(() => ({ type: 'Static', position, args: [0.5, 0.5, 0.5] }))
  const [bob1Ref, bob1Api] = useSphere(() => ({ mass: mass1, position: [position[0] + length1, position[1], position[2]], args: [0.6] }))
  const [bob2Ref, bob2Api] = useSphere(() => ({ mass: mass2, position: [position[0] + length1 + length2, position[1], position[2]], args: [0.6] }))
  
  usePointToPointConstraint(anchorRef, bob1Ref, {
    pivotA: [0, 0, 0],
    pivotB: [-length1, 0, 0]
  })

  usePointToPointConstraint(bob1Ref, bob2Ref, {
    pivotA: [0, 0, 0],
    pivotB: [-length2, 0, 0]
  })

  return (
    <group>
      <mesh ref={anchorRef} castShadow>
        <boxGeometry args={[0.5, 0.5, 0.5]} />
        <meshStandardMaterial color="#fff" />
      </mesh>
      <mesh ref={bob1Ref} castShadow receiveShadow onClick={(e) => { e.stopPropagation(); bob1Api.applyImpulse([mass1 * 10, 0, 0], [0, 0, 0]) }}>
        <sphereGeometry args={[0.6, 32, 32]} />
        <meshStandardMaterial color={color1} roughness={0.2} metalness={0.5} />
      </mesh>
      <mesh ref={bob2Ref} castShadow receiveShadow onClick={(e) => { e.stopPropagation(); bob2Api.applyImpulse([mass2 * 10, 0, 0], [0, 0, 0]) }}>
        <sphereGeometry args={[0.6, 32, 32]} />
        <meshStandardMaterial color={color2} roughness={0.2} metalness={0.5} />
      </mesh>
    </group>
  )
})
DoublePendulum.displayName = 'DoublePendulum'

// --- 2. Cart Pendulum ---
export const CartPendulum = memo(({ position, cartMass = 2, pendulumMass = 1, length = 3 }) => {
  // A cart that slides along the X axis. We constrain its movement using a prismatic-like setup
  // Wait, cannon doesn't have a native usePrismaticConstraint hook easily exposed in react-three-cannon without custom setup.
  // We can simulate it by making the cart a dynamic body but restricting its rotation and Z/Y movement via a slider constraint, 
  // or by just letting it roll on a track.
  
  // Track
  const [trackRef] = useBox(() => ({ type: 'Static', position: [position[0], position[1] - 0.5, position[2]], args: [20, 1, 1] }))
  
  // Cart
  const [cartRef, cartApi] = useBox(() => ({ 
    mass: cartMass, 
    position: [position[0], position[1] + 0.6, position[2]], 
    args: [2, 1, 1],
    linearDamping: 0.1,
    fixedRotation: true // keep it from tumbling
  }))

  // Pendulum Bob
  const [bobRef, bobApi] = useSphere(() => ({ 
    mass: pendulumMass, 
    position: [position[0] + length, position[1] + 0.6, position[2]], 
    args: [0.6] 
  }))

  // Attach pendulum to cart
  usePointToPointConstraint(cartRef, bobRef, {
    pivotA: [0, 0, 0],
    pivotB: [-length, 0, 0]
  })

  return (
    <group>
      <mesh ref={trackRef} receiveShadow>
        <boxGeometry args={[20, 1, 1]} />
        <meshStandardMaterial color="#333" />
      </mesh>
      <mesh ref={cartRef} castShadow onClick={(e) => { e.stopPropagation(); cartApi.applyImpulse([cartMass * 15, 0, 0], [0, 0, 0]) }}>
        <boxGeometry args={[2, 1, 1]} />
        <meshStandardMaterial color="#00ff88" />
      </mesh>
      <mesh ref={bobRef} castShadow receiveShadow onClick={(e) => { e.stopPropagation(); bobApi.applyImpulse([pendulumMass * 10, 0, 0], [0, 0, 0]) }}>
        <sphereGeometry args={[0.6, 32, 32]} />
        <meshStandardMaterial color="#ff0088" roughness={0.2} metalness={0.5} />
      </mesh>
    </group>
  )
})
CartPendulum.displayName = 'CartPendulum'

// --- 3. Coupled Springs ---
export const CoupledSprings = memo(({ position, mass1 = 1, mass2 = 1, stiffness1 = 100, stiffness2 = 100 }) => {
  const [anchorRef] = useBox(() => ({ type: 'Static', position, args: [0.5, 0.5, 0.5] }))
  const [mass1Ref, mass1Api] = useBox(() => ({ mass: mass1, position: [position[0], position[1] - 3, position[2]], args: [1, 1, 1] }))
  const [mass2Ref, mass2Api] = useBox(() => ({ mass: mass2, position: [position[0], position[1] - 6, position[2]], args: [1, 1, 1] }))
  
  useSpring(anchorRef, mass1Ref, {
    restLength: 3, stiffness: stiffness1, damping: 1,
    localAnchorA: [0, -0.25, 0], localAnchorB: [0, 0.5, 0]
  })

  useSpring(mass1Ref, mass2Ref, {
    restLength: 3, stiffness: stiffness2, damping: 1,
    localAnchorA: [0, -0.5, 0], localAnchorB: [0, 0.5, 0]
  })

  return (
    <group>
      <mesh ref={anchorRef} castShadow>
        <boxGeometry args={[0.5, 0.5, 0.5]} />
        <meshStandardMaterial color="#fff" />
      </mesh>
      <mesh ref={mass1Ref} castShadow receiveShadow onClick={(e) => { e.stopPropagation(); mass1Api.applyImpulse([0, -mass1 * 20, 0], [0, 0, 0]) }}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#0ff" roughness={0.3} metalness={0.8} />
      </mesh>
      <mesh ref={mass2Ref} castShadow receiveShadow onClick={(e) => { e.stopPropagation(); mass2Api.applyImpulse([0, -mass2 * 20, 0], [0, 0, 0]) }}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#f0f" roughness={0.3} metalness={0.8} />
      </mesh>
    </group>
  )
})
CoupledSprings.displayName = 'CoupledSprings'

// --- 4. Billiards (Elastic Collisions) ---
const BilliardBall = ({ position, color, mass = 1, restitution = 0.9, initialVelocity = [0, 0, 0] }) => {
  const [ref, api] = useSphere(() => ({ 
    mass, 
    position, 
    velocity: initialVelocity,
    args: [0.5], 
    material: { restitution, friction: 0.1 },
    linearDamping: 0.2, // Simulate felt friction
    angularDamping: 0.2
  }))
  
  return (
    <mesh ref={ref} castShadow receiveShadow onClick={(e) => { e.stopPropagation(); api.applyImpulse([mass * 15, 0, (Math.random()-0.5)*5], [0, 0, 0]) }}>
      <sphereGeometry args={[0.5, 32, 32]} />
      <meshStandardMaterial color={color} roughness={0.1} metalness={0.1} />
    </mesh>
  )
}

export const Billiards = memo(({ restitution = 0.9 }) => {
  // Billiard table boundaries
  const [tableRef] = useBox(() => ({ type: 'Static', position: [0, 0.5, 0], args: [20, 1, 10], material: { friction: 0.1, restitution } }))
  
  // Walls
  useBox(() => ({ type: 'Static', position: [0, 1.5, -5.5], args: [20, 1, 1], material: { restitution } }))
  useBox(() => ({ type: 'Static', position: [0, 1.5, 5.5], args: [20, 1, 1], material: { restitution } }))
  useBox(() => ({ type: 'Static', position: [-10.5, 1.5, 0], args: [1, 1, 12], material: { restitution } }))
  useBox(() => ({ type: 'Static', position: [10.5, 1.5, 0], args: [1, 1, 12], material: { restitution } }))

  return (
    <group>
      <mesh ref={tableRef} receiveShadow>
        <boxGeometry args={[20, 1, 10]} />
        <meshStandardMaterial color="#0b6623" roughness={0.8} />
      </mesh>
      
      {/* Rack of balls */}
      <BilliardBall position={[2, 1.5, 0]} color="#ff0000" restitution={restitution} />
      <BilliardBall position={[3, 1.5, 0.55]} color="#ffff00" restitution={restitution} />
      <BilliardBall position={[3, 1.5, -0.55]} color="#0000ff" restitution={restitution} />
      <BilliardBall position={[4, 1.5, 1.1]} color="#ff00ff" restitution={restitution} />
      <BilliardBall position={[4, 1.5, 0]} color="#000000" restitution={restitution} />
      <BilliardBall position={[4, 1.5, -1.1]} color="#ff8800" restitution={restitution} />
      
      {/* Cue ball */}
      <BilliardBall position={[-6, 1.5, 0]} color="#ffffff" restitution={restitution} mass={1.5} initialVelocity={[25, 0, 0]} />
    </group>
  )
})
Billiards.displayName = 'Billiards'

// --- 5. N-Body Gravity (Attractor) ---
// Since we don't have a direct N-body force hook, we simulate it via useFrame applying forces.
// But useFrame requires api access.
const AttractingBody = ({ position, color, mass, targetPos, gravityConstant }) => {
  const [ref, api] = useSphere(() => ({ mass, position, args: [mass * 0.5] }))
  
  useFrame(() => {
    if (!ref.current) return
    const pos = new THREE.Vector3().setFromMatrixPosition(ref.current.matrixWorld)
    const target = new THREE.Vector3(...targetPos)
    const direction = target.clone().sub(pos)
    const distanceSq = direction.lengthSq()
    if (distanceSq > 0.1) {
      const forceMag = (gravityConstant * mass * 100) / distanceSq // F = G * m1*m2 / r^2 (simplified, assuming central mass is 100)
      direction.normalize().multiplyScalar(forceMag)
      api.applyForce([direction.x, direction.y, direction.z], [0, 0, 0])
    }
  })

  return (
    <mesh ref={ref} castShadow onClick={(e) => { e.stopPropagation(); api.applyImpulse([(Math.random()-0.5)*mass*30, (Math.random()-0.5)*mass*30, (Math.random()-0.5)*mass*30], [0, 0, 0]) }}>
      <sphereGeometry args={[mass * 0.5, 32, 32]} />
      <meshStandardMaterial color={color} roughness={0.4} />
    </mesh>
  )
}

export const NBodyGravity = memo(({ gConstant = 5 }) => {
  // Central massive object (static for stability, or dynamic but massive)
  const [centerRef] = useSphere(() => ({ type: 'Static', position: [0, 8, 0], args: [2] }))
  
  return (
    <group>
      <mesh ref={centerRef} castShadow>
        <sphereGeometry args={[2, 32, 32]} />
        <meshStandardMaterial color="#ffaa00" emissive="#ffaa00" emissiveIntensity={0.5} />
      </mesh>
      
      {/* Orbiting bodies */}
      <AttractingBody position={[8, 8, 0]} color="#00aaff" mass={0.5} targetPos={[0, 8, 0]} gravityConstant={gConstant} />
      <AttractingBody position={[-6, 8, -6]} color="#ff00aa" mass={1} targetPos={[0, 8, 0]} gravityConstant={gConstant} />
      <AttractingBody position={[0, 8, 10]} color="#aaff00" mass={0.8} targetPos={[0, 8, 0]} gravityConstant={gConstant} />
    </group>
  )
})
NBodyGravity.displayName = 'NBodyGravity'

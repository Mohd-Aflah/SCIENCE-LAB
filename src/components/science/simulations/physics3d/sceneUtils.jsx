import React, { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { useParticle } from '@react-three/cannon'
import { Grid } from '@react-three/drei'
import { freshClock } from './telemetry'

// Fixed physics integration step. Kept constant at every time scale so accuracy (and the
// μ calibration of the inclined plane, which depends on Δt) never changes.
export const PHYSICS_STEP = 1 / 120
export const MAX_SUBSTEPS = 16
export const SOLVER_ITERATIONS = 20

/**
 * Mutable holder kept in sync with a cannon body through api subscriptions.
 * Values are the worker's own arrays (one small array per observation, allocated by
 * cannon-worker-api itself); nothing here allocates per frame.
 */
export const createBodyState = (initPos, initVel) => ({
  p: initPos.slice(),
  v: initVel ? initVel.slice() : [0, 0, 0],
  w: [0, 0, 0],
  q: [0, 0, 0, 1],
})

// `external`: optional holder created by a parent (e.g. one per billiard ball) so the parent
// can aggregate several bodies in its own sampler.
export const useBodyState = (api, initPos, { angular = false, quaternion = false, initVel } = {}, external = null) => {
  const [own] = useState(() => external || createBodyState(initPos, initVel))
  const state = external || own
  useEffect(() => {
    const unsubs = [
      api.position.subscribe((p) => { state.p = p }),
      api.velocity.subscribe((v) => { state.v = v }),
    ]
    if (angular) unsubs.push(api.angularVelocity.subscribe((w) => { state.w = w }))
    if (quaternion) unsubs.push(api.quaternion.subscribe((q) => { state.q = q }))
    return () => unsubs.forEach((u) => u())
  }, [api, angular, quaternion, state])
  return state
}

/**
 * Calls `sample(clock)` once per *new physics frame* (never twice for the same world state,
 * never while paused). `sample` may be a fresh closure each render; the latest one is used.
 */
export const useSampler = (telemetry, sample) => {
  const last = useRef(null)
  const fn = useRef(sample)
  fn.current = sample
  useFrame(() => {
    if (!telemetry) return
    const clock = freshClock(telemetry, last.current)
    if (clock === null) return
    last.current = clock
    fn.current(clock)
  })
}

/**
 * Physics clock: a collision-less kinematic particle moving at exactly 1 m/s along +x.
 * Its x coordinate *is* the cannon world's simulated time, delivered in the same frame
 * message as every other subscription, so samples are timed by the integrator itself.
 */
export const SimClock = ({ telemetry }) => {
  const [, api] = useParticle(() => ({
    type: 'Kinematic',
    mass: 0,
    position: [0, -1000, 0],
    velocity: [1, 0, 0],
    collisionFilterGroup: 0,
    collisionFilterMask: 0,
  }))
  useEffect(() => {
    telemetry.clockT = null
    const unsub = api.position.subscribe((p) => { telemetry.clockT = p[0] })
    return () => {
      unsub()
      telemetry.clockT = null
    }
  }, [api, telemetry])
  return null
}

/**
 * Time-scale control. @react-three/cannon's provider steps the worker with
 * world.step(stepSize, delta, maxSubSteps) where `delta` is R3F's frame delta, i.e.
 * state.clock.getDelta(). We swap the root store's clock for a delegate whose getDelta()
 * is multiplied by `scale`, so the worker accumulates scaled time while still integrating
 * with the fixed PHYSICS_STEP. Restored on unmount.
 */
const MAX_REAL_DELTA = 0.1 // s — avoid a huge catch-up burst after a tab switch
export const TimeScale = ({ scale }) => {
  const set = useThree((s) => s.set)
  const get = useThree((s) => s.get)
  const scaleRef = useRef(scale)
  scaleRef.current = scale
  useEffect(() => {
    const base = get().clock
    const scaled = Object.create(base)
    scaled.getDelta = () => Math.min(base.getDelta(), MAX_REAL_DELTA) * scaleRef.current
    set({ clock: scaled })
    return () => set({ clock: base })
  }, [get, set])
  return null
}

/**
 * Camera framing per setup: moves the camera and the OrbitControls target whenever
 * `viewKey` changes (setup switch / reset), then leaves the user free to orbit.
 */
export const CameraRig = ({ view, viewKey }) => {
  const camera = useThree((s) => s.camera)
  const controls = useThree((s) => s.controls)
  const viewRef = useRef(view)
  viewRef.current = view
  useEffect(() => {
    const { position, target } = viewRef.current
    camera.position.set(position[0], position[1], position[2])
    if (controls) {
      controls.target.set(target[0], target[1], target[2])
      controls.update()
    } else {
      camera.lookAt(target[0], target[1], target[2])
    }
  }, [viewKey, camera, controls])
  return null
}

/**
 * Polyline trail that follows an Object3D (e.g. a cannon-driven mesh).
 * Fixed-size Float32Array, no per-frame allocation. `rolling` keeps the latest `length`
 * points; otherwise the trail stops growing once full (good for projectile paths).
 */
export const TrailLine = ({ target, length = 150, color = '#ffffff', opacity = 0.75, rolling = true, minStep = 0.01 }) => {
  const line = useMemo(() => {
    const geometry = new THREE.BufferGeometry()
    const attr = new THREE.BufferAttribute(new Float32Array(length * 3), 3)
    attr.setUsage(THREE.DynamicDrawUsage)
    geometry.setAttribute('position', attr)
    geometry.setDrawRange(0, 0)
    const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false })
    const l = new THREE.Line(geometry, material)
    l.frustumCulled = false
    return l
  }, [length, color, opacity])

  useEffect(() => () => {
    line.geometry.dispose()
    line.material.dispose()
  }, [line])

  const count = useRef(0)
  const minStepSq = minStep * minStep
  useFrame(() => {
    const obj = target.current
    if (!obj) return
    const p = obj.position
    const attr = line.geometry.attributes.position
    const arr = attr.array
    let n = count.current
    if (n > 0) {
      const j = (n - 1) * 3
      const dx = arr[j] - p.x
      const dy = arr[j + 1] - p.y
      const dz = arr[j + 2] - p.z
      if (dx * dx + dy * dy + dz * dz < minStepSq) return // paused / at rest
    }
    if (n === length) {
      if (!rolling) return
      arr.copyWithin(0, 3)
      n = length - 1
    }
    const k = n * 3
    arr[k] = p.x
    arr[k + 1] = p.y
    arr[k + 2] = p.z
    n++
    count.current = n
    line.geometry.setDrawRange(0, n)
    attr.needsUpdate = true
  })

  return <primitive object={line} />
}

/**
 * Rod / string drawn between two points. Each end is either a fixed [x, y, z] array or a
 * ref to an Object3D (e.g. a cannon-driven mesh). Updated in place every frame.
 */
export const Rod = ({ a, b, color = '#c8d2e0', opacity = 0.9 }) => {
  const line = useMemo(() => {
    const geometry = new THREE.BufferGeometry()
    const attr = new THREE.BufferAttribute(new Float32Array(6), 3)
    attr.setUsage(THREE.DynamicDrawUsage)
    geometry.setAttribute('position', attr)
    const l = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity }))
    l.frustumCulled = false
    return l
  }, [color, opacity])
  useEffect(() => () => {
    line.geometry.dispose()
    line.material.dispose()
  }, [line])
  useFrame(() => {
    const attr = line.geometry.attributes.position
    const arr = attr.array
    writeEnd(a, arr, 0)
    writeEnd(b, arr, 3)
    attr.needsUpdate = true
  })
  return <primitive object={line} />
}

const writeEnd = (end, arr, k) => {
  if (Array.isArray(end)) {
    arr[k] = end[0]
    arr[k + 1] = end[1]
    arr[k + 2] = end[2]
  } else if (end && end.current) {
    const p = end.current.position
    arr[k] = p.x
    arr[k + 1] = p.y
    arr[k + 2] = p.z
  }
}

/** Dark studio floor: infinite fading grid plus a shadow-catcher plane. */
const SHADOW_PLANE_ROT = [-Math.PI / 2, 0, 0]
export const StudioFloor = React.memo(() => (
  <group>
    <mesh rotation={SHADOW_PLANE_ROT} position={[0, 0.002, 0]} receiveShadow>
      <planeGeometry args={[200, 200]} />
      <shadowMaterial transparent opacity={0.45} />
    </mesh>
    <Grid
      position={[0, 0.001, 0]}
      infiniteGrid
      cellSize={1}
      cellThickness={0.6}
      cellColor="#1c2430"
      sectionSize={5}
      sectionThickness={1.1}
      sectionColor="#2c3e55"
      fadeDistance={90}
      fadeStrength={1.6}
    />
  </group>
))
StudioFloor.displayName = 'StudioFloor'

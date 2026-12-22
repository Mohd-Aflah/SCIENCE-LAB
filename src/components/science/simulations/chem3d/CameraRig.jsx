import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

// Smoothly moves the OrbitControls target (and camera) to a requested point.
// request = { target: [x,y,z], radius, position?: [x,y,z], pan?: bool, nonce }
const CameraRig = ({ request }) => {
  const controls = useThree(s => s.controls)
  const camera = useThree(s => s.camera)
  const active = useRef(false)
  const goalTarget = useRef(new THREE.Vector3())
  const goalPosition = useRef(new THREE.Vector3())

  useEffect(() => {
    if (!request || !controls) return
    goalTarget.current.fromArray(request.target)
    if (request.position) {
      goalPosition.current.fromArray(request.position)
    } else if (request.pan) {
      // Keep the current viewing distance/angle, just slide over to the new target
      goalPosition.current.copy(camera.position).add(goalTarget.current).sub(controls.target)
    } else {
      const offset = camera.position.clone().sub(controls.target)
      if (offset.lengthSq() < 1e-6) offset.set(0, 0, 1)
      offset.normalize()
      const halfFov = ((camera.fov || 50) * Math.PI) / 360
      const distance = Math.max(3.5, (request.radius / Math.sin(halfFov)) * 1.2)
      goalPosition.current.copy(goalTarget.current).addScaledVector(offset, distance)
    }
    active.current = true
  }, [request, controls])

  // The user grabbing the controls cancels the animation
  useEffect(() => {
    if (!controls) return undefined
    const stop = () => { active.current = false }
    controls.addEventListener('start', stop)
    return () => controls.removeEventListener('start', stop)
  }, [controls])

  useFrame((_, delta) => {
    if (!active.current || !controls) return
    const k = 1 - Math.exp(-delta * 6)
    controls.target.lerp(goalTarget.current, k)
    camera.position.lerp(goalPosition.current, k)
    controls.update()
    if (controls.target.distanceToSquared(goalTarget.current) < 1e-5 && camera.position.distanceToSquared(goalPosition.current) < 1e-5) {
      active.current = false
    }
  })

  return null
}

export default CameraRig

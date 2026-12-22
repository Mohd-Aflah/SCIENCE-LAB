import React, { useState, useRef, useMemo, useEffect, memo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { LICORICE_RADIUS, atomRadiusFor, extentFor } from './chemistry.js'

// --- Shared GPU resources (one geometry per shape, one material per colour/state) ---
const ATOM_GEOMETRY = new THREE.SphereGeometry(1, 28, 20)
const BOND_GEOMETRY = new THREE.CylinderGeometry(1, 1, 1, 10)
const LOBE_GEOMETRY = new THREE.SphereGeometry(1, 16, 12)

const makeMaterial = (color, selected) => new THREE.MeshStandardMaterial({
  color,
  roughness: 0.32,
  metalness: 0.05,
  envMapIntensity: 0.9,
  // Selection = a gentle self-glow in the atom's own colour (keeps CPK colours readable);
  // the cyan halo sphere marks which molecule is selected
  emissive: selected ? new THREE.Color(color) : new THREE.Color(0, 0, 0),
  emissiveIntensity: selected ? 0.22 : 0
})
const materialCache = new Map()
const getAtomMaterial = (color, selected = false) => {
  const key = `${color}|${selected ? 1 : 0}`
  let m = materialCache.get(key)
  if (!m) {
    m = makeMaterial(color, selected)
    materialCache.set(key, m)
  }
  return m
}
const BOND_COLOR = '#aab2bf'
const LONE_PAIR_MATERIAL = new THREE.MeshStandardMaterial({
  color: '#fde047', emissive: '#facc15', emissiveIntensity: 0.55, transparent: true, opacity: 0.4, depthWrite: false, roughness: 0.5
})
const HALO_MATERIAL = new THREE.MeshBasicMaterial({
  color: '#22d3ee', transparent: true, opacity: 0.08, side: THREE.BackSide, depthWrite: false
})

// Element label sprites: one canvas texture + sprite material per symbol (no font downloads)
const labelCache = new Map()
const getLabelMaterial = (symbol) => {
  let m = labelCache.get(symbol)
  if (m) return m
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  ctx.font = `bold ${symbol.length > 1 ? 64 : 76}px system-ui, -apple-system, "Segoe UI", sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.lineWidth = 12
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)'
  ctx.strokeText(symbol, 64, 68)
  ctx.fillStyle = '#ffffff'
  ctx.fillText(symbol, 64, 68)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  m = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false })
  labelCache.set(symbol, m)
  return m
}

const Y_AXIS = new THREE.Vector3(0, 1, 0)
const Z_AXIS = new THREE.Vector3(0, 0, 1)
const X_AXIS = new THREE.Vector3(1, 0, 0)
const BOND_RADIUS = 0.1
const NO_RAYCAST = () => null

// Bond order → parallel sticks (1.5 = aromatic/resonance: one full + one thin)
const bondSticks = (order) => {
  if (order >= 3) return [[0, BOND_RADIUS * 0.7], [1, BOND_RADIUS * 0.7], [-1, BOND_RADIUS * 0.7]]
  if (order >= 2) return [[0.5, BOND_RADIUS * 0.8], [-0.5, BOND_RADIUS * 0.8]]
  if (order > 1) return [[0, BOND_RADIUS], [1, BOND_RADIUS * 0.45]]
  return [[0, BOND_RADIUS]]
}


// Scratch objects for useFrame (no per-frame allocations)
const _camLocal = new THREE.Vector3()
const _dir = new THREE.Vector3()

const Molecule = memo(({
  id, label, data, position, displayMode, showLabels, showLonePairs, autoRotate, selected,
  onSelect, onFocus, onRemove, onHoverChange
}) => {
  const spin = useRef()
  const labelsRef = useRef()
  const [hovered, setHovered] = useState(false)
  const hideTimer = useRef(null)
  const overLabel = useRef(false)

  const cancelHide = () => clearTimeout(hideTimer.current)
  // Delayed hide so the pointer can travel between atoms or onto the "remove" label
  const scheduleHide = () => {
    cancelHide()
    hideTimer.current = setTimeout(() => {
      if (overLabel.current) return
      setHovered(false)
      onHoverChange(id, null)
    }, 200)
  }
  useEffect(() => () => {
    clearTimeout(hideTimer.current)
    onHoverChange(id, null)
  }, [])

  const atomVectors = useMemo(() => data.atoms.map(a => new THREE.Vector3().fromArray(a.pos)), [data])
  const radii = useMemo(() => data.atoms.map(a => atomRadiusFor(a, displayMode)), [data, displayMode])

  useFrame((state, delta) => {
    const group = spin.current
    if (!group) return
    if (autoRotate) {
      group.rotation.x += 0.25 * delta
      group.rotation.y += 0.3 * delta
    }
    // Keep each label just in front of its atom (towards the camera) so it is never buried
    const labels = labelsRef.current
    if (labels) {
      _camLocal.copy(state.camera.position)
      group.worldToLocal(_camLocal)
      const children = labels.children
      for (let i = 0; i < children.length; i++) {
        const p = atomVectors[i]
        _dir.copy(_camLocal).sub(p).normalize()
        children[i].position.copy(p).addScaledVector(_dir, radii[i] * 1.02 + 0.02)
      }
    }
  })

  const bonds = useMemo(() => {
    if (displayMode === 'space') return null
    const sticks = []
    const start = new THREE.Vector3()
    const end = new THREE.Vector3()
    data.bonds.forEach((bond, i) => {
      start.fromArray(bond.start)
      end.fromArray(bond.end)
      const dir = end.clone().sub(start)
      const length = dir.length()
      dir.normalize()
      const quaternion = new THREE.Quaternion().setFromUnitVectors(Y_AXIS, dir)
      if (displayMode === 'licorice') {
        // One thick stick, each half in its atom's colour
        [[bond.a, 0.25], [bond.b, 0.75]].forEach(([atomIdx, t], k) => {
          sticks.push(
            <mesh
              key={`bond-${i}-${k}`}
              geometry={BOND_GEOMETRY}
              material={getAtomMaterial(data.atoms[atomIdx].color, selected)}
              position={start.clone().lerp(end, t)}
              quaternion={quaternion}
              scale={[LICORICE_RADIUS, length / 2, LICORICE_RADIUS]}
            />
          )
        })
        return
      }
      const offsetDir = dir.clone().cross(Math.abs(dir.z) > 0.95 ? X_AXIS : Z_AXIS).normalize()
      const mid = start.clone().lerp(end, 0.5)
      bondSticks(bond.order).forEach(([offset, radius], k) => {
        sticks.push(
          <mesh
            key={`bond-${i}-${k}`}
            geometry={BOND_GEOMETRY}
            material={getAtomMaterial(BOND_COLOR, selected)}
            position={mid.clone().addScaledVector(offsetDir, offset * 0.22)}
            quaternion={quaternion}
            scale={[radius, length, radius]}
          />
        )
      })
    })
    return sticks
  }, [data, displayMode, selected])

  const lonePairs = useMemo(() => {
    if (!showLonePairs || displayMode === 'space' || !data.lonePairs.length) return null
    return data.lonePairs.map((lp, i) => {
      const dir = new THREE.Vector3().fromArray(lp.dir).normalize()
      const r = radii[lp.atom]
      const center = atomVectors[lp.atom].clone().addScaledVector(dir, r + 0.28)
      return (
        <mesh
          key={`lp-${i}`}
          geometry={LOBE_GEOMETRY}
          material={LONE_PAIR_MATERIAL}
          position={center}
          quaternion={new THREE.Quaternion().setFromUnitVectors(Y_AXIS, dir)}
          scale={[0.17, 0.34, 0.17]}
          raycast={NO_RAYCAST}
        />
      )
    })
  }, [data, showLonePairs, displayMode, radii, atomVectors])

  const extent = extentFor(data, displayMode)

  return (
    <group position={position}>
      <group
        ref={spin}
        onPointerOver={(e) => { e.stopPropagation(); cancelHide(); setHovered(true); onHoverChange(id, position) }}
        onPointerOut={scheduleHide}
        onClick={(e) => {
          e.stopPropagation()
          const atomIndex = e.object.userData.atomIndex
          onSelect(id, atomIndex ?? null)
        }}
        onDoubleClick={(e) => { e.stopPropagation(); onFocus(id) }}
      >
        {data.atoms.map((atom, i) => (
          <mesh
            key={`atom-${i}`}
            position={atom.pos}
            scale={radii[i]}
            geometry={ATOM_GEOMETRY}
            material={getAtomMaterial(atom.color, selected)}
            userData={{ atomIndex: i }}
          />
        ))}
        {bonds}
        {lonePairs}
        {showLabels && (
          <group ref={labelsRef}>
            {data.atoms.map((atom, i) => {
              const s = Math.min(0.9, Math.max(0.34, radii[i] * 1.15))
              return (
                <sprite
                  key={`label-${i}`}
                  material={getLabelMaterial(atom.symbol)}
                  position={atom.pos}
                  scale={[s, s, 1]}
                  raycast={NO_RAYCAST}
                  renderOrder={2}
                />
              )
            })}
          </group>
        )}
      </group>
      {selected && <mesh geometry={ATOM_GEOMETRY} material={HALO_MATERIAL} scale={extent + 0.25} raycast={NO_RAYCAST} />}
      {hovered && (
        <Html center position={[0, extent + 0.6, 0]} zIndexRange={[20, 0]}>
          <div
            className="chem3d-hover-label"
            onPointerEnter={() => { overLabel.current = true; cancelHide() }}
            onPointerLeave={() => { overLabel.current = false; scheduleHide() }}
            onClick={(e) => { e.stopPropagation(); overLabel.current = false; onRemove(id) }}
            title="Remove this molecule"
          >
            {label} <span className="chem3d-hover-remove">✕ remove</span>
            <div className="chem3d-hover-sub">
              {data.geometry}{data.angle !== '—' ? ` · ${data.angle}` : ''}
            </div>
          </div>
        </Html>
      )}
    </group>
  )
})
Molecule.displayName = 'Molecule'

export default Molecule

import React, { useEffect, useRef, useCallback } from 'react'
import Matter from 'matter-js'

const MOUSE_EVENTS = [
  ['mousemove', 'mousemove'], ['mousedown', 'mousedown'], ['mouseup', 'mouseup'],
  ['mousewheel', 'mousewheel'], ['DOMMouseScroll', 'mousewheel'],
  ['touchmove', 'mousemove'], ['touchstart', 'mousedown'], ['touchend', 'mouseup'],
]

// Matter.Mouse calls preventDefault() on wheel events, which hijacks page scrolling.
const releaseMouseWheel = (mouse) => {
  mouse.element.removeEventListener('mousewheel', mouse.mousewheel)
  mouse.element.removeEventListener('DOMMouseScroll', mouse.mousewheel)
}

const detachMouse = (mouse) => {
  if (!mouse?.element) return
  MOUSE_EVENTS.forEach(([type, handler]) => mouse.element.removeEventListener(type, mouse[handler]))
}

const measure = (el) => ({
  width: Math.max(1, Math.floor(el?.clientWidth || 800)),
  height: Math.max(1, Math.floor(el?.clientHeight || 600)),
})

const resizeRender = (render, { width, height }) => {
  render.options.width = width
  render.options.height = height
  render.bounds.max.x = render.bounds.min.x + width
  render.bounds.max.y = render.bounds.min.y + height
  Matter.Render.setPixelRatio(render, render.options.pixelRatio)
}

// Push the current slider values onto the existing world (no rebuild).
const applyLive = (engine, live, p) => {
  if (!engine || !live) return
  engine.gravity.y = live.zeroGravity ? 0 : p.gravity / 9.81 // scale gravity to matter.js defaults (approx 1)
  live.massBodies.forEach(({ body, key, perUnit }) => {
    const m = perUnit * p[key]
    if (m > 0 && Math.abs(body.mass - m) > 1e-9) Matter.Body.setMass(body, m)
  })
  live.rods.forEach(({ constraint, len }) => { constraint.length = len(p) })
  live.springs.forEach(({ constraint, key }) => { constraint.stiffness = p[key] * 0.0001 })
  live.dampedConstraints.forEach((c) => { c.damping = p.damping * 0.01 })
  live.dampedBodies.forEach((b) => { b.frictionAir = p.damping * 0.01 })
  live.bouncy.forEach((b) => { b.restitution = p.restitution })
}

const Matter2DViewport = ({ currentSetup, isPlaying, gravity, gravityConstant = 5, mass, mass2, length, length2, stiffness, stiffness2, damping, restitution, simKey }) => {
  const sceneRef = useRef(null)
  const engineRef = useRef(null)
  const runnerRef = useRef(null)
  const mouseConstraintRef = useRef(null)
  const setupHandlerRef = useRef(null) // per-setup engine 'beforeUpdate' handler (n-body gravity)
  const spawnRef = useRef(null)
  const sizeRef = useRef({ width: 800, height: 600 })

  const clearWorld = useCallback((engine) => {
    if (setupHandlerRef.current) {
      Matter.Events.off(engine, 'beforeUpdate', setupHandlerRef.current)
      setupHandlerRef.current = null
    }
    Matter.World.clear(engine.world, false)
    Matter.Engine.clear(engine)
    const { width, height } = sizeRef.current
    const wallOpts = { isStatic: true, render: { fillStyle: '#244146' } }
    Matter.World.add(engine.world, [
      Matter.Bodies.rectangle(width / 2, height + 25, width, 50, wallOpts),
      Matter.Bodies.rectangle(width / 2, -25, width, 50, wallOpts),
      Matter.Bodies.rectangle(-25, height / 2, 50, height, wallOpts),
      Matter.Bodies.rectangle(width + 25, height / 2, 50, height, wallOpts),
    ])
    // Re-add the single persistent mouse constraint (created once per engine)
    const mouseConstraint = mouseConstraintRef.current
    if (mouseConstraint) {
      mouseConstraint.body = null
      mouseConstraint.constraint.bodyB = null
      Matter.World.add(engine.world, mouseConstraint)
    }
  }, [])

  // Latest slider values. Read by spawnSetup / the n-body loop and applied live to the
  // existing world, so moving a slider never rebuilds the scene (only setup / reset do).
  const paramsRef = useRef({ gravity, gravityConstant, mass, mass2, length, length2, stiffness, stiffness2, damping, restitution })
  // Handles to the live-tunable bodies/constraints of the current setup (see applyLive)
  const liveRef = useRef(null)

  const spawnSetup = useCallback(() => {
    const engine = engineRef.current
    if (!engine) return

    clearWorld(engine)

    const p = paramsRef.current
    const live = {
      zeroGravity: false,
      massBodies: [],   // { body, key: 'mass' | 'mass2', perUnit } → Body.setMass(perUnit * p[key])
      rods: [],         // { constraint, len: (p) => length in px }
      springs: [],      // { constraint, key: 'stiffness' | 'stiffness2' }
      dampedConstraints: [],
      dampedBodies: [],
      bouncy: [],       // bodies whose restitution follows the slider
    }
    const trackMass = (body, key) => live.massBodies.push({ body, key, perUnit: body.mass / Math.max(p[key], 1e-6) })

    const { width, height } = sizeRef.current
    const cx = width / 2
    const cy = height / 2
    const top = height * 0.2

    // Longest rod that still fits inside the walls below/beside the anchor
    const maxRod = Math.max(40, Math.min(width / 2, height - top) - 50)

    if (currentSetup === 'pendulum') {
      const anchor = { x: cx, y: top }
      const rodLen = (q) => Math.min(q.length * 50, maxRod)
      const l = rodLen(p)
      const bob = Matter.Bodies.circle(cx + l * 0.8, top + l * 0.6, 20 + p.mass * 5, {
        density: p.mass * 0.04,
        render: { fillStyle: '#ff0055' }
      })
      const constraint = Matter.Constraint.create({
        pointA: anchor,
        bodyB: bob,
        length: l,
        stiffness: 1,
        render: { strokeStyle: '#fff' }
      })
      trackMass(bob, 'mass')
      live.bouncy.push(bob)
      live.rods.push({ constraint, len: rodLen })
      Matter.World.add(engine.world, [bob, constraint])
    }
    else if (currentSetup === 'double-pendulum') {
      const anchor = { x: cx, y: top }
      const rodScale = (q) => Math.min(1, maxRod / ((q.length + q.length2) * 40))
      const len1 = (q) => q.length * 40 * rodScale(q)
      const len2 = (q) => q.length2 * 40 * rodScale(q)
      const l1 = len1(p)
      const l2 = len2(p)
      const bob1 = Matter.Bodies.circle(cx + l1, top, 15 + p.mass * 4, { density: p.mass * 0.04, render: { fillStyle: '#ff0055' } })
      const bob2 = Matter.Bodies.circle(cx + l1 + l2, top, 15 + p.mass2 * 4, { density: p.mass2 * 0.04, render: { fillStyle: '#00ffff' } })

      const c1 = Matter.Constraint.create({ pointA: anchor, bodyB: bob1, length: l1, stiffness: 1, render: { strokeStyle: '#fff' } })
      const c2 = Matter.Constraint.create({ bodyA: bob1, bodyB: bob2, length: l2, stiffness: 1, render: { strokeStyle: '#fff' } })

      trackMass(bob1, 'mass')
      trackMass(bob2, 'mass2')
      live.rods.push({ constraint: c1, len: len1 }, { constraint: c2, len: len2 })
      Matter.World.add(engine.world, [bob1, bob2, c1, c2])
    }
    else if (currentSetup === 'cart-pendulum') {
      const track = Matter.Bodies.rectangle(cx, cy, 600, 20, { isStatic: true, render: { fillStyle: '#444' } })
      const cart = Matter.Bodies.rectangle(cx, cy - 20, 60 + p.mass2 * 10, 30, { density: p.mass2 * 0.01, friction: 0, render: { fillStyle: '#00ffff' } })
      const bob = Matter.Bodies.circle(cx + 100, cy - 200, 15 + p.mass * 4, { density: p.mass * 0.04, render: { fillStyle: '#ff0055' } })

      const rodLen = (q) => q.length * 40
      const constraint = Matter.Constraint.create({ bodyA: cart, bodyB: bob, length: rodLen(p), stiffness: 1, render: { strokeStyle: '#fff' } })
      trackMass(bob, 'mass')
      trackMass(cart, 'mass2')
      live.rods.push({ constraint, len: rodLen })
      Matter.World.add(engine.world, [track, cart, bob, constraint])
    }
    else if (currentSetup === 'spring') {
      const anchor = Matter.Bodies.rectangle(cx, top, 20, 20, { isStatic: true, render: { fillStyle: '#fff' } })
      const bob = Matter.Bodies.rectangle(cx, top + 200, 40 + p.mass * 10, 40 + p.mass * 10, {
        density: p.mass * 0.02,
        render: { fillStyle: '#00ffff' }
      })
      const spring = Matter.Constraint.create({
        bodyA: anchor,
        bodyB: bob,
        length: 150,
        stiffness: p.stiffness * 0.0001,
        render: { strokeStyle: '#0ff', type: 'spring' }
      })
      trackMass(bob, 'mass')
      live.springs.push({ constraint: spring, key: 'stiffness' })
      live.dampedConstraints.push(spring)
      live.dampedBodies.push(bob)
      Matter.World.add(engine.world, [anchor, bob, spring])
      Matter.Body.setPosition(bob, { x: cx, y: top + 250 })
    }
    else if (currentSetup === 'coupled-springs') {
      const anchor1 = Matter.Bodies.rectangle(cx - 200, top, 20, 20, { isStatic: true, render: { fillStyle: '#fff' } })
      const anchor2 = Matter.Bodies.rectangle(cx + 200, top, 20, 20, { isStatic: true, render: { fillStyle: '#fff' } })

      const bob1 = Matter.Bodies.rectangle(cx - 100, top + 150, 40, 40, { density: p.mass * 0.02, render: { fillStyle: '#00ffff' } })
      const bob2 = Matter.Bodies.rectangle(cx + 100, top + 150, 40, 40, { density: p.mass2 * 0.02, render: { fillStyle: '#ff0055' } })

      const s1 = Matter.Constraint.create({ bodyA: anchor1, bodyB: bob1, length: 150, stiffness: p.stiffness * 0.0001, render: { strokeStyle: '#0ff' } })
      const s2 = Matter.Constraint.create({ bodyA: bob1, bodyB: bob2, length: 150, stiffness: p.stiffness2 * 0.0001, render: { strokeStyle: '#f0f' } })
      const s3 = Matter.Constraint.create({ bodyA: bob2, bodyB: anchor2, length: 150, stiffness: p.stiffness * 0.0001, render: { strokeStyle: '#ff0' } })

      trackMass(bob1, 'mass')
      trackMass(bob2, 'mass2')
      live.springs.push({ constraint: s1, key: 'stiffness' }, { constraint: s2, key: 'stiffness2' }, { constraint: s3, key: 'stiffness' })
      live.dampedConstraints.push(s1, s2, s3)
      Matter.World.add(engine.world, [anchor1, anchor2, bob1, bob2, s1, s2, s3])
      Matter.Body.setPosition(bob1, { x: cx - 100, y: top + 200 })
    }
    else if (currentSetup === 'billiards') {
      live.zeroGravity = true // top-down view
      const radius = 20
      const balls = []
      for (let col = 0; col < 4; col++) {
        for (let row = 0; row <= col; row++) {
          balls.push(Matter.Bodies.circle(cx + 100 + col * radius * 2, cy - col * radius + row * radius * 2, radius, {
            frictionAir: 0.01,
            render: { fillStyle: `hsl(${Math.random()*360}, 80%, 60%)` },
          }))
        }
      }
      const cue = Matter.Bodies.circle(cx - 200, cy, radius, { frictionAir: 0.01, render: { fillStyle: '#fff' } })
      Matter.Body.setVelocity(cue, { x: 15, y: 0 })
      live.bouncy.push(...balls, cue)
      Matter.World.add(engine.world, [...balls, cue])
    }
    else if (currentSetup === 'nbody') {
      live.zeroGravity = true
      const bodies = []
      const spread = Math.min(400, width - 60, height - 60) // keep spawns inside the walls
      for(let i=0; i<15; i++) {
        bodies.push(Matter.Bodies.circle(cx + (Math.random()-0.5)*spread, cy + (Math.random()-0.5)*spread, 5 + Math.random()*15, {
          frictionAir: 0,
          restitution: 0.9,
          render: { fillStyle: '#0ff' }
        }))
      }
      Matter.World.add(engine.world, bodies)

      // Simple N-body gravity (removed again in clearWorld). G is read live from the ref.
      const nbodyGravity = () => {
        const G = paramsRef.current.gravityConstant / 50 // default 5 ≈ old 9.81/100 strength
        for (let i = 0; i < bodies.length; i++) {
          for (let j = i + 1; j < bodies.length; j++) {
            const b1 = bodies[i]
            const b2 = bodies[j]
            const dx = b2.position.x - b1.position.x
            const dy = b2.position.y - b1.position.y
            const distSq = dx*dx + dy*dy
            if (distSq > 100) {
              const f = (G * b1.mass * b2.mass) / distSq
              const dist = Math.sqrt(distSq)
              const fx = f * dx / dist
              const fy = f * dy / dist
              Matter.Body.applyForce(b1, b1.position, { x: fx, y: fy })
              Matter.Body.applyForce(b2, b2.position, { x: -fx, y: -fy })
            }
          }
        }
      }
      setupHandlerRef.current = nbodyGravity
      Matter.Events.on(engine, 'beforeUpdate', nbodyGravity)
    }
    else if (currentSetup === 'cradle') {
      const cradle = Matter.Composites.newtonsCradle(cx - 100, top, 5, 20, 200)
      for (let i = 0; i < cradle.bodies.length; i++) {
        cradle.bodies[i].render.fillStyle = '#ff0055'
      }
      live.bouncy.push(...cradle.bodies)
      Matter.World.add(engine.world, cradle)
      // Pull first body back
      Matter.Body.translate(cradle.bodies[0], { x: -100, y: -100 })
    }
    else if (currentSetup === 'ramp') {
      const ramp = Matter.Bodies.rectangle(cx, cy, 600, 20, {
        isStatic: true,
        angle: Math.PI / 8,
        render: { fillStyle: '#444' }
      })
      const ball = Matter.Bodies.circle(cx - 250, cy - 200, 25, {
        mass: p.mass,
        friction: 0.05,
        render: { fillStyle: '#00ffff' }
      })
      const box = Matter.Bodies.rectangle(cx - 150, cy - 200, 40, 40, {
        mass: p.mass2,
        friction: 0.3,
        render: { fillStyle: '#ff0055' }
      })
      trackMass(ball, 'mass')
      trackMass(box, 'mass2')
      live.bouncy.push(ball, box)
      Matter.World.add(engine.world, [ramp, ball, box])
    }

    liveRef.current = live
    applyLive(engine, live, p)
  }, [currentSetup, clearWorld])

  // Initialization (runs once per mount; StrictMode's mount/unmount/mount is fully cleaned up)
  useEffect(() => {
    const scene = sceneRef.current
    const parent = scene.parentElement
    sizeRef.current = measure(parent)

    const engine = Matter.Engine.create()
    engineRef.current = engine

    const render = Matter.Render.create({
      element: scene,
      engine: engine,
      options: {
        width: sizeRef.current.width,
        height: sizeRef.current.height,
        wireframes: false,
        background: '#0a0a0a'
      }
    })
    render.canvas.style.display = 'block'

    const mouse = Matter.Mouse.create(render.canvas)
    mouse.pixelRatio = render.options.pixelRatio
    releaseMouseWheel(mouse)
    render.mouse = mouse
    mouseConstraintRef.current = Matter.MouseConstraint.create(engine, {
      mouse: mouse,
      constraint: { stiffness: 0.2, render: { visible: false } }
    })

    const runner = Matter.Runner.create()
    runnerRef.current = runner
    Matter.Render.run(render)

    const handleResize = () => {
      const size = measure(parent)
      if (size.width === sizeRef.current.width && size.height === sizeRef.current.height) return
      sizeRef.current = size
      resizeRender(render, size)
      spawnRef.current?.()
    }
    let observer = null
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(handleResize)
      observer.observe(parent)
    } else {
      window.addEventListener('resize', handleResize)
    }

    return () => {
      if (observer) observer.disconnect()
      else window.removeEventListener('resize', handleResize)
      Matter.Render.stop(render)
      Matter.Runner.stop(runner)
      Matter.Events.off(engine)
      Matter.Events.off(runner)
      Matter.Events.off(render)
      detachMouse(mouse)
      Matter.World.clear(engine.world, false)
      Matter.Engine.clear(engine)
      render.canvas.remove()
      render.textures = {}
      engineRef.current = null
      runnerRef.current = null
      mouseConstraintRef.current = null
      setupHandlerRef.current = null
      liveRef.current = null
    }
  }, [])

  // Handle Play/Pause — a single runner loop at a time, stopped on pause/unmount
  useEffect(() => {
    const runner = runnerRef.current
    const engine = engineRef.current
    if (!isPlaying || !runner || !engine) return
    Matter.Runner.run(runner, engine)
    return () => Matter.Runner.stop(runner)
  }, [isPlaying])

  // Parameter changes: apply live to the running world (declared before the spawn effect so
  // paramsRef is current when a setup change and a parameter change land in the same commit)
  useEffect(() => {
    paramsRef.current = { gravity, gravityConstant, mass, mass2, length, length2, stiffness, stiffness2, damping, restitution }
    applyLive(engineRef.current, liveRef.current, paramsRef.current)
  }, [gravity, gravityConstant, mass, mass2, length, length2, stiffness, stiffness2, damping, restitution])

  // Handle Setup / Reset (the only things that rebuild the world)
  useEffect(() => {
    spawnRef.current = spawnSetup
    spawnSetup()
  }, [spawnSetup, simKey])

  return <div ref={sceneRef} style={{ width: '100%', height: '100%' }} />
}

export default Matter2DViewport

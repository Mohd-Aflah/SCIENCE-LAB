import React, { useEffect, useRef, useCallback } from 'react'
import Matter from 'matter-js'

const Matter2DViewport = ({ currentSetup, isPlaying, gravity, mass, mass2, length, length2, stiffness, stiffness2, damping, restitution, simKey }) => {
  const sceneRef = useRef(null)
  const engineRef = useRef(null)
  const renderRef = useRef(null)
  const runnerRef = useRef(null)
  const sizeRef = useRef({ width: 800, height: 600 })

  const clearWorld = useCallback((engine) => {
    Matter.World.clear(engine.world, false)
    const { width, height } = sizeRef.current
    const wallOpts = { isStatic: true, render: { fillStyle: '#244146' } }
    Matter.World.add(engine.world, [
      Matter.Bodies.rectangle(width / 2, height + 25, width, 50, wallOpts),
      Matter.Bodies.rectangle(width / 2, -25, width, 50, wallOpts),
      Matter.Bodies.rectangle(-25, height / 2, 50, height, wallOpts),
      Matter.Bodies.rectangle(width + 25, height / 2, 50, height, wallOpts),
    ])
  }, [])

  const spawnSetup = useCallback(() => {
    const engine = engineRef.current
    if (!engine) return
    
    clearWorld(engine)
    
    engine.gravity.y = gravity / 9.81 // scale gravity to matter.js defaults (approx 1)

    const { width, height } = sizeRef.current
    const cx = width / 2
    const cy = height / 2
    const top = height * 0.2

    if (currentSetup === 'pendulum') {
      const anchor = { x: cx, y: top }
      const l = length * 50
      const bob = Matter.Bodies.circle(cx + l * 0.8, top + l * 0.6, 20 + mass * 5, { 
        density: mass * 0.04, 
        restitution: restitution,
        render: { fillStyle: '#ff0055' } 
      })
      const constraint = Matter.Constraint.create({ 
        pointA: anchor, 
        bodyB: bob, 
        length: l, 
        stiffness: 1, 
        render: { strokeStyle: '#fff' } 
      })
      Matter.World.add(engine.world, [bob, constraint])
    }
    else if (currentSetup === 'double-pendulum') {
      const anchor = { x: cx, y: top }
      const l1 = length * 40
      const l2 = length2 * 40
      const bob1 = Matter.Bodies.circle(cx + l1, top, 15 + mass * 4, { density: mass * 0.04, render: { fillStyle: '#ff0055' } })
      const bob2 = Matter.Bodies.circle(cx + l1 + l2, top, 15 + mass2 * 4, { density: mass2 * 0.04, render: { fillStyle: '#00ffff' } })
      
      const c1 = Matter.Constraint.create({ pointA: anchor, bodyB: bob1, length: l1, stiffness: 1, render: { strokeStyle: '#fff' } })
      const c2 = Matter.Constraint.create({ bodyA: bob1, bodyB: bob2, length: l2, stiffness: 1, render: { strokeStyle: '#fff' } })
      
      Matter.World.add(engine.world, [bob1, bob2, c1, c2])
    }
    else if (currentSetup === 'cart-pendulum') {
      const track = Matter.Bodies.rectangle(cx, cy, 600, 20, { isStatic: true, render: { fillStyle: '#444' } })
      const cart = Matter.Bodies.rectangle(cx, cy - 20, 60 + mass2 * 10, 30, { density: mass2 * 0.01, friction: 0, render: { fillStyle: '#00ffff' } })
      const bob = Matter.Bodies.circle(cx + 100, cy - 200, 15 + mass * 4, { density: mass * 0.04, render: { fillStyle: '#ff0055' } })
      
      const constraint = Matter.Constraint.create({ bodyA: cart, bodyB: bob, length: length * 40, stiffness: 1, render: { strokeStyle: '#fff' } })
      Matter.World.add(engine.world, [track, cart, bob, constraint])
    }
    else if (currentSetup === 'spring') {
      const anchor = Matter.Bodies.rectangle(cx, top, 20, 20, { isStatic: true, render: { fillStyle: '#fff' } })
      const bob = Matter.Bodies.rectangle(cx, top + 200, 40 + mass * 10, 40 + mass * 10, { 
        density: mass * 0.02, 
        frictionAir: damping * 0.01,
        render: { fillStyle: '#00ffff' } 
      })
      const spring = Matter.Constraint.create({ 
        bodyA: anchor, 
        bodyB: bob, 
        length: 150, 
        stiffness: stiffness * 0.0001, 
        damping: damping * 0.01,
        render: { strokeStyle: '#0ff', type: 'spring' } 
      })
      Matter.World.add(engine.world, [anchor, bob, spring])
      Matter.Body.setPosition(bob, { x: cx, y: top + 250 })
    }
    else if (currentSetup === 'coupled-springs') {
      const anchor1 = Matter.Bodies.rectangle(cx - 200, top, 20, 20, { isStatic: true, render: { fillStyle: '#fff' } })
      const anchor2 = Matter.Bodies.rectangle(cx + 200, top, 20, 20, { isStatic: true, render: { fillStyle: '#fff' } })
      
      const bob1 = Matter.Bodies.rectangle(cx - 100, top + 150, 40, 40, { density: mass * 0.02, render: { fillStyle: '#00ffff' } })
      const bob2 = Matter.Bodies.rectangle(cx + 100, top + 150, 40, 40, { density: mass2 * 0.02, render: { fillStyle: '#ff0055' } })
      
      const s1 = Matter.Constraint.create({ bodyA: anchor1, bodyB: bob1, length: 150, stiffness: stiffness * 0.0001, render: { strokeStyle: '#0ff' } })
      const s2 = Matter.Constraint.create({ bodyA: bob1, bodyB: bob2, length: 150, stiffness: stiffness2 * 0.0001, render: { strokeStyle: '#f0f' } })
      const s3 = Matter.Constraint.create({ bodyA: bob2, bodyB: anchor2, length: 150, stiffness: stiffness * 0.0001, render: { strokeStyle: '#ff0' } })
      
      Matter.World.add(engine.world, [anchor1, anchor2, bob1, bob2, s1, s2, s3])
      Matter.Body.setPosition(bob1, { x: cx - 100, y: top + 200 })
    }
    else if (currentSetup === 'billiards') {
      engine.gravity.y = 0 // top-down view
      const radius = 20
      const balls = []
      for (let col = 0; col < 4; col++) {
        for (let row = 0; row <= col; row++) {
          balls.push(Matter.Bodies.circle(cx + 100 + col * radius * 2, cy - col * radius + row * radius * 2, radius, {
            restitution: restitution,
            frictionAir: 0.01,
            render: { fillStyle: `hsl(${Math.random()*360}, 80%, 60%)` },
          }))
        }
      }
      const cue = Matter.Bodies.circle(cx - 200, cy, radius, { restitution: restitution, frictionAir: 0.01, render: { fillStyle: '#fff' } })
      Matter.Body.setVelocity(cue, { x: 15, y: 0 })
      Matter.World.add(engine.world, [...balls, cue])
    }
    else if (currentSetup === 'nbody') {
      engine.gravity.y = 0
      const bodies = []
      for(let i=0; i<15; i++) {
        bodies.push(Matter.Bodies.circle(cx + (Math.random()-0.5)*400, cy + (Math.random()-0.5)*400, 5 + Math.random()*15, {
          frictionAir: 0,
          restitution: 0.9,
          render: { fillStyle: '#0ff' }
        }))
      }
      Matter.World.add(engine.world, bodies)
      
      // Simple N-body gravity plugin loop
      Matter.Events.on(engine, 'beforeUpdate', () => {
        const G = gravity / 100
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
      })
    }
    else if (currentSetup === 'cradle') {
      const cradle = Matter.Composites.newtonsCradle(cx - 100, top, 5, 20, 200)
      // Modify restitution for cradle
      for (let i = 0; i < cradle.bodies.length; i++) {
        cradle.bodies[i].restitution = restitution
        cradle.bodies[i].render.fillStyle = '#ff0055'
      }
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
        mass, 
        restitution: restitution, 
        friction: 0.05, 
        render: { fillStyle: '#00ffff' } 
      })
      const box = Matter.Bodies.rectangle(cx - 150, cy - 200, 40, 40, {
        mass: mass2,
        restitution: restitution,
        friction: 0.3,
        render: { fillStyle: '#ff0055' }
      })
      Matter.World.add(engine.world, [ramp, ball, box])
    }

    // Add mouse control
    const mouse = Matter.Mouse.create(renderRef.current.canvas)
    const mouseConstraint = Matter.MouseConstraint.create(engine, {
      mouse: mouse,
      constraint: { stiffness: 0.2, render: { visible: false } }
    })
    Matter.World.add(engine.world, mouseConstraint)
    renderRef.current.mouse = mouse
  }, [currentSetup, gravity, mass, mass2, length, length2, stiffness, stiffness2, damping, restitution, clearWorld])

  // Initialization
  useEffect(() => {
    const engine = Matter.Engine.create()
    engineRef.current = engine
    
    const parent = sceneRef.current.parentElement
    sizeRef.current = { width: parent.clientWidth, height: parent.clientHeight }

    const render = Matter.Render.create({
      element: sceneRef.current,
      engine: engine,
      options: {
        width: sizeRef.current.width,
        height: sizeRef.current.height,
        wireframes: false,
        background: '#0a0a0a'
      }
    })
    renderRef.current = render

    Matter.Render.run(render)
    
    const runner = Matter.Runner.create()
    runnerRef.current = runner
    
    // Only run if isPlaying
    if (isPlaying) {
      Matter.Runner.run(runner, engine)
    }

    // Resize handler
    const handleResize = () => {
      const parent = sceneRef.current.parentElement
      if (!parent) return
      sizeRef.current = { width: parent.clientWidth, height: parent.clientHeight }
      render.canvas.width = sizeRef.current.width
      render.canvas.height = sizeRef.current.height
      spawnSetup()
    }
    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      Matter.Render.stop(render)
      Matter.Runner.stop(runner)
      Matter.Engine.clear(engine)
      render.canvas.remove()
      Matter.Events.off(engine)
    }
  }, [])

  // Handle Play/Pause
  useEffect(() => {
    if (runnerRef.current && engineRef.current) {
      if (isPlaying) {
        Matter.Runner.run(runnerRef.current, engineRef.current)
      } else {
        Matter.Runner.stop(runnerRef.current)
      }
    }
  }, [isPlaying])

  // Handle Setup / Reset / Parameter Changes
  useEffect(() => {
    spawnSetup()
  }, [spawnSetup, simKey])

  return <div ref={sceneRef} style={{ width: '100%', height: '100%' }} />
}

export default Matter2DViewport

import React, { useEffect, useRef, useImperativeHandle, forwardRef, useCallback } from 'react'
import Matter from 'matter-js'
import { periodicTable } from '../../../data/elementsData'


const parseFormula = (formula) => {
  const matches = [...formula.matchAll(/([A-Z][a-z]?)(\d*)/g)]
  return matches.flatMap(match => {
    const count = match[2] ? Number(match[2]) : 1
    return Array.from({ length: Math.min(count, 24) }, () => match[1])
  })
}

const addWalls = (world, width, height) => {
  const wallOpts = { isStatic: true, label: 'boundary', friction: 0, restitution: 1, render: { fillStyle: '#244146' } }
  Matter.World.add(world, [
    Matter.Bodies.rectangle(width / 2, height + 24, width, 48, wallOpts),
    Matter.Bodies.rectangle(width / 2, -24, width, 48, wallOpts),
    Matter.Bodies.rectangle(-24, height / 2, 48, height, wallOpts),
    Matter.Bodies.rectangle(width + 24, height / 2, 48, height, wallOpts),
  ])
}

const elementBySymbol = (symbol) => periodicTable.find(el => el.symbol === symbol)

const Chemistry2DViewport = forwardRef(({ temperature, bondStrength, isPlaying }, ref) => {
  const sceneRef = useRef(null)
  const engineRef = useRef(null)
  const renderRef = useRef(null)
  const runnerRef = useRef(null)
  const sizeRef = useRef({ width: 800, height: 600 })

  const clearWorld = useCallback(() => {
    const engine = engineRef.current
    if (!engine) return
    Matter.World.clear(engine.world, false)
    addWalls(engine.world, sizeRef.current.width, sizeRef.current.height)
    const mouse = renderRef.current?.mouse
    if (mouse) {
      Matter.World.add(engine.world, Matter.MouseConstraint.create(engine, {
        mouse: mouse,
        constraint: { stiffness: 0.2, render: { visible: false } },
      }))
    }
  }, [])

  const spawnElement = useCallback((symbol) => {
    const engine = engineRef.current
    if (!engine) return
    const el = elementBySymbol(symbol)
    if (!el) return
    const { width, height } = sizeRef.current
    const radius = Math.max(14, Math.min(44, el.radius * 42))
    const atom = Matter.Bodies.circle(width / 2 + (Math.random() - 0.5) * 120, height / 2 + (Math.random() - 0.5) * 100, radius, {
      label: `atom:${symbol}`,
      restitution: 0.95,
      frictionAir: 0.002,
      render: { fillStyle: el.color || '#f8fafc' },
    })
    Matter.Body.setVelocity(atom, { x: (Math.random() - 0.5) * temperature / 45, y: (Math.random() - 0.5) * temperature / 45 })
    Matter.World.add(engine.world, atom)
  }, [temperature])

  const spawnCompound = useCallback((compoundFormula) => {
    const engine = engineRef.current
    if (!engine) return
    const symbols = parseFormula(compoundFormula)
    if (!symbols.length) return

    const { width, height } = sizeRef.current
    const limited = symbols.slice(0, 36)
    const center = { x: width / 2, y: height / 2 }
    const composite = Matter.Composite.create({ label: `compound:${compoundFormula}` })
    const bodies = limited.map((symbol, index) => {
      const el = elementBySymbol(symbol) || { radius: 0.5, color: '#e2e8f0' }
      const angle = (index / Math.max(limited.length, 1)) * Math.PI * 2
      const ring = 42 + Math.floor(index / 8) * 34
      const radius = Math.max(12, Math.min(40, el.radius * 38))
      const body = Matter.Bodies.circle(center.x + Math.cos(angle) * ring, center.y + Math.sin(angle) * ring, radius, {
        label: `atom:${symbol}`,
        restitution: 0.88,
        frictionAir: 0.0015,
        render: { fillStyle: el.color || '#f8fafc' },
      })
      Matter.Composite.add(composite, body)
      return body
    })

    const constraints = []
    if (bodies.length > 1) {
      const centralIndex = bodies.findIndex(body => !body.label.includes(':H'))
      const centerBody = bodies[centralIndex >= 0 ? centralIndex : 0]
      bodies.forEach((body, index) => {
        if (body === centerBody) return
        const bond = Matter.Constraint.create({
          label: 'bond',
          bodyA: centerBody,
          bodyB: body,
          stiffness: bondStrength,
          damping: 0.02,
          length: centerBody.circleRadius + body.circleRadius + 18 + (index % 3) * 5,
          render: { strokeStyle: '#94a3b8', lineWidth: 2 },
        })
        constraints.push(bond)
      })
    }
    Matter.Composite.add(composite, constraints)
    Matter.World.add(engine.world, composite)
    Matter.Body.setVelocity(bodies[0], { x: (Math.random() - 0.5) * 4, y: (Math.random() - 0.5) * 4 })
  }, [bondStrength])

  useImperativeHandle(ref, () => ({
    spawnElement,
    spawnCompound,
    clearWorld
  }))

  useEffect(() => {
    const engine = Matter.Engine.create()
    engine.gravity.x = 0
    engine.gravity.y = 0
    engineRef.current = engine

    const parent = sceneRef.current.parentElement
    sizeRef.current = { width: parent.clientWidth, height: parent.clientHeight }

    const render = Matter.Render.create({
      element: sceneRef.current,
      engine,
      options: {
        width: sizeRef.current.width,
        height: sizeRef.current.height,
        wireframes: false,
        background: '#020205',
        pixelRatio: window.devicePixelRatio || 1,
      },
    })
    renderRef.current = render
    
    const mouse = Matter.Mouse.create(render.canvas)
    render.mouse = mouse

    addWalls(engine.world, sizeRef.current.width, sizeRef.current.height)
    Matter.World.add(engine.world, Matter.MouseConstraint.create(engine, {
      mouse: mouse,
      constraint: { stiffness: 0.2, render: { visible: false } },
    }))

    Matter.Render.run(render)
    const runner = Matter.Runner.create()
    runnerRef.current = runner
    
    if (isPlaying) {
      Matter.Runner.run(runner, engine)
    }

    const resize = () => {
      const parent = sceneRef.current?.parentElement
      if (!parent) return
      sizeRef.current = { width: parent.clientWidth, height: parent.clientHeight }
      render.options.width = sizeRef.current.width
      render.options.height = sizeRef.current.height
      render.canvas.width = sizeRef.current.width
      render.canvas.height = sizeRef.current.height
      render.canvas.style.width = `${sizeRef.current.width}px`
      render.canvas.style.height = `${sizeRef.current.height}px`
    }

    window.addEventListener('resize', resize)

    const kickTimer = window.setInterval(() => {
      if (!isPlaying) return;
      const bodies = Matter.Composite.allBodies(engine.world).filter(body => !body.isStatic)
      const speed = Math.sqrt(temperature / 300) * 0.035
      bodies.forEach(body => {
        Matter.Body.applyForce(body, body.position, { x: (Math.random() - 0.5) * speed, y: (Math.random() - 0.5) * speed })
      })
    }, 350)

    return () => {
      window.clearInterval(kickTimer)
      window.removeEventListener('resize', resize)
      Matter.Render.stop(render)
      Matter.Runner.stop(runner)
      Matter.World.clear(engine.world, false)
      Matter.Engine.clear(engine)
      if (render.canvas) render.canvas.remove()
    }
  }, [])

  useEffect(() => {
    if (runnerRef.current && engineRef.current) {
      if (isPlaying) {
        Matter.Runner.run(runnerRef.current, engineRef.current)
      } else {
        Matter.Runner.stop(runnerRef.current)
      }
    }
  }, [isPlaying])

  return <div ref={sceneRef} style={{ width: '100%', height: '100%' }} />
})

Chemistry2DViewport.displayName = 'Chemistry2DViewport'

export default Chemistry2DViewport

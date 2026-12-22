import React, { useEffect, useRef, useImperativeHandle, forwardRef, useCallback } from 'react'
import Matter from 'matter-js'
import { periodicTable } from '../../../data/elementsData'
import { parseFormula as parseFormulaCounts } from './chem3d/formula.js'


// Shared parser (handles parentheses, e.g. Ca(OH)2, CO(NH2)2) → flat list of symbols
const parseFormula = (formula) => (parseFormulaCounts(formula) || []).flatMap(({ symbol, count }) =>
  Array.from({ length: Math.min(count, 24) }, () => symbol))

const addWalls = (world, width, height) => {
  const wallOpts = { isStatic: true, label: 'boundary', friction: 0, restitution: 1, render: { fillStyle: '#244146' } }
  Matter.World.add(world, [
    Matter.Bodies.rectangle(width / 2, height + 24, width, 48, wallOpts),
    Matter.Bodies.rectangle(width / 2, -24, width, 48, wallOpts),
    Matter.Bodies.rectangle(-24, height / 2, 48, height, wallOpts),
    Matter.Bodies.rectangle(width + 24, height / 2, 48, height, wallOpts),
  ])
}

const ELEMENTS = new Map(periodicTable.map(el => [el.symbol, el]))
const elementBySymbol = (symbol) => ELEMENTS.get(symbol)

const MOUSE_EVENTS = [
  ['mousemove', 'mousemove'], ['mousedown', 'mousedown'], ['mouseup', 'mouseup'],
  ['mousewheel', 'mousewheel'], ['DOMMouseScroll', 'mousewheel'],
  ['touchmove', 'mousemove'], ['touchstart', 'mousedown'], ['touchend', 'mouseup'],
]

const detachMouse = (mouse) => {
  if (!mouse?.element) return
  MOUSE_EVENTS.forEach(([type, handler]) => mouse.element.removeEventListener(type, mouse[handler]))
}

const measure = (el) => ({
  width: Math.max(1, Math.floor(el?.clientWidth || 800)),
  height: Math.max(1, Math.floor(el?.clientHeight || 600)),
})

const Chemistry2DViewport = forwardRef(({ temperature, bondStrength, isPlaying }, ref) => {
  const sceneRef = useRef(null)
  const engineRef = useRef(null)
  const runnerRef = useRef(null)
  const mouseConstraintRef = useRef(null)
  const sizeRef = useRef({ width: 800, height: 600 })
  // Latest props for long-lived callbacks (thermal kick timer)
  const temperatureRef = useRef(temperature)
  const isPlayingRef = useRef(isPlaying)
  temperatureRef.current = temperature
  isPlayingRef.current = isPlaying

  const clearWorld = useCallback(() => {
    const engine = engineRef.current
    if (!engine) return
    Matter.World.clear(engine.world, false)
    Matter.Engine.clear(engine)
    addWalls(engine.world, sizeRef.current.width, sizeRef.current.height)
    // Re-add the single persistent mouse constraint (creating new ones would leak engine listeners)
    const mouseConstraint = mouseConstraintRef.current
    if (mouseConstraint) {
      mouseConstraint.body = null
      mouseConstraint.constraint.bodyB = null
      Matter.World.add(engine.world, mouseConstraint)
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
      const angle = (index / limited.length) * Math.PI * 2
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
      // Central atom = first non-hydrogen atom (exact match, so e.g. He/Hg aren't treated as H)
      const centralIndex = bodies.findIndex(body => body.label !== 'atom:H')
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
  }), [spawnElement, spawnCompound, clearWorld])

  useEffect(() => {
    const scene = sceneRef.current
    const parent = scene.parentElement
    const engine = Matter.Engine.create()
    engine.gravity.x = 0
    engine.gravity.y = 0
    engineRef.current = engine

    sizeRef.current = measure(parent)

    const render = Matter.Render.create({
      element: scene,
      engine,
      options: {
        width: sizeRef.current.width,
        height: sizeRef.current.height,
        wireframes: false,
        background: '#020205',
        pixelRatio: window.devicePixelRatio || 1,
      },
    })
    render.canvas.style.display = 'block'

    const mouse = Matter.Mouse.create(render.canvas)
    // Matter reads the ratio with parseInt, which breaks fractional DPRs (1.25, 1.5…)
    mouse.pixelRatio = render.options.pixelRatio
    // Don't let Matter.Mouse preventDefault() wheel events (would hijack page scrolling)
    mouse.element.removeEventListener('mousewheel', mouse.mousewheel)
    mouse.element.removeEventListener('DOMMouseScroll', mouse.mousewheel)
    render.mouse = mouse
    mouseConstraintRef.current = Matter.MouseConstraint.create(engine, {
      mouse: mouse,
      constraint: { stiffness: 0.2, render: { visible: false } },
    })

    clearWorld()

    Matter.Render.run(render)
    const runner = Matter.Runner.create()
    runnerRef.current = runner

    const resize = () => {
      const size = measure(parent)
      if (size.width === sizeRef.current.width && size.height === sizeRef.current.height) return
      sizeRef.current = size
      render.options.width = size.width
      render.options.height = size.height
      render.bounds.max.x = render.bounds.min.x + size.width
      render.bounds.max.y = render.bounds.min.y + size.height
      Matter.Render.setPixelRatio(render, render.options.pixelRatio) // resizes canvas (backing store × DPR)
      // Move the walls to the new bounds, keeping existing atoms
      const walls = Matter.Composite.allBodies(engine.world).filter(body => body.label === 'boundary')
      Matter.Composite.remove(engine.world, walls)
      addWalls(engine.world, size.width, size.height)
      // Pull any atoms left outside the shrunken area back inside
      Matter.Composite.allBodies(engine.world).forEach(body => {
        if (body.isStatic) return
        const x = Math.min(Math.max(body.position.x, 20), size.width - 20)
        const y = Math.min(Math.max(body.position.y, 20), size.height - 20)
        if (x !== body.position.x || y !== body.position.y) Matter.Body.setPosition(body, { x, y })
      })
    }

    let observer = null
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(resize)
      observer.observe(parent)
    } else {
      window.addEventListener('resize', resize)
    }

    // Thermal agitation: random kicks scaled by √T (reads latest props through refs)
    const kickTimer = window.setInterval(() => {
      if (!isPlayingRef.current) return
      const speed = Math.sqrt(Math.max(temperatureRef.current, 0) / 300) * 0.035
      Matter.Composite.allBodies(engine.world).forEach(body => {
        if (body.isStatic) return
        Matter.Body.applyForce(body, body.position, { x: (Math.random() - 0.5) * speed, y: (Math.random() - 0.5) * speed })
      })
    }, 350)

    return () => {
      window.clearInterval(kickTimer)
      if (observer) observer.disconnect()
      else window.removeEventListener('resize', resize)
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
    }
  }, [])

  // Play/Pause — a single runner loop at a time, stopped on pause/unmount
  useEffect(() => {
    const runner = runnerRef.current
    const engine = engineRef.current
    if (!isPlaying || !runner || !engine) return
    Matter.Runner.run(runner, engine)
    return () => Matter.Runner.stop(runner)
  }, [isPlaying])

  return <div ref={sceneRef} style={{ width: '100%', height: '100%' }} />
})

Chemistry2DViewport.displayName = 'Chemistry2DViewport'

export default Chemistry2DViewport

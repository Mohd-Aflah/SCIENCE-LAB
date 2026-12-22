// Shared helpers for the 2D canvas simulations.

// Inter isn't bundled, so always give the canvas a sans-serif fallback chain.
export const FONT_FAMILY = 'Inter, system-ui, Segoe UI, Roboto, sans-serif'
export const font = (size, weight = '') => `${weight ? `${weight} ` : ''}${size}px ${FONT_FAMILY}`

/**
 * Size a canvas for crisp rendering on high-DPI screens.
 *
 * The backing store becomes `width * dpr` × `height * dpr`, and the returned context is
 * pre-scaled so all drawing code keeps using LOGICAL coordinates (0..width, 0..height).
 * Render functions must therefore use the logical width/height, never canvas.width/height.
 * Safe to call every frame: it only reallocates when the size or DPR changes.
 */
export function setupCanvas(canvas, width, height) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const w = Math.round(width * dpr)
  const h = Math.round(height * dpr)
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w
    canvas.height = h
  }
  const ctx = canvas.getContext('2d')
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  return ctx
}

/** Convert a pointer event to the canvas' logical coordinate space. */
export function pointerToCanvas(e, canvas, width, height) {
  const rect = canvas.getBoundingClientRect()
  return {
    x: ((e.clientX - rect.left) / rect.width) * width,
    y: ((e.clientY - rect.top) / rect.height) * height,
  }
}

/** Style for a canvas that scales to its container while keeping its aspect ratio. */
export const canvasStyle = (width, height, extra) => ({
  width: '100%',
  height: 'auto',
  aspectRatio: `${width} / ${height}`,
  display: 'block',
  borderRadius: 8,
  ...extra,
})

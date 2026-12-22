// Non-overlapping placement: walk a golden-angle spiral in the XY plane (facing the default
// camera) and take the first spot whose bounding sphere clears every existing molecule.
// Bounding radii are rotation-invariant, so auto-rotating molecules never collide.
const GOLDEN = Math.PI * (3 - Math.sqrt(5))

export const findFreeSpot = (existing, radius, gap = 0.8, step = 0.9) => {
  const fits = (x, y) => existing.every(m => {
    const dx = m.position[0] - x
    const dy = m.position[1] - y
    const dz = m.position[2]
    const min = m.radius + radius + gap
    return dx * dx + dy * dy + dz * dz >= min * min
  })
  for (let k = 0; k < 5000; k++) {
    const r = step * Math.sqrt(k)
    const x = r * Math.cos(k * GOLDEN)
    const y = r * Math.sin(k * GOLDEN)
    if (fits(x, y)) return [x, y, 0]
  }
  // Fallback (should not happen with ≤30 molecules): beyond everything on the x axis
  const far = existing.reduce((m, e) => Math.max(m, Math.abs(e.position[0]) + e.radius), 0)
  return [far + radius + gap, 0, 0]
}

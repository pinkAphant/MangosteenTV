// Horizontal box/disk footprints extruded along Y, or spheres. Subtract
// box half-extents before computing point-to-disk or point-to-box distance.
function touches(a, b) {
  const gap = (axis) => Math.max(0, Math.abs(a[axis] - b[axis]) - a['h' + axis] - b['h' + axis])
  const dy = gap('y')
  const dzx = Math.max(0, Math.hypot(gap('z'), gap('x')) - a.disk - b.disk)
  return Math.hypot(dy, dzx) <= a.ball + b.ball + 1e-6
}
export function connectivity(source) {
  const solids = source
    .trim()
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((line) => {
      const [op, name, , ...nums] = line.trim().split(/\s+/)
      const [x, y, z, w, h, d] = nums.map(Number)
      return {
        name,
        x,
        y,
        z,
        hx: op === 'box' ? w / 2 : 0,
        hy: op === 'sphere' ? 0 : h / 2,
        hz: op === 'box' ? d / 2 : 0,
        disk: op === 'cylinder' ? w / 2 : 0,
        ball: op === 'sphere' ? w / 2 : 0,
      }
    })
  const components = []
  const left = new Set(solids)
  while (left.size) {
    const group = [left.values().next().value]
    left.delete(group[0])
    for (const a of group)
      for (const b of left)
        if (touches(a, b)) {
          group.push(b)
          left.delete(b)
        }
    components.push(group.map((s) => s.name))
  }
  return components
}

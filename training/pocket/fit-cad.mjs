// Preserve part names and colors. Recognized stacks can reuse authored shapes.
// A solid with an integer center can land exactly on a whole-mm plane when
// its vertical extent is even. A single mm of overlap handles an odd total.
import { assembly } from '../../src/engine/cadAssembly.ts'
import { designs } from '../dual/examples.mjs'
import { connectivity } from '../dual/connectivity.mjs'

export function dimension(brief) {
  const match = brief.match(/\b(height|diameter|width)\s*[:=]?\s*(\d+)\s*mm\b/i)
  const reverse = brief.match(/\b(\d+)\s*mm\s*(tall|high|wide|diameter)\b/i)
  if (!match && !reverse) return
  const axis = /^(height|tall|high)$/i.test(match?.[1] ?? reverse[2]) ? 1 : 0
  const mm = Number(match?.[2] ?? reverse[1])
  if (mm < 1 || mm > 99999) throw Error('The requested size must be 1–99999 mm.')
  return { axis, mm }
}

const even = (n) => 2 * Math.max(1, Math.round(n / 2))
const parse = (text) =>
  text
    .trim()
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((line) =>
      line
        .trim()
        .split(/\s+/)
        .map((s, i) => (i < 3 ? s : Number(s))),
    )
const references = designs.map(([, text]) => parse(text))
function measure(text) {
  const { root, size, bounds, names } = assembly(text)
  for (const mesh of root.children) {
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
  return { size, bounds, names }
}
function stack(parts, target) {
  if (parts.some((p) => p[3] !== 0 || p[5] !== 0))
    throw Error('Stack requires all centers on the Y axis. Set X and Z to zero first.')
  // Use the authored proportions when the complete ordered stack matches a Studio design.
  const reference = references.find(
    (rows) => rows.length === parts.length && rows.every((p, i) => p[1] === parts[i][1] && !p[3] && !p[5]),
  )
  if (target && reference) {
    for (const [i, p] of parts.entries()) parts[i] = [reference[i][0], p[1], p[2], ...reference[i].slice(3)]
  }
  const heights = parts.map((p) => (p[0] === 'sphere' ? p[6] : p[7]))
  const total = heights.reduce((sum, h) => sum + h, 0)
  const width = Math.max(...parts.map((p) => p[6]))
  const scale = target ? target.mm / (target.axis === 1 ? total : width) : 1
  const goal = target?.axis === 1 ? target.mm : even(total * scale)
  if (goal < parts.length * 2 || (goal % 2 && parts.length === 1))
    throw Error('Height cannot be represented by these integer centers.')
  let y = 0,
    nominal = 0
  for (const [i, p] of parts.entries()) {
    nominal += heights[i]
    const remain = parts.length - i - 1
    const surface = remain
      ? Math.min(goal - 2 * remain - (goal % 2), Math.max(y + 2, even((nominal * goal) / total)))
      : goal
    const h = surface - y + (remain ? 0 : goal % 2)
    p[4] = surface - h / 2
    if (p[0] === 'sphere') p[6] = h
    else {
      const radialScale = target?.axis === 0 || reference ? scale : 1
      p[6] = Math.max(1, Math.round(p[6] * radialScale))
      p[7] = h
      if (p[0] === 'box') p[8] = Math.max(1, Math.round(p[8] * radialScale))
    }
    y = surface
  }
}

function legs(parts, target) {
  const top = parts.find((p) => p[1] === 'top')
  const feet = parts.filter((p) => /^leg_[fb][lr]$/.test(p[1]))
  if (!top || feet.length !== 4 || parts.length !== 5 || parts.some((p) => p[0] !== 'box')) return false
  if (target?.axis === 0) top[6] = target.mm
  top[8] = Math.max(top[8], ...feet.map((p) => 2 * Math.abs(p[5]) + p[8]))
  const [w, thickness, d] = top.slice(6)
  const height = target?.axis === 1 ? target.mm - thickness : even(feet[0][7])
  if (height < 2 || height % 2 || thickness % 2) throw Error('Legs and tabletop need positive, even heights.')
  top.splice(3, 3, 0, height + thickness / 2, 0)
  for (const p of feet) {
    if (p[6] * 2 > w || p[8] * 2 > d) throw Error('Increase the tabletop dimensions to cover all four legs.')
    p[3] = (p[1].endsWith('l') ? -1 : 1) * Math.floor((w - p[6]) / 2)
    p[4] = height / 2
    p[5] = (p[1].startsWith('leg_f') ? 1 : -1) * Math.floor((d - p[8]) / 2)
    p[7] = height
  }
  return true
}

export function fitCAD(text, brief) {
  const target = dimension(brief)
  const { names } = measure(text)
  const required = brief
    .match(/\bParts:\s*([a-z0-9_ ,]+)/i)?.[1]
    ?.trim()
    .split(/[,\s]+/)
  if (required && (names.length !== required.length || required.some((name) => !names.includes(name))))
    throw Error('Edit the missing or extra parts before fitting. Required: ' + required.join(', '))
  const parts = parse(text)
  if (!legs(parts, target)) stack(parts, target)
  const source = parts.map((p) => p.join(' ')).join('\n')
  const { bounds, size } = measure(source)
  if (target && size[target.axis] !== target.mm)
    throw Error('This size cannot be reached with these part dimensions.')
  if (Math.abs(bounds.min.y) > 1e-5 || connectivity(source).length !== 1)
    throw Error('Assembly did not settle on a single connected stack.')
  return source
}

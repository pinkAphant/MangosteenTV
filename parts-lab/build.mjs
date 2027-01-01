import { Group, Mesh, MeshStandardMaterial } from 'three'
import { boxPart, makeSocket, makeTaperedStrut, analyzeGeometry, workstationSchema } from '@pinkaphant/kolmo/cad'
import Ajv from 'ajv'
import { original, recipe } from './schema.mjs'

const ajv = new Ajv({ allErrors: true })
const validators = { radio: ajv.compile(original), prop: ajv.compile(recipe) }

export function validate(input) {
  const key = input?.radio ? 'radio' : 'prop'
  const test = validators[key]
  if (!test(input)) throw Error(ajv.errorsText(test.errors))
  return workstationSchema({ domain: 'mangosteen', archetypes: ['host', 'set', key], extras: input }, [
    'host',
    'set',
    'prop',
    'radio',
  ]).extras
}

// Moss FM's original hand-authored radio, expressed in the same millimetres as generated parts.
function radioParts({ width, color }) {
  const parts = [],
    w = width === 'wide' ? 940 : 720
  const add = (id, w, h, d, x, y, z, color) => parts.push({ id, w, h, d, x, y, z, color, shape: 'box' })
  const ink = '#262440',
    cream = '#ffe8a1'
  add('case', w, 530, 320, 0, 320, 0, color)
  add('grille', w * 0.52, 390, 30, -w * 0.17, 320, 170, ink)
  for (let i = 0; i < 7; i++) add('slat' + i, w * 0.46, 18, 18, -w * 0.17, 160 + i * 52, 190, cream)
  add('dial', w * 0.28, 130, 36, w * 0.28, 450, 170, ink)
  add('needle', 18, 95, 18, w * 0.32, 450, 195, '#ff5738')
  for (const side of [-1, 1]) {
    add('foot' + side, 120, 60, 240, side * w * 0.33, 30, 0, ink)
    add('handle' + side, 40, 130, 35, side * w * 0.24, 650, 0, ink)
    add('key' + side, 70, 90, 46, w * 0.28 + side * 60, 240, 180, cream)
  }
  add('grip', w * 0.48 + 40, 45, 40, 0, 720, 0, ink)
  return parts
}

// Bounds and contact warnings go back to the designer alongside the renders.
// Axis-aligned bounds are a broad phase only, especially for round parts.
function inspect(parts) {
  const warnings = [],
    supported = new Set()
  const overlap = (a, b) =>
    ['x', 'y', 'z'].every((axis, i) => Math.abs(a[axis] - b[axis]) * 2 <= a['whd'[i]] + b['whd'[i]] + 0.001)
  for (const p of parts) {
    if (
      Math.abs(p.x) + p.w / 2 > 520 ||
      Math.abs(p.z) + p.d / 2 > 340 ||
      p.y - p.h / 2 < 0 ||
      p.y + p.h / 2 > 1050
    )
      warnings.push(p.id + ' exceeds the design envelope')
    if (p.y === p.h / 2) supported.add(p)
    if ((p.shape === 'disc' && p.w !== p.h) || (p.shape === 'post' && p.w !== p.d))
      warnings.push(p.id + ' uses width for both radial dimensions')
  }
  for (const p of supported) for (const b of parts) if (overlap(p, b)) supported.add(b)
  for (const p of parts) if (!supported.has(p)) warnings.push(p.id + ' has no contact path to pedestal')
  return warnings
}

export function build(input) {
  const design = validate(input)
  const parts = design.radio ? radioParts(design.radio) : design.prop.parts
  const group = new Group()
  const names = new Set()
  let triangles = 0
  for (const { id, shape, w, h, d, x, y, z, color } of parts) {
    if (
      names.has(id) ||
      [w, h, d].some((v) => v < 10 || v > 1200) ||
      [x, y, z].some((v) => Math.abs(v) > 1500)
    )
      throw Error('Invalid ID or dimensions for ' + id)
    names.add(id)
    const surface = new MeshStandardMaterial({ color, roughness: 0.48 })
    const at = [x / 1000, y / 1000, z / 1000]
    let mesh
    if (shape === 'box') mesh = boxPart(id, [w / 1000, h / 1000, d / 1000], at, surface)
    else {
      const axis = shape === 'disc' ? [0, 0, d / 2000] : [0, h / 2000, 0]
      mesh = new Mesh(
        makeTaperedStrut(
          axis.map((v) => -v),
          axis,
          w / 2000,
          w / 2000,
          32,
        ),
        surface,
      )
      mesh.position.set(...at)
      mesh.name = id
    }
    const m = analyzeGeometry(mesh.geometry)
    if (
      !m.finite ||
      !m.triangleCount ||
      m.degenerateTriangleCount ||
      m.nonManifoldEdgeKeys.length ||
      m.boundaryEdgeKeys.length ||
      m.duplicateTriangleKeys.length ||
      m.inconsistentOrientationEdgeCount
    )
      throw Error('Invalid solid ' + id)
    triangles += m.triangleCount
    group.add(mesh)
  }
  if (design.radio) group.add(makeSocket('carry', [0, 0.72, 0]))
  return { design, group, report: { parts: parts.length, triangles, warnings: inspect(parts) } }
}

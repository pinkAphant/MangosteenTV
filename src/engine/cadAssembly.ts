import { Group, Mesh, MeshStandardMaterial, Box3, Vector3 } from 'three'
import { extrudeProfileGeometry, roundedRectProfile, makeLathe } from '@khr3/cad/mesh'
import { exportKhrGlb, type KhrExportNodeSpec, type KhrImplicitShape } from '@khr3/core'
export function assembly(script: string) {
  const lines = script
    .trim()
    .split(/\r?\n/)
    .filter((l) => l.trim())
  if (!lines.length || lines.length > 64) throw Error('Invalid part count')
  const root = new Group()
  root.name = 'Assembly'
  const names = new Set<string>()
  const specs: KhrExportNodeSpec[] = []
  let volume = 0
  for (const line of lines) {
    const [op, name, color, ...tokens] = line.trim().split(/\s+/)
    const arity = op === 'box' ? 6 : op === 'cylinder' ? 5 : op === 'sphere' ? 4 : 0
    if (
      !arity ||
      tokens.length !== arity ||
      !/^#[\da-f]{6}$/i.test(color) ||
      !/^[a-z][a-z0-9_]{0,39}$/.test(name) ||
      names.has(name) ||
      tokens.some((t) => !/^-?\d{1,5}$/.test(t)) ||
      tokens.slice(3).some((t) => Number(t) <= 0)
    )
      throw Error('Invalid solid ' + line.slice(0, 80))
    names.add(name)
    const [x, y, z, w, h, d] = tokens.map((t) => Number(t) / 1000)
    const r = w / 2
    let shape: KhrImplicitShape, geometry
    if (op === 'box') {
      shape = { type: 'box', size: [w, h, d] }
      geometry = extrudeProfileGeometry(roundedRectProfile(w, d, 0), [], h, 'XZ', 0, { snapToLattice: false })
      volume += w * h * d
    } else if (op === 'cylinder') {
      shape = { type: 'cylinder', height: h, radiusTop: r, radiusBottom: r }
      geometry = makeLathe(
        [
          [0, -h / 2],
          [r, -h / 2],
          [r, h / 2],
          [0, h / 2],
        ],
        32,
        { snapToLattice: false },
      )
      volume += Math.PI * r * r * h
    } else {
      shape = { type: 'sphere', radius: r }
      geometry = makeLathe(
        Array.from({ length: 17 }, (_, i): [number, number] => [
          r * Math.sin((i * Math.PI) / 16),
          -r * Math.cos((i * Math.PI) / 16),
        ]),
        32,
        { snapToLattice: false },
      )
      volume += (4 * Math.PI * r ** 3) / 3
    }
    const mesh = new Mesh(geometry, new MeshStandardMaterial({ color }))
    mesh.position.set(x, y, z)
    mesh.name = name
    root.add(mesh)
    specs.push({ nodeName: name, collider: { shape } })
  }
  const bounds = new Box3().setFromObject(root, true)
  specs.unshift({ nodeName: root.name, motion: { mass: volume * 500 } })
  return {
    root,
    specs,
    bounds,
    size: bounds
      .getSize(new Vector3())
      .toArray()
      .map((n) => Math.round(n * 1000)),
    names: [...names],
  }
}
export async function compileCAD(text: string) {
  const { root, specs } = assembly(text)
  try {
    return await exportKhrGlb(root, specs, { recipe: text })
  } finally {
    for (const obj of root.children as Mesh<any, MeshStandardMaterial>[]) {
      obj.geometry.dispose()
      obj.material.dispose()
    }
  }
}

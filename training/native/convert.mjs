import { existsSync, readFileSync, createReadStream, mkdirSync, writeFileSync, readdirSync } from 'node:fs'
import { createGunzip } from 'node:zlib'
import { createInterface } from 'node:readline'
import { createHash } from 'node:crypto'
import { Vector3, Box3, Mesh, Group, MeshStandardMaterial } from 'three'
import { makeLathe, extrudeProfileGeometry, buildLoftedSolid, ellipseProfile, roundedRectProfile } from '@khr3/cad/mesh'
const dir = '.training/native/',
  out = dir + 'dataset/'
const round = (x) => Math.round(x * 1e8) / 1e8
const fmt = (x) => JSON.stringify(x, (_, v) => (typeof v === 'number' ? round(v) : v))
const hash = (x) => createHash('sha256').update(x).digest('hex')
function check(b, error) {
  if (!b) throw Error(error)
}
function rings(p) {
  const levels = new Map(),
    edges = new Map()
  const z = (i) => p.vertices[i][2]
  for (let i = 0; i < p.vertices.length; i++) {
    if (!levels.has(z(i))) levels.set(z(i), new Map())
    edges.set(i, new Set())
  }
  check(levels.size >= 2 && levels.size <= 64, 'levels')
  for (const face of p.triangles) {
    if (face.every((i) => z(i) === z(face[0]))) continue
    for (let k = 0; k < 3; k++) {
      const i = face[k],
        j = face[(k + 1) % 3]
      if (z(i) !== z(j)) {
        edges.get(i).add(j)
        edges.get(j).add(i)
      } else {
        const level = levels.get(z(i))
        for (const [a, b] of [
          [i, j],
          [j, i],
        ]) {
          if (!level.has(a)) level.set(a, new Set())
          level.get(a).add(b)
        }
      }
    }
  }
  const layers = [...levels]
    .sort(([a], [b]) => a - b)
    .map(([height, map]) => {
      const loops = []
      while (map.size) {
        const first = map.keys().next().value,
          loop = []
        let i = first
        do {
          const adj = map.get(i)
          check(adj?.size === 2, 'open profile')
          const next = [...adj].find((j) => j !== loop.at(-1))
          loop.push(i)
          map.delete(i)
          i = next
        } while (i !== first)
        loops.push(loop)
      }
      check(loops.length, 'missing profile')
      return { height, loops }
    })
  const xy = (i) => p.vertices[i].slice(0, 2)
  const area = (loop) =>
    loop.reduce((s, i, k) => {
      const [x, y] = xy(i),
        [a, b] = xy(loop[(k + 1) % loop.length])
      return s + x * b - y * a
    }, 0)
  const low = layers[0],
    high = layers.at(-1)
  if (layers.length === 2) {
    const key = (l) =>
      l.loops
        .flat()
        .map((i) => fmt(xy(i)))
        .sort()
        .join()
    if (key(low) === key(high)) {
      const [outer, ...holes] = low.loops
        .sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)))
        .map((loop) => loop.map(xy))
      return [
        'extrudeProfileGeometry',
        [outer, holes, high.height - low.height, 'XZ', (high.height + low.height) / 2],
      ]
    }
  }
  check(
    layers.every((l) => l.loops.length === 1 && l.loops[0].length === low.loops[0].length),
    'unequal rings',
  )
  const ordered = [low.loops[0]]
  for (const {
    loops: [loop],
  } of layers.slice(1)) {
    const prev = ordered.at(-1)
    const options = []
    for (const seq of [loop, [...loop].reverse()]) {
      for (const start of edges.get(prev[0])) {
        const k = seq.indexOf(start)
        if (k < 0) continue
        const next = seq.slice(k).concat(seq.slice(0, k))
        if (next.every((j, i) => edges.get(prev[i]).has(j))) options.push(next)
      }
    }
    check(options.length, 'loft correspondence')
    const distance = (seq) =>
      seq.reduce(
        (s, j, i) => s + new Vector3(...p.vertices[j]).distanceToSquared(new Vector3(...p.vertices[prev[i]])),
        0,
      )
    ordered.push(options.sort((a, b) => distance(a) - distance(b))[0])
  }
  return [
    'buildLoftedSolid',
    [
      ordered.map((loop) =>
        loop.map((i) => {
          const [x, y, z] = p.vertices[i]
          return [x, z, -y]
        }),
      ),
    ],
  ]
}
function operation(p) {
  if (p.profile) {
    const path = p.profile.slice()
    path.push(path[0])
    return ['makeLathe', [path, p.segments]]
  }
  return rings(p)
}
function measure(points, faces) {
  let area = 0,
    volume = 0
  const cross = new Vector3(),
    ab = new Vector3(),
    ac = new Vector3()
  for (const [i, j, k] of faces) {
    const a = points[i],
      b = points[j],
      c = points[k]
    cross.crossVectors(ab.subVectors(b, a), ac.subVectors(c, a))
    area += cross.length() / 2
    volume += cross.dot(a) / 6
  }
  return [area, Math.abs(volume)]
}
function verify(p, geometry) {
  const src = p.vertices.map(([x, y, z]) => new Vector3(x, z, -y)),
    a = geometry.attributes.position
  const dst = Array.from({ length: a.count }, (_, i) => new Vector3().fromBufferAttribute(a, i))
  const ids = geometry.index?.array ?? dst.map((_, i) => i)
  const faces = Array.from({ length: ids.length / 3 }, (_, i) => ids.slice(i * 3, i * 3 + 3))
  const [area, volume] = measure(src, p.triangles),
    [a2, v2] = measure(dst, faces)
  const da = Math.abs(1 - a2 / area),
    dv = Math.abs(1 - v2 / volume)
  check(da < 0.001 && dv < 0.001, 'area or volume')
  const eps = 1e-6
  function covers(from, to) {
    const grid = new Map()
    const cell = (p) => p.toArray().map((x) => Math.floor(x / eps))
    for (const p of to) {
      const k = cell(p).join()
      if (!grid.has(k)) grid.set(k, [])
      grid.get(k).push(p)
    }
    function has(p) {
      const [x, y, z] = cell(p)
      for (const i of [x, x - 1, x + 1])
        for (const j of [y, y - 1, y + 1])
          for (const k of [z, z - 1, z + 1])
            if (grid.get([i, j, k].join())?.some((q) => q.distanceTo(p) <= eps)) return true
      return false
    }
    return from.every(has)
  }
  check(covers(src, dst) && covers(dst, src), 'vertex deviation')
  return { da, dv }
}
const api = { makeLathe, extrudeProfileGeometry, buildLoftedSolid }
// Restore editable rectangles and ellipses only if the sampled boundary agrees.
function compact(loop) {
  const n = loop.length
  const xs = loop.map((p) => p[0]),
    ys = loop.map((p) => p[1])
  const w = Math.max(...xs) - Math.min(...xs),
    h = Math.max(...ys) - Math.min(...ys)
  const center = [Math.min(...xs) + w / 2, Math.min(...ys) + h / 2]
  const name = n === 4 ? 'roundedRectProfile' : 'ellipseProfile'
  const args = JSON.parse(fmt(n === 4 ? [w, h, 0, center] : [w / 2, h / 2, center, n]))
  const sample = name === 'ellipseProfile' ? ellipseProfile(...args) : roundedRectProfile(...args)
  if (sample.length === n && sample.every(([x, y]) => loop.some(([a, b]) => Math.hypot(a - x, b - y) < 2e-8))) {
    return { points: sample, code: 'cad.' + name + '(' + args.map(fmt).join(',') + ')' }
  }
  return { points: loop, code: fmt(loop) }
}
function convert(parts) {
  const group = new Group(),
    ops = [],
    errors = []
  for (const p of parts) {
    const [op, raw] = operation(p)
    const args = JSON.parse(fmt(raw))
    const code = args.map(fmt)
    if (op === 'extrudeProfileGeometry') {
      const outer = compact(args[0]),
        holes = args[1].map(compact)
      args[0] = outer.points
      args[1] = holes.map((h) => h.points)
      code[0] = outer.code
      code[1] = '[' + holes.map((h) => h.code).join(',') + ']'
    }
    const geometry = api[op](...args, { snapToLattice: false })
    errors.push(verify(p, geometry))
    const mesh = new Mesh(geometry, new MeshStandardMaterial({ color: p.color }))
    mesh.name = p.name
    mesh.matrixAutoUpdate = false
    mesh.matrix.fromArray(p.matrix)
    group.add(mesh)
    ops.push({ op, args, code })
  }
  const bounds = new Box3().setFromObject(group, true),
    center = bounds.getCenter(new Vector3())
  const dims = bounds
    .getSize(new Vector3())
    .toArray()
    .map((x) => Math.round(x * 10000) / 10)
  check(
    dims.every((x) => x > 0 && x < 100000),
    'size',
  )
  center.y = bounds.min.y
  const calls = ops.map(({ op, code }, i) => {
    const mesh = group.children[i],
      m = mesh.matrix.clone()
    m.setPosition(new Vector3().setFromMatrixPosition(m).sub(center))
    const values = JSON.parse(fmt(m.elements))
    const pos = values.slice(12, 15)
    check(mesh.matrix.determinant() > 0, 'matrix')
    const transform = m
      .clone()
      .setPosition(0, 0, 0)
      .elements.every((v, k) => Math.abs(v - (k % 5 === 0 ? 1 : 0)) < 2e-7)
      ? fmt(pos)
      : fmt(values)
    return (
      '  add(' +
      fmt(mesh.name) +
      ',' +
      fmt(parts[i].color) +
      ',' +
      transform +
      ',cad.' +
      op +
      '(' +
      code.join(',') +
      ',options))'
    )
  })
  const source = `import * as cad from '@khr3/cad/mesh'
import { Group, Mesh, MeshStandardMaterial } from 'three'
export function build() {
  const model = new Group()
  const options = { snapToLattice: false }
  function add(name, color, pose, geometry) {
    const mesh = new Mesh(geometry, new MeshStandardMaterial({ color }))
    mesh.name = name
    if (pose.length === 3) mesh.position.fromArray(pose)
    else {
      mesh.matrixAutoUpdate = false
      mesh.matrix.fromArray(pose)
    }
    model.add(mesh)
  }
${calls.join('\n')}
  return model
}
`
  check(source.length < 9000, 'program length')
  return {
    dims,
    source,
    ops: ops.map((x) => x.op),
    maxAreaError: Math.max(...errors.map((x) => x.da)),
    maxVolumeError: Math.max(...errors.map((x) => x.dv)),
    shape: hash(fmt(ops.map(({ op, args }) => [op, args]))),
  }
}
mkdirSync(out + 'programs', { recursive: true })
const rows = [],
  rejects = [],
  seen = new Set(),
  shapes = new Set()
for (const file of readdirSync(dir)
  .filter((x) => x.endsWith('.gz') && existsSync(dir + x.slice(0, -2) + 'done'))
  .sort()) {
  const data = new Map(
    readFileSync(dir + file.split('.')[0] + '.jsonl', 'utf8')
      .trim()
      .split('\n')
      .map((l) => {
        const x = JSON.parse(l)
        return [x.id, x]
      }),
  )
  const stream = createReadStream(dir + file)
  for await (const line of createInterface({
    input: file.endsWith('.gz') ? stream.pipe(createGunzip()) : stream,
  })) {
    const { id, parts, error } = JSON.parse(line)
    if (seen.has(id)) continue
    seen.add(id)
    const { program, ...row } = data.get(id)
    try {
      check(!error, error)
      check(/^[a-z0-9_-]+$/i.test(id), 'invalid id')
      const { source, ...metrics } = convert(parts)
      check(!shapes.has(metrics.shape), 'duplicate geometry')
      shapes.add(metrics.shape)
      const split = parseInt(hash(row.entry).slice(0, 6), 16) % 10 === 0 ? 'dev' : 'train'
      const messages = [
        {
          role: 'system',
          content:
            'Write an ES module exporting build() returning a Three.js Group. Use @khr3/cad in meters with Y up, centered horizontally and standing on the floor.',
        },
        {
          role: 'user',
          content:
            'Make ' +
            row.entry.replaceAll('_', ' ') +
            '. XYZ size in mm ' +
            metrics.dims.join(' × ') +
            '. Parts: ' +
            parts.map((p) => p.name + ' ' + p.color).join(', ') +
            '.',
        },
        { role: 'assistant', content: source },
      ]
      writeFileSync(out + 'programs/' + id + '.mjs', source)
      rows.push({
        meta: {
          ...row,
          ...metrics,
          split,
          sourceSplit: row.split,
          modified: 'Reconstructed as centered native @khr3/cad solids from Sand3D with flat colors.',
        },
        messages,
      })
    } catch (e) {
      rejects.push({ id, reason: e.message })
    }
  }
}
function save(name, items) {
  writeFileSync(out + name + '.jsonl', items.map((x) => JSON.stringify(x) + '\n').join(''))
}
for (const split of ['train', 'dev']) {
  const selected = rows.filter((x) => x.meta.split === split)
  save(
    split,
    selected.map(({ messages }) => ({ messages })),
  )
  save(
    split + '.manifest',
    selected.map((x) => x.meta),
  )
}
save('rejected', rejects)
console.log(
  seen.size,
  rows.length,
  Object.entries(Object.groupBy(rejects, (x) => x.reason))
    .map(([k, v]) => [k, v.length])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10),
)

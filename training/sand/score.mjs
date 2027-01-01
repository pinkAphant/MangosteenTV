// Compare exported predictions only. Never execute generated Python in this tool.
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { loadKhrGlb, disposeKhrBundle } from '@khr3/core/bundle'
import { validateKhrGlb } from '@khr3/core/glb'
import { Box3, Vector3 } from 'three'
import assert from 'node:assert/strict'
const [split, directory] = process.argv.slice(2)
if (!['test', 'dev'].includes(split) || !directory) throw Error('Expected dev or test and a GLB directory')
const base = resolve('.training/sand-data')
const lines = (file) =>
  readFileSync(base + '/' + file + '.jsonl', 'utf8')
    .trim()
    .split('\n')
    .map(JSON.parse)
const data = lines(split)
const manifest = lines(split + '.manifest')
async function surface(file, step) {
  const bytes = readFileSync(file)
  if (!validateKhrGlb(bytes).valid) throw Error('KHR validation failed')
  const bundle = await loadKhrGlb(bytes)
  try {
    const scene = bundle.scene
    const bounds = new Box3().setFromObject(scene, true)
    const size = bounds.getSize(new Vector3())
    const center = bounds.getCenter(new Vector3())
    const cells = new Set()
    const pitch = step ?? Math.max(...size.toArray()) / 32
    if (!(pitch > 0) || size.length() > pitch * 100) throw Error('Implausible size')
    let count = 0
    scene.traverse((mesh) => {
      if (!mesh.isMesh) return
      const { index, attributes } = mesh.geometry
      const pos = attributes.position
      const vertex = (i) =>
        new Vector3()
          .fromBufferAttribute(pos, index ? index.getX(i) : i)
          .applyMatrix4(mesh.matrixWorld)
          .sub(center)
          .divideScalar(pitch)
      for (let i = 0; i < (index?.count ?? pos.count); i += 3) {
        if (++count > 50000) throw Error('Excessive triangle count')
        const a = vertex(i),
          b = vertex(i + 1),
          c = vertex(i + 2)
        const n = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c)) * 2))
        b.sub(a)
        c.sub(a)
        const p = new Vector3()
        for (let j = 0; j <= n; j++)
          for (let k = 0; k <= n - j; k++) {
            p.copy(a)
              .addScaledVector(b, j / n)
              .addScaledVector(c, k / n)
            cells.add(Math.round(p.x) * 65536 + Math.round(p.y) * 256 + Math.round(p.z))
          }
      }
    })
    if (!cells.size) throw Error('Empty scene')
    return { cells, pitch, size: size.toArray(), count, floor: bounds.min.y }
  } finally {
    disposeKhrBundle(bundle)
  }
}
function dice(a, b) {
  let overlap = 0
  for (const key of a) if (b.has(key)) overlap++
  return (2 * overlap) / (a.size + b.size)
}
const results = []
for (const [i, m] of manifest.entries()) {
  const file = resolve(directory, m.task, m.id + '.glb')
  const row = { id: m.id, task: m.task, score: 0 }
  results.push(row)
  const ref = await surface(base + '/assets/' + m.id + '.glb')
  if (directory === '--self-test') {
    const other = await surface(base + '/assets/' + manifest[(i + 1) % manifest.length].id + '.glb')
    assert.equal(dice(ref.cells, ref.cells), 1)
    row.score = dice(ref.cells, other.cells)
    continue
  }
  if (!existsSync(file)) {
    row.error = 'missing'
    continue
  }
  try {
    const candidate = await surface(file, ref.pitch)
    const budget = Number(data[i].messages[1].content.match(/At most (\d+) triangles/)[1])
    if (!budget || candidate.count > budget) throw Error('triangle budget')
    if (Math.abs(candidate.floor) > 0.0011) throw Error('floor')
    if (candidate.size.some((v, i) => Math.abs(v - ref.size[i]) > Math.max(0.001, 0.03 * ref.size[i])))
      throw Error('dimensions')
    row.score = dice(ref.cells, candidate.cells)
  } catch (e) {
    row.error = e.message
  }
}
if (directory === '--self-test') assert(results.some((r) => r.score < 0.5))
else for (const r of results) console.log(JSON.stringify(r))
for (const task of ['build', 'repair']) {
  const rows = results.filter((r) => r.task === task)
  console.error(
    task,
    rows.length,
    'valid',
    rows.filter((r) => !r.error).length,
    'mean',
    rows.reduce((a, r) => a + r.score, 0) / rows.length,
  )
}

// Build and test the same GLBs through Kolmo's asset library admission path.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { exportKhrGlb } from '@khr3/core'
import { validateKhrGlb } from '@khr3/core/glb'
import { disposeKhrBundle } from '@khr3/core/bundle'
import { Box3, Vector3 } from 'three'
import assert from 'node:assert/strict'
import { admitGameAsset } from '../../../Kolmo/src/gate.ts'
const root = resolve('.training/native/dataset'),
  dest = root + '/props'
mkdirSync(dest, { recursive: true })
const manifest = ['train', 'dev'].flatMap((s) =>
  readFileSync(root + '/' + s + '.manifest.jsonl', 'utf8')
    .trim()
    .split('\n')
    .filter(Boolean)
    .map(JSON.parse),
)
const snacks = new Set([
  'Donut',
  'Quiche Kake',
  'Cheeseburger',
  'Iced Tea',
  'Apple Low Poly #01',
  'Carrot',
  'Simple Toadstool',
  'Macha Bubble Tea',
  'Low Poly Cookie',
  'Glowing lolipop',
  'Push Pop',
  'Ice Cream Cone 2019',
])
const items = []
for (const meta of manifest) {
  const title = meta.attribution.split('"')[1]
  if (
    (title === 'Donut' && !meta.id.startsWith('objaverse-f76b')) ||
    !snacks.has(title) ||
    meta.family !== 'food and drink'
  )
    continue
  const { build } = await import(root + '/programs/' + meta.id + '.mjs')
  const model = build()
  model.name = 'Snack'
  model.updateMatrixWorld(true)
  const box = new Box3().setFromObject(model, true)
  const size = box.getSize(new Vector3()).toArray()
  const mass = Number((size.reduce((a, b) => a * b) * 250).toFixed(5))
  const specs = [{ nodeName: model.name, motion: { mass } }]
  for (const [i, mesh] of model.children.entries()) {
    mesh.geometry.applyMatrix4(mesh.matrix)
    mesh.matrix.identity()
    mesh.position.set(0, 0, 0)
    mesh.matrixAutoUpdate = true
    mesh.name = 'Part_' + i
    specs.push({
      nodeName: mesh.name,
      collider: { meshNodeName: mesh.name, convexHull: true, friction: 0.6, restitution: 0.12 },
    })
  }
  const glb = await exportKhrGlb(model, specs, { source: meta.attribution, modified: meta.modified })
  assert(validateKhrGlb(new Uint8Array(glb)).valid)
  const { kind, bundle, sizeM } = await admitGameAsset(glb)
  assert.equal(bundle.bodies.length, 1)
  assert.equal(bundle.bodies[0].colliders.length, model.children.length)
  assert(sizeM.every((v, i) => Math.abs(v - size[i]) < 0.00001))
  snacks.delete(title)
  const file = title.toLowerCase().replaceAll(' ', '-').replaceAll('#', '') + '.glb'
  writeFileSync(dest + '/' + file, new Uint8Array(glb))
  items.push({ file, kind, sizeM, mass, parts: specs.length - 1, ...meta })
  console.log(file, kind, model.children.length)
  disposeKhrBundle(bundle)
}
assert.equal(snacks.size, 0)
writeFileSync(dest + '/credits.json', JSON.stringify(items, null, 2))

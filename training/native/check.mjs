// Re-import each locally generated CAD module and verify the final poses and extents.
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { Box3, Vector3 } from 'three'
import assert from 'node:assert/strict'
const root = resolve('.training/native/dataset')
const read = (file) =>
  readFileSync(root + '/' + file + '.jsonl', 'utf8')
    .trim()
    .split('\n')
    .filter(Boolean)
    .map(JSON.parse)
const ids = new Set(),
  shapes = new Set(),
  entries = new Map()
const report = {
  train: 0,
  dev: 0,
  food: 0,
  parts: 0,
  operations: {},
  maxAreaError: 0,
  maxVolumeError: 0,
  failed: read('rejected').length,
}
for (const split of ['train', 'dev']) {
  const manifest = read(split + '.manifest'),
    data = read(split)
  assert.equal(data.length, manifest.length)
  for (const [i, meta] of manifest.entries()) {
    assert.equal(meta.split, split)
    assert.equal(meta.sourceSplit, 'train')
    assert(!ids.has(meta.id) && !shapes.has(meta.shape))
    assert.equal(entries.get(meta.entry) ?? split, split)
    entries.set(meta.entry, split)
    ids.add(meta.id)
    shapes.add(meta.shape)
    const file = root + '/programs/' + meta.id + '.mjs'
    assert.equal(readFileSync(file, 'utf8'), data[i].messages[2].content)
    const { build } = await import(file)
    const model = build()
    const box = new Box3().setFromObject(model, true)
    const center = box.getCenter(new Vector3())
    assert(Math.max(Math.abs(box.min.y), Math.abs(center.x), Math.abs(center.z)) < 1e-5, meta.id)
    const size = box.getSize(new Vector3()).toArray()
    assert(
      size.every((v, k) => Math.abs(v * 1000 - meta.dims[k]) < 0.051),
      meta.id,
    )
    assert.equal(model.children.length, meta.ops.length)
    for (const child of model.children) {
      child.geometry.dispose()
      child.material.dispose()
    }
    for (const op of meta.ops) report.operations[op] = (report.operations[op] ?? 0) + 1
    report.parts += meta.ops.length
    report[split]++
    report.maxAreaError = Math.max(report.maxAreaError, meta.maxAreaError)
    report.maxVolumeError = Math.max(report.maxVolumeError, meta.maxVolumeError)
    if (meta.family === 'food and drink') report.food++
  }
}
assert(report.train && report.dev)
console.log(report)
writeFileSync(root + '/verified.json', JSON.stringify(report, null, 2))

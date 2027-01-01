import assert from 'node:assert/strict'
import { fitCAD } from './fit-cad.mjs'
import { assembly, compileCAD } from '../../src/engine/cadAssembly.ts'
import { validateKhrGlb } from '@khr3/core/glb'
import { loadKhrGlb, disposeKhrBundle } from '@khr3/core/bundle'
import { connectivity } from '../dual/connectivity.mjs'
import { solids } from './solids.mjs'
import { designs } from '../dual/examples.mjs'
const samples = [...solids()].filter((s) => s.index === 0 && !/arcade|bench|seat/.test(s.family))
samples.push({ family: 'light', source: designs[1][1] })
for (const { source, family } of samples) {
  for (const [instruction, axis, mm] of [
    ['Width 600 mm', 0, 600],
    ['720 mm tall', 1, 720],
  ]) {
    const fitted = fitCAD(source, instruction)
    const { size, names, bounds } = assembly(fitted)
    assert.equal(size[axis], mm, family)
    assert(Math.abs(bounds.min.y) < 1e-5)
    assert.equal(connectivity(fitted).length, 1)
    const data = await compileCAD(fitted)
    assert(validateKhrGlb(data).valid)
    const asset = await loadKhrGlb(data)
    assert.equal(asset.bodies[0].colliders.length, names.length)
    disposeKhrBundle(asset)
  }
}
assert.throws(() => fitCAD(designs[1][1], 'Parts: shade arm'), /missing or extra/)
assert.throws(() => fitCAD(designs[0][1], 'Width 640 mm'), /Y axis/)
assert.equal(assembly(fitCAD(designs[1][1], '737 mm high')).size[1], 737)
console.log(samples.length * 2, 'fitted KHR assemblies passed')

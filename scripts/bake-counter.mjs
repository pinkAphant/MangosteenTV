import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { exportKhrGlb } from '@khr3/core'
import { validateKhrGlb } from '@khr3/core/glb'
import { loadKhrGlb, disposeKhrBundle } from '@khr3/core/bundle'
import { assembly } from '../src/engine/cadAssembly.ts'
import { buildProp } from '../src/components/cadProp.ts'
import { counter } from './counter-recipes.mjs'
for (const [name, [, source]] of Object.entries(counter)) {
  const { root, specs, bounds } = assembly(source)
  const { heights } = await buildProp(source)
  const center = bounds.getCenter(new Vector3())
  const size = bounds.getSize(new Vector3())
  const scale = 0.64 / Math.max(...size.toArray())
  root.name = specs[0].nodeName = name
  root.userData = { drop: heights, displayScale: scale, displayCenter: center.toArray(), recipe: source }
  const bytes = await exportKhrGlb(root, specs)
  assert(validateKhrGlb(bytes).valid)
  const loaded = await loadKhrGlb(bytes)
  assert.equal(loaded.bodies[0].colliders.length, root.children.length)
  assert.equal(loaded.scene.getObjectByName(name).userData.recipe, source)
  assert(Math.abs(heights.at(-1) - (size.y * scale) / 2) < 0.005)
  disposeKhrBundle(loaded)
  await writeFile(new URL('../public/snacks/' + name + '.glb', import.meta.url), new Uint8Array(bytes))
  console.log(name, root.children.length, 'colliders')
}

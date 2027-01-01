import test from 'node:test'
import assert from 'node:assert/strict'
import { parseGlbJson } from '@khr3/core/glb'
import { disposeSceneResources } from '@khr3/core/bundle'
import { assembly, compileCAD } from '../src/engine/cadAssembly.ts'
import { parseProp } from '../src/engine/propDocument.ts'
import { localProp } from '../training/dual/local-prop.mjs'

for (const [brief, axis, mm] of [['beac0n 90cm tall',1,900],['desk 1400mm wide',0,1400],['stool 1 m wide',0,1000]]) {
  test(brief, async () => {
    const {text} = localProp(brief)
    const {root,size} = assembly(text)
    try { assert.equal(size[axis],mm) } finally { disposeSceneResources(root) }
    const glb = parseGlbJson(await compileCAD(text))
    assert.deepEqual(glb.scenes[0].extras.khrCad.document,JSON.parse(text))
  })
}

test('reject invalid solids and conflicting requests', () => {
  const doc = parseProp(localProp('desk').text)
  const parts = doc.bodies[0].solids
  parts.push(parts[0])
  assert.throws(() => parseProp(JSON.stringify(doc)))
  parts.pop()
  parts[0] = {...parts[0],kind:'box',size:[1,-1,1]}
  assert.throws(() => parseProp(JSON.stringify(doc)))
  assert.throws(() => localProp('desk 1m tall 2m wide'))
  assert.throws(() => localProp('xyzzy'))
})

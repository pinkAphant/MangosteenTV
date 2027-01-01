import { Box3, Group, Vector3 } from 'three'
import { compileCadDocument } from '@khr3/cad'
import { disposeSceneResources } from '@khr3/core/bundle'
import { importCard, parseProp } from './propDocument.ts'

export function assembly(text: string) {
  const compiled = compileCadDocument(parseProp(importCard(text)))
  const root = new Group()
  root.name = 'Assembly'
  const body = compiled.scene.children[0]
  root.add(...body.children)
  const bounds = new Box3().setFromObject(root, true)
  const size = bounds.getSize(new Vector3()).toArray().map(n => Math.round(n*1000))
  return {root, specs:compiled.specs, bounds, size, names: root.children.map(obj => obj.name)}
}

export async function compileCAD(text: string) {
  const compiled = compileCadDocument(parseProp(importCard(text)))
  try {
    return await compiled.toGlb()
  } finally {
    disposeSceneResources(compiled.scene)
  }
}

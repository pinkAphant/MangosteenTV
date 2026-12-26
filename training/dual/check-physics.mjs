import { buildProp } from '../../src/components/cadProp.ts'
import { designs } from './examples.mjs'
import { Box3 } from 'three'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const rows = [...designs]
for (const arm of ['base', 'tuned']) {
  const file = '.training/dual/' + arm + '.jsonl'
  if (fs.existsSync(file))
    for (const r of fs.readFileSync(file, 'utf8').trim().split('\n').map(JSON.parse))
      if (r.task === 'cad' && fs.existsSync('.training/dual/' + arm + '/' + r.id + '.glb'))
        rows.push([arm + ' ' + r.id, r.content])
}
for (const [name, text] of rows) {
  const { model, heights } = await buildProp(text)
  model.position.y = heights.at(-1)
  const gap = new Box3().setFromObject(model, true).min.y
  assert(heights.every(Number.isFinite))
  assert(Math.abs(gap) < 0.005, name + ' settled ' + gap + ' m off the stand')
  assert(heights.at(0) > 1.25)
}
console.log(rows.length, 'native assemblies settled within 5 mm of the stand')

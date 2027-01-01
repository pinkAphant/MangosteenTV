// Production edits for the six CAD briefs, kept separate from all model scores.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { compileCAD, assembly } from '../../src/engine/cadAssembly.ts'
import { validateKhrGlb } from '@khr3/core/glb'
import { loadKhrGlb, disposeKhrBundle } from '@khr3/core/bundle'
import { buildProp } from '../../src/components/cadProp.ts'
import { connectivity } from './connectivity.mjs'
import { tests } from './prompts.mjs'
import { Box3 } from 'three'
const folder = '.training/dual/finished/'
fs.mkdirSync(folder, { recursive: true })
const fixes = {
  tea: [
    1,
    160,
    'Include the lid and finial in the total height.',
    `cylinder body #1d6d6d 0 62 0 120 124
cylinder lid #c9a227 0 134 0 128 20
sphere finial #b33831 0 150 0 20
box label #f2e5c9 0 62 60 64 58 10`,
  ],
  desk: [0, 1200, 'Keep the original desk unchanged.'],
  beacon: [
    1,
    600,
    'Extend the lamp to meet the white band.',
    `cylinder foot #949494 0 60 0 400 120
cylinder tower #d0342c 0 240 0 240 360
cylinder band #ffffff 0 420 0 260 60
cylinder light #ffd23f 0 495 0 160 90
cylinder cap #26221f 0 570 0 200 60`,
  ],
  espresso: [
    1,
    340,
    'Set the cup height, move it onto the tray, align the spout and clear space for the controls.',
    `box base #1e1e1e 0 20 0 300 40 320
box body #b7232c 0 190 -65 280 300 190
box spout #b9b9b9 0 220 70 40 40 120
box tray #333333 0 50 91 240 20 130
cylinder cup #ffffff 0 112 101 92 104
sphere button_left #e3b341 -85 278 31 30
sphere button_right #e3b341 85 278 31 30`,
  ],
  bench: [
    0,
    1400,
    'Set each slat on both supports and extend the posts into the back.',
    `box slat_front #4a7c59 0 450 130 1400 40 120
box slat_middle #4a7c59 0 450 0 1400 40 120
box slat_rear #4a7c59 0 450 -130 1400 40 120
box support_left #7d7469 -532 215 0 105 430 370
box support_right #7d7469 532 215 0 105 430 370
box back #4a7c59 0 780 -155 1400 260 40
box post_left #7d7469 -532 650 -190 60 440 40
box post_right #7d7469 532 650 -190 60 440 40`,
  ],
  cake: [
    0,
    240,
    'Include frosting in the outer diameter.',
    `cylinder lower #542e21 0 60 0 232 120
cylinder lower_icing #fff5e1 0 124 0 240 16
cylinder upper #542e21 0 184 0 160 112
cylinder upper_icing #fff5e1 0 244 0 168 16
sphere cherry #d8262c 0 268 0 40`,
  ],
}
const records = []
for (const test of tests.filter((t) => t.task === 'cad')) {
  const { id, parts } = test
  const raw = fs.readFileSync('.training/dual/tuned/' + id + '.txt', 'utf8')
  const [dim, target, edit, text = raw] = fixes[id]
  const { size, names, bounds } = assembly(text)
  assert.equal(size[dim], target)
  assert.deepEqual(names.sort(), [...parts].sort())
  assert(Math.abs(bounds.min.y) < 0.00001)
  assert.equal(connectivity(text).length, 1, id)
  const glb = await compileCAD(text)
  assert(validateKhrGlb(glb).valid)
  const asset = await loadKhrGlb(glb)
  assert.equal(asset.bodies[0].colliders.length, parts.length)
  disposeKhrBundle(asset)
  const { model, heights } = await buildProp(text)
  model.position.y = heights.at(-1)
  assert(Math.abs(new Box3().setFromObject(model, true).min.y) < 0.005)
  fs.writeFileSync(folder + id + '.glb', new Uint8Array(glb))
  fs.writeFileSync(folder + id + '.txt', text + '\n')
  records.push({
    id,
    arm: 'finished',
    task: 'cad',
    brief: test.messages[1].content,
    title: 'Production · ' + id,
    edit,
    source: text,
  })
  console.log(id, size, names.length)
}
fs.writeFileSync('training/dual/finished.json', JSON.stringify(records, null, 2) + '\n')

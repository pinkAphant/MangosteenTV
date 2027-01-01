import fs from 'node:fs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { assembly, compileCAD } from '../../src/engine/cadAssembly.ts'
import { loadKhrGlb, disposeKhrBundle } from '@khr3/core/bundle'
import { validateKhrGlb } from '@khr3/core/glb'
import { connectivity } from '../dual/connectivity.mjs'
import { designs } from '../dual/examples.mjs'
import { counter } from '../../scripts/counter-recipes.mjs'
import { animals, plots, snacks, places } from '../../src/engine/emojiStory.ts'
import { parseScript } from '../../src/engine/screenplay.ts'
import { validateMovie, validateShow } from '../../src/engine/showScript.ts'
import { cases } from './cases.mjs'
import { messages, screenplay } from './brief.mjs'
import { stories, writeStory } from './stories.mjs'
import { solids } from './solids.mjs'

const dir = '.training/pocket'
fs.mkdirSync(dir, { recursive: true })
const digest = (s) => createHash('sha256').update(s).digest('hex')
const rows = []
const briefs = new Set(cases.map((t) => t.brief))
const sources = new Set()
function add(task, family, brief, content, split) {
  assert(!briefs.has(brief), brief)
  assert(!sources.has(content), family)
  briefs.add(brief)
  sources.add(content)
  const row = { messages: [...messages(task, brief), { role: 'assistant', content }] }
  rows.push({ task, family, split, hash: digest(brief), row })
}
const actors = Object.keys(animals)
const food = Object.keys(snacks)
const locations = Object.keys(places)
for (const [i, story] of stories.entries()) {
  const plot = Object.keys(plots).find((key) => plots[key] === story[0])
  for (let j = 0; j < 6; j++) {
    const k = i * 6 + j
    const emoji =
      actors[k % actors.length] +
      actors[(k + 31) % actors.length] +
      food[(k * 5) % food.length] +
      plot +
      locations[k % locations.length]
    for (const task of ['movie', 'episode']) {
      const info = screenplay(task, emoji)
      const content = writeStory(story, info)
      const parsed = parseScript(content)
      assert.deepEqual(parsed.problems, [])
      assert.equal(parsed.movie, task === 'movie')
      const show = (parsed.movie ? validateMovie : validateShow)(parsed.show)
      assert.deepEqual(
        parsed.movie ? show.cues.filter((c) => c.do === 'set').map((c) => c.name) : [show.set],
        info.sets,
      )
      assert.equal(show.cues.filter((c) => c.do === 'fx').length, 1)
      assert.deepEqual(
        show.cues.filter((c) => c.do === 'say').map((c) => c.text),
        story[2].map((s) => s.replace('$', info.food)),
      )
      add(task, story[1], info.brief, content, story[1] === 'COLD READ' ? 'valid' : 'train')
    }
  }
}
async function cad(family, description, source, split) {
  const { size, names, bounds, root } = assembly(source)
  const brief = description + '. XYZ ' + size.join(' x ') + ' mm. Parts: ' + names.join(' ')
  for (const mesh of root.children) {
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
  if (briefs.has(brief) || sources.has(source)) return
  assert(Math.abs(bounds.min.y) < 0.00001, family)
  assert.equal(connectivity(source).length, 1, family)
  const glb = await compileCAD(source)
  assert(validateKhrGlb(glb).valid)
  const asset = await loadKhrGlb(glb)
  try {
    assert.equal(asset.bodies.length, 1)
    assert.equal(asset.bodies[0].colliders.length, names.length)
  } finally {
    disposeKhrBundle(asset)
  }
  add('cad', family, brief, source, split)
}
for (const [description, source] of [...designs, ...Object.values(counter)]) {
  await cad(description, description, source, description.includes('railway') ? 'valid' : 'train')
}
for (const { family, description, source, index } of [...solids()].sort(
  (a, b) => (a.index % 11) - (b.index % 11),
)) {
  // Sample across the size grid, hold out an entire design independently of scale.
  const selected = index % 11 === 0
  const split = selected ? (family === 'clay planter' ? 'valid' : 'train') : 'reserve'
  await cad(family, description, source, split)
}
rows.sort((a, b) => a.hash.localeCompare(b.hash))
for (const split of ['train', 'valid', 'reserve']) {
  const subset = rows.filter((r) => r.split === split)
  const file = subset.map((r) => JSON.stringify(r.row)).join('\n') + '\n'
  const path = dir + '/' + split + '.jsonl'
  if (fs.existsSync(path)) assert.equal(digest(fs.readFileSync(path)), digest(file), path)
  else fs.writeFileSync(path, file, { flag: 'wx' })
  console.log(split, subset.length, new Set(subset.map((r) => r.family)).size, 'families', digest(file))
}
fs.writeFileSync(
  dir + '/manifest.json',
  JSON.stringify(
    rows.map(({ row, ...meta }) => meta),
    null,
    2,
  ),
)

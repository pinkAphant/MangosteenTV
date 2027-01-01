import assert from 'node:assert/strict'
import fs from 'node:fs'
import { cases } from './cases.mjs'
import { fitCAD } from './fit-cad.mjs'
import { assembly, compileCAD } from '../../src/engine/cadAssembly.ts'
import { connectivity } from '../dual/connectivity.mjs'
import { validateKhrGlb } from '@khr3/core/glb'
import { loadKhrGlb, disposeKhrBundle } from '@khr3/core/bundle'
import { parseScript } from '../../src/engine/screenplay.ts'
import { validateMovie, validateShow } from '../../src/engine/showScript.ts'
const root = '.training/pocket/'
const read = (name) =>
  fs
    .readFileSync(root + name + '.jsonl', 'utf8')
    .trim()
    .split('\n')
    .map(JSON.parse)
assert.deepEqual(read('test'), cases)
const sentences = (text) =>
  text
    .split(/\r?\n/)
    .filter((s) => /^[ab]: /.test(s))
    .map((s) => s.slice(3))
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
function story(t, content, training) {
  const parsed = parseScript(content)
  if (parsed.problems.length) throw Error(parsed.problems[0].message)
  const show = (parsed.movie ? validateMovie : validateShow)(parsed.show)
  const cast = Object.entries(show.cast)
    .map(([id, member]) => id + '=' + member.look)
    .join(', ')
  const sets = parsed.movie ? show.cues.filter((c) => c.do === 'set').map((c) => c.name) : [show.set]
  const speech = show.cues.filter((c) => c.do === 'say')
  const lines = speech.map((c) => c.text)
  const actors = cast === t.cast && ['a', 'b'].every((id) => speech.some((c) => c.who === id))
  const route = same(sets, t.sets)
  const drop = show.cues.filter((c) => c.do === 'fx').length === 1
  const food = lines.join(' ').toLowerCase().includes(t.food)
  const reused = lines.filter((line) => training.has(line)).length
  const distinct = new Set(lines).size
  const runnable = parsed.movie === (t.task === 'movie')
  const scenes = content.split(/^\[set [^\]]+\]$/gm)
  const populated =
    !parsed.movie || (!sentences(scenes[0]).length && scenes.slice(1).every((s) => sentences(s).length >= 2))
  const spec =
    runnable && actors && route && populated && drop && food && distinct >= 8 && show.title !== 'UNTITLED'
  return {
    runnable,
    spec,
    actors,
    route,
    populated,
    drop,
    food,
    lines: lines.length,
    distinct,
    reused,
    title: show.title,
  }
}
async function solid(t, content) {
  const { size, names, bounds, root } = assembly(content)
  for (const mesh of root.children) {
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
  const glb = await compileCAD(content)
  assert(validateKhrGlb(glb).valid)
  const asset = await loadKhrGlb(glb)
  try {
    assert.equal(asset.bodies.length, 1)
    assert.equal(asset.bodies[0].colliders.length, names.length)
  } finally {
    disposeKhrBundle(asset)
  }
  const connected = connectivity(content).length === 1
  const onFloor = Math.abs(bounds.min.y) < 0.00001
  const parts = same([...names].sort(), [...t.names].sort())
  const errorMm = size[t.axis] - t.mm
  return {
    runnable: true,
    spec: connected && onFloor && parts && errorMm === 0,
    connected,
    onFloor,
    parts,
    errorMm,
    size,
  }
}
const report = {}
for (const arm of ['base', 'tuned', 'second']) {
  const training = new Set(
    read(arm === 'second' ? 'second/train' : 'train').flatMap((r) => sentences(r.messages.at(-1).content)),
  )
  const rows = read(arm)
  assert.deepEqual(
    rows.map((r) => r.id),
    cases.map((t) => t.id),
  )
  const scores = []
  for (const [i, { content, id }] of rows.entries()) {
    const t = cases[i]
    let result
    try {
      result = t.task === 'cad' ? await solid(t, content) : story(t, content, training)
    } catch (e) {
      result = { runnable: false, spec: false, issue: e.message.slice(0, 120) }
    }
    // Keep assisted geometry separate from raw scores, even if it passes everything.
    if (t.task === 'cad') {
      try {
        const source = fitCAD(content, t.brief)
        result.afterFit = { ...(await solid(t, source)), source }
      } catch (error) {
        result.afterFit = { spec: false, issue: error.message.slice(0, 120) }
      }
    }
    scores.push({ id, task: t.task, ...result })
  }
  report[arm] = scores
  console.log(arm)
  console.log(
    'Verbatim lines',
    scores.reduce((s, t) => s + (t.reused ?? 0), 0),
    'of',
    scores.reduce((s, t) => s + (t.lines ?? 0), 0),
  )
  for (const task of ['episode', 'movie', 'cad']) {
    const subset = scores.filter((s) => s.task === task)
    console.log(
      task,
      subset.filter((s) => s.runnable).length,
      'runnable',
      subset.filter((s) => s.spec).length,
      'brief checks of',
      subset.length,
    )
    if (task === 'cad') console.log('With Fit parts', subset.filter((s) => s.afterFit.spec).length, 'of', subset.length)
  }
}
fs.writeFileSync(root + 'scores.json', JSON.stringify(report, null, 2) + '\n')

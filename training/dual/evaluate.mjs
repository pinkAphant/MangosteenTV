import { connectivity } from './connectivity.mjs'
// Score the raw completions. A repaired production must never overwrite a trial.
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { parseScript } from '../../src/engine/screenplay.ts'
import { validateMovie, validateShow } from '../../src/engine/showScript.ts'
import { price } from '../../src/engine/episodeCost.ts'
import { assembly, compileCAD } from '../../src/engine/cadAssembly.ts'
import { validateKhrGlb } from '@khr3/core/glb'
import { loadKhrGlb, disposeKhrBundle } from '@khr3/core/bundle'
import { tests } from './prompts.mjs'
const root = '.training/dual/'
const frozen = fs.readFileSync(root + 'test.prompts.jsonl', 'utf8')
const hash = createHash('sha256').update(frozen).digest('hex')
assert(fs.readFileSync('training/dual/test.sha256', 'utf8').includes(hash + '  test.prompts.jsonl'))
const fromLines = (text) => text.trim().split('\n').map(JSON.parse)
assert.deepEqual(fromLines(frozen), tests)
const target = {
  tea: [1, 160],
  desk: [0, 1200],
  beacon: [1, 600],
  espresso: [1, 340],
  bench: [0, 1400],
  cake: [0, 240],
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
function checkScript(text, test) {
  const parsed = parseScript(text)
  const show = (parsed.movie ? validateMovie : validateShow)(parsed.show)
  const sets = parsed.movie ? show.cues.filter((c) => c.do === 'set').map((c) => c.name) : [show.set]
  const lines = show.cues.filter((c) => c.do === 'say')
  const drops = show.cues.filter((c) => c.do === 'fx').length
  const cast = Object.entries(show.cast).map(([id, c]) => id + '=' + c.look)
  const format = parsed.movie === (test.task === 'movie')
  const exactCast =
    same(cast, test.cast.split(', ')) && cast.every((t) => lines.some((c) => c.who === t.split('=')[0]))
  const exactSets = same(sets, test.sets)
  const runnable = parsed.problems.length === 0 && format
  const spec = runnable && exactCast && exactSets && lines.length === 18 && (test.id !== 'script-0' || drops === 1)
  return {
    runnable,
    spec,
    format,
    exactCast,
    exactSets,
    title: show.title,
    sets,
    cast,
    lines: lines.length,
    drops,
    issues: parsed.problems,
  }
}

async function checkAssembly(text, test, folder) {
  const { size, names, bounds } = assembly(text)
  const [axis, mm] = target[test.id]
  const glb = await compileCAD(text)
  assert(validateKhrGlb(glb).valid)
  const bundle = await loadKhrGlb(glb)
  try {
    assert.equal(bundle.bodies.length, 1)
    assert.equal(bundle.bodies[0].colliders.length, names.length)
  } finally {
    disposeKhrBundle(bundle)
  }
  fs.writeFileSync(folder + test.id + '.glb', new Uint8Array(glb))
  const components = connectivity(text)
  const exactParts = same([...names].sort(), [...test.parts].sort())
  const errorMm = size[axis] - mm
  const onFloor = Math.abs(bounds.min.y) < 0.00001
  const connected = components.length === 1
  const spec = exactParts && errorMm === 0 && onFloor && connected
  return { runnable: true, spec, size, errorMm, onFloor, connected, exactParts, components }
}
async function evaluate(label) {
  const rows = fromLines(fs.readFileSync(root + label + '.jsonl', 'utf8')).sort((a, b) => a.i - b.i)
  assert.equal(rows.length, tests.length)
  const folder = root + label + '/'
  fs.mkdirSync(folder, { recursive: true })
  const results = []
  for (const [i, row] of rows.entries()) {
    const test = tests[i]
    const { id, task, usage } = row
    assert.equal(row.i, i)
    assert.equal(row.id, test.id)
    assert.equal(task, test.task)
    assert.equal(row.hash, hash)
    assert.equal(row.model, label === 'base' ? 'glm-5p3-flash' : 'mangosteen-cad-tv-504cbdcdc3')
    assert.deepEqual(row.settings, {
      temperature: 0.2,
      reasoning_effort: 'low',
      max_tokens: 4096,
      stop: ['<|assistant|>'],
    })
    fs.writeFileSync(folder + id + '.txt', row.content)
    let metrics
    try {
      metrics = task === 'cad' ? await checkAssembly(row.content, test, folder) : checkScript(row.content, test)
    } catch (e) {
      metrics = { runnable: false, spec: false, error: e.message }
    }
    const usdAtBaseRates = price({
      model: 'glm-5p3-flash',
      input: usage.prompt_tokens,
      cached: usage.prompt_tokens_details?.cached_tokens ?? 0,
      output: usage.completion_tokens,
    })
    results.push({ id, task, finish: row.finish, ms: row.ms, usdAtBaseRates, ...metrics })
  }
  const total = results.reduce((a, r) => a + r.usdAtBaseRates, 0)
  const counts = {}
  for (const task of ['movie', 'episode', 'cad']) {
    const subset = results.filter((r) => r.task === task)
    counts[task] = {
      n: subset.length,
      runnable: subset.filter((r) => r.runnable).length,
      spec: subset.filter((r) => r.spec).length,
      meanUsdAtBaseRates: subset.reduce((a, r) => a + r.usdAtBaseRates, 0) / subset.length,
    }
  }
  console.log(label, total, counts)
  console.table(
    results.map(({ id, runnable, spec, lines, exactSets, exactParts, connected, errorMm }) => ({
      id,
      runnable,
      spec,
      lines,
      exactSets,
      exactParts,
      connected,
      errorMm,
    })),
  )
  return { model: rows[0].model, totalUsdAtBaseRates: total, counts, results }
}
const report = { promptHash: hash, base: await evaluate('base') }
if (fs.existsSync(root + 'tuned.jsonl')) report.tuned = await evaluate('tuned')
fs.writeFileSync(root + 'report.json', JSON.stringify(report, null, 2) + '\n')

import fs from 'node:fs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { parseScript, LOOK_EMOJI } from '../../src/engine/screenplay.ts'
import { PRESETS, validateShow, validateMovie } from '../../src/engine/showScript.ts'
import { designs } from './examples.mjs'
import { assembly, compileCAD } from '../../src/engine/cadAssembly.ts'
import { prompt, tests } from './prompts.mjs'
import scripts from './scripts.json' with { type: 'json' }
import { validateKhrGlb } from '@khr3/core/glb'
import { loadKhrGlb, disposeKhrBundle } from '@khr3/core/bundle'
const out = process.argv.includes('--verify') ? '.training/dual-check/' : '.training/dual/'
fs.mkdirSync(out, { recursive: true })
// Frozen pilot adapter mangosteen-cad-tv-504cbdcdc3 predates wildlife emoji remaps,
// Boring Bob PRESETS promotion, and extended .script headers/title pipes.
const PILOT_EMOJI = { ...LOOK_EMOJI, bug: '🐞', reindeer: '🦌', gingerbread: '🍪' }
const PILOT_NEW_PRESETS = new Set(['bobby', 'clod', 'ant', 'tun'])
function pilotToScript(show) {
  const movie = show.format === 'mangosteen-movie/1'
  const lines = [`TITLE: ${show.title}`]
  if (show.episode) lines.push(`EP: ${show.episode}`)
  if (movie && show.rating) lines.push(`RATING: ${show.rating}`)
  if (!movie && show.channel != null) lines.push(`CHANNEL: ${show.channel}`)
  if (!movie && show.set) lines.push(`SET: ${show.set}`)
  if (show.seed != null) lines.push(`SEED: ${show.seed}`)
  const ids = Object.entries(show.cast ?? {}).map(([id, m]) =>
    !PILOT_NEW_PRESETS.has(id) && PRESETS[id]?.look === m.look ? id : `${id}=${m.look}`,
  )
  lines.push(`CAST: ${ids.join(', ')}`, '')
  for (const cue of show.cues ?? []) {
    const hold = cue.hold != null ? ` ${cue.hold}` : ''
    if (cue.do === 'title') lines.push(`[title ${cue.sub ?? cue.text}]`)
    else if (cue.do === 'set') lines.push('', `[set ${cue.name}]`)
    else if (cue.do === 'cam') lines.push(`[cam ${cue.shot}]`)
    else if (cue.do === 'act') lines.push(`[act ${cue.who} ${cue.anim}${hold}]`)
    else if (cue.do === 'face') lines.push(`[face ${cue.who} ${cue.emote}${hold}]`)
    else if (cue.do === 'fx') lines.push(`[fx${hold}]`)
    else if (cue.do === 'hold') lines.push(`[hold${hold}]`)
    else if (cue.do === 'say') lines.push(`${cue.who}${cue.emote ? ` (${cue.emote})` : ''}: ${cue.text}`)
  }
  return lines.join('\n') + '\n'
}
function readProgram(dir, file) {
  const jsonPath = 'src/' + dir + '/' + file
  if (fs.existsSync(jsonPath)) return JSON.parse(fs.readFileSync(jsonPath, 'utf8'))
  const scriptPath = jsonPath.replace(/\.json$/, '.script')
  const parsed = parseScript(fs.readFileSync(scriptPath, 'utf8'))
  assert.deepEqual(parsed.problems, [], scriptPath)
  return parsed.show
}
const cad = [],
  shows = []
function add(rows, id, task, brief, text) {
  rows.push({ id, task, messages: [...prompt(task, brief), { role: 'assistant', content: text }] })
}
for (const [i, [brief, source]] of designs.entries()) {
  for (const scale of [1, 2, 3]) {
    const text = source
      .split('\n')
      .map((line) =>
        line
          .split(' ')
          .map((s, k) => (k < 3 ? s : Number(s) * scale))
          .join(' '),
      )
      .join('\n')
    const { size, names, bounds } = assembly(text)
    assert(Math.abs(bounds.min.y) < 0.00001)
    const glb = await compileCAD(text)
    assert(validateKhrGlb(glb).valid)
    const asset = await loadKhrGlb(glb)
    assert.equal(asset.bodies[0].colliders.length, names.length)
    disposeKhrBundle(asset)
    add(
      cad,
      'design-' + i + '-' + scale,
      'cad',
      brief + '. XYZ ' + size.join(' x ') + ' mm. Parts: ' + names.join(' '),
      text,
    )
  }
}
for (const dir of ['movies', 'shows']) {
  const files = scripts[dir === 'movies' ? 'movie' : 'episode']
  for (const f of files) {
    const data = readProgram(dir, f)
    const movie = dir === 'movies'
    if (movie) {
      let scenes = 0
      const next = data.cues.findIndex((c) => c.do === 'set' && ++scenes === 4)
      if (next >= 0) data.cues = data.cues.slice(0, next)
      const ids = new Set(data.cues.map((c) => c.who))
      data.cast = Object.fromEntries(Object.entries(data.cast).filter(([id]) => ids.has(id)))
    }
    const text = pilotToScript(data)
      .replace(/^(?:SEED|CHANNEL): .*\n/gm, '')
      .trim()
    const parsed = parseScript(text)
    assert(!parsed.problems.length && parsed.movie === movie && text.length <= 5400, f)
    const show = (movie ? validateMovie : validateShow)(parsed.show)
    const count = show.cues.filter((c) => c.do === 'say').length
    assert(count >= 8 && (movie || count <= 25), f)
    const task = movie ? 'movie' : 'episode'
    const cast = text.match(/^CAST: (.*)$/m)[1]
    const emoji = Object.values(show.cast)
      .map((c) => PILOT_EMOJI[c.look])
      .join('')
    const sets = movie
      ? show.cues
          .filter((c) => c.do === 'set')
          .map((c) => c.name)
          .join(' ')
      : show.set
    const premise = movie ? show.title : show.episode || show.title
    add(
      shows,
      f,
      task,
      task + ' ' + emoji + ' | CAST: ' + cast + ' | ' + sets + ' | ' + premise + '. ' + count + ' spoken lines.',
      text,
    )
  }
}
function digest(s) {
  return createHash('sha256').update(s).digest('hex')
}
const rows = [...shows, ...cad].sort((a, b) => digest(a.id).localeCompare(digest(b.id)))
assert.equal(rows.length, 80)
const train = rows.map((r) => JSON.stringify({ messages: r.messages })).join('\n') + '\n'
const heldOut = tests.map((r) => JSON.stringify(r)).join('\n') + '\n'
assert(fs.readFileSync('training/dual/test.sha256', 'utf8').includes(digest(heldOut) + '  test.prompts.jsonl'))
assert.equal(digest(train), '504cbdcdc34c879a27d8d239e2a54ad2e152185dafde121aac090b1aa62a98ea')
for (const [name, contents] of [
  ['test.prompts.jsonl', heldOut],
  ['train.jsonl', train],
]) {
  if (fs.existsSync(out + name)) assert.equal(digest(fs.readFileSync(out + name)), digest(contents))
  else fs.writeFileSync(out + name, contents, { flag: 'wx' })
}
fs.writeFileSync(
  out + 'manifest.json',
  JSON.stringify(
    rows.map(({ task, id }) => ({ task, id })),
    null,
    2,
  ),
)
console.log(
  Object.fromEntries(['episode', 'movie', 'cad'].map((t) => [t, rows.filter((r) => r.task === t).length])),
  digest(train),
  train.length,
)

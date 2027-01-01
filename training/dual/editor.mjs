import { emojiStory } from '../../src/engine/emojiStory.ts'
import { scriptFromBrief, validateShow, validateMovie, runtimeOf } from '../../src/engine/showScript.ts'
import { itinerary } from '../../src/engine/emojiMovie.ts'
import { toScript, parseScript } from '../../src/engine/screenplay.ts'
import { price } from '../../src/engine/episodeCost.ts'
import { localProp } from './local-prop.mjs'
import { designs } from './examples.mjs'
import { counter } from '../../scripts/counter-recipes.mjs'
import { direct } from './direct.mjs'
import finished from './finished.json'
import { episodeSystem } from './prompts.mjs'
import { propSystem, importCard, measurements, parseProp } from '../../src/engine/propDocument.ts'
import { messages, screenplay } from '../pocket/brief.mjs'
const el = (id) => document.getElementById(id)
const source = el('source'),
  brief = el('brief'),
  stage = el('stage')
const params = new URLSearchParams(location.search)
let task,
  session,
  revision = 0,
  ready = false,
  busy = false,
  output,
  prop
const scripts = [
  '🦝🐸🍕🚀🌕',
  '🦉🐺☕📻',
  '🐙🦀🍣🚂🌊',
  '🦊🐻🍩🏛️🕳️🌋',
  '🐉👻🎂🎉🏰',
  '🦦🐊🍿💃🎭',
  '🦥🦉🍫💤🌃',
  '🐧🐢🍟❤️🍽️',
]
const drafts = new Map()
const examples = []
let takes = []
try {
  const response = await fetch('/__mango-studio/takes')
  if (response.ok) takes = await response.json()
} catch {
  /* Offline examples stay usable. */
}
const initial = params.get('emoji')
if (initial && emojiStory(initial, 47) && !scripts.includes(initial)) scripts.unshift(initial)
function link(file, data) {
  const anchor = document.createElement('a')
  anchor.download = file
  anchor.href = URL.createObjectURL(new Blob([data]))
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(anchor.href), 3000)
}
function reset() {
  ++revision
  output = null
  updateAttachment()
  el('attach').disabled = task === 'cad'
  el('export').disabled = true
  el('issues').textContent = ''
  el('count').textContent = source.value.split('\n').filter((s) => s.trim()).length + ' lines'
}
function apiBrief() {
  if (task === 'cad') return brief.value
  const story = emojiStory(brief.value, 47)
  if (!story) throw Error('Use the cast, props and locations from Make as an emoji sequence.')
  const sets = task === 'movie' ? itinerary(story) : [story.set]
  return (
    task +
    ' ' +
    story.emoji +
    ' | CAST: a=' +
    story.cast.a.look +
    ', b=' +
    story.cast.b.look +
    ' | ' +
    sets.join(' ') +
    ' | Write a ' +
    story.plot +
    ' with ' +
    story.food.join(' and ') +
    '. Give both leads a reason to lie. Pay off the opening line at the end. Include one [fx 1.7] in the last scene. 18 spoken lines, maximum 85 characters per line. Only a and b speak. ' +
    (task === 'movie'
      ? 'Use these separate scene tags in order: ' + sets.map((s) => '[set ' + s + ']').join(' then ')
      : 'Use SET: ' + story.set + ' in header, no scene tags.')
  )
}
async function apply() {
  reset()
  const id = revision
  try {
    const text = source.value.trim()
    if (task === 'cad') {
      parseProp(text)
      const { preview } = await import('./preview.mjs')
      if (id !== revision) return
      session?.dispose()
      session = null
      const result = await preview(text, stage)
      if (id !== revision) {
        result.dispose()
        return
      }
      session = result
      el('title').textContent = '@khr3/cad'
      el('stats').textContent = result.stats
      el('issues').textContent = result.warnings.join('\n')
      output = result.data
    } else {
      const { movie, problems, show } = parseScript(text)
      if (problems.length) throw Error(problems.map((p) => 'Line ' + p.line + '  ' + p.message).join('\n'))
      if (movie !== (task === 'movie'))
        throw Error(
          movie ? 'An episode uses SET in the header.' : 'A movie needs [set name] before each scene.',
        )
      const story = emojiStory(brief.value, 47)
      if (prop) {
        if (!show.cues.some((c) => c.do === 'fx'))
          throw Error('Insert [fx 2] on a line to drop the attached CAD prop.')
        show.prop = prop
      } else if (story && show.cues.some((c) => c.do === 'fx')) show.food = story.food
      const checked = (movie ? validateMovie : validateShow)(show)
      if (!session?.frame) {
        session?.dispose()
        const frame = document.createElement('iframe')
        frame.title = 'MangosteenTV player'
        frame.src = '/?channel=45&view=picture'
        stage.replaceChildren(frame)
        session = {
          frame,
          dispose() {
            frame.remove()
          },
        }
      }
      const w = session.frame.contentWindow
      for (let n = 0; n < 300 && !w.__puppetState?.show; n++) {
        if (id !== revision) return
        await new Promise((r) => setTimeout(r, 100))
      }
      if (id !== revision) return
      if (!w.mangosteenShow) throw Error('Player did not load. Try Play again.')
      w.mangosteenShow.play(checked)
      el('title').textContent = checked.title
      el('stats').textContent =
        checked.cues.filter((c) => c.do === 'say').length +
        ' spoken lines  ·  ' +
        Math.round(runtimeOf(checked.cues)) +
        's  ·  ' +
        (movie
          ? checked.cues
              .filter((c) => c.do === 'set')
              .map((c) => c.name)
              .join(' → ')
          : checked.set)
      output = JSON.stringify(checked, null, 2)
    }
    el('export').disabled = false
    el('attach').disabled = false
  } catch (e) {
    if (id === revision) {
      el('issues').textContent = e.message
      el('title').textContent = 'Draft needs edits'
      el('stats').textContent = 'Read the checks below before exporting.'
      session?.dispose()
      session = null
      stage.replaceChildren()
    }
  }
}
function compose() {
  if (task === 'cad') {
    try {
      const { text, matched } = localProp(brief.value)
      source.value = text
      el('meter').textContent = 'Local template · ' + matched
      return apply()
    } catch (error) {
      el('issues').textContent = error.message
      return
    }
  }
  const story = emojiStory(brief.value, 47)
  if (!story) {
    el('issues').textContent = 'Pick an example or enter an emoji sequence.'
    return
  }
  source.value = toScript(scriptFromBrief((task === 'movie' ? '🎬' : '') + story.emoji))
  apply()
}
function remember(title, content) {
  const row = { title, brief: brief.value, source: content, task }
  takes.push(row)
  examples.push(row)
  el('examples').add(new Option(title, String(examples.length - 1)))
  el('examples').selectedIndex = examples.length - 1
}
function load(index) {
  const row = examples[index]
  brief.value = row.brief
  if (row.source) {
    source.value = row.source
    if (task === 'cad') {
      try { source.value = importCard(row.source) }
      catch { /* Keep invalid takes editable. */ }
    }
    apply()
  } else compose()
}
function select(t) {
  if (busy || task === t) return
  if (task) drafts.set(task, { brief: brief.value, source: source.value })
  task = t
  for (const k of ['movie', 'episode', 'cad']) el(k).setAttribute('aria-pressed', String(task === k))
  const cad = task === 'cad'
  updateAttachment()
  el('local').textContent = cad ? 'Match local prop' : 'Compose locally'
  el('fit').hidden = !cad
  el('apply').textContent = cad ? 'Build' : '▶ Play'
  el('export').textContent = cad ? '↓ KHR GLB' : '↓ JSON'
  el('file').textContent = cad ? 'KHR3 CAD · JSON · meters' : 'Screenplay · flat text'
  el('help').textContent = cad ? 'CAD syntax' : 'Script syntax'
  el('syntax').textContent = cad ? propSystem : episodeSystem
  examples.length = 0
  if (drafts.has(t)) examples.push({ ...drafts.get(t), title: 'My last draft' })
  if (cad)
    for (const [description, source] of [...designs, ...Object.values(counter)])
      examples.push({ brief: description, source })
  else
    for (const emoji of scripts)
      examples.push({
        brief: emoji,
        title: emoji + '   ' + scriptFromBrief((t === 'movie' ? '🎬' : '') + emoji).title,
      })
  if (cad) examples.push(...finished)
  examples.push(...takes.filter((row) => row.task === t))
  el('examples').replaceChildren(...examples.map((ex, i) => new Option(ex.title ?? ex.brief, String(i))))
  const pick = examples.findIndex((x) => x.id === params.get('take') && x.arm === params.get('arm'))
  params.delete('take')
  el('examples').selectedIndex = Math.max(0, pick)
  load(el('examples').selectedIndex)
}
const pocketModel = 'MangosteenTV/Qwen-0.5B'
let worker
async function writeLocal(task, brief) {
  const prompt = task === 'cad'
    ? [{ role: 'system', content: propSystem }, { role: 'user', content: brief }]
    : messages(task, screenplay(task, brief).brief)
  if (!brief.trim()) throw Error('Enter a brief first.')
  worker ??= new Worker(new URL('../../src/engine/modelWriter.worker.ts', import.meta.url), {
    type: 'module',
  })
  const start = performance.now()
  const row = await new Promise((resolve, reject) => {
    worker.onmessage = ({ data }) => {
      if (data.status) el('meter').textContent = 'Local 0.5B · ' + data.status
      else if (data.error) reject(Error(data.error))
      else resolve(data)
    }
    worker.onerror = (e) => {
      worker.terminate()
      worker = undefined
      reject(Error(e.message || 'Local model failed to start'))
    }
    worker.postMessage({ id: revision, model: pocketModel, prompt, maxTokens: 480 })
  })
  if (!row.reply?.trim()) throw Error('Local model returned an empty take.')
  el('meter').textContent =
    'Local 0.5B · $0 API · ' +
    row.backend +
    ' · ' +
    row.tokens +
    ' tokens · ' +
    ((performance.now() - start) / 1000).toFixed(1) +
    's' +
    (row.tokens >= 480 ? ' · token limit' : '')
  return { content: row.reply }
}

async function writeRemote(task) {
  const body = JSON.stringify({ task, brief: apiBrief() })
  const response = await fetch('/__mango-studio/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  })
  const row = await response.json()
  if (!response.ok) throw Error(row.error)
  const usd = price({ ...row, model: 'glm-5p3-flash' })
  el('meter').textContent =
    'GLM · ' +
    row.input +
    ' in / ' +
    row.output +
    ' out · $' +
    usd.toFixed(7) +
    ' at base rates · ' +
    (row.finish === 'stop' ? 'complete' : row.finish)
  return row
}
async function generate(local) {
  if (busy || (!local && !ready)) return
  try {
    busy = true
    const id = revision
    el('generate').disabled = true
    el('pocket').disabled = true
    el('meter').textContent = local ? 'Loading local 0.5B…' : 'Writing with GLM-5.3-Flash…'
    const row = local ? await writeLocal(task, brief.value) : await writeRemote(task)
    if (id !== revision) {
      link(task + '-generated.txt', row.content)
      return
    }
    source.value = row.content
    if (task !== 'cad') {
      const story = emojiStory(brief.value, 47)
      const sets = task === 'movie' ? itinerary(story) : [story.set]
      const { show, problems } = parseScript(row.content)
      const route = show.cues.filter((c) => c.do === 'set').map((c) => c.name)
      const needsDirection =
        problems.length ||
        !show.cues.some((c) => c.do === 'fx') ||
        (task === 'movie' ? sets.join() !== route.join() : route.length || show.set !== story.set)
      if (needsDirection) {
        const title = 'Raw · ' + story.emoji + ' · ' + (examples.length + 1)
        remember(title, row.content)
        try {
          const staged = direct(row.content, {
            cast: 'a=' + story.cast.a.look + ', b=' + story.cast.b.look,
            sets,
            drop: Math.floor(show.cues.filter((c) => c.do === 'say').length * 0.8),
          })
          source.value = staged.script
          el('meter').textContent += ' · Local staging applied. Original in the take list.'
        } catch {
          /* Keep the original in the editor for line-level diagnostics. */
        }
      }
    }
    const title = (local ? 'Local 0.5B · ' : 'GLM · ') + brief.value.slice(0, 34)
    remember(title, source.value)
    await apply()
  } catch (error) {
    el('meter').textContent = error.message
  } finally {
    busy = false
    el('pocket').disabled = false
    el('generate').disabled = !ready
  }
}
function updateAttachment() {
  el('attach').hidden = task !== 'cad' && !prop
  el('attach').textContent =
    task === 'cad' ? (prop === source.value.trim() ? 'Detach prop' : 'Use as prop') : 'Detach prop'
}
el('attach').onclick = () => {
  prop = task === 'cad' && prop !== source.value.trim() ? source.value.trim() : undefined
  updateAttachment()
  if (task === 'cad')
    el('issues').textContent = prop ? 'Attached. Switch to Movie or Episode to see it drop on [fx].' : ''
  else apply()
}
for (const k of ['movie', 'episode', 'cad']) el(k).onclick = () => select(k)
el('save').onclick = () => link(task + (task === 'cad' ? '.json' : '.script'), source.value)
el('fit').onclick = async () => {
  const id = revision
  try {
    const { fitCAD } = await import('../pocket/fit-cad.mjs')
    if (id !== revision) return
    const original = parseProp(source.value)
    const result = JSON.parse(importCard(fitCAD(measurements(source.value), brief.value)))
    result.name = original.name
    const fitted = JSON.stringify(result)
    if (fitted === source.value.trim()) return apply()
    const title = 'Before fit · ' + brief.value.slice(0, 34)
    remember(title, source.value)
    source.value = fitted
    remember('Fitted · ' + brief.value.slice(0, 34), fitted)
    await apply()
    el('meter').textContent =
      'Local fit · Original saved in the take list. Check proportions before exporting.'
  } catch (error) {
    el('issues').textContent = error.message
  }
}
el('export').onclick = () => link(task === 'cad' ? 'assembly.glb' : task + '.json', output)
el('examples').onchange = (e) => load(Number(e.target.value))
el('apply').onclick = apply
el('generate').onclick = () => generate(false)
el('pocket').onclick = () => generate(true)
fetch('/models/' + pocketModel + '/config.json')
  .then(async (response) => {
    if (response.ok && (await response.json()).model_type === 'qwen2') el('pocket').hidden = false
  })
  .catch(() => {})
el('local').onclick = compose
source.oninput = brief.oninput = reset
select(
  [...takes, ...finished].find((row) => row.id === params.get('take'))?.task ??
    (['episode', 'cad'].includes(params.get('task')) ? params.get('task') : 'movie'),
)
async function connect() {
  try {
    ready = (await (await fetch('/__mango-studio/status')).json()).ready
    el('status').textContent = ready ? '● Fireworks · GLM 5.3 Flash' : 'Local studio · Fireworks offline'
    el('generate').disabled = !ready || busy
  } catch {
    el('status').textContent = 'Local studio'
  }
  if (!ready) setTimeout(connect, 30000)
}
connect()

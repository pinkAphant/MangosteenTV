// Writers Room: write episodes and movies in the flat screenplay format, see every problem
// live, air the draft on the TV, and save it into src/shows or src/movies. Dev server only:
//   npm run dev, then open /writers-room.html
import { ANIMS, EMOTE_NAMES, PRESETS, SETS, runtimeOf, validateMovie, validateShow, type Show } from './engine/showScript'
import { ANIM_EMOJI, EMOTE_EMOJI, LOOK_EMOJI, parseScript, toScript, writerPrompt, type ParseResult, type RawShow } from './engine/screenplay'
import { movieLoaders, rawScriptLoaders, scriptSlugOf, showLoaders } from './engine/repoScripts'

const TEXT_KEY = 'mangosteen.writersRoom.text'
const BASE_KEY = 'mangosteen.writersRoom.base'
const DRAFT_KEY = 'mangosteen.writersRoom.draft'

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const editor = $<HTMLTextAreaElement>('editor')
const problemsEl = $('problems')
const statsEl = $('stats')
const jsonEl = $('json')
const slugEl = $<HTMLInputElement>('slug')
const loadEl = $<HTMLSelectElement>('load')

let base: RawShow | null = JSON.parse(localStorage.getItem(BASE_KEY) ?? 'null') as RawShow | null
let result: ParseResult
let hardError = ''
let slugTouched = false

const EPISODE = `TITLE: TECHNICALLY BEARS
EP: S1E4 New Episode
CHANNEL: 48
SET: camp
SEED: 63
CAST: hank, domino, kevin

[title S1E4  NEW EPISODE]
[cam wide]
kevin (smug): Order! I have called this meeting to discuss the meeting.
[act kevin wave 0.8]
hank (gloomy): We just had a meeting, Kevin.
domino (sleepy): I ate the agenda. It was delicious.
`
const MOVIE = `TITLE: THE LONG WAY ROUND
RATING: G
SEED: 300
CAST: wallace, slip, gerald=frog

[title A TINY ADVENTURE]
[set ice]
[cam wide]
wallace (giddy): Slip, I have found a map. It leads somewhere warm.
slip (smug): That is a napkin, Wallace. With soup on it.
[act wallace hop 0.8]

[set pond]
[cam wide]
gerald (panicked): Who are you? Why are you wet? Why am I wet?
wallace (neutral): We followed the soup.
`

// ---- parse + report -----------------------------------------------------------------
function kebab(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48)
}

function suggestSlug() {
  const s = result.show
  const t = kebab(s.title ?? 'untitled')
  const ep = /S\d+E(\d+)/i.exec(s.episode ?? '')
  return result.movie || !ep ? t : `${t}-e${ep[1]}`
}

function refresh() {
  localStorage.setItem(TEXT_KEY, editor.value)
  result = parseScript(editor.value, base)
  hardError = ''
  let valid: Show | null = null
  try {
    valid = result.movie ? validateMovie(result.show) : validateShow(result.show)
  } catch (error) {
    hardError = String((error as Error).message ?? error)
  }

  problemsEl.replaceChildren()
  if (hardError) problemsEl.append(row(0, `ERROR: ${hardError}`))
  for (const p of result.problems) problemsEl.append(row(p.line, `${p.line ? `line ${p.line}: ` : ''}${p.message}`))
  if (valid) {
    const says = valid.cues.filter((c): c is Extract<Show['cues'][number], { do: 'say' }> => c.do === 'say')
    for (let i = 2; i < says.length; i++) {
      if (says[i].who === says[i - 1].who && says[i].who === says[i - 2].who && valid.set !== 'club') {
        problemsEl.append(row(0, `${says[i].who} speaks 3 times in a row (spoken line ${i + 1})`))
        break
      }
    }
    for (const id of Object.keys(valid.cast)) if (!says.some((c) => c.who === id)) problemsEl.append(row(0, `${id} never speaks`))
  }
  if (!problemsEl.children.length) {
    const ok = document.createElement('div')
    ok.className = 'okay'
    ok.textContent = '✓ No problems. Ready to air.'
    problemsEl.append(ok)
  }

  if (valid) {
    const says = valid.cues.filter((c) => c.do === 'say').length
    const cast = Object.entries(valid.cast).map(([id, m]) => `${LOOK_EMOJI[m.look] ?? ''}${id}`).join(' ')
    const where = result.movie ? `${result.show.sets?.length ?? 0} scenes · CH 35` : `${valid.set} · CH ${valid.channel}`
    statsEl.innerHTML = `<b>${valid.title}</b>${valid.episode ? ' · ' + valid.episode : ''}<br>${result.movie ? 'movie' : 'episode'} · ${where} · ${says} lines · ~${Math.round(runtimeOf(valid.cues))}s · ${cast}`
  } else statsEl.textContent = 'Not airable yet.'
  jsonEl.textContent = JSON.stringify(result.show, null, 2)
  if (!slugTouched) slugEl.value = suggestSlug()
  renderPalette()
}

function row(line: number, text: string) {
  const d = document.createElement('div')
  d.textContent = text
  if (line) d.onclick = () => jumpTo(line)
  return d
}

function jumpTo(line: number) {
  const rows = editor.value.split('\n')
  const start = rows.slice(0, line - 1).reduce((n, r) => n + r.length + 1, 0)
  editor.focus()
  editor.setSelectionRange(start, start + (rows[line - 1]?.length ?? 0))
  const lh = parseFloat(getComputedStyle(editor).lineHeight) || 21
  editor.scrollTop = Math.max(0, (line - 4) * lh)
}

// ---- palette ------------------------------------------------------------------------
function currentLine() {
  const before = editor.value.slice(0, editor.selectionStart)
  return before.split('\n').length
}

/** Speaker of the line under the cursor, else the nearest say line above it. */
function speakerNearCursor() {
  const rows = editor.value.split('\n')
  for (let i = currentLine() - 1; i >= 0; i--) {
    const m = /^([a-z0-9_-]+)(?:\s*\([^)]*\))?:/i.exec(rows[i]?.trim() ?? '')
    if (m && !/^(TITLE|EP|CHANNEL|SET|SEED|CAST|RATING|FOOD|CAMERA)$/i.test(m[1])) return m[1].toLowerCase()
  }
  return Object.keys(result.show.cast ?? {})[0] ?? 'hank'
}

/** Inserts text as a new line after the cursor's line, and leaves the cursor at its end. */
function insertLine(text: string) {
  const v = editor.value
  const end = v.indexOf('\n', editor.selectionStart)
  const at = end < 0 ? v.length : end
  const prefix = at > 0 && v[at - 1] !== '\n' ? '\n' : ''
  editor.setRangeText(prefix + text, at, at, 'end')
  editor.focus()
  refresh()
}

/** Sets the emote of the say line under the cursor. */
function setEmote(emote: string) {
  const rows = editor.value.split('\n')
  const n = currentLine() - 1
  const m = /^(\s*[a-z0-9_-]+)(?:\s*\([^)]*\))?:\s*(.*)$/i.exec(rows[n] ?? '')
  if (!m || /^(TITLE|EP|CHANNEL|SET|SEED|CAST|RATING|FOOD|CAMERA)$/i.test(m[1].trim())) return insertLine(`${speakerNearCursor()} (${emote}): `)
  const sec = /\b(\d+(?:\.\d+)?s)\b/i.exec(rows[n] ?? '')
  rows[n] = `${m[1]} (${emote}${sec ? ` ${sec[1]}` : ''}): ${m[2]}`
  const caret = rows.slice(0, n + 1).join('\n').length
  editor.value = rows.join('\n')
  editor.setSelectionRange(caret, caret)
  editor.focus()
  refresh()
}

/** Adds or removes a regular from the CAST header. */
function toggleCast(id: string) {
  const rows = editor.value.split('\n')
  const i = rows.findIndex((r) => /^CAST:/i.test(r.trim()))
  if (i < 0) return insertLine(`CAST: ${id}`)
  const ids = rows[i].replace(/^CAST:/i, '').split(',').map((s) => s.trim()).filter(Boolean)
  const at = ids.findIndex((s) => s.split('=')[0].toLowerCase() === id)
  if (at >= 0) ids.splice(at, 1)
  else ids.push(id)
  rows[i] = `CAST: ${ids.join(', ')}`
  editor.value = rows.join('\n')
  refresh()
}

function chip(label: string, title: string, onClick: (e: MouseEvent) => void, on = false) {
  const c = document.createElement('span')
  c.className = on ? 'chip on' : 'chip'
  c.textContent = label
  c.title = title
  c.onmousedown = (e) => e.preventDefault() // keep the editor's cursor
  c.onclick = onClick
  return c
}

function renderPalette() {
  const pal = $('palette')
  const cast = result.show.cast ?? {}
  const section = (name: string, chips: HTMLElement[]) => {
    const h = document.createElement('h2')
    h.textContent = name
    pal.append(h, ...chips)
  }
  pal.replaceChildren()
  section('IN THIS SCRIPT · click to add a line', Object.entries(cast).map(([id, m]) =>
    chip(`${m.look ? LOOK_EMOJI[m.look] ?? '' : ''}${id}`, `New line for ${id}`, () => insertLine(`${id} (neutral): `))))
  section('EMOTE · sets the line under the cursor', EMOTE_NAMES.map((e) => chip(`${EMOTE_EMOJI[e]}${e}`, e, () => setEmote(e))))
  section('ACT · for the nearest speaker', ANIMS.map((a) => chip(`${ANIM_EMOJI[a]}${a}`, a, () => insertLine(`[act ${speakerNearCursor()} ${a} 0.8]`))))
  section('CAMERA', [
    chip('🎬auto', 'Camera runs itself', () => insertLine('[cam auto]')),
    chip('🎥wide', 'Wide shot', () => insertLine('[cam wide]')),
    chip('🎯speaker', 'Close-up on the nearest speaker', () => insertLine(`[cam ${speakerNearCursor()}]`)),
    chip('🙊face', 'Silent reaction shot', () => insertLine(`[face ${speakerNearCursor()} smug 1.5]`)),
    chip('✨fx', 'The scene party trick', () => insertLine('[fx 1]')),
    chip('⏸hold', 'Quiet beat (movies)', () => insertLine('[hold 1]')),
  ])
  section('CAST · click to add or remove from CAST (any regular, crossovers welcome)', Object.entries(PRESETS).map(([id, m]) =>
    chip(`${LOOK_EMOJI[m.look] ?? ''}${id}`, `${m.look}`, () => toggleCast(id), id in cast)))
  section('SCENES · adds a [set] line (makes it a movie)', SETS.map((s) => chip(s, s, () => insertLine(`\n[set ${s}]\n[cam wide]`))))
}

// ---- actions ------------------------------------------------------------------------
let toastTimer = 0
function toast(text: string, bad = false) {
  const t = $('toast')
  t.textContent = text
  t.className = bad ? 'show bad' : 'show'
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => (t.className = ''), 2600)
}

function watch() {
  refresh()
  if (hardError) return toast(hardError, true)
  localStorage.setItem(DRAFT_KEY, JSON.stringify(result.show))
  const channel = result.movie ? 35 : validateShow(result.show).channel
  const frame = document.createElement('iframe')
  frame.src = `/?channel=${channel}&draft=1&view=picture&r=${Date.now()}`
  frame.allow = 'autoplay'
  $('stage').replaceChildren(frame)
}

async function save() {
  refresh()
  if (hardError) return toast(hardError, true)
  const slug = kebab(slugEl.value)
  if (!slug) return toast('Name the file first', true)
  const send = (overwrite: boolean) => fetch('/__writers-room/save', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      kind: result.movie ? 'movie' : 'show',
      slug,
      script: editor.value.trimEnd() + '\n',
      json: result.show,
      overwrite,
    }),
  })
  let res = await send(false)
  if (res.status === 409) {
    const conflict = await res.clone().json().catch(() => null)
    if (confirm(`${conflict?.error ?? `${slug}.script already exists`}. Overwrite it?`)) res = await send(true)
    else return
  }
  const body = await res.json().catch(() => ({ error: 'Save endpoint missing: open this page from npm run dev' }))
  if (res.ok) toast(`Saved ${body.saved}${result.problems.length ? ` (${result.problems.length} warnings)` : ''}`)
  else if (res.status !== 409) toast(body.error ?? 'Save failed', true)
}

async function copy(text: string, what: string) {
  await navigator.clipboard.writeText(text)
  toast(`Copied ${what}`)
}

function open(text: string, nextBase: RawShow | null) {
  base = nextBase
  localStorage.setItem(BASE_KEY, JSON.stringify(base))
  editor.value = text
  slugTouched = false
  refresh()
}

for (const [label, table] of [['Episodes', showLoaders], ['Movies', movieLoaders]] as const) {
  const group = document.createElement('optgroup')
  group.label = label
  for (const path of Object.keys(table).sort()) {
    const o = document.createElement('option')
    o.value = path
    o.textContent = scriptSlugOf(path)
    group.append(o)
  }
  loadEl.append(group)
}
loadEl.onchange = async () => {
  const path = loadEl.value
  loadEl.value = ''
  const rawLoader = rawScriptLoaders[path]
  if (rawLoader) {
    const text = await rawLoader()
    open(text, null)
    slugEl.value = scriptSlugOf(path)
    slugTouched = true
    return
  }
  const loader = showLoaders[path] ?? movieLoaders[path]
  if (!loader) return
  const json = (await loader()) as RawShow
  open(toScript(json), null)
  slugEl.value = scriptSlugOf(path)
  slugTouched = true
}

$('newEp').onclick = () => open(EPISODE, null)
$('newMovie').onclick = () => open(MOVIE, null)
$('prompt').onclick = () => copy(writerPrompt(result.movie), result.movie ? 'movie prompt' : 'episode prompt')
$('paste').onclick = async () => {
  const clip = await navigator.clipboard.readText()
  const trimmed = clip.trim()
  if (trimmed.startsWith('{')) {
    try {
      const parsedJson = JSON.parse(trimmed) as RawShow
      if (parsedJson && (Array.isArray(parsedJson.cues) || typeof parsedJson.title === 'string')) {
        open(toScript(parsedJson), null)
        toast('Converted pasted JSON to flat .script')
        return
      }
    } catch {
      // fall through to plain script paste
    }
  }
  open(clip, base)
}
$('copyJson').onclick = () => copy(JSON.stringify(result.show, null, 2) + '\n', 'JSON')
$('save').onclick = save
$('watch').onclick = watch
slugEl.oninput = () => (slugTouched = true)

let typing = 0
editor.addEventListener('input', () => {
  clearTimeout(typing)
  typing = window.setTimeout(refresh, 150)
})
editor.addEventListener('click', renderPalette)
editor.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') (e.preventDefault(), watch())
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') (e.preventDefault(), save())
})
window.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's' && e.target !== editor) (e.preventDefault(), save())
})

editor.value = localStorage.getItem(TEXT_KEY) ?? EPISODE
refresh()

// Flat screenplay format <-> mangosteen JSON (shows and movies).
// One line per beat, so tiny local models, old chat models and humans can all write it
// without ever balancing a brace. Used by scripts/show-script.mjs and the Writers Room page.
//
//   TITLE: / EP: / CHANNEL: / SET: / SEED: / CAST: / RATING:   header
//   [title SUB]                 title card (or [title HEADLINE | SUB] for custom headline)
//   [set swamp]                 scene change (any [set] makes it a movie)
//   [cam auto]                  the camera runs itself for the rest of the show
//   [cam wide] [cam hank]       hold a shot (a say line cuts to its speaker unless the shot is wide)
//   [act hank wave 0.8]         animation
//   [face hank smug 1.5]        silent reaction shot
//   [fx 1]  [hold 1]            party trick / quiet beat
//   hank (smug): Dialogue.      say (emote may be a word or its emoji)
//
// Cast is global: any regular in PRESETS can be in any show, so crossovers are just
// `CAST: hank, gulp, pickles`. One-off characters are `id=look`, e.g. `gerald=frog`.
import { animals } from './emojiStory.ts'
import {
  ANIMS, EMOTE_NAMES, LOOKS, MOVIE_FORMAT, PRESETS, SETS, SHOW_FORMAT, randomVoice, stations,
  type CastMember,
} from './showScript.ts'

export const LOOK_EMOJI: Record<string, string> = Object.fromEntries(
  Object.entries(animals).map(([emoji, look]) => [look, emoji]),
)
export const EMOTE_EMOJI: Record<string, string> = {
  neutral: '😐', smug: '😏', panicked: '😱', sleepy: '😴', shout: '📢', excited: '✨',
  whisper: '🤫', giddy: '🤩', gloomy: '🌧️', furious: '😡',
}
export const ANIM_EMOJI: Record<string, string> = {
  nod: '👍', shrug: '🤷', bonk: '💥', hop: '🐇', spin: '🌀', wiggle: '〰️', wave: '👋', dance: '💃', clap: '👏',
}

const noVs = (s: string) => s.replace(/\uFE0F/g, '')
const fromEmoji = (table: Record<string, string>, s: string) =>
  Object.entries(table).find(([, e]) => noVs(e) === noVs(s))?.[0] ?? s.toLowerCase()
const emoteOf = (s: string) => fromEmoji(EMOTE_EMOJI, s)
const animOf = (s: string) => fromEmoji(ANIM_EMOJI, s)
const has = (list: readonly string[], x: string) => list.includes(x)

export interface RawCue {
  do: string
  text?: string
  sub?: string
  hold?: number
  name?: string
  shot?: string
  who?: string
  anim?: string
  emote?: string
  seconds?: number
}

export interface RawShow {
  format?: string
  title?: string
  episode?: string
  rating?: string
  seed?: number
  channel?: number
  set?: string
  sets?: string[]
  cast?: Record<string, Partial<CastMember>>
  cues?: RawCue[]
}

export interface Problem { line: number; message: string }
export interface ParseResult { show: RawShow; problems: Problem[]; movie: boolean }

export function cheatsheet(): string {
  const cast = Object.entries(PRESETS).map(([id, m]) => `${LOOK_EMOJI[m.look] ?? ''}${id}(${m.look})`).join(' ')
  return [
    `CAST (global, crossovers ok; new one-offs as id=look): ${cast}`,
    `LOOKS: ${LOOKS.map((l) => `${LOOK_EMOJI[l] ?? ''}${l}`).join(' ')}`,
    `EMOTES: ${EMOTE_NAMES.map((e) => `${EMOTE_EMOJI[e]}${e}`).join(' ')}`,
    `ANIMS: ${ANIMS.map((a) => `${ANIM_EMOJI[a]}${a}`).join(' ')}`,
    `SETS: ${SETS.join(' ')}`,
  ].join('\n')
}

export function toScript(show: RawShow): string {
  const movie = show.format === MOVIE_FORMAT
  const lines = [`TITLE: ${show.title}`]
  if (show.episode) lines.push(`EP: ${show.episode}`)
  if (movie && show.rating) lines.push(`RATING: ${show.rating}`)
  if (!movie && show.channel != null) lines.push(`CHANNEL: ${show.channel}`)
  if (!movie && show.set) lines.push(`SET: ${show.set}`)
  if (show.seed != null) lines.push(`SEED: ${show.seed}`)
  const ids = Object.entries((show.cast ?? {}) as Record<string, CastMember>)
    .map(([id, m]) => (PRESETS[id]?.look === m.look ? id : `${id}=${m.look}`))
  lines.push(`CAST: ${ids.join(', ')}`, '')
  for (const cue of show.cues ?? []) {
    const hold = cue.hold != null ? ` ${cue.hold}` : ''
    if (cue.do === 'title') {
      const custom = cue.text && show.title && cue.text.trim().toUpperCase() !== show.title.trim().toUpperCase()
      if (custom) lines.push(`[title ${cue.text} |${cue.sub ? ` ${cue.sub}` : ''}]`)
      else lines.push(`[title ${cue.sub ?? cue.text ?? ''}]`)
    }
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

/** `base` is an optional existing show whose exact cast overrides the global regulars. */
export function parseScript(text: string, base?: RawShow | null): ParseResult {
  const header: Record<string, string> = {}
  const cues: RawCue[] = []
  const problems: Problem[] = []
  const declared = new Map<string, string | null>()
  const used = new Set<string>()
  const sets: string[] = []
  let lastCam: string | null = null
  let auto = false
  const baseCast = base?.cast ?? {}

  const warn = (line: number, message: string) => problems.push({ line, message })
  const known = (id: string) => declared.has(id) || !!PRESETS[id] || !!baseCast[id]
  const checkWho = (line: number, who: string) => {
    used.add(who)
    if (!known(who)) warn(line, `unknown character "${who}" (not in CAST and not a global regular)`)
  }

  const rows = text.split(/\r?\n/)
  rows.forEach((raw, i) => {
    const n = i + 1
    const line = raw.trim()
    if (!line || line.startsWith('#')) return

    const h = /^(TITLE|EP|CHANNEL|SET|SEED|CAST|RATING):\s*(.*)$/i.exec(line)
    if (h) {
      const key = h[1].toUpperCase()
      header[key] = h[2].trim()
      if (key === 'CAST') {
        for (const entry of header.CAST.split(/[,\s]+/).filter(Boolean)) {
          const [id, look] = entry.toLowerCase().split('=')
          if (look && !has(LOOKS, look)) warn(n, `unknown look "${look}" for ${id}`)
          else if (!look && !PRESETS[id] && !baseCast[id]) warn(n, `"${id}" is not a global regular; write it as ${id}=<look>`)
          declared.set(id, look ?? null)
        }
      }
      if (key === 'SET' && !has(SETS, header.SET)) warn(n, `unknown set "${header.SET}"`)
      return
    }

    const tag = /^\[(\w+)\s*([^\]]*)\]$/.exec(line)
    if (tag) {
      const kind = tag[1].toLowerCase()
      const parts = tag[2].trim().split(/\s+/).filter(Boolean)
      const num = (x: string | undefined, d: number) => (x != null && Number.isFinite(Number(x)) ? Number(x) : d)
      if (kind === 'title') {
        const body = tag[2].trim()
        const pipe = body.indexOf('|')
        const defaultTitle = header.TITLE ?? base?.title ?? 'UNTITLED'
        const text = pipe >= 0 ? body.slice(0, pipe).trim() || defaultTitle : defaultTitle
        const sub = (pipe >= 0 ? body.slice(pipe + 1) : body).trim() || undefined
        cues.push({ do: 'title', text, ...(sub ? { sub } : {}), hold: 3 })
      } else if (kind === 'set' && parts[0]) {
        if (!has(SETS, parts[0])) warn(n, `unknown set "${parts[0]}"`)
        if (!sets.includes(parts[0])) sets.push(parts[0])
        cues.push({ do: 'set', name: parts[0] })
        lastCam = auto ? 'auto' : null
      } else if (kind === 'cam' && parts[0]) {
        const shot = parts[0].toLowerCase()
        if (shot === 'auto') auto = true
        else if (shot !== 'wide') checkWho(n, shot)
        cues.push({ do: 'cam', shot })
        lastCam = shot
      } else if (kind === 'act' && parts.length >= 2) {
        const who = parts[0].toLowerCase()
        const anim = animOf(parts[1])
        checkWho(n, who)
        if (!has(ANIMS, anim)) warn(n, `unknown anim "${parts[1]}" (valid: ${ANIMS.join(', ')})`)
        cues.push({ do: 'act', who, anim, hold: num(parts[2], 0.8) })
      } else if (kind === 'face' && parts.length >= 2) {
        const who = parts[0].toLowerCase()
        const emote = emoteOf(parts[1])
        checkWho(n, who)
        if (!has(EMOTE_NAMES, emote)) warn(n, `unknown emote "${parts[1]}" (valid: ${EMOTE_NAMES.join(', ')})`)
        cues.push({ do: 'face', who, emote, hold: num(parts[2], 1.2) })
      } else if (kind === 'fx') cues.push({ do: 'fx', hold: num(parts[0], 1) })
      else if (kind === 'hold') cues.push({ do: 'hold', hold: num(parts[0], 1) })
      else warn(n, `unknown tag: ${line}`)
      return
    }

    const say = /^([a-z0-9_-]+)(?:\s*\(([^)]+)\))?:\s*(.+)$/i.exec(line)
    if (say) {
      const who = say[1].toLowerCase()
      const emote = say[2] ? emoteOf(say[2].trim()) : undefined
      checkWho(n, who)
      if (emote && !has(EMOTE_NAMES, emote)) warn(n, `unknown emote "${say[2].trim()}" (valid: ${EMOTE_NAMES.join(', ')})`)
      if (say[3].trim().length > 96) warn(n, `line is ${say[3].trim().length} chars; the voice cuts it at 96`)
      if (/[^a-zA-Z0-9 ,.!?'’"—…:;-]/.test(say[3])) warn(n, 'line has characters the voice cannot say; they will be stripped')
      if (!auto && lastCam !== who && lastCam !== 'wide') {
        cues.push({ do: 'cam', shot: who })
        lastCam = who
      }
      const cue: RawCue = { do: 'say', who, text: say[3].trim() }
      if (emote) cue.emote = emote
      cues.push(cue)
      return
    }

    warn(n, `unrecognized line: ${line}`)
  })

  const movie = sets.length > 0
  const title = header.TITLE ?? base?.title ?? 'UNTITLED'
  if (cues[0]?.do !== 'title') cues.unshift({ do: 'title', text: title, sub: (header.EP ?? '').toUpperCase() || undefined, hold: 3 })

  const seed = header.SEED ? Number(header.SEED) : (Number(base?.seed) || 1) + 1
  const cast: Record<string, Partial<CastMember>> = {}
  const ids = [...declared.keys(), ...[...used].filter((id) => !declared.has(id))]
  ids.forEach((id, k) => {
    const look = declared.get(id)
    const fromBase = baseCast[id]
    if (look) {
      cast[id] = fromBase?.look === look
        ? structuredClone(fromBase)
        // No color: validateShow paints one-offs in their species color.
        : { name: id[0].toUpperCase() + id.slice(1), look: look as CastMember['look'], voice: randomVoice(seed * 101 + k) }
    } else if (fromBase) cast[id] = structuredClone(fromBase)
    else if (PRESETS[id]) cast[id] = structuredClone(PRESETS[id])
  })
  for (const id of declared.keys()) if (!used.has(id)) warn(0, `${id} is in CAST but never appears`)

  const show: RawShow = movie
    ? { format: MOVIE_FORMAT, title, rating: header.RATING || 'G', seed, sets, cast, cues }
    : {
        format: SHOW_FORMAT,
        title,
        episode: header.EP || 'S1E? Untitled',
        seed,
        channel: header.CHANNEL ? Number(header.CHANNEL) : base?.channel ?? stations[title.toUpperCase()] ?? 45,
        set: header.SET || base?.set || 'yard',
        cast,
        cues,
      }
  return { show, problems, movie }
}

/** A prompt any chat model can follow, cheat sheet included. */
export function writerPrompt(movie: boolean): string {
  const shape = movie
    ? `TITLE: <TITLE>\nRATING: G\nSEED: <number>\nCAST: <ids from CAST, or new ones as name=look>\n\n[title <TAGLINE>]\n[set <scene from SETS>]\n[cam wide]\n<id> (<emote>): <line>\n[act <id> <anim> 0.8]\n[face <id> <emote> 1.5]\n[set <next scene>]\n...`
    : `TITLE: <SHOW TITLE>\nEP: S1E1 <Episode Title>\nCHANNEL: 48\nSET: <scene from SETS>\nSEED: <number>\nCAST: <2-4 ids from CAST, or new ones as name=look>\n\n[title S1E1  <EPISODE TITLE>]\n[cam wide]\n<id> (<emote>): <line>\n[act <id> <anim> 0.8]\n[cam <id>]\n...`
  const rules = movie
    ? '4-6 scenes, max 4 characters per scene, 80-120 spoken lines.'
    : 'One scene, 20-26 spoken lines, nobody speaks 3 times in a row, end on a strong button line.'
  return `Write an ORIGINAL, funny G-rated puppet ${movie ? 'movie' : 'episode'} (no parodies) in this exact line format. Output only the script: no markdown, no commentary.

${shape}

Rules: ${rules} Lines under 90 characters, plain words only inside dialogue (no emoji or symbols). Use only the ids, emotes, anims and sets below.

${cheatsheet()}
`
}

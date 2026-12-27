// Flat screenplay format <-> mangosteen JSON (shows and movies).
// One line per beat, so tiny local models, old chat models and humans can all write it
// without ever balancing a brace. Used by scripts/show-script.mjs and the Writers Room page.
//
//   TITLE: / EP: / CHANNEL: / SET: / SEED: / CAST: / RATING:   header
//   FOOD: / CAMERA: / ACTOR <id>:                              optional lossless overrides
//   [title SUB]                 title card (or [title HEADLINE | SUB] / [title H | SUB | 3.5])
//   [set swamp]                 scene change (any [set] makes it a movie; optional garland/#hex)
//   [cam auto]                  the camera runs itself for the rest of the show
//   [cam wide] [cam hank]       hold a shot (a say line cuts to its speaker unless wide or CAMERA: manual)
//   [act hank wave 0.8]         animation
//   [face hank smug 1.5]        silent reaction shot
//   [fx 1]  [hold 1]            party trick / quiet beat
//   hank (smug): Dialogue.      say (emote may be a word or its emoji; optional measured 2.34s)
//
// Cast is global: any regular in PRESETS can be in any show, so crossovers are just
// `CAST: hank, gulp, pickles`. One-off characters are `id=look`, e.g. `gerald=frog`.
import { WEARABLES, type Wearable } from './critters.ts'
import { animals, isSnack, type Snack } from './emojiStory.ts'
import {
  ANIMS, EMOTE_NAMES, LOOKS, MOVIE_FORMAT, PRESETS, SETS, SHOW_FORMAT, STYLES, VOICES, randomVoice, stations,
  type CastMember, type VoiceSpec,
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
const HEX = /^#[0-9a-f]{6}$/i
const GARLANDS = ['dark', 'spark', 'lit'] as const

export interface RawCue {
  do: string
  text?: string
  sub?: string
  hold?: number
  name?: string
  garland?: 'dark' | 'spark' | 'lit'
  color?: string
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
  food?: Snack[]
  prop?: string
  cast?: Record<string, Partial<CastMember>>
  cues?: RawCue[]
}

export interface Problem { line: number; message: string }
export interface ParseResult { show: RawShow; problems: Problem[]; movie: boolean }

interface ActorOverride {
  line: number
  fields: Map<string, string>
}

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

function defaultCastMember(id: string, look: string | null, seed: number, k: number, baseCast: Record<string, Partial<CastMember>>): Partial<CastMember> {
  const fromBase = baseCast[id]
  if (look) {
    return fromBase?.look === look
      ? structuredClone(fromBase)
      : { name: id[0].toUpperCase() + id.slice(1), look: look as CastMember['look'], voice: randomVoice(seed * 101 + k) }
  }
  if (fromBase) return structuredClone(fromBase)
  if (PRESETS[id]) return structuredClone(PRESETS[id])
  return { name: id[0].toUpperCase() + id.slice(1) }
}

function formatStyle(style: Record<string, number> | undefined): string {
  const entries = Object.entries(style ?? {})
  return entries.length ? entries.map(([k, v]) => `${k}:${v}`).join('+') : 'none'
}

function formatWear(wear: readonly string[] | undefined): string {
  return wear?.length ? wear.join('+') : 'none'
}

function formatActorDiff(actual: Partial<CastMember>, baseline: Partial<CastMember>): string {
  const tokens: string[] = []
  if (actual.name !== undefined && actual.name !== baseline.name) {
    tokens.push(/\s/.test(actual.name) ? `name="${actual.name}"` : `name=${actual.name}`)
  }
  if (actual.color !== baseline.color) {
    if (actual.color) tokens.push(`color=${actual.color}`)
    else if (baseline.color) tokens.push('color=none')
  }
  if (actual.accent !== baseline.accent) {
    tokens.push(`accent=${actual.accent ?? 'none'}`)
  }
  if (actual.hair !== baseline.hair) {
    tokens.push(`hair=${actual.hair ?? 'none'}`)
  }
  if (actual.scale !== baseline.scale) {
    tokens.push(`scale=${actual.scale ?? 'none'}`)
  }
  if (actual.glasses !== baseline.glasses) {
    tokens.push(`glasses=${actual.glasses === undefined ? 'none' : String(actual.glasses)}`)
  }
  const actualWear = formatWear(actual.wear)
  const baseWear = formatWear(baseline.wear)
  if (actual.wear !== undefined || baseline.wear !== undefined) {
    if (actualWear !== baseWear) tokens.push(`wear=${actualWear}`)
    else if (actual.wear !== undefined && baseline.wear === undefined) tokens.push('wear=empty')
  }
  const av: Partial<VoiceSpec> = actual.voice ?? {}
  const bv: Partial<VoiceSpec> = baseline.voice ?? {}
  if (av.voice !== bv.voice && av.voice) tokens.push(`voice=${av.voice}`)
  if (av.nativeVoice !== bv.nativeVoice) {
    tokens.push(`native=${av.nativeVoice === undefined ? 'none' : String(av.nativeVoice)}`)
  }
  if (av.speed !== bv.speed) tokens.push(`speed=${av.speed ?? 'none'}`)
  if (av.pitch !== bv.pitch) tokens.push(`pitch=${av.pitch ?? 'none'}`)
  if (av.range !== bv.range) tokens.push(`range=${av.range ?? 'none'}`)
  const actualStyle = formatStyle(av.style)
  const baseStyle = formatStyle(bv.style)
  if (actualStyle !== baseStyle || (av.style !== undefined) !== (bv.style !== undefined)) {
    tokens.push(`style=${av.style === undefined ? 'unset' : actualStyle}`)
  }
  return tokens.join(' ')
}

function needsManualCamera(cues: readonly RawCue[]): boolean {
  let lastCam: string | null = null
  let auto = false
  for (const cue of cues) {
    if (cue.do === 'set') lastCam = auto ? 'auto' : null
    else if (cue.do === 'cam') {
      if (cue.shot === 'auto') auto = true
      lastCam = cue.shot ?? null
    } else if (cue.do === 'say') {
      if (!auto && lastCam !== cue.who && lastCam !== 'wide') return true
    }
  }
  return false
}

export function toScript(show: RawShow): string {
  const movie = show.format === MOVIE_FORMAT
  const seed = show.seed != null ? Number(show.seed) : 2
  const lines = [`TITLE: ${show.title}`]
  if (show.episode) lines.push(`EP: ${show.episode}`)
  if (movie && show.rating) lines.push(`RATING: ${show.rating}`)
  if (!movie && show.channel != null) lines.push(`CHANNEL: ${show.channel}`)
  if (!movie && show.set) lines.push(`SET: ${show.set}`)
  if (show.seed != null) lines.push(`SEED: ${show.seed}`)
  if (show.food?.length) lines.push(`FOOD: ${show.food.join(', ')}`)
  if (needsManualCamera(show.cues ?? [])) lines.push('CAMERA: manual')

  const castEntries = Object.entries((show.cast ?? {}) as Record<string, Partial<CastMember>>)
  const ids = castEntries.map(([id, m]) => (PRESETS[id]?.look === m.look ? id : `${id}=${m.look}`))
  lines.push(`CAST: ${ids.join(', ')}`)

  castEntries.forEach(([id, m], k) => {
    const look = PRESETS[id]?.look === m.look ? null : (m.look ?? null)
    const baseline = defaultCastMember(id, look, seed, k, {})
    const diff = formatActorDiff(m, baseline)
    if (diff) lines.push(`ACTOR ${id}: ${diff}`)
  })

  lines.push('')
  for (const cue of show.cues ?? []) {
    const hold = cue.hold != null ? ` ${cue.hold}` : ''
    if (cue.do === 'title') {
      const custom = Boolean(cue.text && show.title && cue.text.trim() !== show.title.trim())
      const customHold = cue.hold != null && cue.hold !== 3
      const head = custom ? (cue.text ?? '') : ''
      if (customHold) {
        lines.push(`[title ${head}${head ? ' ' : ''}|${cue.sub ? ` ${cue.sub} ` : ' '}| ${cue.hold}]`)
      } else if (custom || !cue.sub) {
        lines.push(`[title ${head}${head ? ' ' : ''}|${cue.sub ? ` ${cue.sub}` : ''}]`)
      } else {
        lines.push(`[title ${cue.sub}]`)
      }
    } else if (cue.do === 'set') {
      const extras = [cue.garland, cue.color].filter(Boolean).join(' ')
      lines.push('', `[set ${cue.name}${extras ? ` ${extras}` : ''}]`)
    } else if (cue.do === 'cam') {
      lines.push(`[cam ${cue.shot}${hold}]`)
    } else if (cue.do === 'act') {
      lines.push(`[act ${cue.who} ${cue.anim}${hold}]`)
    } else if (cue.do === 'face') {
      lines.push(`[face ${cue.who} ${cue.emote}${hold}]`)
    } else if (cue.do === 'fx') {
      lines.push(`[fx${hold}]`)
    } else if (cue.do === 'hold') {
      lines.push(`[hold${hold}]`)
    } else if (cue.do === 'say') {
      const meta = [cue.emote, cue.seconds != null ? `${cue.seconds}s` : ''].filter(Boolean).join(' ')
      lines.push(`${cue.who}${meta ? ` (${meta})` : ''}: ${cue.text}`)
    }
  }
  return lines.join('\n') + '\n'
}

function parseActorTokens(raw: string): Map<string, string> {
  const fields = new Map<string, string>()
  const re = /([a-z]+)=("([^"]*)"|(\S+))/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(raw)) !== null) {
    fields.set(m[1].toLowerCase(), m[3] ?? m[4] ?? '')
  }
  return fields
}

function applyActorOverride(
  member: Partial<CastMember>,
  override: ActorOverride,
  warn: (line: number, message: string) => void,
) {
  const { line, fields } = override
  const v: Partial<VoiceSpec> = { ...(member.voice ?? { voice: 'am_michael', style: {} }) }
  let touchedVoice = false
  for (const [key, val] of fields) {
    if (key === 'name') {
      member.name = val
    } else if (key === 'color') {
      if (val === 'none') delete member.color
      else if (HEX.test(val)) member.color = val
      else warn(line, `invalid actor color "${val}"`)
    } else if (key === 'accent') {
      if (val === 'none') delete member.accent
      else if (HEX.test(val)) member.accent = val
      else warn(line, `invalid actor accent "${val}"`)
    } else if (key === 'hair') {
      if (val === 'none') delete member.hair
      else if (HEX.test(val)) member.hair = val
      else warn(line, `invalid actor hair "${val}"`)
    } else if (key === 'scale') {
      if (val === 'none') delete member.scale
      else if (Number.isFinite(Number(val))) member.scale = Number(val)
      else warn(line, `invalid actor scale "${val}"`)
    } else if (key === 'glasses') {
      if (val === 'none') delete member.glasses
      else if (val === 'true' || val === 'false') member.glasses = val === 'true'
      else warn(line, `invalid actor glasses "${val}"`)
    } else if (key === 'wear') {
      if (val === 'none') delete member.wear
      else if (val === 'empty') member.wear = []
      else {
        const items = val.split('+').filter(Boolean)
        for (const w of items) if (!has(WEARABLES, w)) warn(line, `unknown wearable "${w}"`)
        member.wear = items.filter((w): w is Wearable => has(WEARABLES, w))
      }
    } else if (key === 'voice') {
      if (has(VOICES as readonly string[], val)) (v.voice = val as VoiceSpec['voice'], touchedVoice = true)
      else warn(line, `unknown voice "${val}"`)
    } else if (key === 'native') {
      touchedVoice = true
      if (val === 'none') delete v.nativeVoice
      else if (val === 'true' || val === 'false') v.nativeVoice = val === 'true'
      else warn(line, `invalid native flag "${val}"`)
    } else if (key === 'speed' || key === 'pitch' || key === 'range') {
      touchedVoice = true
      if (val === 'none') delete v[key]
      else if (Number.isFinite(Number(val))) v[key] = Number(val)
      else warn(line, `invalid voice ${key} "${val}"`)
    } else if (key === 'style') {
      touchedVoice = true
      if (val === 'unset') delete v.style
      else if (val === 'none') v.style = {}
      else {
        const style: Record<string, number> = {}
        for (const pair of val.split('+').filter(Boolean)) {
          const [sk, sv] = pair.split(':')
          if (!has(STYLES, sk) || !Number.isFinite(Number(sv))) warn(line, `invalid voice style "${pair}"`)
          else style[sk] = Number(sv)
        }
        v.style = style
      }
    } else {
      warn(line, `unknown actor property "${key}"`)
    }
  }
  if (touchedVoice) member.voice = v as VoiceSpec
}

/** `base` is an optional existing show whose exact cast overrides the global regulars. */
export function parseScript(text: string, base?: RawShow | null): ParseResult {
  const header: Record<string, string> = {}
  const cues: RawCue[] = []
  const problems: Problem[] = []
  const declared = new Map<string, string | null>()
  const overrides = new Map<string, ActorOverride>()
  const food: Snack[] = []
  const used = new Set<string>()
  const sets: string[] = []
  let lastCam: string | null = null
  let auto = false
  let manualCam = false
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

    const actorHdr = /^ACTOR\s+([a-z0-9_-]+):\s*(.*)$/i.exec(line)
    if (actorHdr) {
      const id = actorHdr[1].toLowerCase()
      overrides.set(id, { line: n, fields: parseActorTokens(actorHdr[2].trim()) })
      return
    }

    const h = /^(TITLE|EP|CHANNEL|SET|SEED|CAST|RATING|FOOD|CAMERA):\s*(.*)$/i.exec(line)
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
      } else if (key === 'SET' && !has(SETS, header.SET)) {
        warn(n, `unknown set "${header.SET}"`)
      } else if (key === 'FOOD') {
        for (const item of header.FOOD.split(/[,\s]+/).filter(Boolean)) {
          const snack = item.toLowerCase()
          if (!isSnack(snack)) warn(n, `unknown food "${item}"`)
          else if (food.length < 2) food.push(snack)
        }
      } else if (key === 'CAMERA') {
        const mode = header.CAMERA.toLowerCase()
        if (mode === 'manual') manualCam = true
        else if (mode === 'auto') auto = true
        else warn(n, `unknown camera mode "${header.CAMERA}" (use manual or auto)`)
      }
      return
    }

    const tag = /^\[(\w+)\s*([^\]]*)\]$/.exec(line)
    if (tag) {
      const kind = tag[1].toLowerCase()
      const parts = tag[2].trim().split(/\s+/).filter(Boolean)
      const num = (x: string | undefined, d: number) => (x != null && Number.isFinite(Number(x)) ? Number(x) : d)
      const optHold = (x: string | undefined) => (x != null && Number.isFinite(Number(x)) ? { hold: Number(x) } : {})
      if (kind === 'title') {
        const body = tag[2].trim()
        const segments = body.split('|')
        const defaultTitle = header.TITLE ?? base?.title ?? 'UNTITLED'
        if (segments.length === 1) {
          const sub = segments[0].trim() || undefined
          cues.push({ do: 'title', text: defaultTitle, ...(sub ? { sub } : {}), hold: 3 })
        } else {
          const text = segments[0].trim() || defaultTitle
          const sub = segments[1].trim() || undefined
          const hold = segments.length >= 3 ? num(segments[2].trim(), 3) : 3
          cues.push({ do: 'title', text, ...(sub ? { sub } : {}), hold })
        }
      } else if (kind === 'set' && parts[0]) {
        if (!has(SETS, parts[0])) warn(n, `unknown set "${parts[0]}"`)
        if (!sets.includes(parts[0])) sets.push(parts[0])
        const cue: RawCue = { do: 'set', name: parts[0] }
        for (const extra of parts.slice(1)) {
          const low = extra.toLowerCase()
          if (has(GARLANDS, low)) cue.garland = low as RawCue['garland']
          else if (HEX.test(extra)) cue.color = extra
          else warn(n, `unknown set option "${extra}"`)
        }
        cues.push(cue)
        lastCam = auto ? 'auto' : null
      } else if (kind === 'cam' && parts[0]) {
        const shot = parts[0].toLowerCase()
        if (shot === 'auto') auto = true
        else if (shot !== 'wide') checkWho(n, shot)
        const cue: RawCue = { do: 'cam', shot }
        if (parts[1] != null) {
          if (Number.isFinite(Number(parts[1]))) cue.hold = Number(parts[1])
          else warn(n, `invalid cam hold "${parts[1]}"`)
        }
        cues.push(cue)
        lastCam = shot
      } else if (kind === 'act' && parts.length >= 2) {
        const who = parts[0].toLowerCase()
        const anim = animOf(parts[1])
        checkWho(n, who)
        if (!has(ANIMS, anim)) warn(n, `unknown anim "${parts[1]}" (valid: ${ANIMS.join(', ')})`)
        cues.push({ do: 'act', who, anim, ...optHold(parts[2]) })
      } else if (kind === 'face' && parts.length >= 2) {
        const who = parts[0].toLowerCase()
        const emote = emoteOf(parts[1])
        checkWho(n, who)
        if (!has(EMOTE_NAMES, emote)) warn(n, `unknown emote "${parts[1]}" (valid: ${EMOTE_NAMES.join(', ')})`)
        cues.push({ do: 'face', who, emote, ...optHold(parts[2]) })
      } else if (kind === 'fx') cues.push({ do: 'fx', ...optHold(parts[0]) })
      else if (kind === 'hold') cues.push({ do: 'hold', ...optHold(parts[0]) })
      else warn(n, `unknown tag: ${line}`)
      return
    }

    const say = /^([a-z0-9_-]+)(?:\s*\(([^)]+)\))?:\s*(.+)$/i.exec(line)
    if (say) {
      const who = say[1].toLowerCase()
      let emote: string | undefined
      let seconds: number | undefined
      if (say[2]) {
        for (const tok of say[2].trim().split(/\s+/).filter(Boolean)) {
          const secMatch = /^(\d+(?:\.\d+)?)s$/i.exec(tok)
          if (secMatch) seconds = Number(secMatch[1])
          else emote = emoteOf(tok)
        }
      }
      checkWho(n, who)
      if (emote && !has(EMOTE_NAMES, emote)) warn(n, `unknown emote "${emote}" (valid: ${EMOTE_NAMES.join(', ')})`)
      if (say[3].trim().length > 96) warn(n, `line is ${say[3].trim().length} chars; the voice cuts it at 96`)
      if (/[^a-zA-Z0-9 ,.!?'’"—…:;-]/.test(say[3])) warn(n, 'line has characters the voice cannot say; they will be stripped')
      if (!auto && !manualCam && lastCam !== who && lastCam !== 'wide') {
        cues.push({ do: 'cam', shot: who })
        lastCam = who
      }
      const cue: RawCue = { do: 'say', who, text: say[3].trim() }
      if (emote) cue.emote = emote
      if (seconds != null) cue.seconds = seconds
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
    const look = declared.get(id) ?? null
    const member = defaultCastMember(id, look, seed, k, baseCast)
    const override = overrides.get(id)
    if (override) applyActorOverride(member, override, warn)
    cast[id] = member
  })
  for (const [id, override] of overrides) {
    if (!(id in cast)) warn(override.line, `ACTOR "${id}" is not in CAST`)
  }
  for (const id of declared.keys()) if (!used.has(id)) warn(0, `${id} is in CAST but never appears`)

  const show: RawShow = movie
    ? {
        format: MOVIE_FORMAT,
        title,
        ...(header.RATING ? { rating: header.RATING } : {}),
        seed,
        sets,
        cast,
        cues,
        ...(food.length ? { food } : {}),
      }
    : {
        format: SHOW_FORMAT,
        title,
        episode: header.EP || 'S1E? Untitled',
        seed,
        channel: header.CHANNEL ? Number(header.CHANNEL) : base?.channel ?? stations[title.toUpperCase()] ?? 45,
        set: header.SET || base?.set || 'yard',
        cast,
        cues,
        ...(food.length ? { food } : {}),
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

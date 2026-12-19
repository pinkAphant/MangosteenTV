import type { ParlandoOptions, ParlandoVoice } from './parlandoTts'
import type { VoiceProfileId } from './cableAudio'

// A "show" is a timeline of cues with no pixels in it. The renderer (PuppetChannel)
// turns it into 480p N64-style puppets, and Parlando turns `say` cues into voices.
export const SHOW_FORMAT = 'mangosteen-show/1'

export const LOOKS = ['guy', 'dog', 'bug', 'frog', 'toad', 'bunny', 'cat'] as const
export type Look = (typeof LOOKS)[number]
export const SETS = ['yard', 'desk', 'alley'] as const
export type SetName = (typeof SETS)[number]
export const ANIMS = ['nod', 'shrug', 'bonk', 'hop', 'spin', 'wiggle', 'wave'] as const
export type Anim = (typeof ANIMS)[number]

export const VOICES: readonly ParlandoVoice[] = ['EN_F1', 'EN_F2', 'EN_M1']
// Delivery names shipped in public/parlando/config.json.
export const STYLES = [
  'neutral', 'happy', 'sad', 'angry', 'loud', 'soft',
  'slow', 'fast', 'tender', 'excited', 'tired', 'whisper',
] as const

export interface VoiceSpec {
  voice: ParlandoVoice
  /** Weighted blend of delivery names. Weights above 1 caricature. */
  style: Record<string, number>
  speed?: number
  /** Semitones. */
  pitch?: number
  /** Intonation width. Low is monotone, high is sing-song. */
  range?: number
}

export interface CastMember {
  name: string
  look: Look
  color: string
  accent?: string
  scale?: number
  hair?: string
  glasses?: boolean
  voice: VoiceSpec
}

export type Cue =
  | { do: 'title'; text: string; sub?: string; hold: number }
  | { do: 'cam'; shot: string; hold?: number }
  | { do: 'say'; who: string; text: string; emote?: string }
  | { do: 'act'; who: string; anim: Anim; hold?: number }

export interface Show {
  format: typeof SHOW_FORMAT
  title: string
  episode?: string
  seed: number
  set: SetName
  cast: Record<string, CastMember>
  cues: Cue[]
}

// Per-cue delivery. Added on top of the cast member's own voice.
export const EMOTES: Record<string, { style: Record<string, number>; speed: number; pitch: number; range: number }> = {
  neutral: { style: {}, speed: 1, pitch: 0, range: 1 },
  smug: { style: { happy: 0.5, tired: 0.4 }, speed: 0.92, pitch: 1, range: 1.2 },
  panicked: { style: { excited: 0.8 }, speed: 1.25, pitch: 3, range: 1.5 },
  sleepy: { style: { tired: 0.4 }, speed: 0.8, pitch: -2, range: 0.6 },
  shout: { style: { loud: 1.2, angry: 0.4 }, speed: 1.05, pitch: 1, range: 1.3 },
  whisper: { style: { whisper: 1.1 }, speed: 0.9, pitch: -1, range: 0.7 },
  giddy: { style: { excited: 1, happy: 0.7 }, speed: 1.15, pitch: 2.5, range: 1.7 },
  gloomy: { style: { sad: 0.9 }, speed: 0.85, pitch: -2, range: 0.7 },
  furious: { style: { angry: 1.3, loud: 0.8 }, speed: 1.1, pitch: -1, range: 1.2 },
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

export function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Full Parlando settings for one line: cast voice + emote + a little seeded wobble,
// so the same line never lands exactly the same way twice.
export function voiceFor(member: CastMember, emote: string | undefined, wobbleSeed: number): ParlandoOptions {
  const e = emote && Object.hasOwn(EMOTES, emote) ? EMOTES[emote] : EMOTES.neutral
  const rnd = mulberry32(wobbleSeed)
  const style: Record<string, number> = {}
  for (const src of [member.voice.style, e.style]) {
    for (const [name, w] of Object.entries(src)) style[name] = (style[name] ?? 0) + w
  }
  for (const name of Object.keys(style)) {
    style[name] = clamp(style[name] * (0.9 + rnd() * 0.2), -2, 2.5)
  }
  return {
    voice: member.voice.voice,
    style,
    // Cast speed x emote speed used to stack into extremes. Pull it 60% of the way back
    // to normal and keep every voice inside a narrow, believable talking pace.
    speed: clamp(1 + ((member.voice.speed ?? 1) * e.speed * (0.98 + rnd() * 0.04) - 1) * 0.4, 0.94, 1.09),
    pitchSemitones: clamp((member.voice.pitch ?? 0) + e.pitch + (rnd() - 0.5) * 1.2, -12, 12),
    pitchRange: clamp((member.voice.range ?? 1) * e.range, 0.2, 2.2),
  }
}

// Random weird voice. Used when a viewer taps the glass.
export function randomVoice(seed: number): VoiceSpec {
  const rnd = mulberry32(seed)
  const pick = <T,>(items: readonly T[]) => items[Math.floor(rnd() * items.length)]
  const style: Record<string, number> = {}
  for (let i = 0; i < 2 + Math.floor(rnd() * 2); i++) {
    style[pick(STYLES.filter((s) => s !== 'neutral' && s !== 'slow' && s !== 'fast'))] = +(0.3 + rnd() * 1.5).toFixed(2)
  }
  return {
    voice: pick(VOICES),
    style,
    speed: +(0.9 + rnd() * 0.2).toFixed(2),
    pitch: +((rnd() - 0.5) * 8).toFixed(1),
    range: +(0.4 + rnd() * 1.4).toFixed(2),
  }
}

export function profileFor(member: CastMember): VoiceProfileId {
  // The legacy syllable chatter only matters while muted or if the voice model fails.
  if (member.look === 'bug' || member.look === 'frog' || member.look === 'bunny') return 'uhf'
  if (member.look === 'dog' || member.look === 'toad' || member.look === 'cat') return 'pitchman'
  return 'anchor'
}

const MAX_TEXT = 96
function cleanText(value: unknown): string {
  if (typeof value !== 'string') return ''
  return value
    .replace(/[^a-zA-Z0-9 ,.!?'’"—…:;-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_TEXT)
}

// The shows are written by hand, by a seeded generator or by a tiny local model.
// Everything is checked here, so a stupid writer can only produce a stupid show,
// never a broken one.
export function validateShow(raw: unknown): Show {
  const bad = (msg: string): never => {
    throw new Error('Invalid show: ' + msg)
  }
  if (!raw || typeof raw !== 'object') bad('not an object')
  const r = raw as Record<string, unknown>
  if (r.format !== SHOW_FORMAT) bad(`format must be "${SHOW_FORMAT}"`)
  const castIn = r.cast as Record<string, Record<string, any>> | undefined
  if (!castIn || typeof castIn !== 'object' || !Object.keys(castIn).length) bad('cast is empty')
  // Null-prototype maps, so ids like "constructor" or "__proto__" can never match inherited keys.
  const cast: Record<string, CastMember> = Object.create(null)
  for (const [id, c] of Object.entries(castIn!)) {
    if (!/^[a-z0-9_-]{1,16}$/i.test(id)) bad(`cast id "${id}" must be 1-16 letters, digits, - or _`)
    if (!c || typeof c !== 'object') bad(`cast.${id} is not an object`)
    if (!LOOKS.includes(c.look)) bad(`cast.${id}.look must be one of ${LOOKS.join(', ')}`)
    const v = c.voice ?? {}
    const style: Record<string, number> = {}
    for (const [name, w] of Object.entries(v.style ?? {})) {
      if ((STYLES as readonly string[]).includes(name) && Number.isFinite(w)) style[name] = clamp(Number(w), -2, 2.5)
    }
    cast[id] = {
      name: cleanText(c.name).toUpperCase().slice(0, 14) || id.toUpperCase(),
      look: c.look,
      color: /^#[0-9a-f]{6}$/i.test(c.color) ? c.color : '#c98b4a',
      accent: /^#[0-9a-f]{6}$/i.test(c.accent) ? c.accent : undefined,
      scale: clamp(Number(c.scale) || 1, 0.3, 2.5),
      hair: /^#[0-9a-f]{6}$/i.test(c.hair) ? c.hair : undefined,
      glasses: !!c.glasses,
      voice: {
        voice: VOICES.includes(v.voice) ? v.voice : 'EN_M1',
        style,
        speed: clamp(Number(v.speed) || 1, 0.6, 1.6),
        pitch: clamp(Number(v.pitch) || 0, -12, 12),
        range: clamp(Number(v.range) || 1, 0.2, 2.2),
      },
    }
  }
  const cues: Cue[] = []
  for (const [i, c] of (Array.isArray(r.cues) ? r.cues : []).entries()) {
    const at = `cues[${i}]`
    if (!c || typeof c !== 'object') bad(`${at} is not an object`)
    const hold = (x: unknown, d: number) => clamp(Number(x) || d, 0.1, 12)
    if (c.do === 'title') cues.push({ do: 'title', text: cleanText(c.text).toUpperCase().slice(0, 40), sub: cleanText(c.sub).slice(0, 48) || undefined, hold: hold(c.hold, 3) })
    else if (c.do === 'cam') cues.push({ do: 'cam', shot: c.shot === 'wide' || (typeof c.shot === 'string' && c.shot in cast) ? c.shot : 'wide', hold: c.hold ? hold(c.hold, 1) : undefined })
    else if (c.do === 'say') {
      if (typeof c.who !== 'string' || !(c.who in cast)) bad(`${at}.who "${c.who}" is not in the cast`)
      const text = cleanText(c.text)
      if (text) cues.push({ do: 'say', who: c.who, text, emote: typeof c.emote === 'string' && Object.hasOwn(EMOTES, c.emote) ? c.emote : undefined })
    } else if (c.do === 'act') {
      if (typeof c.who !== 'string' || !(c.who in cast)) bad(`${at}.who "${c.who}" is not in the cast`)
      cues.push({ do: 'act', who: c.who, anim: ANIMS.includes(c.anim) ? c.anim : 'hop', hold: hold(c.hold, 0.8) })
    } else bad(`${at}.do "${c?.do}" is not a cue`)
  }
  if (!cues.some((c) => c.do === 'say')) bad('no say cues')
  return {
    format: SHOW_FORMAT,
    title: cleanText(r.title).toUpperCase().slice(0, 32) || 'UNTITLED',
    episode: cleanText(r.episode).slice(0, 48) || undefined,
    seed: Number(r.seed) >>> 0,
    set: SETS.includes(r.set as SetName) ? (r.set as SetName) : 'desk',
    cast,
    cues: cues.slice(0, 120),
  }
}

// ---- seeded mad-lib writer: the "no model loaded" fallback ----------------------------
const BANK = {
  noun: ['moon', 'sandwich', 'mayor', 'parking lot', 'left shoe', 'cloud', 'trombone', 'puddle', 'toaster', 'goat', 'lighthouse'],
  adj: ['damp', 'suspicious', 'enormous', 'haunted', 'crunchy', 'legally blind', 'shiny', 'tiny', 'unlicensed', 'soggy'],
  verb: ['arrested', 'adopted', 'eaten', 'elected', 'renamed', 'lost', 'inflated', 'married'],
  place: ['Tuesday', 'the lake', 'the hallway', 'Canada', 'downtown', 'the back of the fridge'],
}

export function writeShow(seed: number): Show {
  const rnd = mulberry32(seed)
  const pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)]
  const base = (look: Look, name: string, color: string, extra: Partial<CastMember> = {}): CastMember => ({
    name, look, color, ...extra, voice: randomVoice((seed ^ name.charCodeAt(0) * 977) >>> 0),
  })
  const cast = {
    gus: base('guy', 'GUS', '#3b7a57', { hair: '#2b1b12' }),
    dolly: base('guy', 'DOLLY', '#8a4aa8', { hair: '#d9a441', glasses: true }),
  }
  const n1 = pick(BANK.noun), n2 = pick(BANK.noun), a1 = pick(BANK.adj), a2 = pick(BANK.adj)
  const cues: Cue[] = [
    { do: 'title', text: 'MOTH-MOUTH NEWS', sub: 'LIVE AT SOMETIME', hold: 2.5 },
    { do: 'cam', shot: 'wide' },
    { do: 'say', who: 'gus', text: `Good evening. A ${a1} ${n1} has been ${pick(BANK.verb)}.`, emote: 'smug' },
    { do: 'say', who: 'dolly', text: `Gus, the ${n1} is ${a2}. Why is nobody talking about that?`, emote: 'panicked' },
    { do: 'cam', shot: 'gus' },
    { do: 'act', who: 'gus', anim: 'shrug', hold: 0.7 },
    { do: 'say', who: 'gus', text: `Because the ${n2} owns the ${pick(BANK.noun)}, Dolly.`, emote: 'sleepy' },
    { do: 'cam', shot: 'dolly' },
    { do: 'say', who: 'dolly', text: `In weather, a ${pick(BANK.adj)} ${n2} is expected over ${pick(BANK.place)}.`, emote: 'giddy' },
    { do: 'cam', shot: 'wide' },
    { do: 'act', who: 'gus', anim: 'bonk', hold: 0.8 },
    { do: 'say', who: 'gus', text: `That is the news. Please ${pick(['hide', 'applaud', 'blink'])} responsibly.`, emote: 'shout' },
  ]
  return validateShow({ format: SHOW_FORMAT, title: 'MOTH-MOUTH NEWS', seed, set: 'desk', cast, cues })
}

// ---- one-line briefs ------------------------------------------------------------------
// "dogs and bugs: argue about a snack"  ->  a complete, valid episode.
const dog = (name: string, color: string, accent: string, scale: number, voice: VoiceSpec): CastMember =>
  ({ name, look: 'dog', color, accent, scale, voice })
const bug = (name: string, color: string, accent: string, scale: number, voice: VoiceSpec): CastMember =>
  ({ name, look: 'bug', color, accent, scale, voice })

export const PRESETS: Record<string, CastMember> = {
  biscuit: dog('BISCUIT', '#d9a24a', '#f6e3b4', 1.15, { voice: 'EN_M1', style: { happy: 0.8, loud: 0.5 }, pitch: -1, speed: 1.02, range: 1.5 }),
  mortimer: dog('MORTIMER', '#8a8f98', '#d7d9de', 1, { voice: 'EN_M1', style: { tired: 0.45, sad: 0.3 }, pitch: -5, speed: 0.98, range: 0.6 }),
  pip: bug('PIP', '#d6322f', '#f4f0e6', 0.8, { voice: 'EN_F2', style: { excited: 0.9, happy: 0.3 }, pitch: 6, speed: 1.04, range: 1.7 }),
  beatrice: bug('LADY BEATRICE', '#2f6f4e', '#bfe6a8', 1, { voice: 'EN_F1', style: { tender: 0.7, angry: 0.3 }, pitch: -1.5, speed: 0.97, range: 1.1 }),
  gus: { name: 'GUS', look: 'guy', color: '#3b7a57', hair: '#2b1b12', voice: { voice: 'EN_M1', style: { loud: 0.6 }, pitch: 0, speed: 1, range: 0.9 } },
  dolly: { name: 'DOLLY', look: 'guy', color: '#8a4aa8', hair: '#d9a441', glasses: true, voice: { voice: 'EN_F1', style: { happy: 0.5 }, pitch: 1, speed: 1.02, range: 1.3 } },
}

const LINES = {
  opener: [
    'Today we must talk about the {t}.',
    'Nobody warned me the {t} would be this loud.',
    'I have called this meeting because of the {t}.',
  ],
  accuse: [
    '{o} did something unforgivable to the {t}!',
    'I saw the {t}. It was looking right at me.',
    'The {t} is a liar and everyone knows it.',
  ],
  defend: [
    'The {t} started it, and I have witnesses.',
    'I would never touch a {t} on a Tuesday.',
    'You cannot prove the {t} was ever here.',
  ],
  absurd: [
    'The {t} has been {v} by the {n} since March.',
    'In the year of the {n}, the {t} will rise.',
    'Somebody put a {n} in the {t} and now it hums.',
  ],
  closer: [
    'Case closed. The {t} is now a {n}.',
    'We will never speak of the {t} again. Goodbye.',
    'Tune in next time, when the {n} finds out.',
  ],
}

export function scriptFromBrief(brief: string, seed = 47): Show {
  const rnd = mulberry32(seed)
  const pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)]
  const b = brief.toLowerCase()
  const dogs = /\b(dogs?|pups?|puppy|puppies|hounds?)\b/.test(b)
  const bugs = /\b(bugs?|moths?|ants?|beetles?|insects?|flies|fly|spiders?)\b/.test(b)
  const guys = /\b(news|anchors?|guys?|men|man|women|woman|people|humans?|desk)\b/.test(b)
  const ids: string[] = []
  if (dogs || (!bugs && !guys)) ids.push('biscuit', 'mortimer')
  if (bugs || (!dogs && !guys)) ids.push('pip', 'beatrice')
  if (guys) ids.push('gus', 'dolly')
  const cast: Record<string, CastMember> = {}
  for (const id of ids.slice(0, 4)) cast[id] = PRESETS[id]
  const castIds = Object.keys(cast)

  const premise = cleanText(brief.split(/:|\babout\b/i).slice(-1)[0] || brief) || 'the missing snack'
  const words = premise.replace(/[^a-zA-Z' ]/g, ' ').split(/\s+/).filter(Boolean)
  // "{t}" always follows "the", so drop leading articles: "a complaint" -> "complaint".
  const tail = words.slice(-2)
  while (tail.length && /^(a|an|the|my|our|their|his|her|its|of|to|is|has|have|are)$/i.test(tail[0])) tail.shift()
  const thing = tail.join(' ').toLowerCase().slice(0, 24) || 'snack'
  const fill = (tpl: string, who: string) => {
    const others = castIds.filter((i) => i !== who)
    return tpl
      .replace(/\{t\}/g, thing)
      .replace(/\{o\}/g, cast[pick(others.length ? others : castIds)].name.split(' ').pop()!)
      .replace(/\{v\}/g, pick(BANK.verb))
      .replace(/\{n\}/g, pick(BANK.noun))
  }
  const emotes = Object.keys(EMOTES)
  const cues: Cue[] = [
    { do: 'title', text: premise.toUpperCase().slice(0, 36), sub: 'WRITTEN FROM A TINY BRIEF', hold: 3 },
    { do: 'cam', shot: 'wide' },
  ]
  const order: (keyof typeof LINES)[] = ['opener', 'accuse', 'defend', 'absurd', 'accuse', 'defend', 'absurd', 'closer']
  let last = ''
  for (const kind of order) {
    let who = pick(castIds)
    if (who === last && castIds.length > 1) who = castIds[(castIds.indexOf(who) + 1) % castIds.length]
    last = who
    cues.push({ do: 'cam', shot: rnd() < 0.55 ? who : 'wide' })
    cues.push({ do: 'say', who, text: fill(pick(LINES[kind]), who), emote: pick(emotes) })
    if (rnd() < 0.35) cues.push({ do: 'act', who: pick(castIds), anim: pick(ANIMS), hold: 0.8 })
  }
  const set: SetName = guys && !dogs && !bugs ? 'desk' : 'yard'
  return validateShow({ format: SHOW_FORMAT, title: guys && !dogs && !bugs ? 'MOTH-MOUTH NEWS' : dogs && !bugs ? 'DOGS ONLY' : bugs && !dogs ? 'BUGS ONLY' : 'DOGS AND BUGS', episode: premise.slice(0, 40), seed, set, cast, cues })
}

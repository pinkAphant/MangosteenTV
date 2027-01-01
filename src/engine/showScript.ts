import { emojiMovie } from './emojiMovie.ts'
import { emojiStory, isSnack, type Snack } from './emojiStory.ts'
import { SCRIPT_VOICES, type ScriptVoice, type SpeechOptions, type TtsVoice } from './speech.ts'
import type { VoiceProfileId } from './cableAudio.ts'
import { wildlife, wildLooks, CRITTERS, SPECIES, WEARABLES, isCritter, type Wearable } from './critters.ts'

// A "show" is a timeline of cues with no pixels in it. The renderer (PuppetChannel)
// turns it into 480p N64-style puppets, and KittenTTS turns `say` cues into 24 kHz voices.
export const SHOW_FORMAT = 'mangosteen-show/1'
// A movie is a show that can change scenes and run much longer.
export const MOVIE_FORMAT = 'mangosteen-movie/1'

export const LOOKS = ['guy', 'dog', 'bug', ...CRITTERS] as const
export type Look = (typeof LOOKS)[number]
// Scenes. Each one is a floor, a backdrop, marks to stand on and maybe a party trick.
export const SETS = [
  'yard', 'desk', 'pond', 'camp', 'alley', 'counter', 'club',
  // Outdoors (wildSets.ts)
  'swamp', 'forest', 'trail', 'meadow', 'farm', 'beach', 'jungle', 'desert', 'cave', 'volcano', 'seabed', 'ice', 'rookery', 'ridge',
  'village', 'road', 'bridge', 'keep', 'graveyard', 'street', 'square', 'playground', 'rooftop', 'sky', 'moon',
  'market', 'harbor', 'orchard', 'pumpkinpatch', 'hotspring', 'ruins', 'canyon', 'boardwalk', 'aurora', 'treehouse',
  'northpole', 'snowtown', 'rink',
  // Indoors, on stage and on board (storySets.ts)
  'cottage', 'throne', 'dungeon', 'tower', 'kitchen', 'livingroom', 'bedroom', 'beigemansion', 'school', 'library', 'office', 'hospital',
  'courtroom', 'museum', 'lab', 'hideout', 'theater', 'stadium', 'carnival', 'station', 'train', 'ship', 'spaceship', 'car', 'beigecar',
  'diner', 'bakery', 'arcade', 'bowling', 'laundromat', 'elevator', 'submarine', 'airplane', 'attic', 'saloon', 'planetarium', 'dojo', 'aquarium', 'pizzeria',
  'workshop', 'fireside', 'candyworks', 'greenhouse', 'nightcafe', 'radio',
  'tidepool', 'apiary',
] as const
export type SetName = (typeof SETS)[number]
export const ANIMS = ['nod', 'shrug', 'bonk', 'hop', 'spin', 'wiggle', 'wave', 'dance', 'clap'] as const
export type Anim = (typeof ANIMS)[number]

// Stable station numbers survive new seasons and alphabetic sorting changes.
export const stations: Record<string, number> = {
  'DOGS AND BUGS': 45, 'TECHNICALLY BEARS': 48, 'ALLEY CATS': 49,
  'EXACT CHANGE': 50, 'OPEN MIC AT THE DRY HAM': 51, 'BARN MEETING': 52,
  'NUT COURT': 53, 'NEST NEWS': 54, 'NEW NEIGHBORS': 55, 'THE TINY QUEST': 56,
  'POND HELLO': 57, 'BUNNY HELLO': 58, 'THE POND REPORT': 59, 'THE TINY LIGHTHOUSE': 60,
  'TOAD HELLO': 61, 'NIGHT SHIFT': 62, 'HAY RECEIPT': 63, 'THE TINY CRUMB': 64,
  'MOSS RADIO': 65, 'TINY FOREST DETECTIVES': 66, 'TIDE CLUB': 67, 'PAPER WINGS AIRPORT': 68,
  'FERN FM': 69, 'THE SOCK EXCHANGE': 70, 'BREAD WEATHER': 71,
  'THE COOLING FEE': 72, 'THE SKYLINE AUDIT': 73, 'THE APPLE THAT WAS SOLD TWICE': 74,
  'NIGHT SHIFT AT THE BOBA CAFE': 75, 'BORING BOB': 76,
}
export const SHOW_CHANNELS = Object.values(stations)

export const VOICES: readonly TtsVoice[] = [...SCRIPT_VOICES, 'EN_F1', 'EN_F2', 'EN_M1']
// Delivery names used to blend KittenTTS speaker vectors and emote cadence.
export const STYLES = [
  'neutral', 'happy', 'sad', 'angry', 'loud', 'soft',
  'slow', 'fast', 'tender', 'excited', 'tired', 'whisper',
] as const

export interface VoiceSpec {
  voice: TtsVoice
  /** Use a stock speaker at its calibrated pace, without pitch effects. */
  nativeVoice?: boolean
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
  wear?: Wearable[]
  voice: VoiceSpec
}

export type Cue =
  | { do: 'title'; text: string; sub?: string; hold: number }
  /** `auto`, `wide` or a cast id. See camera.ts. */
  | { do: 'cam'; shot: string; hold?: number }
  | { do: 'say'; who: string; text: string; emote?: Emote; seconds?: number }
  /** A silent reaction shot: hold a face without a line. */
  | { do: 'face'; who: string; emote: Emote; hold?: number }
  | { do: 'act'; who: string; anim: Anim; hold?: number }
  /** The scene's party trick: the register rings, the crowd laughs. */
  | { do: 'fx'; hold?: number }
  /** Movies only. Change scene; `cast` is everyone who appears before the next one. */
  | { do: 'set'; name: SetName; cast: string[]; garland?: 'dark' | 'spark' | 'lit'; color?: string }
  /** Movies only. A quiet beat. */
  | { do: 'hold'; hold: number }

export interface Show {
  emoji?: string
  food?: Snack[]
  /** Optional native assembly in the studio's millimetre format. */
  prop?: string
  format: typeof SHOW_FORMAT | typeof MOVIE_FORMAT
  title: string
  episode?: string
  rating?: 'G' | 'PG'
  seed: number
  channel: number
  set: SetName
  /** Movies only. Ordered distinct scene list preserved across validateMovie -> validate-movie.mjs. */
  sets?: SetName[]
  /** Movies only. Who is on stage before the first `set` cue. */
  opening?: string[]
  cast: Record<string, CastMember>
  cues: Cue[]
}

// Per-cue delivery. Added on top of the cast member's own voice.
export const EMOTE_NAMES = ['neutral', 'smug', 'panicked', 'sleepy', 'shout', 'whisper', 'giddy', 'gloomy', 'furious', 'excited'] as const
export type Emote = (typeof EMOTE_NAMES)[number]
const isEmote = (x: unknown): x is Emote => (EMOTE_NAMES as readonly unknown[]).includes(x)

export const EMOTES: Record<Emote, { style: Record<string, number>; speed: number; pitch: number; range: number }> = {
  neutral: { style: {}, speed: 1, pitch: 0, range: 1 },
  smug: { style: { happy: 0.5, tired: 0.4 }, speed: 0.92, pitch: 1, range: 1.2 },
  panicked: { style: { excited: 0.8 }, speed: 1.25, pitch: 3, range: 1.5 },
  sleepy: { style: { tired: 0.4 }, speed: 0.8, pitch: -2, range: 0.6 },
  shout: { style: { loud: 1.2, angry: 0.4 }, speed: 1.05, pitch: 1, range: 1.3 },
  whisper: { style: { whisper: 1.1 }, speed: 0.9, pitch: -1, range: 0.7 },
  giddy: { style: { excited: 1, happy: 0.7 }, speed: 1.15, pitch: 2.5, range: 1.7 },
  gloomy: { style: { sad: 0.9 }, speed: 0.85, pitch: -2, range: 0.7 },
  furious: { style: { angry: 1.3, loud: 0.8 }, speed: 1.1, pitch: -1, range: 1.2 },
  excited: { style: { excited: 1.2, loud: 0.35 }, speed: 1.12, pitch: 3, range: 1.8 },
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

// Relative pace of slower stock Kitten speakers, calibrated on the same line.
// Legacy IDs share the same embeddings as their newer aliases.
const catPace: Partial<Record<TtsVoice, number>> = {
  bm_lewis: 1.23,
  af_heart: 1.13, EN_F1: 1.13,
  af_bella: 1.06, EN_F2: 1.06,
}

// These stock speakers run slow on dialogue. Adjust the model's duration
// input, leaving Web Audio at the original sample rate.
const nativePace: Partial<Record<TtsVoice, number>> = {
  af_bella: 1.16, EN_F2: 1.16,
  af_nicole: 1.12,
}

function defaultSpeakerFor(member: CastMember): ScriptVoice {
  const { voice } = member.voice
  if ((SCRIPT_VOICES as readonly string[]).includes(voice)) return voice as ScriptVoice
  // Deterministically distribute legacy EN_F1/EN_F2/EN_M1 across all 8 native KittenTTS voices
  const key = `${member.name}:${member.look}`
  let h = 2166136261
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619)
  const fem: readonly ScriptVoice[] = ['af_heart', 'af_bella', 'af_nicole', 'bf_emma']
  const masc: readonly ScriptVoice[] = ['am_adam', 'am_fenrir', 'am_michael', 'bm_lewis']
  const pool = voice === 'EN_M1' ? masc : fem
  return pool[(h >>> 0) % pool.length]
}

export function voiceFor(member: CastMember, _emote: string | undefined, _wobbleSeed: number): SpeechOptions {
  if (member.voice.nativeVoice) {
    const { voice, speed = 1 } = member.voice
    const pace = (nativePace[voice] ?? 1) * speed
    return { voice, speed: clamp(pace, 0.82, 1.24), style: {}, nativeVoice: true }
  }
  if (member.look === 'cat') {
    const { voice, speed = 1 } = member.voice
    const pace = catPace[voice] ?? 1
    return { voice, speed: clamp(pace * clamp(speed, 0.98, 1.04), 1, 1.24), style: {}, nativeVoice: true }
  }
  // Pure native KittenTTS speaker embedding at 1x sample rate (no synthetic vector soup or pitch shifting).
  const voice = defaultSpeakerFor(member)
  return { voice, speed: 1, style: {}, nativeVoice: true }
}

// Random weird voice, for made-up anchors.
export function randomVoice(seed: number): VoiceSpec {
  const rnd = mulberry32(seed)
  const pick = <T,>(items: readonly T[]) => items[Math.floor(rnd() * items.length)]
  const style: Record<string, number> = {}
  for (let i = 0; i < 2 + Math.floor(rnd() * 2); i++) {
    style[pick(STYLES.filter((s) => s !== 'neutral' && s !== 'slow' && s !== 'fast'))] = +(0.3 + rnd() * 1.5).toFixed(2)
  }
  return {
    voice: pick(SCRIPT_VOICES),
    style,
    speed: +(0.95 + rnd() * 0.11).toFixed(2),
    pitch: +((rnd() - 0.5) * 8).toFixed(1),
    range: +(0.4 + rnd() * 1.4).toFixed(2),
  }
}

export function profileFor(member: CastMember): VoiceProfileId {
  // The legacy syllable chatter only matters while muted or if the voice model fails.
  if (member.look === 'bug' || member.look === 'frog' || member.look === 'bunny' || member.look === 'mouse' || member.look === 'duck' || member.look === 'pig' || member.look === 'chicken' || member.look === 'hamster' || member.look === 'squirrel' || member.look === 'parrot' || member.look === 'axolotl' || member.look === 'bat' || member.look === 'pigeon' || member.look === 'ghost' || member.look === 'redpanda') return 'uhf'
  if (member.look === 'dog' || member.look === 'toad' || member.look === 'cat' || member.look === 'raccoon' || member.look === 'otter' || member.look === 'seal' || member.look === 'goat' || member.look === 'wolf' || member.look === 'turtle' || member.look === 'lion' || member.look === 'gator' || member.look === 'donkey' || member.look === 'opossum' || member.look === 'skunk' || member.look === 'badger' || member.look === 'crab' || member.look === 'beaver' || member.look === 'crow' || member.look === 'shark' || member.look === 'octopus' || member.look === 'dino') return 'pitchman'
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
export const validateShow = (raw: unknown): Show => validate(raw, false)
export const validateMovie = (raw: unknown): Show => validate(raw, true)

function validate(raw: unknown, movie: boolean): Show {
  const format = movie ? MOVIE_FORMAT : SHOW_FORMAT
  const idRule = movie ? /^[a-z0-9_-]{1,24}$/i : /^[a-z0-9_-]{1,16}$/i
  const bad = (msg: string): never => {
    throw new Error('Invalid show: ' + msg)
  }
  if (!raw || typeof raw !== 'object') bad('not an object')
  const r = raw as Record<string, unknown>
  if (r.format !== format) bad(`format must be "${format}"`)
  const castIn = r.cast as Record<string, Record<string, any>> | undefined
  if (!castIn || typeof castIn !== 'object' || !Object.keys(castIn).length) bad('cast is empty')
  // Null-prototype maps, so ids like "constructor" or "__proto__" can never match inherited keys.
  const cast: Record<string, CastMember> = Object.create(null)
  for (const [id, c] of Object.entries(castIn!)) {
    if (!idRule.test(id)) bad(`cast id "${id}" must be 1-${movie ? 24 : 16} letters, digits, - or _`)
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
      color: /^#[0-9a-f]{6}$/i.test(c.color) ? c.color : isCritter(c.look) ? SPECIES[c.look].color : '#c98b4a',
      accent: /^#[0-9a-f]{6}$/i.test(c.accent) ? c.accent : undefined,
      scale: clamp(Number(c.scale) || 1, 0.3, 2.5),
      hair: /^#[0-9a-f]{6}$/i.test(c.hair) ? c.hair : undefined,
      glasses: !!c.glasses,
      wear: Array.isArray(c.wear) ? WEARABLES.filter((w) => c.wear.includes(w)) : undefined,
      voice: {
        voice: VOICES.includes(v.voice) ? v.voice : 'am_michael',
        ...(v.nativeVoice === true && { nativeVoice: true }),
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
    else if (c.do === 'cam') cues.push({ do: 'cam', shot: c.shot === 'wide' || c.shot === 'auto' || (typeof c.shot === 'string' && c.shot in cast) ? c.shot : 'wide', hold: c.hold ? hold(c.hold, 1) : undefined })
    else if (c.do === 'say') {
      if (typeof c.who !== 'string' || !(c.who in cast)) bad(`${at}.who "${c.who}" is not in the cast`)
      const text = cleanText(c.text)
      if (text) cues.push({ do: 'say', who: c.who, text, ...(movie && Number.isFinite(c.seconds) && c.seconds > 0 && c.seconds < 60 ? {seconds: c.seconds} : {}), emote: isEmote(c.emote) ? c.emote : undefined })
    } else if (c.do === 'act') {
      if (typeof c.who !== 'string' || !(c.who in cast)) bad(`${at}.who "${c.who}" is not in the cast`)
      cues.push({ do: 'act', who: c.who, anim: ANIMS.includes(c.anim) ? c.anim : 'hop', hold: hold(c.hold, 0.8) })
    } else if (c.do === 'face') {
      if (typeof c.who !== 'string' || !(c.who in cast)) bad(`${at}.who "${c.who}" is not in the cast`)
      cues.push({ do: 'face', who: c.who, emote: isEmote(c.emote) ? c.emote : 'neutral', hold: hold(c.hold, 1.2) })
    } else if (c.do === 'fx') cues.push({ do: 'fx', hold: hold(c.hold, 1) })
    else if (movie && c.do === 'hold') cues.push({ do: 'hold', hold: hold(c.hold, 1) })
    else if (movie && c.do === 'set') {
      if (!SETS.includes(c.name)) bad(`${at}.name "${c.name}" is not a scene`)
      cues.push({
        do: 'set',
        name: c.name,
        cast: [],
        ...(['dark', 'spark', 'lit'].includes(c.garland) ? { garland: c.garland } : {}),
        ...(typeof c.color === 'string' && /^#[0-9a-f]{6}$/i.test(c.color) ? { color: c.color } : {}),
      })
    }
    else bad(`${at}.do "${c?.do}" is not a cue`)
  }
  if (!cues.some((c) => c.do === 'say')) bad('no say cues')
  const opening = movie ? castScenes(cues, Object.keys(cast)) : undefined
  const movieSets = movie
    ? [...new Set([
        ...(Array.isArray(r.sets) ? r.sets.filter((s): s is SetName => SETS.includes(s as SetName)) : []),
        ...cues.filter((c): c is Extract<Cue, { do: 'set' }> => c.do === 'set').map((c) => c.name),
      ])]
    : undefined
  return {
    format,
    ...(Array.isArray(r.food) && { food: r.food.filter(isSnack).slice(0, 2) }),
    ...(typeof r.prop === 'string' && r.prop.length <= 32768 && { prop: r.prop }),
    title: cleanText(r.title).toUpperCase().slice(0, 32) || 'UNTITLED',
    episode: cleanText(r.episode).slice(0, 48) || undefined,
    ...(movie && (r.rating === 'G' || r.rating === 'PG') && { rating: r.rating }),
    seed: Number(r.seed) >>> 0,
    channel: movie ? 35 : stations[cleanText(r.title).toUpperCase()] ?? SHOW_CHANNELS.find((n) => n === r.channel) ?? 45,
    set: opening ? opening.set : SETS.includes(r.set as SetName) ? (r.set as SetName) : 'desk',
    ...(movieSets?.length ? { sets: movieSets } : {}),
    opening: opening?.cast,
    cast,
    cues: movie ? cues : cues.slice(0, 120),
  }
}

// A movie never says who enters or leaves. Whoever talks, acts, pulls a face or gets a close-up
// in a scene is on stage for all of it, in cast order. Returns what is on stage before the first
// `set` cue, which is usually just an empty theater behind the title card.
function castScenes(cues: Cue[], ids: string[]) {
  const first = cues.find((c) => c.do === 'set')
  const opening = { set: first?.name ?? 'theater' as SetName, cast: [] as string[] }
  let seen = new Set<string>()
  let scene: { cast: string[] } = opening
  const close = () => (scene.cast = ids.filter((id) => seen.has(id)))
  for (const cue of cues) {
    if (cue.do === 'set') (close(), scene = cue, seen = new Set())
    else if ('who' in cue) seen.add(cue.who)
    else if (cue.do === 'cam') seen.add(cue.shot)
  }
  close()
  return opening
}

/** About how many seconds a script runs. Speech is the bulk of it. */
export const cueSeconds = (c: Cue) => c.do === 'say' ? c.seconds ?? (c.text.length / 14 + 0.5) : 'hold' in c ? c.hold ?? 0 : 0
export const runtimeOf = (cues: readonly Cue[]) => cues.reduce((t, c) => t + cueSeconds(c), 0)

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
// "a refund for the moon" works too: it lands at the cash register.
const dog = (name: string, color: string, accent: string, scale: number, voice: VoiceSpec): CastMember =>
  ({ name, look: 'dog', color, accent, scale, voice })
const bug = (name: string, color: string, accent: string, scale: number, voice: VoiceSpec): CastMember =>
  ({ name, look: 'bug', color, accent, scale, voice })

export const PRESETS: Record<string, CastMember> = {
  ...Object.fromEntries(wildLooks.map((look) => {
    const { name, color } = wildlife[look]
    return [name.toLowerCase(), { name: name.toUpperCase(), look, color, voice: { voice: 'EN_F1' } }]
  })),
  biscuit: dog('BISCUIT', '#d9a24a', '#f6e3b4', 1.15, { voice: 'EN_M1', style: { happy: 0.8, loud: 0.5 }, pitch: -1, speed: 1.02, range: 1.5 }),
  mortimer: dog('MORTIMER', '#8a8f98', '#d7d9de', 1, { voice: 'EN_M1', style: { tired: 0.45, sad: 0.3 }, pitch: -5, speed: 0.98, range: 0.6 }),
  pip: bug('PIP', '#d6322f', '#f4f0e6', 0.8, { voice: 'EN_F2', style: { excited: 0.9, happy: 0.3 }, pitch: 6, speed: 1.04, range: 1.7 }),
  beatrice: bug('LADY BEATRICE', '#2f6f4e', '#bfe6a8', 1, { voice: 'EN_F1', style: { tender: 0.7, angry: 0.3 }, pitch: -1.5, speed: 0.97, range: 1.1 }),
  gus: { name: 'GUS', look: 'guy', color: '#3b7a57', hair: '#2b1b12', voice: { voice: 'EN_M1', style: { loud: 0.6 }, pitch: 0, speed: 1, range: 0.9 } },
  dolly: { name: 'DOLLY', look: 'guy', color: '#8a4aa8', hair: '#d9a441', glasses: true, voice: { voice: 'EN_F1', style: { happy: 0.5 }, pitch: 1, speed: 1.02, range: 1.3 } },
  pickles: { name: 'PICKLES', look: 'cat', color: '#f28c38', voice: { voice: 'EN_F1', style: { tired: 0.35, happy: 0.4 }, pitch: -3, speed: 0.98, range: 0.9 } },
  hank: { name: 'HANK', look: 'bear', color: '#9a5b32', scale: 1.12, voice: { voice: 'EN_M1', style: { loud: 0.4, tender: 0.5 }, pitch: -6, speed: 0.98, range: 1 } },
  domino: { name: 'DOMINO', look: 'panda', color: '#f7f3ea', scale: 1.05, voice: { voice: 'EN_F2', style: { tender: 0.6, sad: 0.4 }, pitch: -2, speed: 0.99, range: 1.2 } },
  kevin: { name: 'KEVIN', look: 'koala', color: '#93a1b5', scale: 0.9, voice: { voice: 'EN_M1', style: { excited: 0.8 }, pitch: 4, speed: 1.03, range: 1.5 } },
  gulp: { name: 'GULP', look: 'frog', color: '#4fbf4a', voice: { voice: 'EN_M1', style: { excited: 0.6, loud: 0.4 }, pitch: 2, speed: 1.02, range: 1.6 } },
  marge: { name: 'MARGE', look: 'toad', color: '#a98a4b', wear: ['bow'], voice: { voice: 'EN_F1', style: { tired: 0.45, angry: 0.3 }, pitch: -5, speed: 0.98, range: 0.7 } },
  dot: { name: 'DOT', look: 'bunny', color: '#f3e3ea', scale: 0.85, voice: { voice: 'EN_F2', style: { excited: 0.9 }, pitch: 5, speed: 1.04, range: 1.6 } },
  russet: { name: 'RUSSET', look: 'fox', color: '#e2572b', wear: ['scarf'], voice: { voice: 'EN_M1', style: { soft: 0.5, happy: 0.4 }, pitch: 0, speed: 1.01, range: 1.4 } },
  wallace: { name: 'WALLACE', look: 'penguin', color: '#2f4270', wear: ['bowtie'], voice: { voice: 'EN_M1', style: { excited: 0.5, sad: 0.3 }, pitch: 2, speed: 1.02, range: 1.3 } },
  waddle: { name: 'WADDLE', look: 'duck', color: '#f5d24a', voice: { voice: 'EN_F2', style: { happy: 0.7, loud: 0.3 }, pitch: 3, speed: 1.03, range: 1.5 } },
  hoot: { name: 'HOOT', look: 'owl', color: '#8a5a32', voice: { voice: 'EN_M1', style: { tired: 0.4, tender: 0.4 }, pitch: -4, speed: 0.98, range: 0.8 } },
  truffle: { name: 'TRUFFLE', look: 'pig', color: '#f4a0b5', voice: { voice: 'EN_F1', style: { happy: 0.6, excited: 0.3 }, pitch: 1, speed: 1.01, range: 1.3 } },
  squeak: { name: 'SQUEAK', look: 'mouse', color: '#c5b7c8', scale: 0.78, voice: { voice: 'EN_F2', style: { excited: 0.8, soft: 0.3 }, pitch: 6, speed: 1.04, range: 1.7 } },
  bandit: { name: 'BANDIT', look: 'raccoon', color: '#8b8f99', wear: ['shades'], voice: { voice: 'EN_M1', style: { tired: 0.35, soft: 0.3 }, pitch: -2, speed: 0.99, range: 1.1 } },
  prickle: { name: 'PRICKLE', look: 'hedgehog', color: '#c4a07a', scale: 0.88, voice: { voice: 'EN_M1', style: { soft: 0.5, sad: 0.3 }, pitch: 1, speed: 0.98, range: 0.9 } },
  slip: { name: 'SLIP', look: 'seal', color: '#7f93a8', voice: { voice: 'EN_F1', style: { happy: 0.5, tender: 0.4 }, pitch: -1, speed: 1, range: 1.2 } },
  otis: { name: 'OTIS', look: 'otter', color: '#8a5a3a', wear: ['scarf'], voice: { voice: 'EN_M1', style: { excited: 0.5, happy: 0.4 }, pitch: 0, speed: 1.02, range: 1.4 } },
  nib: { name: 'NIB', look: 'goat', color: '#d9c4a0', voice: { voice: 'EN_M1', style: { happy: 0.5, loud: 0.3 }, pitch: -2, speed: 1.01, range: 1.3 } },
  fluff: { name: 'FLUFF', look: 'sheep', color: '#f4efe6', wear: ['bow'], voice: { voice: 'EN_F2', style: { tender: 0.6, happy: 0.3 }, pitch: 3, speed: 1.02, range: 1.5 } },
  daisy: { name: 'DAISY', look: 'cow', color: '#f7f3ea', scale: 1.08, voice: { voice: 'EN_F1', style: { happy: 0.5, tender: 0.4 }, pitch: -1, speed: 0.99, range: 1.1 } },
  nutmeg: { name: 'NUTMEG', look: 'squirrel', color: '#c4783a', scale: 0.84, voice: { voice: 'EN_F2', style: { excited: 0.8, happy: 0.3 }, pitch: 5, speed: 1.04, range: 1.6 } },
  cluck: { name: 'CLUCK', look: 'chicken', color: '#f6f1e8', wear: ['bow'], voice: { voice: 'EN_F1', style: { loud: 0.4, excited: 0.4 }, pitch: 2, speed: 1.03, range: 1.4 } },
  howl: { name: 'HOWL', look: 'wolf', color: '#7a8494', wear: ['scarf'], voice: { voice: 'EN_M1', style: { tired: 0.35, soft: 0.3 }, pitch: -4, speed: 0.98, range: 0.8 } },
  puff: { name: 'PUFF', look: 'hamster', color: '#e8b56a', scale: 0.8, voice: { voice: 'EN_F2', style: { excited: 0.7, happy: 0.4 }, pitch: 6, speed: 1.04, range: 1.7 } },
  fern: { name: 'FERN', look: 'deer', color: '#c48a52', voice: { voice: 'EN_F1', style: { tender: 0.6, sad: 0.3 }, pitch: 0, speed: 0.99, range: 1.2 } },
  rio: { name: 'RIO', look: 'parrot', color: '#3cb86a', wear: ['partyhat'], voice: { voice: 'EN_M1', style: { loud: 0.5, excited: 0.4 }, pitch: 3, speed: 1.03, range: 1.5 } },
  rumple: { name: 'RUMPLE', look: 'lion', color: '#f2b54a', scale: 1.08, wear: ['crown'], voice: { voice: 'EN_M1', style: { loud: 0.5, happy: 0.4 }, pitch: -3, speed: 0.99, range: 1.5 } },
  snaps: { name: 'SNAPS', look: 'gator', color: '#5f9a48', voice: { voice: 'EN_M1', style: { tired: 0.4, tender: 0.3 }, pitch: -6, speed: 0.98, range: 0.7 } },
  clover: { name: 'CLOVER', look: 'donkey', color: '#8f8a9c', voice: { voice: 'EN_F2', style: { excited: 0.7, loud: 0.3 }, pitch: 1, speed: 1.04, range: 1.6 } },
  peanut: { name: 'PEANUT', look: 'elephant', color: '#8fa6c8', scale: 1.12, voice: { voice: 'EN_F1', style: { tender: 0.6, soft: 0.3 }, pitch: -4, speed: 0.99, range: 1 } },
  shelly: { name: 'SHELLY', look: 'turtle', color: '#5aaa4a', voice: { voice: 'EN_M1', style: { tired: 0.4, tender: 0.3 }, pitch: -3, speed: 0.98, range: 0.7 } },
  mochi: { name: 'MOCHI', look: 'capybara', color: '#9e7248', scale: 1.06, voice: { voice: 'EN_M1', style: { tired: 0.5, tender: 0.5 }, pitch: -3, speed: 0.96, range: 0.65 } },
  yuzu: { name: 'YUZU', look: 'redpanda', color: '#d95826', scale: 0.94, wear: ['scarf'], voice: { voice: 'EN_F2', style: { excited: 0.7, happy: 0.5 }, pitch: 3, speed: 1.03, range: 1.5 } },
  scram: { name: 'SCRAM', look: 'opossum', color: '#b8b2bd', scale: 0.9, voice: { voice: 'EN_M1', style: { excited: 0.6, tired: 0.4 }, pitch: 2, speed: 1.04, range: 1.4 } },
  pepper: { name: 'PEPPER', look: 'skunk', color: '#2d2d3a', wear: ['bowtie'], voice: { voice: 'EN_F1', style: { happy: 0.5, angry: 0.25 }, pitch: -1, speed: 1.01, range: 1.25 } },
  grumble: { name: 'GRUMBLE', look: 'badger', color: '#4f5460', scale: 1.02, voice: { voice: 'EN_M1', style: { angry: 0.4, tired: 0.45 }, pitch: -5, speed: 0.97, range: 0.75 } },
  wink: { name: 'WINK', look: 'sloth', color: '#9b8368', voice: { voice: 'EN_F1', style: { tired: 0.75, soft: 0.4 }, pitch: -2, speed: 0.95, range: 0.6 } },
  gilly: { name: 'GILLY', look: 'axolotl', color: '#ff9ec2', scale: 0.92, wear: ['bow'], voice: { voice: 'EN_F2', style: { excited: 0.85, happy: 0.6 }, pitch: 5, speed: 1.03, range: 1.65 } },
  echo: { name: 'ECHO', look: 'bat', color: '#4e3c72', scale: 0.88, voice: { voice: 'EN_F2', style: { soft: 0.6, excited: 0.4 }, pitch: 4, speed: 1.02, range: 1.45 } },
  clamps: { name: 'CLAMPS', look: 'crab', color: '#e84838', voice: { voice: 'EN_M1', style: { loud: 0.6, angry: 0.35 }, pitch: 1, speed: 1.02, range: 1.35 } },
  chip: { name: 'CHIP', look: 'beaver', color: '#7a4b2a', wear: ['chefhat'], voice: { voice: 'EN_M1', style: { happy: 0.6, excited: 0.35 }, pitch: -1, speed: 1.01, range: 1.25 } },
  bubbles: { name: 'BUBBLES', look: 'hippo', color: '#8f7fa8', scale: 1.12, voice: { voice: 'EN_F1', style: { tender: 0.6, happy: 0.4 }, pitch: -4, speed: 0.97, range: 1.05 } },
  stretch: { name: 'STRETCH', look: 'giraffe', color: '#f2c14e', scale: 1.1, voice: { voice: 'EN_M1', style: { happy: 0.5, soft: 0.4 }, pitch: -1, speed: 0.99, range: 1.2 } },
  fancy: { name: 'FANCY', look: 'flamingo', color: '#ff6d9f', wear: ['shades'], voice: { voice: 'EN_F1', style: { happy: 0.7, loud: 0.3 }, pitch: 2, speed: 1.02, range: 1.55 } },
  crumb: { name: 'CRUMB', look: 'pigeon', color: '#8896ab', scale: 0.9, voice: { voice: 'EN_M1', style: { tired: 0.4, excited: 0.4 }, pitch: 3, speed: 1.03, range: 1.3 } },
  hex: { name: 'HEX', look: 'crow', color: '#282838', wear: ['tophat'], voice: { voice: 'EN_M1', style: { soft: 0.45, tired: 0.35 }, pitch: -4, speed: 0.98, range: 0.9 } },
  maple: { name: 'MAPLE', look: 'moose', color: '#6b4228', scale: 1.14, voice: { voice: 'EN_M1', style: { tender: 0.5, loud: 0.35 }, pitch: -5.5, speed: 0.97, range: 0.95 } },
  chomp: { name: 'CHOMP', look: 'shark', color: '#4e84a8', scale: 1.06, voice: { voice: 'EN_M1', style: { loud: 0.5, happy: 0.4 }, pitch: -2, speed: 1.02, range: 1.3 } },
  ember: { name: 'EMBER', look: 'dragon', color: '#34a862', scale: 1.05, wear: ['crown'], voice: { voice: 'EN_F1', style: { loud: 0.45, excited: 0.5 }, pitch: -1.5, speed: 1.01, range: 1.4 } },
  boo: { name: 'BOO', look: 'ghost', color: '#eef2ff', scale: 0.96, voice: { voice: 'EN_F2', style: { soft: 0.7, happy: 0.35 }, pitch: 3.5, speed: 0.99, range: 1.5 } },
  inky: { name: 'INKY', look: 'octopus', color: '#884cc8', wear: ['partyhat'], voice: { voice: 'EN_F2', style: { excited: 0.65, soft: 0.3 }, pitch: 2, speed: 1.02, range: 1.45 } },
  stomp: { name: 'STOMP', look: 'dino', color: '#48b878', scale: 1.1, voice: { voice: 'EN_M1', style: { loud: 0.55, excited: 0.45 }, pitch: -3.5, speed: 1.01, range: 1.35 } },
  mallow: { name: 'MALLOW', look: 'alpaca', color: '#f6f0e4', wear: ['scarf'], voice: { voice: 'EN_F1', style: { tender: 0.65, happy: 0.35 }, pitch: 1, speed: 0.99, range: 1.25 } },
  // Winter / Christmas regulars
  blitz: { name: 'BLITZ', look: 'reindeer', color: '#8a5a3a', voice: { voice: 'EN_M1', style: { excited: 0.6, loud: 0.3 }, pitch: 1, speed: 1.03, range: 1.4 } },
  slush: { name: 'SLUSH', look: 'snowman', color: '#f4f8ff', wear: ['tophat', 'scarf'], voice: { voice: 'EN_M1', style: { tender: 0.6, tired: 0.3 }, pitch: -3, speed: 0.97, range: 0.85 } },
  ginger: { name: 'GINGER', look: 'gingerbread', color: '#c2773a', scale: 0.86, voice: { voice: 'EN_F2', style: { excited: 0.7, angry: 0.2 }, pitch: 4, speed: 1.04, range: 1.6 } },
  yodel: { name: 'YODEL', look: 'yeti', color: '#eef4fa', scale: 1.18, voice: { voice: 'EN_M1', style: { soft: 0.6, tender: 0.4 }, pitch: -6, speed: 0.96, range: 0.9 } },
  twinkle: { name: 'TWINKLE', look: 'elf', color: '#ffd2b0', scale: 0.82, voice: { voice: 'EN_F1', style: { happy: 0.7, excited: 0.4 }, pitch: 3, speed: 1.03, range: 1.5 } },
  nick: { name: 'NICK', look: 'guy', color: '#c8283a', hair: '#f4f0ea', glasses: true, wear: ['santahat'], voice: { voice: 'EN_M1', style: { tender: 0.5, tired: 0.35 }, pitch: -4, speed: 0.98, range: 1 } },
  // Boring Bob regulars
  bobby: { name: 'Bobby', look: 'guy', color: '#b9ab8f', hair: '#6b5137', voice: { voice: 'EN_M1', style: {}, pitch: -1, speed: 1, range: 0.5 } },
  clod: { name: 'Clod', look: 'panda', color: '#f7f3ea', wear: ['bowtie'], voice: { voice: 'EN_F2', style: { tender: 0.8, soft: 0.4 }, pitch: -1, speed: 0.97, range: 1.3 } },
  ant: { name: 'Ant', look: 'bug', color: '#2b2b33', accent: '#e9a23b', scale: 0.8, voice: { voice: 'EN_F1', style: { happy: 0.5 }, pitch: 5, speed: 1.04, range: 1.4 } },
  tun: { name: 'Tun', look: 'bear', color: '#8b9a6b', accent: '#dce3c8', scale: 0.76, wear: ['tophat'], voice: { voice: 'bm_lewis', style: { happy: 0.6 }, pitch: 1, speed: 1.02, range: 1.2 } },
}

// ---- scene buckets ---------------------------------------------------------------------
// Collapses any text at all into one of the scenes we can actually build. Most keyword hits
// wins. No hits: the text is hashed, so nonsense still lands somewhere, and always the same place.
const bucket = (words: string, ...regulars: string[]) => ({ words: new RegExp(`\\b(${words})\\b`, 'g'), regulars })
const BUCKETS: Record<SetName, { words: RegExp; regulars: string[] }> = {
  tidepool: bucket('tide ?pools?|rock ?pools?', 'finley', 'pearl'),
  apiary: bucket('apiary|beehives?', 'bumble', 'flutter'),
  yard: { words: /\b(yards?|backyards?|garden|grass|lawn|fences?|hose|doghouse|bbq|suburb\w*|neighbou?rs?|home|house)\b/g, regulars: ['biscuit', 'mortimer', 'pip', 'beatrice'] },
  desk: { words: /\b(news|anchors?|desk|weather|reports?|reporters?|breaking|election|politic\w*|meeting|interview|economy|press)\b/g, regulars: ['gus', 'dolly'] },
  pond: { words: /\b(ponds?|lakes?|rivers?|fish\w*|swim\w*|water)\b/g, regulars: ['gulp', 'marge', 'dot'] },
  camp: { words: /\b(camp\w*|woods|tents?|campfires?|marshmallows?|wilderness|ghost stor\w+|stars)\b/g, regulars: ['hank', 'domino', 'kevin'] },
  alley: { words: /\b(alleys?|city|night|walk\w*|crimes?|detectives?|noir|heists?|chase|downtown|gangsters?|secrets?|mystery|sidewalks?)\b/g, regulars: ['pickles', 'russet'] },
  counter: { words: /\b(counter|cash|registers?|stores?|shops?|shopping|buy\w*|bought|sell\w*|sold|refunds?|receipts?|customers?|clerk|diner|restaurants?|cafe|coffee|bank|pay\w*|money|price\w*|coupons?|pharmacy|hotel|tickets?)\b/g, regulars: ['marge', 'hank', 'dot'] },
  club: { words: /\b(comedy|comedians?|club|stage|mic|microphone|jokes?|stand-?up|open mic|audience|hecklers?|concert|band|sing\w*|karaoke|poetry|talent|speech)\b/g, regulars: ['wallace', 'pickles', 'marge'] },
  swamp: bucket('swamps?|mud|muddy|bog|marsh', 'snaps', 'clover', 'marge'),
  forest: bucket('forests?|mushrooms?|trees?', 'russet', 'hoot', 'fern'),
  trail: bucket('hik\\w+|trails?|quest', 'hank', 'otis'),
  meadow: bucket('meadows?|flowers?|picnics?', 'fluff', 'dot'),
  farm: bucket('farms?|barns?|tractors?|hay|harvest', 'daisy', 'cluck', 'truffle'),
  beach: bucket('beach\\w*|ocean|sand\\w*|islands?|surf\\w*', 'slip', 'waddle'),
  jungle: bucket('jungles?|vines?|safari|temples?', 'rio', 'peanut'),
  desert: bucket('deserts?|cactus|cacti|cowboys?|dunes?', 'nib', 'howl'),
  cave: bucket('caves?|crystals?|treasure', 'hank', 'squeak'),
  volcano: bucket('volcano\\w*|lava|eruption', 'snaps', 'rumple'),
  seabed: bucket('underwater|submarines?|coral|mermaids?', 'slip', 'shelly'),
  ice: bucket('ice|icy|arctic|antarctic\\w*|icebergs?', 'wallace', 'slip'),
  rookery: bucket('rookery|pebbles?|nests?|eggs?', 'wallace', 'waddle'),
  ridge: bucket('mountains?|snow\\w*|blizzards?|climb\\w*', 'wallace', 'hank'),
  village: bucket('villages?|villagers?|well', 'clover', 'nib'),
  road: bucket('roads?|journey|travel\\w*', 'clover', 'snaps'),
  bridge: bucket('bridges?|trolls?|chasm', 'nib', 'snaps'),
  keep: bucket('castles?|moat|knights?|drawbridge', 'rumple', 'clover'),
  graveyard: bucket('graveyards?|ghosts?|haunted|spooky|halloween', 'bandit', 'hoot'),
  street: bucket('streets?|parades?|mail\\w*', 'biscuit', 'mortimer'),
  square: bucket('town|mayors?|fountain|festivals?', 'rumple', 'truffle'),
  playground: bucket('playgrounds?|recess|slides?|swings?', 'dot', 'puff'),
  rooftop: bucket('rooftops?|superhero\\w*|capes?|skyline', 'pickles', 'bandit'),
  sky: bucket('clouds?|heaven|flying|balloons?', 'rio', 'hoot'),
  moon: bucket('moon|aliens?|craters?|astronauts?', 'kevin', 'squeak'),
  cottage: bucket('cottages?|fireplace|grandma|fairy ?tales?', 'truffle', 'dot'),
  throne: bucket('throne|kings?|queens?|royal\\w*|crowns?', 'rumple', 'wallace'),
  dungeon: bucket('dungeons?|jail|prison\\w*', 'snaps', 'bandit'),
  tower: bucket('towers?|princess\\w*|rescue\\w*', 'fluff', 'clover'),
  kitchen: bucket('kitchens?|cook\\w*|bak\\w+|chefs?|recipes?|soup', 'truffle', 'hank'),
  livingroom: bucket('couch|sofa|television|living room|family', 'domino', 'puff'),
  bedroom: bucket('bedrooms?|beds?|bedtime|sleep\\w*|pajamas', 'dot', 'kevin'),
  school: bucket('schools?|teachers?|homework|class\\w*', 'hoot', 'dot'),
  library: bucket('librar\\w+|books?', 'hoot', 'squeak'),
  office: bucket('offices?|boss|paperwork|spreadsheets?|promotion', 'mortimer', 'wallace'),
  hospital: bucket('hospitals?|doctors?|nurses?|bandages?', 'fern', 'peanut'),
  courtroom: bucket('courtrooms?|court|judges?|lawyers?|trial|jury', 'hoot', 'bandit'),
  museum: bucket('museums?|paintings?|dinosaurs?|fossils?', 'prickle', 'domino'),
  lab: bucket('labs?|laborator\\w+|scien\\w+|experiments?|potions?', 'kevin', 'squeak'),
  hideout: bucket('hideout|spy|spies|villains?|gadgets?', 'bandit', 'russet'),
  theater: bucket('theat\\w+|plays?|opera|curtains?|rehearsal', 'rio', 'wallace'),
  stadium: bucket('stadiums?|olympic\\w*|race|racing|sports?|championship', 'nutmeg', 'howl'),
  carnival: bucket('carnivals?|circus|ferris|cotton candy', 'puff', 'peanut'),
  station: bucket('stations?|platform|delay\\w*', 'mortimer', 'fluff'),
  train: bucket('trains?|railway|conductor', 'otis', 'fern'),
  ship: bucket('ships?|boats?|sea|pirates?|captains?|sail\\w*', 'otis', 'rio'),
  spaceship: bucket('spaceships?|space|rockets?|galaxy|planets?', 'kevin', 'nutmeg'),
  car: bucket('cars?|driving|drive|road ?trip|steering|windshield|highway|sedan', 'biscuit', 'mortimer'),
  beigecar: bucket('bugatti|beige car|boring bob|bobby|commute|dashboard', 'bobby', 'ant', 'clod'),
  beigemansion: bucket('beige mansion|bagel brunch|plain bagel|cream cheese|beige|mansion', 'bobby', 'clod', 'ant', 'tun'),
  market: bucket('markets?|bazaars?|stalls?|produce|flea market|grocer\\w*', 'truffle', 'waddle', 'marge'),
  harbor: bucket('harbors?|harbours?|docks?|piers?|lighthouses?|buoys?', 'otis', 'slip', 'waddle'),
  orchard: bucket('orchards?|apples?|cider|picking|groves?', 'daisy', 'nutmeg', 'truffle'),
  pumpkinpatch: bucket('pumpkin ?patch|pumpkins?|autumn|scarecrows?|jack-o-lantern', 'bandit', 'hoot', 'cluck'),
  hotspring: bucket('hot ?springs?|onsen|saunas?|steam|baths?', 'domino', 'otis', 'shelly'),
  ruins: bucket('ruins?|ancient|monuments?|relics?|pillars?|stone arch', 'shelly', 'hoot', 'prickle'),
  canyon: bucket('canyons?|gorges?|cliffs?|red rock|mesas?', 'nib', 'howl', 'rio'),
  boardwalk: bucket('boardwalks?|promenades?|midway|prize booth', 'puff', 'waddle', 'biscuit'),
  aurora: bucket('auroras?|northern lights|igloos?|tundra|polar', 'wallace', 'slip', 'howl'),
  treehouse: bucket('treehouses?|canopy|fort|lookout', 'nutmeg', 'kevin', 'pip'),
  diner: bucket('diners?|milkshakes?|pies?|pancakes?|jukebox|waitress', 'truffle', 'marge', 'biscuit'),
  bakery: bucket('baker(?:y|ies)|croissants?|cupcakes?|bread|pastries|muffins?', 'truffle', 'fluff', 'puff'),
  arcade: bucket('arcades?|pinball|high ?score|quarters?|claw machine', 'kevin', 'bandit', 'puff'),
  bowling: bucket('bowl(?:ing|s)?|strikes?|gutters?|pins|lanes?', 'hank', 'biscuit', 'mortimer'),
  laundromat: bucket('laundromats?|laundry|washers?|dryers?|socks?|detergent', 'domino', 'squeak', 'fluff'),
  elevator: bucket('elevators?|lifts?|floors?|penthouse|lobby', 'mortimer', 'wallace', 'pickles'),
  submarine: bucket('submarines?|subs?|periscopes?|sonar|torpedo|hatch', 'slip', 'shelly', 'otis'),
  airplane: bucket('airplanes?|planes?|flights?|cabins?|turbulence|pilots?', 'rio', 'hoot', 'wallace'),
  attic: bucket('attics?|rafters?|cobwebs?|heirlooms?|dusty|storage', 'squeak', 'bandit', 'hoot'),
  saloon: bucket('saloons?|western|sheriffs?|outlaws?|piano|cowpoke', 'nib', 'howl', 'clover'),
  planetarium: bucket('planetariums?|constellations?|telescopes?|astronomy|meteors?', 'kevin', 'hoot', 'squeak'),
  dojo: bucket('dojos?|karate|martial|sensei|tatami|shoji', 'domino', 'russet', 'shelly'),
  aquarium: bucket('aquariums?|tanks?|sharks?|jellyfish|kelp|reef', 'gulp', 'slip', 'shelly'),
  candyworks: bucket('candyworks|candy factory|sweets?|lollipops?', 'truffle', 'biscuit'),
  greenhouse: bucket('greenhouses?|seedlings?|flowerpots?', 'hank', 'dot'),
  nightcafe: bucket('nightcafe|night cafe|coffee shops?|bubble tea|espresso', 'marge', 'truffle'),
  radio: bucket('radio stations?|on air|broadcast booth|disk jockey', 'hank', 'dot'),
  pizzeria: bucket('pizzerias?|pizzas?|pepperoni|slices?|calzones?', 'truffle', 'biscuit', 'bandit'),
  northpole: bucket('north pole|sleighs?|santa|christmas eve|candy canes?', 'nick', 'blitz', 'twinkle'),
  snowtown: bucket('carol\\w*|caroling|snowy streets?|wreaths?|holiday lights', 'slush', 'ginger', 'russet'),
  rink: bucket('rinks?|skat\\w+|frozen pond|hockey|cocoa', 'yodel', 'wallace', 'slush'),
  workshop: bucket('workshops?|elves|toys?|presents?|naughty|nice list', 'twinkle', 'nick', 'ginger'),
  fireside: bucket('christmas|xmas|stockings?|ornaments?|christmas tree|gifts?|mantel', 'nick', 'slush', 'domino'),
}

function bestBucket(text: string): SetName | undefined {
  let best: SetName | undefined
  let most = 0
  for (const name of SETS) {
    const hits = text.toLowerCase().match(BUCKETS[name].words)?.length ?? 0
    if (hits > most) (best = name, most = hits)
  }
  return best
}

export function sceneFor(text: string): SetName {
  let h = 2166136261
  for (const ch of text.toLowerCase()) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619)
  return bestBucket(text) ?? SETS[(h >>> 0) % SETS.length]
}

// Which regular answers when a brief names an animal.
const irregularAnimals: Partial<Record<Look, string>> = {
  polarbear: 'polar ?bears?', tropicalfish: 'tropical ?fish', fish: '(?<!tropical )fish',
  ox: 'ox|oxen', goose: 'goose|geese', butterfly: 'butterfly|butterflies', fly: 'fly|flies',
  bactrian: 'bactrian', phoenix: 'phoenix|phoenixes', buffalo: 'buffalo|buffaloes',
}
const ANIMAL_WORDS: [RegExp, string][] = [
  ...wildLooks.map((look): [RegExp, string] => {
    return [new RegExp('\\b(' + (irregularAnimals[look] ?? look + 's?') + ')\\b'), wildlife[look].name.toLowerCase()]
  }),
  [/\b(cats?|kitt\w+|kittens?)\b/, 'pickles'],
  [/\b(?<!panda )(?<!koala )(?<!polar )bears?\b/, 'hank'],
  [/\b(?<!red )pandas?\b/, 'domino'],
  [/\b(red ?pandas?)\b/, 'yuzu'],
  [/\bkoalas?\b/, 'kevin'],
  [/\bfrogs?\b/, 'gulp'],
  [/\btoads?\b/, 'marge'],
  [/\b(bunn(y|ies)|rabbits?|hares?)\b/, 'dot'],
  [/\bfox(es)?\b/, 'russet'],
  [/\bpenguins?\b/, 'wallace'],
  [/\b(ducks?|ducklings?)\b/, 'waddle'],
  [/\bowls?\b/, 'hoot'],
  [/\b(pigs?|piglets?|hogs?)\b/, 'truffle'],
  [/\b(mice|mouse)\b/, 'squeak'],
  [/\braccoons?\b/, 'bandit'],
  [/\bhedgehogs?\b/, 'prickle'],
  [/\bseals?\b/, 'slip'],
  [/\botters?\b/, 'otis'],
  [/\bgoats?\b/, 'nib'],
  [/\b(sheep|lambs?)\b/, 'fluff'],
  [/\b(cows?|calves|calf)\b/, 'daisy'],
  [/\bsquirrels?\b/, 'nutmeg'],
  [/\b(chickens?|hens?)\b/, 'cluck'],
  [/\b(wolves|wolf)\b/, 'howl'],
  [/\bhamsters?\b/, 'puff'],
  [/\b(deer|fawns?)\b/, 'fern'],
  [/\bparrots?\b/, 'rio'],
  [/\b(turtles?|tortoises?)\b/, 'shelly'],
  [/\b(?<!sea )lions?\b/, 'rumple'],
  [/\b(gators?|alligators?|crocodiles?|crocs?)\b/, 'snaps'],
  [/\b(donkeys?|mules?)\b/, 'clover'],
  [/\belephants?\b/, 'peanut'],
  [/\bcapybaras?\b/, 'mochi'],
  [/\b(opossums?|possums?)\b/, 'scram'],
  [/\bskunks?\b/, 'pepper'],
  [/\bbadgers?\b/, 'grumble'],
  [/\bsloths?\b/, 'wink'],
  [/\baxolotls?\b/, 'gilly'],
  [/\bbats?\b/, 'echo'],
  [/\bcrabs?\b/, 'clamps'],
  [/\bbeavers?\b/, 'chip'],
  [/\bhippos?(potamus(es)?)?\b/, 'bubbles'],
  [/\bgiraffes?\b/, 'stretch'],
  [/\bflamingos?\b/, 'fancy'],
  [/\b(pigeons?|doves?)\b/, 'crumb'],
  [/\b(crows?|ravens?)\b/, 'hex'],
  [/\bmoose\b/, 'maple'],
  [/\bsharks?\b/, 'chomp'],
  [/\bdragons?\b/, 'ember'],
  [/\b(ghosts?|phantoms?)\b/, 'boo'],
  [/\b(octopus(es)?|octopi)\b/, 'inky'],
  [/\b(dinos?|dinosaurs?|t-?rex)\b/, 'stomp'],
  [/\b(alpacas?|llamas?)\b/, 'mallow'],
  [/\breindeers?\b/, 'blitz'],
  [/\bsnow ?m[ae]n\b/, 'slush'],
  [/\bgingerbread\b/, 'ginger'],
  [/\b(yetis?|sasquatch|abominable)\b/, 'yodel'],
  [/\b(elf|elves)\b/, 'twinkle'],
  [/\b(santa|saint nick|father christmas)\b/, 'nick'],
]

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
  const story = emojiStory(brief, seed)
  if (story && brief.trimStart().startsWith('🎬')) return { ...validateMovie(emojiMovie(story)), emoji: '🎬' + story.emoji }
  if (story) return { ...validateShow(story), emoji: story.emoji }
  const b = brief.toLowerCase()
  const dogs = /\b(dogs?|pups?|puppy|puppies|hounds?)\b/.test(b)
  const bugs = /\b(bugs?|moths?|beetles?|insects?)\b/.test(b)
  const guys = /\b(news|anchors?|guys?|men|man|women|woman|people|humans?|desk)\b/.test(b)
  const ids = ANIMAL_WORDS.filter(([words]) => words.test(b)).map(([, id]) => id)
  if (bugs) ids.unshift('pip', ...(ids.length ? [] : ['beatrice']))
  if (dogs) ids.unshift('biscuit', ...(ids.length > 2 ? [] : ['mortimer']))
  if (guys) ids.push('gus', 'dolly')
  // Named scenes win. Otherwise dogs and bugs live in the yard, people at the desk, and
  // everything else goes wherever the bucket sorter puts it, staffed by that scene's regulars.
  const set = bestBucket(brief) ?? (dogs || bugs ? 'yard' : guys ? 'desk' : sceneFor(brief))
  if (!ids.length) ids.push(...BUCKETS[set].regulars)
  const cast: Record<string, CastMember> = {}
  for (const id of ids.slice(0, 4)) cast[id] = PRESETS[id]
  const premise = cleanText(brief.split(/:|\babout\b/i).slice(-1)[0] || brief) || 'the missing snack'
  const title = set === 'desk' && guys ? 'MOTH-MOUTH NEWS' : dogs && bugs ? 'DOGS AND BUGS' : dogs ? 'DOGS ONLY' : bugs ? 'BUGS ONLY' : 'CRITTER THEATER'
  return improvFrom(premise, seed, { title, set, cast, sub: 'WRITTEN FROM A TINY BRIEF' })
}

// A fresh episode with an existing show's cast and scene, about a random thing.
export function improvise(show: Show, seed: number): Show {
  const rnd = mulberry32(seed)
  const pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)]
  return improvFrom(`the ${pick(BANK.adj)} ${pick(BANK.noun)}`, seed, { title: show.title, set: show.set, cast: show.cast, channel: show.channel, sub: 'MADE UP JUST NOW' })
}

function improvFrom(premise: string, seed: number, o: { title: string; set: SetName; cast: Record<string, CastMember>; sub: string; channel?: number }): Show {
  const rnd = mulberry32(seed)
  const pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)]
  const { cast, set } = o
  const castIds = Object.keys(cast)
  const words = premise.replace(/[^a-zA-Z' ]/g, ' ').split(/\s+/).filter(Boolean)
  // "{t}" always follows "the", so drop leading articles: "a complaint" -> "complaint".
  const tail = words.slice(-2)
  while (tail.length && /^(a|an|the|my|our|their|his|her|its|of|to|is|has|have|are|at|in|on|with|for|and)$/i.test(tail[0])) tail.shift()
  const thing = tail.join(' ').toLowerCase().slice(0, 24) || 'snack'
  const fill = (tpl: string, who: string) => {
    const others = castIds.filter((i) => i !== who)
    return tpl
      .replace(/\{t\}/g, thing)
      .replace(/\{o\}/g, cast[pick(others.length ? others : castIds)].name.split(' ').pop()!)
      .replace(/\{v\}/g, pick(BANK.verb))
      .replace(/\{n\}/g, pick(BANK.noun))
  }
  const emotes = EMOTE_NAMES
  const cues: Cue[] = [
    { do: 'title', text: premise.toUpperCase().slice(0, 36), sub: o.sub, hold: 3 },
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
    if (kind === 'absurd' || kind === 'closer') cues.push({ do: 'cam', shot: 'wide' }, { do: 'fx', hold: 1.4 })
  }
  return validateShow({ format: SHOW_FORMAT, title: o.title, episode: premise.slice(0, 40), seed, channel: o.channel, set, cast, cues })
}

// A seek invalidates the audio request, but must reproduce the same performance.
export function delivery(show: Show, cue: Extract<Cue, {do: 'say'}>) {
  const key = show.seed + ':' + cue.who + ':' + cue.text
  let h = 2166136261
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619)
  return voiceFor(show.cast[cue.who], cue.emote, h >>> 0)
}

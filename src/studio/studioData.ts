import { CRITTERS, WEARABLES, type Wearable } from '../engine/critters'
import {
  ANIMS,
  EMOTE_NAMES,
  MOVIE_FORMAT,
  PRESETS,
  SETS,
  SHOW_FORMAT,
  runtimeOf,
  type Anim,
  type CastMember,
  type Cue,
  type Emote,
  type SetName,
  type Show,
  validateMovie,
  validateShow,
} from '../engine/showScript'
import { ANIM_EMOJI, EMOTE_EMOJI, LOOK_EMOJI } from '../engine/screenplay'

export type Beat =
  | { id: string; kind: 'say'; who: string; emote: Emote; text: string }
  | { id: string; kind: 'act'; who: string; anim: Anim }
  | { id: string; kind: 'cam'; shot: string }
  | { id: string; kind: 'face'; who: string; emote: Emote }
  | { id: string; kind: 'fx' }
  | { id: string; kind: 'hold' }
  | { id: string; kind: 'set'; set: SetName }

export interface StudioCastEntry {
  id: string
  member: CastMember
}

export interface StudioDraft {
  title: string
  tagline: string
  startSet: SetName
  seed: number
  cast: StudioCastEntry[]
  beats: Beat[]
}

export const KID_EMOTES: Record<Emote, { label: string; emoji: string }> = {
  neutral: { label: 'Normal', emoji: EMOTE_EMOJI.neutral },
  giddy: { label: 'Happy', emoji: EMOTE_EMOJI.giddy },
  excited: { label: 'Excited', emoji: EMOTE_EMOJI.excited },
  smug: { label: 'Sneaky', emoji: EMOTE_EMOJI.smug },
  panicked: { label: 'Shocked', emoji: EMOTE_EMOJI.panicked },
  sleepy: { label: 'Sleepy', emoji: EMOTE_EMOJI.sleepy },
  shout: { label: 'Loud', emoji: EMOTE_EMOJI.shout },
  whisper: { label: 'Whisper', emoji: EMOTE_EMOJI.whisper },
  gloomy: { label: 'Sad', emoji: EMOTE_EMOJI.gloomy },
  furious: { label: 'Grumpy', emoji: EMOTE_EMOJI.furious },
}

export const KID_ANIMS: Record<Anim, { label: string; emoji: string }> = {
  wave: { label: 'Wave', emoji: ANIM_EMOJI.wave },
  hop: { label: 'Hop', emoji: ANIM_EMOJI.hop },
  nod: { label: 'Nod', emoji: ANIM_EMOJI.nod },
  shrug: { label: 'Shrug', emoji: ANIM_EMOJI.shrug },
  dance: { label: 'Dance', emoji: ANIM_EMOJI.dance },
  spin: { label: 'Spin', emoji: ANIM_EMOJI.spin },
  wiggle: { label: 'Wiggle', emoji: ANIM_EMOJI.wiggle },
  bonk: { label: 'Boing', emoji: ANIM_EMOJI.bonk },
  clap: { label: 'Clap', emoji: ANIM_EMOJI.clap },
}

export const KID_WEARABLES: Record<Wearable, { label: string; emoji: string }> = {
  partyhat: { label: 'Party', emoji: '🥳' },
  crown: { label: 'Crown', emoji: '👑' },
  tophat: { label: 'Top Hat', emoji: '🎩' },
  chefhat: { label: 'Chef', emoji: '👨‍🍳' },
  bow: { label: 'Bow', emoji: '🎀' },
  bowtie: { label: 'Bowtie', emoji: '🤵' },
  scarf: { label: 'Scarf', emoji: '🧣' },
  shades: { label: 'Shades', emoji: '🕶️' },
  santahat: { label: 'Santa Hat', emoji: '🎅' },
}

export type CritterHabitat = 'all' | 'woodland' | 'water' | 'farm' | 'wild' | 'magic'

export const CRITTER_HABITATS: { id: CritterHabitat; label: string; emoji: string }[] = [
  { id: 'all', label: 'All', emoji: '🌟' },
  { id: 'woodland', label: 'Woods', emoji: '🌲' },
  { id: 'water', label: 'Water', emoji: '🌊' },
  { id: 'farm', label: 'Pets', emoji: '🏡' },
  { id: 'wild', label: 'Wild', emoji: '🦁' },
  { id: 'magic', label: 'Magic', emoji: '✨' },
]

const HABITAT_OF_LOOK: Record<string, Exclude<CritterHabitat, 'all'>> = {
  bear: 'woodland', panda: 'woodland', koala: 'woodland', fox: 'woodland', owl: 'woodland',
  raccoon: 'woodland', hedgehog: 'woodland', squirrel: 'woodland', deer: 'woodland', wolf: 'woodland',
  redpanda: 'woodland', opossum: 'woodland', skunk: 'woodland', badger: 'woodland', moose: 'woodland',
  beaver: 'woodland',
  frog: 'water', toad: 'water', penguin: 'water', duck: 'water', seal: 'water', otter: 'water',
  turtle: 'water', gator: 'water', axolotl: 'water', crab: 'water', hippo: 'water', flamingo: 'water',
  shark: 'water', octopus: 'water',
  cat: 'farm', dog: 'farm', bug: 'farm', bunny: 'farm', pig: 'farm', mouse: 'farm', goat: 'farm',
  sheep: 'farm', cow: 'farm', chicken: 'farm', hamster: 'farm', donkey: 'farm', pigeon: 'farm',
  alpaca: 'farm', guy: 'farm',
  parrot: 'wild', lion: 'wild', elephant: 'wild', capybara: 'wild', sloth: 'wild', giraffe: 'wild',
  bat: 'magic', crow: 'magic', dragon: 'magic', ghost: 'magic', dino: 'magic',
  reindeer: 'woodland', yeti: 'wild', snowman: 'magic', gingerbread: 'magic', elf: 'magic',
}

export function habitatOf(look: string): Exclude<CritterHabitat, 'all'> {
  return HABITAT_OF_LOOK[look] ?? 'woodland'
}

export type SceneWorld = 'outdoors' | 'cozy' | 'town' | 'adventure'

export const SCENE_WORLDS: { id: SceneWorld; label: string; emoji: string }[] = [
  { id: 'outdoors', label: 'Outdoors', emoji: '🏕️' },
  { id: 'cozy', label: 'Cozy', emoji: '🍕' },
  { id: 'town', label: 'Town', emoji: '🎪' },
  { id: 'adventure', label: 'Magic', emoji: '🚀' },
]

export const SCENE_INFO: Record<SetName, { label: string; emoji: string; world: SceneWorld }> = {
  tidepool: { label: 'Tide Pool', emoji: '🐚', world: 'outdoors' },
  apiary: { label: 'Apiary', emoji: '🌼', world: 'outdoors' },
  camp: { label: 'Campfire', emoji: '🏕️', world: 'outdoors' },
  pond: { label: 'Lily Pond', emoji: '🪷', world: 'outdoors' },
  forest: { label: 'Forest', emoji: '🌲', world: 'outdoors' },
  meadow: { label: 'Flower Meadow', emoji: '🌼', world: 'outdoors' },
  beach: { label: 'Sunny Beach', emoji: '🏖️', world: 'outdoors' },
  treehouse: { label: 'Treehouse', emoji: '🌳', world: 'outdoors' },
  farm: { label: 'Farm Barn', emoji: '🚜', world: 'outdoors' },
  orchard: { label: 'Apple Orchard', emoji: '🍎', world: 'outdoors' },
  pumpkinpatch: { label: 'Pumpkin Patch', emoji: '🎃', world: 'outdoors' },
  ice: { label: 'Icebergs', emoji: '🧊', world: 'outdoors' },
  rookery: { label: 'Penguin Nest', emoji: '🐧', world: 'outdoors' },
  aurora: { label: 'Northern Lights', emoji: '🌌', world: 'outdoors' },
  northpole: { label: 'North Pole', emoji: '🛷', world: 'outdoors' },
  rink: { label: 'Skating Rink', emoji: '⛸️', world: 'outdoors' },
  swamp: { label: 'Muddy Swamp', emoji: '🐸', world: 'outdoors' },
  jungle: { label: 'Jungle', emoji: '🌴', world: 'outdoors' },
  desert: { label: 'Cactus Desert', emoji: '🌵', world: 'outdoors' },
  trail: { label: 'Hiking Trail', emoji: '🥾', world: 'outdoors' },
  ridge: { label: 'Snowy Mountain', emoji: '🏔️', world: 'outdoors' },
  canyon: { label: 'Red Canyon', emoji: '🏜️', world: 'outdoors' },
  hotspring: { label: 'Hot Spring', emoji: '♨️', world: 'outdoors' },
  yard: { label: 'Backyard', emoji: '🏡', world: 'cozy' },
  livingroom: { label: 'Living Room', emoji: '🛋️', world: 'cozy' },
  bedroom: { label: 'Bedroom', emoji: '🛏️', world: 'cozy' },
  kitchen: { label: 'Kitchen', emoji: '🍳', world: 'cozy' },
  cottage: { label: 'Cozy Cottage', emoji: '🍄', world: 'cozy' },
  attic: { label: 'Dusty Attic', emoji: '🕸️', world: 'cozy' },
  beigemansion: { label: 'Beige Mansion', emoji: '🏦', world: 'cozy' },
  diner: { label: 'Milkshake Diner', emoji: '🥤', world: 'cozy' },
  bakery: { label: 'Cupcake Bakery', emoji: '🧁', world: 'cozy' },
  candyworks: { label: 'Candy Factory', emoji: '🏭', world: 'cozy' },
  greenhouse: { label: 'Greenhouse', emoji: '🪴', world: 'outdoors' },
  nightcafe: { label: 'Night Cafe', emoji: '🌆', world: 'cozy' },
  radio: { label: 'Radio Station', emoji: '🎙️', world: 'cozy' },
  pizzeria: { label: 'Pizza Shop', emoji: '🍕', world: 'cozy' },
  fireside: { label: 'Christmas Tree', emoji: '🎄', world: 'cozy' },
  workshop: { label: 'Toy Workshop', emoji: '🎁', world: 'cozy' },
  counter: { label: 'Snack Counter', emoji: '🛎️', world: 'cozy' },
  playground: { label: 'Playground', emoji: '🛝', world: 'town' },
  school: { label: 'Classroom', emoji: '🎒', world: 'town' },
  library: { label: 'Library', emoji: '📚', world: 'town' },
  arcade: { label: 'Game Arcade', emoji: '🕹️', world: 'town' },
  bowling: { label: 'Bowling Alley', emoji: '🎳', world: 'town' },
  carnival: { label: 'Carnival', emoji: '🎡', world: 'town' },
  boardwalk: { label: 'Boardwalk', emoji: '🎟️', world: 'town' },
  aquarium: { label: 'Aquarium', emoji: '🐠', world: 'town' },
  museum: { label: 'Dino Museum', emoji: '🦕', world: 'town' },
  planetarium: { label: 'Star Dome', emoji: '🔭', world: 'town' },
  theater: { label: 'Theater Stage', emoji: '🎭', world: 'town' },
  club: { label: 'Comedy Stage', emoji: '🎤', world: 'town' },
  stadium: { label: 'Sports Field', emoji: '🏆', world: 'town' },
  market: { label: 'Street Market', emoji: '🧺', world: 'town' },
  harbor: { label: 'Harbor Dock', emoji: '⚓', world: 'town' },
  street: { label: 'Town Street', emoji: '🏘️', world: 'town' },
  snowtown: { label: 'Snowy Street', emoji: '☃️', world: 'town' },
  square: { label: 'Town Square', emoji: '⛲', world: 'town' },
  village: { label: 'Village', emoji: '🏡', world: 'town' },
  station: { label: 'Train Station', emoji: '🚉', world: 'town' },
  train: { label: 'Train Car', emoji: '🚂', world: 'town' },
  car: { label: 'Driving Car', emoji: '🚗', world: 'town' },
  beigecar: { label: 'Beige Bugatti', emoji: '🚙', world: 'town' },
  desk: { label: 'News Desk', emoji: '📺', world: 'town' },
  office: { label: 'Office', emoji: '📎', world: 'town' },
  hospital: { label: 'Clinic', emoji: '🩹', world: 'town' },
  courtroom: { label: 'Courtroom', emoji: '⚖️', world: 'town' },
  laundromat: { label: 'Laundromat', emoji: '🫧', world: 'town' },
  elevator: { label: 'Elevator', emoji: '🛗', world: 'town' },
  alley: { label: 'City Alley', emoji: '🌙', world: 'town' },
  dojo: { label: 'Karate Dojo', emoji: '🥋', world: 'town' },
  saloon: { label: 'Wild West', emoji: '🤠', world: 'town' },
  road: { label: 'Country Road', emoji: '🛤️', world: 'town' },
  bridge: { label: 'Stone Bridge', emoji: '🌉', world: 'town' },
  spaceship: { label: 'Spaceship', emoji: '🚀', world: 'adventure' },
  moon: { label: 'The Moon', emoji: '🌕', world: 'adventure' },
  sky: { label: 'Cloud Kingdom', emoji: '☁️', world: 'adventure' },
  keep: { label: 'Castle Keep', emoji: '🏰', world: 'adventure' },
  throne: { label: 'Throne Room', emoji: '👑', world: 'adventure' },
  tower: { label: 'Wizard Tower', emoji: '🪄', world: 'adventure' },
  dungeon: { label: 'Castle Dungeon', emoji: '🗝️', world: 'adventure' },
  ruins: { label: 'Ancient Ruins', emoji: '🏛️', world: 'adventure' },
  cave: { label: 'Crystal Cave', emoji: '💎', world: 'adventure' },
  volcano: { label: 'Volcano', emoji: '🌋', world: 'adventure' },
  seabed: { label: 'Deep Sea', emoji: '🐚', world: 'adventure' },
  submarine: { label: 'Submarine', emoji: '🫧', world: 'adventure' },
  ship: { label: 'Pirate Ship', emoji: '🏴‍☠️', world: 'adventure' },
  airplane: { label: 'Airplane', emoji: '✈️', world: 'adventure' },
  lab: { label: 'Science Lab', emoji: '🧪', world: 'adventure' },
  hideout: { label: 'Secret Hideout', emoji: '🕵️', world: 'adventure' },
  rooftop: { label: 'Hero Rooftop', emoji: '🦸', world: 'adventure' },
  graveyard: { label: 'Spooky Yard', emoji: '👻', world: 'adventure' },
}

export const KID_COLORS = [
  '#f28c38', '#9a5b32', '#f7f3ea', '#93a1b5', '#4fbf4a', '#f5d24a',
  '#ff9ec2', '#884cc8', '#4e84a8', '#e84838', '#34a862', '#f2c14e',
]

export const SILLY_LINES = [
  'Who ate all the marshmallows before the show started?!',
  'I put my shoes on my ears by mistake today.',
  'Wait... did that sandwich just wink at me?',
  'Nobody panic! I have a very tiny plan.',
  'Is it Tuesday, or is it snack time?',
  'I tried to high-five a cloud and now I am soggy.',
  'My backpack is full of shiny pebbles and one pickle.',
  'Quick! Act like a totally normal potato!',
  'I built a pillow fort and now I am the king of snacks.',
  'Did anyone else hear a duck say beep boop?',
  'I brought my lucky spoon just in case of soup!',
  'Hold everything! My hat is doing a magic trick!',
]

let nextId = 1
export const makeId = () => `b${Date.now().toString(36)}_${nextId++}`

export const REGULAR_ENTRIES: { id: string; member: CastMember }[] = Object.entries(PRESETS)
  .filter(([, m]) => CRITTERS.includes(m.look as (typeof CRITTERS)[number]) || m.look === 'dog' || m.look === 'bug')
  .map(([id, member]) => ({ id, member }))

export function createStarterDraft(kind: 'camp' | 'pizza' | 'space' | 'blank'): StudioDraft {
  if (kind === 'pizza') {
    return {
      title: 'THE GREAT PIZZA CAPER',
      tagline: 'EXTRA CHEESE EDITION',
      startSet: 'pizzeria',
      seed: 108,
      cast: [
        { id: 'truffle', member: { ...PRESETS.truffle, wear: ['chefhat'] } },
        { id: 'biscuit', member: { ...PRESETS.biscuit } },
        { id: 'bandit', member: { ...PRESETS.bandit, wear: ['shades'] } },
      ],
      beats: [
        { id: makeId(), kind: 'cam', shot: 'wide' },
        { id: makeId(), kind: 'say', who: 'truffle', emote: 'panicked', text: 'Stop everything! The giant pepperoni pizza is missing!' },
        { id: makeId(), kind: 'act', who: 'truffle', anim: 'hop' },
        { id: makeId(), kind: 'say', who: 'biscuit', emote: 'smug', text: 'Have you checked behind Bandit? He looks extra round today.' },
        { id: makeId(), kind: 'cam', shot: 'bandit' },
        { id: makeId(), kind: 'say', who: 'bandit', emote: 'whisper', text: 'That is just my emergency pizza pillow. Totally normal.' },
        { id: makeId(), kind: 'act', who: 'bandit', anim: 'wiggle' },
        { id: makeId(), kind: 'cam', shot: 'wide' },
        { id: makeId(), kind: 'fx' },
        { id: makeId(), kind: 'say', who: 'truffle', emote: 'giddy', text: 'Aha! Well, let us bake a new one together!' },
      ],
    }
  }
  if (kind === 'space') {
    return {
      title: 'MOON CHEESE MISSION',
      tagline: 'BLAST OFF!',
      startSet: 'spaceship',
      seed: 303,
      cast: [
        { id: 'kevin', member: { ...PRESETS.kevin, wear: ['tophat'] } },
        { id: 'squeak', member: { ...PRESETS.squeak } },
        { id: 'gilly', member: { ...PRESETS.gilly, wear: ['bow'] } },
      ],
      beats: [
        { id: makeId(), kind: 'cam', shot: 'wide' },
        { id: makeId(), kind: 'say', who: 'kevin', emote: 'smug', text: 'Crew! Set rockets to maximum wiggle! Next stop, the Moon!' },
        { id: makeId(), kind: 'act', who: 'kevin', anim: 'wave' },
        { id: makeId(), kind: 'say', who: 'squeak', emote: 'giddy', text: 'I packed seventeen crackers for the giant moon cheese!' },
        { id: makeId(), kind: 'set', set: 'moon' },
        { id: makeId(), kind: 'cam', shot: 'wide' },
        { id: makeId(), kind: 'say', who: 'gilly', emote: 'panicked', text: 'Wait a minute! This moon tastes like marshmallow fluff!' },
        { id: makeId(), kind: 'act', who: 'gilly', anim: 'dance' },
        { id: makeId(), kind: 'say', who: 'squeak', emote: 'giddy', text: 'Even better! Best space picnic ever!' },
      ],
    }
  }
  if (kind === 'blank') {
    return {
      title: 'MY CRITTER SHOW',
      tagline: 'EPISODE 1',
      startSet: 'meadow',
      seed: Math.floor(Math.random() * 900) + 100,
      cast: [
        { id: 'pickles', member: { ...PRESETS.pickles } },
        { id: 'gulp', member: { ...PRESETS.gulp } },
      ],
      beats: [
        { id: makeId(), kind: 'cam', shot: 'wide' },
        { id: makeId(), kind: 'say', who: 'pickles', emote: 'giddy', text: 'Hi everyone! Welcome to our brand new show!' },
        { id: makeId(), kind: 'say', who: 'gulp', emote: 'smug', text: 'I brought snacks and a frog-sized trampoline!' },
        { id: makeId(), kind: 'act', who: 'gulp', anim: 'hop' },
      ],
    }
  }
  return {
    title: 'CAMPFIRE SNACK MYSTERY',
    tagline: 'S1E1 MARSHMALLOWS',
    startSet: 'camp',
    seed: 62,
    cast: [
      { id: 'hank', member: { ...PRESETS.hank, wear: ['partyhat'] } },
      { id: 'domino', member: { ...PRESETS.domino } },
      { id: 'kevin', member: { ...PRESETS.kevin } },
    ],
    beats: [
      { id: makeId(), kind: 'cam', shot: 'wide' },
      { id: makeId(), kind: 'say', who: 'kevin', emote: 'giddy', text: 'Welcome campers! Today we toast the giant marshmallow!' },
      { id: makeId(), kind: 'act', who: 'kevin', anim: 'hop' },
      { id: makeId(), kind: 'say', who: 'hank', emote: 'sleepy', text: 'I only came for the campfire nap. Wake me up for snacks.' },
      { id: makeId(), kind: 'cam', shot: 'domino' },
      { id: makeId(), kind: 'say', who: 'domino', emote: 'neutral', text: 'Oops. I thought the marshmallow was a fluffy pillow. I ate it.' },
      { id: makeId(), kind: 'act', who: 'domino', anim: 'bonk' },
      { id: makeId(), kind: 'cam', shot: 'wide' },
      { id: makeId(), kind: 'say', who: 'hank', emote: 'giddy', text: 'Good news! I brought backup marshmallows in my party hat!' },
      { id: makeId(), kind: 'act', who: 'hank', anim: 'dance' },
    ],
  }
}

export function buildShowFromDraft(draft: StudioDraft): { show: Show | null; isMovie: boolean; error: string | null; tips: string[] } {
  const tips: string[] = []
  const hasSetChange = draft.beats.some((b) => b.kind === 'set')
  const isMovie = hasSetChange

  if (draft.cast.length === 0) {
    return { show: null, isMovie, error: 'Pick at least 1 critter to star in your show!', tips }
  }
  const hasSay = draft.beats.some((b) => b.kind === 'say' && b.text.trim().length > 0)
  if (!hasSay) {
    return { show: null, isMovie, error: 'Add at least 1 talking line so your critters have something to say!', tips }
  }

  const castObj: Record<string, CastMember> = {}
  for (const c of draft.cast) {
    castObj[c.id] = c.member
  }

  const cues: Cue[] = [
    { do: 'title', text: draft.title.trim() || 'MY CRITTER SHOW', sub: draft.tagline.trim() || undefined, hold: 2.5 },
  ]
  if (isMovie) {
    cues.push({ do: 'set', name: draft.startSet, cast: [] })
  }

  for (const b of draft.beats) {
    if (b.kind === 'say') {
      const clean = b.text.trim()
      if (!clean) continue
      const who = b.who in castObj ? b.who : draft.cast[0].id
      cues.push({ do: 'say', who, text: clean, emote: b.emote })
    } else if (b.kind === 'act') {
      const who = b.who in castObj ? b.who : draft.cast[0].id
      cues.push({ do: 'act', who, anim: b.anim, hold: 0.8 })
    } else if (b.kind === 'cam') {
      const shot = b.shot === 'wide' || b.shot === 'auto' || b.shot in castObj ? b.shot : 'wide'
      cues.push({ do: 'cam', shot })
    } else if (b.kind === 'face') {
      const who = b.who in castObj ? b.who : draft.cast[0].id
      cues.push({ do: 'face', who, emote: b.emote, hold: 1.4 })
    } else if (b.kind === 'fx') {
      cues.push({ do: 'fx', hold: 1.2 })
    } else if (b.kind === 'hold') {
      if (isMovie) cues.push({ do: 'hold', hold: 1.2 })
    } else if (b.kind === 'set') {
      cues.push({ do: 'set', name: b.set, cast: [] })
    }
  }

  // Friendly tips
  const speakers = new Set(cues.filter((c): c is Extract<Cue, { do: 'say' }> => c.do === 'say').map((c) => c.who))
  for (const c of draft.cast) {
    if (!speakers.has(c.id)) {
      tips.push(`${c.member.name} hasn't talked yet! Want to give them a line?`)
    }
  }
  const sayCount = cues.filter((c) => c.do === 'say').length
  if (sayCount < 3) {
    tips.push('Try adding a few more talking lines to make your story longer!')
  }

  const raw = {
    format: isMovie ? MOVIE_FORMAT : SHOW_FORMAT,
    title: draft.title.trim() || 'MY CRITTER SHOW',
    episode: draft.tagline.trim() || undefined,
    seed: draft.seed,
    channel: 45,
    set: draft.startSet,
    cast: castObj,
    cues,
  }

  try {
    const validated = isMovie ? validateMovie(raw) : validateShow(raw)
    return { show: validated, isMovie, error: null, tips }
  } catch (err) {
    return { show: null, isMovie, error: String((err as Error).message ?? err), tips }
  }
}

export function draftFromShow(raw: Record<string, unknown>): StudioDraft {
  const isMovie = raw.format === MOVIE_FORMAT
  let s = raw as unknown as Show
  try {
    s = isMovie ? validateMovie(raw) : validateShow(raw)
  } catch {
    // keep raw fallback if draft is partial
  }
  const rawCast = (raw.cast ?? {}) as Record<string, Partial<CastMember>>
  const castEntries: StudioCastEntry[] = Object.entries(s.cast ?? {})
    .slice(0, 4)
    .map(([id, member]) => ({
      id,
      member: {
        ...member,
        ...(typeof rawCast[id]?.name === 'string' && rawCast[id].name.trim() ? { name: rawCast[id].name.trim() } : {}),
      },
    }))

  const beats: Beat[] = []
  let startSet: SetName = SETS.includes(s.set) ? s.set : 'camp'
  let seenFirstSet = false

  for (const cue of s.cues ?? []) {
    if (cue.do === 'title') continue
    if (cue.do === 'set') {
      if (!seenFirstSet && beats.length === 0) {
        startSet = cue.name
        seenFirstSet = true
      } else {
        beats.push({ id: makeId(), kind: 'set', set: cue.name })
      }
    } else if (cue.do === 'say') {
      beats.push({ id: makeId(), kind: 'say', who: cue.who, emote: cue.emote ?? 'neutral', text: cue.text })
    } else if (cue.do === 'act') {
      beats.push({ id: makeId(), kind: 'act', who: cue.who, anim: cue.anim })
    } else if (cue.do === 'cam') {
      beats.push({ id: makeId(), kind: 'cam', shot: cue.shot })
    } else if (cue.do === 'face') {
      beats.push({ id: makeId(), kind: 'face', who: cue.who, emote: cue.emote })
    } else if (cue.do === 'fx') {
      beats.push({ id: makeId(), kind: 'fx' })
    } else if (cue.do === 'hold') {
      beats.push({ id: makeId(), kind: 'hold' })
    }
  }

  return {
    title: s.title || 'MY CRITTER SHOW',
    tagline: s.episode || '',
    startSet,
    seed: s.seed ?? 62,
    cast: castEntries.length ? castEntries : createStarterDraft('blank').cast,
    beats,
  }
}

export function makeUniqueCastId(baseId: string, existingIds: string[]): string {
  if (!existingIds.includes(baseId)) return baseId
  let n = 2
  while (existingIds.includes(`${baseId}${n}`)) n++
  return `${baseId}${n}`
}

export function slugifyTitle(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48) || 'my-critter-show'
  )
}

export { ANIMS, EMOTE_NAMES, LOOK_EMOJI, PRESETS, SETS, WEARABLES, runtimeOf }

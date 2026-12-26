import { wildlife, wildLooks } from './critters.ts'
import type { Look, SetName, Cue, Emote, Anim } from './showScript.ts'

export const animals: Record<string, Look> = {
  '🦝': 'raccoon',
  '🐸': 'frog',
  '🐱': 'cat',
  '🐶': 'dog',
  '🐻': 'bear',
  '🐰': 'bunny',
  '🐉': 'dragon',
  '👻': 'ghost',
  '🦖': 'dino',
  '🐙': 'octopus',
  '🦊': 'fox',
  '🐧': 'penguin',
  '🐼': 'panda',
  '🐨': 'koala',
  '🦆': 'duck',
  '🦉': 'owl',
  '🐷': 'pig',
  '🐭': 'mouse',
  '🦔': 'hedgehog',
  '🦭': 'seal',
  '🦦': 'otter',
  '🐐': 'goat',
  '🐑': 'sheep',
  '🐮': 'cow',
  '🐿️': 'squirrel',
  '🐔': 'chicken',
  '🐺': 'wolf',
  '🐹': 'hamster',
  '🦌': 'deer',
  '🦜': 'parrot',
  '🐢': 'turtle',
  '🦁': 'lion',
  '🐊': 'gator',
  '🫏': 'donkey',
  '🐘': 'elephant',
  '🦨': 'skunk',
  '🦡': 'badger',
  '🦥': 'sloth',
  '🦇': 'bat',
  '🦀': 'crab',
  '🦫': 'beaver',
  '🦛': 'hippo',
  '🦒': 'giraffe',
  '🦩': 'flamingo',
  '🕊️': 'pigeon',
  '🐦‍⬛': 'crow',
  '🫎': 'moose',
  '🦈': 'shark',
  '🦙': 'alpaca',
  '⛄': 'snowman',
  '🧝': 'elf',
  '🐛': 'bug',
  '🧑': 'guy',
  '🍄': 'toad',
  '🧉': 'capybara',
  '🍁': 'redpanda',
  '🗑️': 'opossum',
  '🫧': 'axolotl',
  '🛷': 'reindeer',
  '🎄': 'gingerbread',
  '🏔️': 'yeti',
  ...Object.fromEntries(wildLooks.map((look) => [wildlife[look].emoji, look])),
}
// These props share the two snack slots and the same seekable drop animation.
export const trinkets = {
  '📷': 'camera', '⏰': 'clock', '🏆': 'trophy', '🧸': 'teddy', '🏮': 'lantern', '🧳': 'suitcase',
} as const
export const labProps = {
  ...trinkets,
  '🍦': 'icecream', '🥛': 'milk', '🍰': 'shortcake', '🍙': 'onigiri', '🧃': 'juice', '🥯': 'bagel',
} as const
export const snacks = {
  '🍕': 'pizza',
  '🍔': 'burger',
  '🍩': 'donut',
  '🍪': 'cookie',
  '🎂': 'cake',
  '🍟': 'fries',
  '🍉': 'watermelon',
  '🍫': 'chocolate',
  '🍭': 'lollipop',
  '🥪': 'sandwich',
  '🥞': 'pancakes',
  '🍣': 'sushi',
  '🍎': 'apple',
  '🥑': 'avocado',
  '🥕': 'carrot',
  '🍓': 'strawberry',
  '🧀': 'cheese',
  '🍳': 'egg',
  '🍿': 'popcorn',
  '🧁': 'cupcake',
  '🍬': 'candy',
  '🥨': 'pretzel',
  '🍍': 'pineapple',
  '🍞': 'bread',
  '☕': 'coffee',
  '🍨': 'sundae',
  '🧋': 'boba',
  '🥤': 'soda',
  '🍮': 'flan',
  '🍡': 'dango',
  '🥧': 'pie',
  '🧇': 'waffle',
  '🍱': 'bento',
  '🥫': 'soup',
  '🧈': 'butter',
  '🍯': 'honey',
  ...labProps,
} as const
export type Snack = (typeof snacks)[keyof typeof snacks]
export const isSnack = (v: unknown): v is Snack => Object.values(snacks).some((name) => name === v)

export const places: Record<string, SetName> = {
  '🐚': 'tidepool', '🌼': 'apiary',
  '🌴': 'jungle', '🌻': 'meadow', '🧊': 'ice', '⛰️': 'ridge', '🪺': 'rookery',
  '🥖': 'bakery', '🌫️': 'swamp', '🎃': 'pumpkinpatch', '🌤️': 'sky',
  '🛠️': 'workshop', '🕸️': 'attic', '🪟': 'aquarium', '🪵': 'fireside',
  '🐾': 'yard', '📺': 'desk', '🌒': 'alley', '🛎️': 'counter', '🎤': 'club',
  '🥾': 'trail', '🛖': 'village', '🛣️': 'road', '🪦': 'graveyard', '🏘️': 'street',
  '⛲': 'square', '🌸': 'orchard', '🏚️': 'ruins', '🎟️': 'boardwalk', '🪜': 'treehouse',
  '🎅': 'northpole', '👑': 'throne', '🗝️': 'dungeon', '🗼': 'tower', '🧑‍🍳': 'kitchen',
  '🛋️': 'livingroom', '🕵️': 'hideout', '🚉': 'station', '🧺': 'laundromat', '🛗': 'elevator',
  '🤿': 'submarine', '🤠': 'saloon', '🥋': 'dojo', '🛵': 'pizzeria',
  '🌕': 'moon',
  '🌳': 'forest',
  '🏖️': 'beach',
  '🏰': 'keep',
  '🌋': 'volcano',
  '🏫': 'school',
  '🎪': 'carnival',
  '🏠': 'cottage',
  '🚂': 'train',
  '🏴‍☠️': 'ship',
  '❄️': 'snowtown',
  '🌊': 'seabed',
  '🏟️': 'stadium',
  '🪐': 'planetarium',
  '🧪': 'lab',
  '🛝': 'playground',
  '🛁': 'hotspring',
  '🛏️': 'bedroom',
  '⛺': 'camp',
  '🪷': 'pond',
  '🛸': 'spaceship',
  '✈️': 'airplane',
  '🎮': 'arcade',
  '📚': 'library',
  '🏭': 'candyworks',
  '🪴': 'greenhouse',
  '🏜️': 'desert',
  '🌵': 'canyon',
  '🌉': 'bridge',
  '⛸️': 'rink',
  '🎳': 'bowling',
  '🎭': 'theater',
  '🌌': 'aurora',
  '🚜': 'farm',
  '🏥': 'hospital',
  '🛒': 'market',
  '🏛️': 'museum',
  '🌃': 'rooftop',
  '⚓': 'harbor',
  '🕳️': 'cave',
  '🍽️': 'diner',
  '🏢': 'office',
  '⚖️': 'courtroom',
  '🌆': 'nightcafe',
  '🎙️': 'radio',
  '🚗': 'car',
  '🚙': 'beigecar',
  '🏦': 'beigemansion',
}
export const plots = {
  '🚀': 'delivery',
  '🎉': 'party',
  '🔎': 'mystery',
  '💃': 'dance',
  '💤': 'sleep',
  '❤️': 'share',
  '📻': 'broadcast',
} as const
const aliases: Record<string, string> = {
  '🐕': '🐶',
  '🐈': '🐱',
  '🐈‍⬛': '🐱',
  '🐇': '🐰',
  '🐄': '🐮',
  '🐖': '🐷',
  '🐁': '🐭',
  '🐲': '🐉',
  '🍏': '🍎', '📸': '📷', '🕰': '⏰',
  '😸': '🐱', '😻': '🐱', '😺': '🐱', '😹': '🐱', '😼': '🐱', '😽': '🐱', '🙀': '🐱', '😿': '🐱', '😾': '🐱',
  '🦮': '🐶', '🐕‍🦺': '🐶', '🐩': '🐶', '🐽': '🐷', '🪲': '🐛',
  '🐵': '🐒', '🙈': '🐒', '🙉': '🐒', '🙊': '🐒', '🐅': '🐯', '🐎': '🐴',
  '🐣': '🐤', '🐥': '🐤', '🐳': '🐋', '☃': '⛄',
  '🪶': '🪺', '🪽': '🌤️', '👨‍🍳': '🧑‍🍳', '👩‍🍳': '🧑‍🍳',
  '🌙': '🌕',
  '🌚': '🌕',
  '🌝': '🌕',
  '🌲': '🌳',
  '🏝': '🏖️',
  '🏡': '🏠',
  '🚆': '🚂',
  '🚢': '🏴‍☠️',
  '🎈': '🎉',
  '🥳': '🎉',
  '🎁': '🎉',
  '😴': '💤',
  '🕺': '💃',
  '🩷': '❤️',
  '🔍': '🔎',
  '🚚': '🚀',
}
export const groups = [animals, snacks, places, plots]
const normalize = (key: string) => key.replace(/[\uFE0F\u{1F3FB}-\u{1F3FF}]/gu, '')
const keys = new Map(groups.flatMap((group) => Object.keys(group).map((key) => [normalize(key), key] as const)))
const splitter = new Intl.Segmenter('en', { granularity: 'grapheme' })
export function emojiKeys(input: string) {
  const result: string[] = []
  for (const { segment } of splitter.segment(input.slice(0, 256))) {
    if (!segment.trim()) continue
    const raw = normalize(segment)
    const key = keys.get(raw) ?? aliases[raw]
    if (key) result.push(key)
    else if (!/\p{Extended_Pictographic}/u.test(segment)) return []
  }
  return result
}

const homes: Partial<Record<Look, SetName>> = {
  frog: 'pond',
  duck: 'pond',
  shark: 'seabed',
  octopus: 'seabed',
  crab: 'beach',
  seal: 'ice',
  penguin: 'ice',
  dragon: 'keep',
  ghost: 'attic',
  dino: 'volcano',
  snowman: 'snowtown',
  cow: 'farm',
  pig: 'farm',
  elf: 'northpole',
}
for (const look of wildLooks) homes[look] = wildlife[look].home

const shops: Partial<Record<Snack, SetName>> = {
  pizza: 'pizzeria',
  apple: 'orchard',
  avocado: 'market',
  carrot: 'greenhouse',
  strawberry: 'greenhouse',
  cheese: 'farm',
  egg: 'kitchen',
  popcorn: 'theater',
  cupcake: 'bakery',
  candy: 'candyworks',
  lollipop: 'candyworks',
  pretzel: 'boardwalk',
  pineapple: 'jungle',
  bread: 'bakery',
  donut: 'bakery',
  cookie: 'bakery',
  cake: 'bakery',
  watermelon: 'beach',
  coffee: 'nightcafe',
  boba: 'nightcafe',
  sundae: 'boardwalk',
  flan: 'bakery',
  dango: 'market',
  pie: 'bakery',
  bento: 'train',
  soup: 'kitchen',
  butter: 'farm',
  honey: 'market',
  camera: 'treehouse', clock: 'farm', lantern: 'apiary', trophy: 'stadium', suitcase: 'station', teddy: 'bedroom',
  milk: 'farm', juice: 'orchard', icecream: 'boardwalk', shortcake: 'bakery', bagel: 'bakery', onigiri: 'market',
}

// The first two actors and snacks share the stage. A later setting or plot
// replaces an earlier one. A rocket alone supplies both travel and destination.
export function emojiStory(input: string, seed: number) {
  const keys = emojiKeys(input)
  if (!keys.length) return
  const looks = keys.map((k) => animals[k]).filter(Boolean)
  const food = keys
    .map((k) => snacks[k as keyof typeof snacks])
    .filter(Boolean)
    .slice(0, 2)
  const choice = keys
    .map((k) => plots[k as keyof typeof plots])
    .filter(Boolean)
    .at(-1)
  const a = looks[0] ?? (food[0] === 'sushi' ? 'penguin' : 'raccoon')
  const b = looks[1] ?? (a === 'frog' ? 'duck' : 'frog')
  const set =
    keys
      .map((k) => places[k])
      .filter(Boolean)
      .at(-1) ??
    (choice === 'broadcast'
      ? 'nightcafe'
      : choice === 'delivery'
        ? 'moon'
        : choice === 'sleep'
          ? 'bedroom'
          : choice === 'dance'
            ? 'theater'
            : food.length
              ? (shops[food[0]] ?? 'diner')
              : (homes[a] ?? homes[b] ?? 'forest'))
  if (!food.length)
    food.push(choice === 'party' ? 'cake' : set === 'moon' ? 'pizza' : set === 'pond' ? 'pancakes' : 'cookie')
  const plot =
    choice ??
    (food.includes('cake') ? 'party' : set === 'moon' ? 'delivery' : food.length > 1 ? 'share' : 'mystery')
  const hasTrinket = food.some((name) => Object.values(trinkets).some((id) => id === name))
  const item = food.map((name) => name === 'icecream' ? 'ice cream' : name).join(' and ')
  const location =
    (
      {
        tidepool: 'tide pool',
        candyworks: 'candy factory',
        keep: 'castle',
        seabed: 'bottom of the sea',
        snowtown: 'snowy town',
        northpole: 'North Pole',
        hotspring: 'hot spring',
        nightcafe: 'night cafe',
        radio: 'radio station',
        beigecar: 'Beige Bugatti',
        beigemansion: 'Beige Mansion',
      } as Partial<Record<SetName, string>>
    )[set] ?? set
  const titles = {
    delivery: 'Special Delivery',
    party: 'Surprise!',
    mystery: hasTrinket ? 'The Missing Prize' : 'The Missing Snack',
    dance: 'The Wiggle Test',
    sleep: hasTrinket ? 'Bedtime Bounce' : 'Bedtime Bites',
    share: hasTrinket ? 'Taking Turns' : 'Half for You',
    broadcast: 'The Traffic Report',
  }
  const title = titles[plot]
  const cues: Cue[] = [{ do: 'title', text: title, sub: 'At the ' + location, hold: 1.6 }]
  const say = (who: string, text: string, emote: Emote = 'neutral') => cues.push({ do: 'say', who, text, emote })
  const act = (who: string, anim: Anim) => cues.push({ do: 'act', who, anim, hold: 1 })
  const land = () => cues.push({ do: 'fx', hold: 1.7 })
  const friend = a === b ? 'Twin' : b
  switch (plot) {
    case 'broadcast':
      say('b', 'You are live. How is traffic at the ' + location + '?')
      say('a', 'Bad. Everybody stay home.', 'panicked')
      say('b', 'Our camera shows an empty street.')
      say('a', 'Leave it on for another second.')
      land()
      say('b', 'Is that my ' + item + '?')
      say('a', 'You said get it here before rush hour.', 'smug')
      break
    case 'delivery':
      say('a', friend + '! One delivery for the ' + location + '!', 'excited')
      say('b', 'Did you remember to put brakes on the rocket?')
      say('a', 'I put on extra ' + item + '.', 'smug')
      land()
      act('b', 'hop')
      say('b', 'It landed! Where is the rocket?', 'panicked')
      say(
        'a',
        set === 'moon' ? 'See that new little hole in the moon?' : 'See that little hole in the roof?',
        'whisper',
      )
      say('b', 'Next time, we walk.')
      break
    case 'party':
      say('b', 'Shhh. We are throwing a surprise party.', 'whisper')
      say('a', 'For who?')
      land()
      say('b', 'For the ' + item + '!', 'shout')
      act('a', 'clap')
      say('a', 'What do we sing?')
      say('b', hasTrinket ? 'Happy birthday to you!' : 'Happy birthday to food!', 'giddy')
      say('a', hasTrinket ? 'I think it jumped.' : 'I think we surprised my tummy.')
      break
    case 'dance':
      say('a', 'Welcome to the ' + location + ' wiggle test!')
      act('a', 'dance')
      say('b', 'Can you make ' + item + ' dance?')
      say('a', 'Watch the big finish.', 'smug')
      land()
      act('b', 'spin')
      say('b', 'I give that bounce ten out of ten!', 'excited')
      say('a', 'Good. My knees need a nap.')
      break
    case 'sleep':
      say('a', 'Something at the ' + location + ' is keeping me awake.', 'sleepy')
      say('b', 'Is it the sound of falling ' + item + '?', 'whisper')
      land()
      act('a', 'hop')
      say('a', 'Yes! How did you know?')
      say('b', 'I ran out of sheep to count.')
      say('a', hasTrinket ? 'One bounce. Two bounces. Three...' : 'One snack. Two snacks. Three...', 'sleepy')
      break
    case 'share':
      say('a', friend + ', I packed ' + item + ' for us!')
      say('b', 'How do we split it?')
      land()
      say('a', hasTrinket ? 'You get the first turn. I get the last.' : 'You get the first bite. I get the last.')
      say('b', 'Who gets the middle?')
      act('a', 'shrug')
      say('a', 'We meet there.', 'giddy')
      act('b', 'clap')
      break
    case 'mystery':
      say('a', 'We searched the whole ' + location + '. Where did the ' + item + ' go?')
      say('b', 'I checked under my feet.')
      act('b', 'hop')
      say('a', 'Did you check over your head?')
      land()
      say('b', 'Found it!', 'shout')
      say('a', 'How did it get up there?')
      say('b', 'I hid it somewhere I could never reach.', 'smug')
      say('a', 'Good thing gravity knew where to look.')
  }
  return {
    emoji: keys.join(''),
    plot,
    hasTrinket,
    item,
    origin: shops[food[0]] ?? 'diner',
    route: keys
      .map((k) => places[k])
      .filter(Boolean)
      .slice(-3),
    location,
    format: 'mangosteen-show/1',
    seed,
    title,
    set,
    channel: 45,
    food,
    cues,
    cast: {
      a: { name: a, look: a, voice: { voice: 'EN_F1' } },
      b: { name: friend, look: b, wear: a === b ? ['bow'] : [], voice: { voice: 'EN_M1' } },
    },
  }
}

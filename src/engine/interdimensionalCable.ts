import { RAMBUTAN_BOOT_DURATION_SEC, renderRambutanBoot } from './rambutanBoot'
// Zero-allocation 320x240 RGB565-aesthetic Interdimensional Cable renderer.
// Steps strictly on each channel's target broadcast clock (24 FPS news/infomercial,
// 12 FPS cartoon-on-twos puppet theater, 15 FPS 32x32 starved-VAE UHF fever dream)
// while the outer R3F studio runs at native 120 FPS.

import { renderDiner } from './ant47Diner'
import { renderAnt47Studio } from './ant47Studio'
import type { RainHarp } from './cradle/harp'
import { renderCradle } from './cradle/art'
import type { ChannelTuning } from './afterHours/tuning'
import { afterHours, broadcast } from './afterHours'
import { cableAudio, type VoiceProfileId } from './cableAudio'
import { ANT47_H, ANT47_W, ant47Runtime } from './ant47Model'
import { STRANGE_TIME_FRUIT_PROMPTS, renderLowResFruitAttentionFrame } from './fruitAttentionSynth'

export interface CableChannelSpec {
  id: number
  code: string
  title: string
  fps: number
  width?: number
  tuning?: ChannelTuning
  label?: string
  isCalibration?: boolean
  isFbo3d?: boolean
  isPuppet3d?: boolean
}

export type ConsoleCartridgeId = 'bonk-blaster' | 'long-blind' | 'ward-3am-rpg'

export const CONSOLE_CARTRIDGES: readonly {
  id: ConsoleCartridgeId
  title: string
}[] = [
  { id: 'bonk-blaster', title: '3:47 BONK BLASTER' },
  { id: 'long-blind', title: 'THE JAM EXPRESS' },
  { id: 'ward-3am-rpg', title: 'NIGHT SHIFT RPG' },
]

export const CABLE_CHANNELS: readonly CableChannelSpec[] = [
  { id: 0, code: 'RF GAME', title: 'RambutanOS', fps: 60 },
  { id: 4, code: 'CH 04', title: 'DIM-447 SLIDE SHOW NEWS', fps: 24 },
  { id: 6, code: 'CH 06', title: 'SKY-SLEAZE CHOPPER CAR CHASE', fps: 30 },
  { id: 9, code: 'CH 09', title: 'THE TOAST OFFICE', fps: 12 },
  {
    id: 10,
    code: 'CH 10',
    title: 'STRIKE-O-RAMA 2003 (3D FBO)',
    fps: 24,
    isFbo3d: true,
  },
  { id: 14, code: 'CH 14', title: 'THE FRUIT BOWL PLAYERS', fps: 12 },
  { id: 24, code: 'CH 24', title: '3:47 MACH PENDULUM WAVE', fps: 24 },
  { id: 32, code: 'CH 32', title: '32x32 LATENT SOUP UHF', fps: 15 },
  { id: 41, code: 'CH 41', title: 'ANT-47 EATS TV', fps: 24 },
  { id: 42, code: 'CH 42', title: 'FOOD YUM TV: 1-PX TELEPHONE', fps: 24 },
  { id: 43, code: 'CH 43', title: 'ANT-47: PROMPT STUDIO', fps: 24 },
  { id: 44, code: 'CH 44', title: "CAT'S CRADLE FM", fps: 30 },
  { id: 45, code: 'CH 45', title: 'PUPPET TV 480p', fps: 24, isPuppet3d: true },
  { id: 46, code: 'CH 46', title: 'VOICE LAB: TOUCH THE GLASS', fps: 24, isPuppet3d: true },
  { id: 47, code: 'CH 47', title: '3:47 AM WINDOW SHOPPING', fps: 24 },
  { id: 66, code: 'CH 66', title: 'TOAST OFFICE NIGHT SHIFT', fps: 15 },
  { id: 77, code: 'CH 77', title: 'PEAR COURT', fps: 24 },
  {
    id: 99,
    code: 'CH 99',
    title: 'VIDEO 1 SOCKET CALIBRATION',
    fps: 60,
    isCalibration: true,
  },
  ...afterHours,
]

interface NewsStory {
  headline: string
  slideTitle: string
  bullets: readonly [string, string, string]
  lines: readonly [string, string, string]
  bRollHue: number
}

const NEWS_STORIES: readonly NewsStory[] = [
  {
    headline: 'BREAKING: GRAVITY RECALLED IN SECTOR 7 DUE TO Z-FIGHTING',
    slideTitle: 'DEPT OF METRIC INTEGRITY',
    bullets: [
      '1. ALL FLOATING WAFERS FINED $40,000',
      '2. FLOOR LEGALLY SEATED AT Y = 0.000M',
      '3. CITIZENS MUST SNAP TO C12 LATTICE',
    ],
    lines: [
      'GOOD EVENING! GRAVITY HAS BEEN RECALLED IN SECTOR SEVEN.',
      'ANY OBJECT HOVERING TWO MILLIMETERS OFF THE FLOOR WILL BE TOWED!',
      'LIVE ON OUR THIRTY TWO PIXEL SATELLITE: A VERY ANGRY CUBE.',
    ],
    bRollHue: 28,
  },
  {
    headline: 'ECONOMY: LOCAL HORSESHOE CRAB ELECTED COUNTY TREASURER',
    slideTitle: 'Q4 CRUSTACEAN FISCAL DECK',
    bullets: [
      '1. BUDGET BALANCED IN INTEGER MM',
      '2. ZERO CLOUD API TOKENS AUTHORIZED',
      '3. FREE MANGOSTEENS AT EVERY BUS STOP',
    ],
    lines: [
      'BREAKING FINANCIAL NEWS FROM DIMENSION FOUR FORTY SEVEN!',
      'A HORSESHOE CRAB JUST CUT OUR VIDEO BUDGET BY ONE HUNDRED THOUSAND DOLLARS!',
      'HE HAS ALREADY MOVED THE RAINY DAY FUND INTO A TIDE POOL.',
    ],
    bRollHue: 172,
  },
  {
    headline: 'WEATHER: HIGH CHANCE OF PUDDLE GOO NEAR 3AM',
    slideTitle: 'ROOFTOP WEATHER DESK',
    bullets: [
      '1. AVOID CHARTREUSE CLIPBOARD DRIFT',
      '2. HEEL-FLIP OFF 4AM STRAIGHT TO 4:47',
      '3. CLEAR AIR NO-FOG ADVISORY IN EFFECT',
    ],
    lines: [
      'LOOKING AT TONIGHTS ATTRACTOR DOPPLER RADAR!',
      'HEAVY CLIPBOARD SLUDGE REPORTED DOWN AT THREE A M.',
      'THE FORECAST IS STUCK TO THE BOTTOM OF MY SHOE.',
    ],
    bRollHue: 292,
  },
  {
    headline: 'SCIENCE: LOCAL PIGEON FILES PATENT FOR BETTER CRUMB',
    slideTitle: 'CRUMB PATENT OFFICE',
    bullets: [
      '1. CRUMB MUST KNOCK TWICE',
      '2. PIGEON CLAIMS PRIOR ART',
      '3. TOAST NOT A PARTY TO SUIT',
    ],
    lines: [
      'A PIGEON HAS FILED A PATENT FOR A CRUMB THAT KNOCKS TWICE.',
      'THE PATENT OFFICE ASKED FOR A DRAWING. THE PIGEON BROUGHT THE CRUMB.',
      'TOAST LAWYERS SAY THE CRUMB WAS ALREADY IN THE PUBLIC DOMAIN.',
    ],
    bRollHue: 44,
  },
  {
    headline: 'TRANSIT: BUS 12 NOW STOPS AT THE CONCEPT OF LUNCH',
    slideTitle: 'MUNICIPAL SNACK ROUTES',
    bullets: [
      '1. FARE IS ONE NAPKIN',
      '2. NO STANDING ON PUDDLES',
      '3. TRANSFER AT MUSTARD',
    ],
    lines: [
      'BUS TWELVE WILL NOW STOP AT THE CONCEPT OF LUNCH.',
      'RIDERS MUST PRESENT ONE NAPKIN AND A SINCERE APPETITE.',
      'THE DRIVER SAYS MUSTARD IS A TRANSFER, NOT A DESTINATION.',
    ],
    bRollHue: 118,
  },
  {
    headline: 'CULTURE: LIBRARY FINES A CLOUD FOR OVERDUE RAIN',
    slideTitle: 'CIRCULATION DESK AFTER DARK',
    bullets: [
      '1. CLOUD OWES THREE PUDDLES',
      '2. RAIN CHECK NOT ACCEPTED',
      '3. UMBRELLAS MAY BE RENEWED',
    ],
    lines: [
      'THE LIBRARY HAS FINED A CLOUD FOR OVERDUE RAIN.',
      'THE CLOUD OFFERED A DRIZZLE. THE LIBRARIAN WANTED THE WHOLE STORM.',
      'UMBRELLAS MAY BE RENEWED. THUNDER MUST BE RETURNED BY FRIDAY.',
    ],
    bRollHue: 210,
  },
  {
    headline: 'SPORTS: SPONGE TEAM WINS BY BECOMING THE FIELD',
    slideTitle: 'SATURDAY SPONGE LEAGUE',
    bullets: [
      '1. BALL ABSORBED ON PURPOSE',
      '2. REFEREE ALSO ABSORBED',
      '3. TROPHY IS A DAMP CUP',
    ],
    lines: [
      'THE HOME SPONGE WON BY BECOMING THE PLAYING FIELD.',
      'THE BALL WAS ABSORBED. THE REFEREE WAS ALSO ABSORBED.',
      'TONIGHTS TROPHY IS A DAMP CUP AND A VERY PROUD SQUEAK.',
    ],
    bRollHue: 52,
  },
  {
    headline: 'CITY HALL: CLOCK TOWER ASKS FOR A SLOWER TUESDAY',
    slideTitle: 'MUNICIPAL TIME COMMITTEE',
    bullets: [
      '1. TUESDAY MAY LAST NINE DAYS',
      '2. NOON POSTPONED FOR SNACK',
      '3. PIGEONS OPPOSE DAYLIGHT',
    ],
    lines: [
      'THE CLOCK TOWER HAS FORMALLY REQUESTED A SLOWER TUESDAY.',
      'CITY HALL POSTPONED NOON SO THE COMMITTEE COULD FINISH LUNCH.',
      'THE PIGEONS OPPOSE DAYLIGHT SAVING AND ALSO MOST MEETINGS.',
    ],
    bRollHue: 330,
  },
  {
    headline: 'FOOD: MANGOSTEEN ELECTED MAYOR OF THE FRUIT BOWL',
    slideTitle: 'BOWL DISTRICT RETURNS',
    bullets: [
      '1. RIND PROMISES SHADE',
      '2. BANANA CONCEDES GRACEFULLY',
      '3. GRAPES DEMAND A RECOUNT',
    ],
    lines: [
      'A MANGOSTEEN HAS BEEN ELECTED MAYOR OF THE FRUIT BOWL.',
      'THE RIND PLATFORM PROMISES SHADE, JUICE, AND SHORTER SPEECHES.',
      'THE GRAPES WANT A RECOUNT. THEY ARE MANY AND VERY SMALL.',
    ],
    bRollHue: 276,
  },
  {
    headline: 'PUBLIC SAFETY: SIDEWALK REQUIRES BOTH SHOES AND AN OPINION',
    slideTitle: 'DEPT OF POLITE CONCRETE',
    bullets: [
      '1. LEFT SHOE MUST WAVE',
      '2. CRACKS ARE SUGGESTIONS',
      '3. HOPS COUNT AS WALKING',
    ],
    lines: [
      'CITY SIDEWALKS NOW REQUIRE BOTH SHOES AND ONE OPINION.',
      'THE LEFT SHOE MUST WAVE AT THE RIGHT SHOE EVERY BLOCK.',
      'HOPS COUNT AS WALKING IF YOU LAND WITH DIGNITY.',
    ],
    bRollHue: 16,
  },
  {
    headline: 'NIGHT DESK: MOON LATE FOR SHIFT, CITES TRAFFIC',
    slideTitle: 'LUNAR ATTENDANCE BOARD',
    bullets: [
      '1. MOON BLAMES A CLOUD JAM',
      '2. STARS COVERED THE DESK',
      '3. TIDE HAD TO WAIT',
    ],
    lines: [
      'THE MOON WAS LATE FOR ITS SHIFT AND CITED TRAFFIC.',
      'THE STARS COVERED THE DESK AND DID A PERFECTLY FINE JOB.',
      'THE TIDE WAITED. THE TIDE ALWAYS WAITS. THAT IS THE JOB.',
    ],
    bRollHue: 240,
  },
]

interface PuppetBeat {
  speaker: 'rambutan' | 'bob'
  camera: 'wide' | 'close_left' | 'close_right'
  line: string
  shout?: boolean
}

const PUPPET_SCRIPT: readonly PuppetBeat[] = [
  {
    speaker: 'bob',
    camera: 'wide',
    line: 'I gave the toaster wheels. It kept missing the bus.',
  },
  {
    speaker: 'rambutan',
    camera: 'close_left',
    line: 'BOB YOU TURNED MY TOASTER INTO A ONE METER SPONGE WITH PADDLE WHEELS!',
    shout: true,
  },
  {
    speaker: 'bob',
    camera: 'close_right',
    line: 'It wants to see the world before it settles down.',
  },
  {
    speaker: 'rambutan',
    camera: 'close_left',
    line: 'IT JUST SENT ME A POSTCARD FROM THE BREAKFAST TABLE!',
    shout: true,
  },
  {
    speaker: 'bob',
    camera: 'wide',
    line: 'Is there a return address?',
  },
  {
    speaker: 'rambutan',
    camera: 'wide',
    line: 'YES. THE OTHER END OF THE BREAKFAST TABLE.',
    shout: true,
  },
  {
    speaker: 'bob',
    camera: 'wide',
    line: 'I taught the toaster a handshake. It kept the hand.',
  },
  {
    speaker: 'rambutan',
    camera: 'close_left',
    line: 'BOB THE TOASTER IS WEARING YOUR HAND LIKE A MITTEN!',
    shout: true,
  },
  {
    speaker: 'bob',
    camera: 'close_right',
    line: 'It looks good in wool. Very professional toast.',
  },
  {
    speaker: 'rambutan',
    camera: 'close_left',
    line: 'IT JUST TOASTED A LETTER TO THE MAYOR!',
    shout: true,
  },
  {
    speaker: 'bob',
    camera: 'wide',
    line: 'Did the mayor write back?',
  },
  {
    speaker: 'rambutan',
    camera: 'wide',
    line: 'YES. THE MAYOR IS ALSO A TOASTER NOW.',
    shout: true,
  },
  {
    speaker: 'bob',
    camera: 'wide',
    line: 'I put the butter on a diet. It joined a gym.',
  },
  {
    speaker: 'rambutan',
    camera: 'close_left',
    line: 'THE BUTTER CAME BACK WITH A TINY TROPHY!',
    shout: true,
  },
  {
    speaker: 'bob',
    camera: 'close_right',
    line: 'It won most improved spread. I am proud.',
  },
  {
    speaker: 'rambutan',
    camera: 'close_left',
    line: 'THE TROPHY IS MADE OF MORE BUTTER, BOB!',
    shout: true,
  },
  {
    speaker: 'bob',
    camera: 'wide',
    line: 'Then the trophy should also join the gym.',
  },
  {
    speaker: 'rambutan',
    camera: 'wide',
    line: 'THE GYM IS NOW A BREAKFAST BUFFET!',
    shout: true,
  },
  {
    speaker: 'bob',
    camera: 'wide',
    line: 'I hid the jam in a locked drawer. For safety.',
  },
  {
    speaker: 'rambutan',
    camera: 'close_left',
    line: 'THE JAM PICKED THE LOCK AND HELD A PARADE!',
    shout: true,
  },
  {
    speaker: 'bob',
    camera: 'close_right',
    line: 'Was it a nice parade?',
  },
  {
    speaker: 'rambutan',
    camera: 'close_left',
    line: 'IT HAD A FLOAT MADE OF TOAST AND AMBITION!',
    shout: true,
  },
  {
    speaker: 'bob',
    camera: 'wide',
    line: 'I would have attended if I had a clean shirt.',
  },
  {
    speaker: 'rambutan',
    camera: 'wide',
    line: 'YOUR SHIRT IS IN THE JAM PARADE, BOB!',
    shout: true,
  },
  {
    speaker: 'bob',
    camera: 'wide',
    line: 'I asked the fridge for advice. It hummed.',
  },
  {
    speaker: 'rambutan',
    camera: 'close_left',
    line: 'THAT HUM WAS A LEGAL CONTRACT!',
    shout: true,
  },
  {
    speaker: 'bob',
    camera: 'close_right',
    line: 'What did I agree to?',
  },
  {
    speaker: 'rambutan',
    camera: 'close_left',
    line: 'YOU AGREED TO BE THE FRIDGES ASSISTANT FOREVER!',
    shout: true,
  },
  {
    speaker: 'bob',
    camera: 'wide',
    line: 'Does the fridge offer dental?',
  },
  {
    speaker: 'rambutan',
    camera: 'wide',
    line: 'THE FRIDGE OFFERS COLD. TAKE THE COLD, BOB.',
    shout: true,
  },
]

interface TeleProduct {
  name: string
  price: string
  sub: string
  pitch: readonly [string, string]
  kind: 'waterbear' | 'spatula' | 'pocket-tv'
}

const TELE_PRODUCTS: readonly TeleProduct[] = [
  {
    name: 'POCKET WATERBEAR 9000',
    price: '$19.99',
    sub: 'EIGHT FEET. NO SHOES INCLUDED.',
    pitch: [
      'OUR WATER BEAR COMES WITH A LEASH.',
      'WE LOST THE LEASH. IT WAS VERY SMALL.',
    ],
    kind: 'waterbear',
  },
  {
    name: 'THE ORBITAL SPATULA',
    price: '$14.47',
    sub: 'CEILING SCRAPER INCLUDED',
    pitch: [
      'I FLIPPED ONE PANCAKE LAST TUESDAY.',
      'WE EXPECT IT BACK THIS AFTERNOON.',
    ],
    kind: 'spatula',
  },
  {
    name: 'POCKET TELEVISION',
    price: '$31.41',
    sub: 'ACTUAL SIZE MAY BE SMALLER',
    pitch: [
      'IT GETS EVERY CHANNEL IN THE WORLD.',
      'THEY ARE ALL SHOWING THIS COMMERCIAL.',
    ],
    kind: 'pocket-tv',
  },
  {
    name: 'TRAVEL MUG WITH OPINIONS',
    price: '$12.12',
    sub: 'LID SOLD TO A BETTER HOME',
    pitch: [
      'THIS MUG REMEMBERS YOUR NAME AND YOUR DEBTS.',
      'IT WILL NOT SHARE THE COFFEE. THAT IS THE FEATURE.',
    ],
    kind: 'pocket-tv',
  },
  {
    name: 'EMERGENCY NAPKIN 3000',
    price: '$8.08',
    sub: 'ABSORBS SOUP AND SMALL REGRETS',
    pitch: [
      'ONE NAPKIN. ONE SOUP. ONE BRAVE LITTLE SQUARE.',
      'IF IT WAVES, THE SOUP HAS ALREADY WON.',
    ],
    kind: 'spatula',
  },
  {
    name: 'POCKET UMBRELLA FOR INDOORS',
    price: '$21.21',
    sub: 'RAIN NOT INCLUDED. NEITHER IS OUTDOORS.',
    pitch: [
      'OPEN IT UNDER THE CEILING. FEEL IMMEDIATELY PREPARED.',
      'THE CEILING HAS COMPLAINED. WE ARE IN TALKS.',
    ],
    kind: 'waterbear',
  },
  {
    name: 'SELF STIRRING SPOON JR',
    price: '$16.16',
    sub: 'STIRS LEFT. APOLOGIZES RIGHT.',
    pitch: [
      'DROP IT IN TEA AND WALK AWAY LIKE A MAYOR.',
      'IT STIRRED MY TAXES. I AM STILL LOOKING FOR THEM.',
    ],
    kind: 'spatula',
  },
  {
    name: 'CLIP ON SUNSHINE',
    price: '$27.03',
    sub: 'BATTERIES ARE JUST TINY SUNS',
    pitch: [
      'CLIP IT TO YOUR HAT AND BECOME A SMALL NOON.',
      'DO NOT CLIP IT TO THE CAT. WE LEARNED.',
    ],
    kind: 'pocket-tv',
  },
  {
    name: 'INSTANT POCKET PARADE',
    price: '$33.33',
    sub: 'CONFETTI SOLD IN A SHY ENVELOPE',
    pitch: [
      'OPEN THE ENVELOPE. BECOME A ONE PERSON PARADE.',
      'THE CONFETTI ASKED FOR A UNION. WE GAVE IT A DRUM.',
    ],
    kind: 'waterbear',
  },
  {
    name: 'DESK DRAWER OCEAN',
    price: '$19.47',
    sub: 'TIDE CHART PRINTED ON A CRACKER',
    pitch: [
      'YOUR DRAWER CAN NOW HAVE WEATHER.',
      'PLEASE REMOVE THE PAPERCLIPS BEFORE HIGH TIDE.',
    ],
    kind: 'pocket-tv',
  },
  {
    name: 'PORTABLE APOLOGY KIT',
    price: '$11.11',
    sub: 'INCLUDES ONE SINCERE NOD',
    pitch: [
      'FORGOT A BIRTHDAY? DEPLOY THE NOD.',
      'THE NOD IS REFILLABLE. THE CAKE IS NOT.',
    ],
    kind: 'spatula',
  },
  {
    name: 'HAT THAT REMEMBERS JOKES',
    price: '$24.24',
    sub: 'PUNCHLINES STORED IN THE BRIM',
    pitch: [
      'WEAR IT. WAIT. THE HAT WILL TELL THE JOKE.',
      'IF THE HAT LAUGHS FIRST, YOU HAVE LOST.',
    ],
    kind: 'waterbear',
  },
  {
    name: 'MINI DESK ECHO',
    price: '$14.14',
    sub: 'REPEATS YOU, BUT KINDER',
    pitch: [
      'SAY HELLO. THE ECHO SAYS HELLO, CHAMP.',
      'IT ONCE REPEATED A SECRET. WE MOVED.',
    ],
    kind: 'pocket-tv',
  },
  {
    name: 'FOLDING THURSDAY',
    price: '$18.00',
    sub: 'FITS IN A WALLET. BARELY A DAY.',
    pitch: [
      'NEED AN EXTRA THURSDAY? UNFOLD THIS ONE.',
      'DO NOT UNFOLD TWO. THE WEEK GETS WEIRD.',
    ],
    kind: 'spatula',
  },
  {
    name: 'POCKET CHEER SECTION',
    price: '$22.22',
    sub: 'THREE TINY FANS. ONE TINY HORN.',
    pitch: [
      'PRESS THE BUTTON. BE APPLAUDED FOR STANDING UP.',
      'THE FANS UNIONIZED. THEY NOW APPLAUD THE BUTTON.',
    ],
    kind: 'waterbear',
  },
]

// Pre- allocated 32x32 RGB pixel scratchpad for CH 32 + News B-roll (zero per-frame allocs)
const LOWRES_W = 32
const LOWRES_H = 24
const lowResCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null
if (lowResCanvas) {
  lowResCanvas.width = LOWRES_W
  lowResCanvas.height = LOWRES_H
}
const lowResCtx = lowResCanvas ? lowResCanvas.getContext('2d') : null
const lowResImg = lowResCtx ? lowResCtx.createImageData(LOWRES_W, LOWRES_H) : null

function fillStarvedVaeBuffer(t: number, hueSeed: number, cursedMode: boolean): void {
  if (!lowResCtx || !lowResImg) return
  const d = lowResImg.data
  const cx = 16
  const cy = 12

  for (let y = 0; y < LOWRES_H; y++) {
    for (let x = 0; x < LOWRES_W; x++) {
      const idx = (y * LOWRES_W + x) * 4
      const dx = x - cx
      const dy = y - cy
      const dist = Math.sqrt(dx * dx + dy * dy)
      const wave1 = Math.sin(x * 0.34 + t * 3.1 + Math.cos(y * 0.29 - t * 2.2))
      const wave2 = Math.cos(dist * 0.55 - t * 4.4)
      const blob = dist < 7.5 + wave1 * 2.2 ? 1 : 0

      // Quantize to RGB565-ish crunchy levels
      let r: number
      let g: number
      let b: number
      if (cursedMode) {
        r = ((Math.floor((wave1 * 0.5 + 0.5) * 220 + blob * 90) >> 3) << 3) & 255
        g = ((Math.floor((wave2 * 0.5 + 0.5) * 180 + (1 - blob) * 40) >> 3) << 3) & 255
        b = ((Math.floor(((wave1 - wave2) * 0.25 + 0.5) * 245) >> 3) << 3) & 255
        // Creepy blinking cryptid eyes inside the 32x24 latent blob
        const blink = Math.sin(t * 2.9) > -0.82
        if (
          blink &&
          Math.abs(y - Math.round(cy - 1)) <= 1 &&
          (Math.abs(x - Math.round(cx - 3)) <= 1 || Math.abs(x - Math.round(cx + 3)) <= 1)
        ) {
          r = 255
          g = 248
          b = 64
        }
      } else {
        const base = wave1 * 0.5 + 0.5
        r = Math.min(255, Math.floor(40 + base * 160 + ((hueSeed * 3) % 80) + blob * 55))
        g = Math.min(255, Math.floor(50 + (wave2 * 0.5 + 0.5) * 155 + (hueSeed % 70)))
        b = Math.min(255, Math.floor(80 + (1 - base) * 150))
      }

      d[idx] = r
      d[idx + 1] = g
      d[idx + 2] = b
      d[idx + 3] = 255
    }
  }
  lowResCtx.putImageData(lowResImg, 0, 0)
}

function drawStaticBurst(ctx: CanvasRenderingContext2D, w: number, h: number, alpha: number): void {
  ctx.save()
  ctx.globalAlpha = alpha
  const cell = 4
  for (let y = 0; y < h; y += cell) {
    const tear = ((Math.random() * 16) | 0) - 8
    for (let x = 0; x < w; x += cell * 2) {
      const lum = (Math.random() * 255) | 0
      ctx.fillStyle = lum > 155 ? '#f8fafc' : lum > 85 ? '#64748b' : '#0f172a'
      ctx.fillRect(x + tear, y, cell * 2, cell)
    }
  }
  ctx.restore()
}

function drawScanlinesAndOsd(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  ch: CableChannelSpec,
  osdTimer: number,
  audioOn: boolean,
): void {
  // Crisp horizontal CRT phosphor scanlines
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)'
  for (let y = 0; y < h; y += 2) {
    ctx.fillRect(0, y, w, 1)
  }

  // Green CRT on-screen display (OSD) for 2.2s after channel surf
  if (osdTimer > 0) {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.78)'
    ctx.fillRect(10, 8, 178, 28)
    ctx.fillStyle = '#4ade80'
    ctx.font = 'bold 13px monospace'
    ctx.fillText(`${ch.code}  ${ch.fps}FPS`, 16, 22)
    ctx.font = '9px monospace'
    ctx.fillStyle = '#bbf7d0'
    ctx.fillText(ch.title, 16, 32, 166)
  }

  if (!audioOn && osdTimer > 0) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)'
    ctx.fillRect(w - 78, 8, 68, 16)
    ctx.fillStyle = '#fbbf24'
    ctx.font = 'bold 9px monospace'
    ctx.fillText(ch.id === 43 ? 'MUTED [/]' : 'MUTED [M]', w - 73, 19)
  }
}

function drawCutoutHead(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  mouthOpen: number,
  kind: 'anchor' | 'rambutan' | 'bob' | 'pitchman',
  t: number,
): void {
  ctx.save()
  const hop = mouthOpen > 0.45 ? -Math.abs(Math.sin(t * 22)) * 4 * mouthOpen : 0
  const tilt = Math.sin(t * 7.5) * 0.08 * mouthOpen
  ctx.translate(cx, cy + hop)
  ctx.rotate(tilt)
  ctx.scale(scale, scale)

  if (kind === 'rambutan') {
    // Spiky crimson Rambutan hair/crown tendrils!
    ctx.fillStyle = '#e11d48'
    for (let i = 0; i < 11; i++) {
      const a = -Math.PI + (i / 10) * Math.PI
      const rx = Math.cos(a) * 32
      const ry = Math.sin(a) * 28 - 6
      ctx.beginPath()
      ctx.moveTo(rx * 0.45, ry * 0.45)
      ctx.lineTo(rx * 1.18, ry * 1.18 - 5)
      ctx.lineTo(rx * 0.7 + 5, ry * 0.7)
      ctx.closePath()
      ctx.fill()
    }
    // Upper head
    ctx.fillStyle = '#fecdd3'
    ctx.fillRect(-20, -24, 40, 24)
    // Cool angular glasses
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(-17, -15, 14, 7)
    ctx.fillRect(3, -15, 14, 7)
    ctx.fillRect(-3, -13, 6, 2)
    ctx.fillStyle = '#38bdf8'
    ctx.fillRect(-15, -13, 5, 3)
    ctx.fillRect(5, -13, 5, 3)
    // South-Park style split flapping jaw
    const jawDrop = Math.round(mouthOpen * 12)
    ctx.fillStyle = '#1e1b4b'
    ctx.fillRect(-16, 0, 32, jawDrop + 2)
    if (jawDrop > 3) {
      ctx.fillStyle = '#fb7185'
      ctx.fillRect(-7, Math.max(2, jawDrop - 3), 14, 4)
    }
    ctx.fillStyle = '#fda4af'
    ctx.fillRect(-18, jawDrop, 36, 11)
  } else if (kind === 'bob') {
    // Boring Bob square beige head + parted hair
    ctx.fillStyle = '#cbd5e1'
    ctx.fillRect(-19, -23, 38, 23)
    ctx.fillStyle = '#475569'
    ctx.fillRect(-20, -26, 40, 7)
    // Tired half-lidded eyes
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(-12, -13, 6, 4)
    ctx.fillRect(6, -13, 6, 4)
    const jawDrop = Math.round(mouthOpen * 8)
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(-12, 0, 24, jawDrop + 1)
    ctx.fillStyle = '#94a3b8'
    ctx.fillRect(-17, jawDrop, 34, 10)
  } else if (kind === 'pitchman') {
    // Wild yellow pompadour + bright grin
    ctx.fillStyle = '#facc15'
    ctx.beginPath()
    ctx.moveTo(-22, -18)
    ctx.lineTo(14, -36)
    ctx.lineTo(24, -18)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#fed7aa'
    ctx.fillRect(-19, -20, 38, 20)
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(-12, -13, 5, 5)
    ctx.fillRect(7, -13, 5, 5)
    const jawDrop = Math.round(mouthOpen * 13)
    ctx.fillStyle = '#7f1d1d'
    ctx.fillRect(-15, 0, 30, jawDrop + 2)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(-13, 0, 26, 3)
    ctx.fillStyle = '#fdba74'
    ctx.fillRect(-17, jawDrop, 34, 10)
  } else {
    // Ronald Mangosteen (purple mangosteen helmet hair + green calyx leaf + news suit)
    ctx.fillStyle = '#581c87'
    ctx.beginPath()
    ctx.arc(0, -12, 23, Math.PI, 0)
    ctx.fill()
    ctx.fillStyle = '#22c55e'
    ctx.fillRect(-10, -37, 20, 5)
    ctx.fillRect(-4, -41, 8, 5)

    ctx.fillStyle = '#fde68a'
    ctx.fillRect(-18, -16, 36, 17)
    // Eyebrows bounce with speech amplitude
    const browY = -14 - Math.round(mouthOpen * 3)
    ctx.fillStyle = '#1e1b4b'
    ctx.fillRect(-13, browY, 8, 2)
    ctx.fillRect(5, browY, 8, 2)
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(-11, -10, 4, 4)
    ctx.fillRect(7, -10, 4, 4)

    const jawDrop = Math.round(mouthOpen * 11)
    ctx.fillStyle = '#450a0a'
    ctx.fillRect(-14, 1, 28, jawDrop + 2)
    ctx.fillStyle = '#fcd34d'
    ctx.fillRect(-16, 1 + jawDrop, 32, 9)
  }

  ctx.restore()
}

// Balance long lines at a word boundary. Keep every word, even when a
// single token needs the canvas width limit to fit the 8 px monospace face.
function drawCaption(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  leading: number,
  columns = 52,
) {
  const width = columns * 5
  if (text.length <= columns) {
    ctx.fillText(text, x, y, width)
    return
  }
  const middle = Math.floor(text.length / 2)
  const before = text.lastIndexOf(' ', middle)
  const after = text.indexOf(' ', middle)
  const split = before < 0 || (after >= 0 && after - middle < middle - before) ? after : before
  if (split < 0) {
    ctx.fillText(text, x, y, width)
    return
  }
  ctx.fillText(text.slice(0, split), x, y, width)
  ctx.fillText(text.slice(split + 1), x, y + leading, width)
}

function renderNewsChannel(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  silent: boolean,
): void {
  const slot = cableAudio.dialogueBeat(t, 4.5, silent)
  const storyIdx = Math.floor(slot / 3) % NEWS_STORIES.length
  const beatIdx = slot % 3
  const story = NEWS_STORIES[storyIdx]
  const line = story.lines[beatIdx]

  const mouth = cableAudio.stepDialogue(`news_${storyIdx}_${beatIdx}`, line, 'anchor', t, silent)

  // Studio backdrop
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(0, 0, w, h)
  // Studio grid lines
  ctx.strokeStyle = '#1e3a8a'
  ctx.lineWidth = 1
  for (let x = 0; x < w; x += 24) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, 175)
    ctx.stroke()
  }

  // Slide board on Right (x: 132..310, y: 14..148)
  ctx.fillStyle = '#f8fafc'
  ctx.fillRect(130, 14, 180, 132)
  ctx.fillStyle = '#1d4ed8'
  ctx.fillRect(130, 14, 180, 20)
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 9px monospace'
  ctx.fillText(story.slideTitle, 136, 27)

  // Real local ant-47 neural model B-roll inset ("Trained on 47 Genuine Fake Fruit Breakfasts!")
  const bRollAnt = ant47Runtime.renderBroadcastBreakfast(t, 3.6, 0.9)
  if (bRollAnt.canvas && bRollAnt.entryA) {
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(bRollAnt.canvas, 238, 38, 66, 48)
    ctx.strokeStyle = '#dc2626'
    ctx.strokeRect(238, 38, 66, 48)
    ctx.fillStyle = '#dc2626'
    ctx.fillRect(238, 38, 36, 10)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 7px monospace'
    ctx.fillText('ANT47', 240, 46)
  } else {
    const bRollSpec =
      STRANGE_TIME_FRUIT_PROMPTS[Math.floor(t / 7.5) % STRANGE_TIME_FRUIT_PROMPTS.length]
    const bRollOut = renderLowResFruitAttentionFrame(bRollSpec, t, t % 6.4, 6.4)
    if (bRollOut.canvas) {
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(bRollOut.canvas, 238, 38, 66, 48)
      ctx.strokeStyle = '#dc2626'
      ctx.strokeRect(238, 38, 66, 48)
    }
  }

  // Bullets wiping in one per beat!
  ctx.fillStyle = '#0f172a'
  ctx.font = 'bold 8px monospace'
  for (let i = 0; i <= beatIdx; i++) {
    const b = story.bullets[i]
    const y = 98 + i * 15
    ctx.fillStyle = i === beatIdx ? '#b91c1c' : '#1e293b'
    ctx.fillText(b, 136, y, 168)
  }

  // Anchor torso + tie + pointer stick
  ctx.fillStyle = '#334155'
  ctx.fillRect(30, 118, 68, 48)
  ctx.fillStyle = '#f8fafc'
  ctx.fillRect(57, 118, 14, 30)
  ctx.fillStyle = '#ef4444'
  ctx.fillRect(61, 120, 6, 28)

  // Wooden pointer stick smacking the slide on beats
  const stickAngle = -0.35 + Math.sin(t * 9) * 0.22 * mouth
  ctx.save()
  ctx.translate(92, 132)
  ctx.rotate(stickAngle)
  ctx.fillStyle = '#eab308'
  ctx.fillRect(0, -2, 62, 4)
  ctx.restore()

  drawCutoutHead(ctx, 64, 102, 1.05, mouth, 'anchor', t)

  // News Desk
  ctx.fillStyle = '#1e40af'
  ctx.fillRect(0, 154, w, 42)
  ctx.fillStyle = '#38bdf8'
  ctx.fillRect(0, 154, w, 4)
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 11px monospace'
  ctx.fillText('MANGOSTEEN NIGHTLY', 10, 172)

  // Closed-caption bar
  ctx.fillStyle = 'rgba(2, 6, 23, 0.88)'
  ctx.fillRect(6, 178, w - 12, 24)
  ctx.fillStyle = '#fef08a'
  ctx.font = 'bold 8px monospace'
  drawCaption(ctx, line, 12, 189, 10)

  // Breaking News Lower-Third Chyron Ticker
  ctx.fillStyle = '#dc2626'
  ctx.fillRect(0, 208, 56, 32)
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 9px monospace'
  ctx.fillText('LIVE', 14, 226)

  ctx.fillStyle = '#facc15'
  ctx.fillRect(56, 208, w - 56, 32)
  ctx.save()
  ctx.beginPath()
  ctx.rect(56, 208, w - 56, 32)
  ctx.clip()
  ctx.fillStyle = '#0f172a'
  ctx.font = 'bold 11px monospace'
  const scrollX = w - ((t * 68) % (story.headline.length * 7 + w))
  ctx.fillText(story.headline, scrollX, 227)
  ctx.restore()
}

const puppetState = {
  beatIdx: 0,
  beatStartSec: -1,
  lastT: -1,
}

function renderPuppetTheater(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  silent: boolean,
): void {
  if (puppetState.beatStartSec < 0 || t < puppetState.lastT) {
    puppetState.beatIdx = 0
    puppetState.beatStartSec = t
  }
  puppetState.lastT = t

  const beatIdx = puppetState.beatIdx
  const beat = PUPPET_SCRIPT[beatIdx]
  const lineKey = `puppet_${beatIdx}`

  const prof: VoiceProfileId = beat.speaker === 'rambutan' ? 'rambutan' : 'bob'
  const mouth = cableAudio.stepDialogue(lineKey, beat.line, prof, t, silent)

  const elapsed = t - puppetState.beatStartSec
  if (
    elapsed >= 1.2 &&
    (cableAudio.isDialogueDone(lineKey, t) || elapsed >= 12.0)
  ) {
    puppetState.beatIdx = (beatIdx + 1) % PUPPET_SCRIPT.length
    puppetState.beatStartSec = t
  }

  // Cardboard Theater Backdrop
  ctx.fillStyle = beat.shout ? '#4c0519' : '#1e293b'
  ctx.fillRect(0, 0, w, h)

  // Action speed lines on SHOUT cuts!
  if (beat.shout) {
    ctx.strokeStyle = '#fb7185'
    ctx.lineWidth = 2
    for (let i = 0; i < 12; i++) {
      const y = (i * 23 + Math.floor(t * 40)) % 180
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(48, y + 6)
      ctx.moveTo(w, y)
      ctx.lineTo(w - 48, y + 6)
      ctx.stroke()
    }
  }

  // Painted cardboard hills & velvet curtains
  ctx.fillStyle = '#14532d'
  ctx.fillRect(0, 148, w, 52)
  ctx.fillStyle = '#991b1b'
  ctx.fillRect(0, 0, 22, 195)
  ctx.fillRect(w - 22, 0, 22, 195)

  if (beat.camera === 'close_left') {
    // Extreme comedic zoom on Queen Rambutan
    ctx.fillStyle = '#be123c'
    ctx.fillRect(108, 134, 104, 70)
    drawCutoutHead(ctx, 160, 104, 1.9, mouth, 'rambutan', t)
  } else if (beat.camera === 'close_right') {
    // Extreme zoom on Boring Bob & his chartreuse clipboard
    ctx.fillStyle = '#64748b'
    ctx.fillRect(112, 136, 96, 70)
    drawCutoutHead(ctx, 160, 106, 1.8, mouth, 'bob', t)
    // Chartreuse clipboard
    ctx.fillStyle = '#a3e635'
    ctx.fillRect(202, 118, 38, 48)
    ctx.fillStyle = '#3f6212'
    ctx.fillRect(212, 114, 18, 7)
  } else {
    // Wide 2-puppet stage
    const rMouth = beat.speaker === 'rambutan' ? mouth : 0
    const bMouth = beat.speaker === 'bob' ? mouth : 0

    // Rambutan left
    ctx.fillStyle = '#be123c'
    ctx.fillRect(58, 132, 56, 56)
    drawCutoutHead(ctx, 86, 112, 1.15, rMouth, 'rambutan', t)

    // Boring Bob right + clipboard
    ctx.fillStyle = '#64748b'
    ctx.fillRect(204, 134, 54, 54)
    drawCutoutHead(ctx, 231, 114, 1.1, bMouth, 'bob', t)
    ctx.fillStyle = '#a3e635'
    ctx.fillRect(182, 134, 24, 32)
  }

  // Wooden puppet stage lip
  ctx.fillStyle = '#78350f'
  ctx.fillRect(0, 184, w, 56)
  ctx.fillStyle = '#b45309'
  ctx.fillRect(0, 184, w, 5)

  // Dialogue comic caption box
  ctx.fillStyle = '#020617'
  ctx.fillRect(10, 193, w - 20, 41)
  ctx.strokeStyle = beat.speaker === 'rambutan' ? '#fb7185' : '#94a3b8'
  ctx.lineWidth = 2
  ctx.strokeRect(10, 193, w - 20, 41)

  ctx.fillStyle = beat.speaker === 'rambutan' ? '#fda4af' : '#cbd5e1'
  ctx.font = 'bold 9px monospace'
  const tag = beat.speaker === 'rambutan' ? '<< QUEEN RAMBUTAN:' : 'BORING BOB >>'
  if (beat.speaker === 'bob') {
    ctx.textAlign = 'right'
    ctx.fillText(tag, w - 16, 205)
    ctx.textAlign = 'left'
  } else {
    ctx.fillText(tag, 16, 205)
  }

  ctx.fillStyle = '#f8fafc'
  ctx.font = 'bold 8px monospace'
  drawCaption(ctx, beat.line, 16, 217, 11)
}

function renderStarvedVaeChannel(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  silent: boolean,
): void {
  const phrases = [
    'WARNING... SPATIAL LATENT COLLAPSED TO ONE BY ONE TOKEN...',
    'DO NOT ADJUST YOUR ROPE EMBEDDINGS... THE BLOB SEES YOU...',
    'THIS FIFTEEN SECOND CLIP COST FOUR HUNDRED THOUSAND DOLLARS...',
  ]
  const pIdx = cableAudio.dialogueBeat(t, 5, silent) % phrases.length
  const line = phrases[pIdx]
  cableAudio.stepDialogue(`uhf_${pIdx}`, line, 'uhf', t, silent)

  fillStarvedVaeBuffer(t, 99, true)
  if (lowResCanvas) {
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(lowResCanvas, 0, 0, w, h)
  }

  // Subliminal ant-47 neural fruit-breakfast hallucination bleed-through across UHF static!
  const uhfAnt = ant47Runtime.renderBroadcastBreakfast(t * 1.4, 2.2, 1.4)
  if (uhfAnt.canvas) {
    ctx.save()
    ctx.globalAlpha = 0.34 + 0.16 * Math.sin(t * 5.3)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(uhfAnt.canvas, 0, 0, w, h)
    ctx.restore()
  }

  // VHS horizontal tracking tear bar
  const tearY = Math.floor((t * 38) % h)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)'
  ctx.fillRect(0, tearY, w, 6)

  ctx.fillStyle = 'rgba(2, 6, 23, 0.78)'
  ctx.fillRect(10, h - 54, w - 20, 44)
  ctx.fillStyle = '#a855f7'
  ctx.font = 'bold 9px monospace'
  ctx.fillText('UHF-32 // ONE PIXEL ON A VERY LONG CABLE', 16, h - 40)
  ctx.fillStyle = '#e9d5ff'
  ctx.font = '8px monospace'
  drawCaption(ctx, line, 16, h - 27, 11)
}

function drawSpinningWireGadget(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  t: number,
  kind: TeleProduct['kind'],
): void {
  ctx.save()
  ctx.translate(cx, cy)
  const a = t * 1.9
  const ca = Math.cos(a)
  const sa = Math.sin(a)

  const proj = (x: number, y: number, z: number): [number, number] => {
    const rx = x * ca - z * sa
    const rz = x * sa + z * ca
    const s = 130 / (160 + rz)
    return [rx * s, y * s]
  }

  ctx.strokeStyle = '#38bdf8'
  ctx.lineWidth = 2

  if (kind === 'waterbear') {
    // Plump segmented 3D wireframe Waterbear!
    for (let seg = -2; seg <= 2; seg++) {
      const z0 = seg * 16
      const r = seg === 2 || seg === -2 ? 18 : 26
      ctx.beginPath()
      for (let i = 0; i <= 8; i++) {
        const th = (i / 8) * Math.PI * 2
        const [px, py] = proj(Math.cos(th) * r, Math.sin(th) * r * 0.78, z0)
        if (i === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.stroke()
    }
  } else if (kind === 'spatula') {
    const pts: [number, number, number][] = [
      [-6, 38, 0],
      [6, 38, 0],
      [4, -4, 0],
      [-4, -4, 0],
      [-26, -8, 0],
      [26, -8, 0],
      [28, -42, 0],
      [-28, -42, 0],
    ]
    const p2 = pts.map(([x, y, z]) => proj(x, y, z))
    ctx.fillStyle = '#eab308'
    ctx.beginPath()
    ctx.moveTo(p2[4][0], p2[4][1])
    ctx.lineTo(p2[5][0], p2[5][1])
    ctx.lineTo(p2[6][0], p2[6][1])
    ctx.lineTo(p2[7][0], p2[7][1])
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(p2[0][0], p2[0][1])
    ctx.lineTo(p2[1][0], p2[1][1])
    ctx.lineTo(p2[2][0], p2[2][1])
    ctx.lineTo(p2[3][0], p2[3][1])
    ctx.closePath()
    ctx.stroke()
  } else {
    // Spinning pocket TV
    const v: [number, number, number][] = [
      [-32, -24, -22],
      [32, -24, -22],
      [32, 24, -22],
      [-32, 24, -22],
      [-26, -20, 22],
      [26, -20, 22],
      [26, 20, 22],
      [-26, 20, 22],
    ]
    const p = v.map(([x, y, z]) => proj(x, y, z))
    const edges = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 4],
      [0, 4],
      [1, 5],
      [2, 6],
      [3, 7],
    ]
    for (const [i, j] of edges) {
      ctx.beginPath()
      ctx.moveTo(p[i][0], p[i][1])
      ctx.lineTo(p[j][0], p[j][1])
      ctx.stroke()
    }
  }
  ctx.restore()
}

function renderTeleShop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  silent: boolean,
): void {
  const slot = cableAudio.dialogueBeat(t, 4.5, silent)
  const prodIdx = Math.floor(slot / 2) % TELE_PRODUCTS.length
  const beatIdx = slot % 2
  const prod = TELE_PRODUCTS[prodIdx]
  const line = prod.pitch[beatIdx]

  const mouth = cableAudio.stepDialogue(`tele_${prodIdx}_${beatIdx}`, line, 'pitchman', t, silent)

  // Gaudy 3:47 AM shopping gradient backdrop
  ctx.fillStyle = '#311042'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#701a75'
  ctx.fillRect(12, 12, 188, 146)

  // Header banner
  ctx.fillStyle = '#facc15'
  ctx.fillRect(12, 12, 188, 22)
  ctx.fillStyle = '#0f172a'
  ctx.font = 'bold 10px monospace'
  ctx.fillText(prod.name, 18, 26)

  // Spinning product display
  drawSpinningWireGadget(ctx, 106, 94, t, prod.kind)

  ctx.fillStyle = '#f8fafc'
  ctx.font = 'bold 8px monospace'
  ctx.fillText(prod.sub, 18, 150)

  // Pulsing Price Starburst + Manic Pitchman on Right
  const pulse = 1 + Math.sin(t * 10) * 0.07
  ctx.save()
  ctx.translate(256, 52)
  ctx.scale(pulse, pulse)
  ctx.fillStyle = '#ef4444'
  ctx.fillRect(-44, -24, 88, 46)
  ctx.strokeStyle = '#fde047'
  ctx.lineWidth = 3
  ctx.strokeRect(-44, -24, 88, 46)
  ctx.fillStyle = '#fef08a'
  ctx.font = 'bold 8px monospace'
  ctx.fillText('AS SEEN HERE', -34, -10)
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 16px monospace'
  ctx.fillText(prod.price, -32, 12)
  ctx.restore()

  // Pitchman puppet bottom-right
  ctx.fillStyle = '#1d4ed8'
  ctx.fillRect(228, 134, 58, 52)
  drawCutoutHead(ctx, 257, 118, 0.95, mouth, 'pitchman', t)

  // The prop line ends in an infinity symbol instead of more digits.
  ctx.fillStyle = '#0284c7'
  ctx.fillRect(0, 168, w, 72)
  const secsOnHold = Math.floor(t) % 60
  ctx.fillStyle = '#fef08a'
  ctx.font = 'bold 11px monospace'
  ctx.fillText(`1-555-∞   PROP LINE    ON HOLD 00:${String(secsOnHold).padStart(2, '0')}`, 12, 185)

  ctx.fillStyle = '#0f172a'
  ctx.fillRect(8, 193, w - 16, 39)
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 8px monospace'
  drawCaption(ctx, line, 14, 208, 14)
}

function renderChopperChase(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  silent: boolean,
): void {
  const reports = [
    'LIVE FROM CHOPPER SIX! SUSPECT IS DRIVING A ONE METER YELLOW SPONGE CAR SIDEWAYS!',
    'LOOK AT THOSE UNBAKED CYLINDER PADDLE WHEELS SLAPPING THE INTERSTATE!',
    'POLICE DEPLOYED THE ASSET GATE! ZERO POINT ZERO MILLIMETER FLOOR LOCK INCOMING!',
    'HES DOING SEVEN HUNDRED FIFTY ONE LINES OF SPRING MATH AND STILL BOUNCING!',
    'THE SPONGE CAR JUST SIGNALED LEFT AND THEN BECAME A LEFT!',
    'WITNESSES SAY THE PADDLE WHEELS ARE ASKING FOR DIRECTIONS!',
    'CHOPPER SIX IS LOSING TO A CAR MADE OF BREAKFAST!',
    'THE SUSPECT TOSSED A NAPKIN. THE NAPKIN HAD A LAWYER!',
    'POLICE SET UP A ROADBLOCK MADE OF TOAST. THE TOAST DEFECTED!',
    'THE SPONGE IS DOING FORTY IN A SCHOOL ZONE OF IDEAS!',
    'LIVE LOOK: THE INTERSTATE HAS BECOME SLIGHTLY DAMP!',
    'THE DRIVER WAVED. THE WAVE HAD A DRIVERS LICENSE!',
    'ASSET GATE JAMMED. THE GATE IS NOW A VERY STRICT SPONGE!',
    'WE ZOOMED IN FORTY SEVEN TIMES AND FOUND A TINY PARADE!',
    'THE CAR HONKED IN MORSE CODE. IT SPELLED SNACK!',
    'BACKUP REQUESTED. BACKUP SENT A MOP. THE MOP JOINED THE CHASE!',
    'THE SPONGE TOOK THE EXIT FOR DOWNTOWN BREAKFAST!',
    'OFFICERS DEPLOYED BUTTER. THE ROAD IS NOW A SANDWICH!',
    'SUSPECT LAST SEEN ABSORBING A SPEED LIMIT SIGN!',
    'THE CHASE HAS A THEME SONG. THE THEME SONG IS SQUEAKING!',
    'A PIGEON IS PROVIDING AIR SUPPORT AND ALSO JUDGMENT!',
    'THE SPONGE CAR FILED A FLIGHT PLAN WITH THE PUDDLE!',
    'TRAFFIC CAM SHOWS THE CAR WAVING AT ITS OWN WANTED POSTER!',
    'NEGOTIATOR ON SCENE. THE NEGOTIATOR IS A SPATULA!',
    'THE HIGHWAY PATROL ASKED IT TO PULL OVER. IT PULLED OVER A HAT!',
    'THIS JUST IN: THE SPONGE HAS REQUESTED A BIGGER SPONGE!',
    'CHOPPER SIX OUT. THE CAR IS STILL BOUNCING. THE BOUNCE CONTINUES!',
    'WAIT. THE SPONGE JUST WAVED AT THE CAMERA. ZOOM OUT. ZOOM OUT!',
  ]
  const rIdx = cableAudio.dialogueBeat(t, 4.2, silent) % reports.length
  const line = reports[rIdx]
  cableAudio.stepDialogue(`chopper_${rIdx}`, line, 'chopper', t, silent)

  ctx.save()
  // Nighttime sodium-vapor asphalt freeway scrolling rapidly downward
  ctx.fillStyle = '#1c1917'
  ctx.fillRect(-10, -10, w + 20, h + 20)

  // Grass medians left & right
  ctx.fillStyle = '#14532d'
  ctx.fillRect(-10, -10, 48, h + 20)
  ctx.fillRect(w - 38, -10, 48, h + 20)

  // Concrete Jersey barriers
  ctx.fillStyle = '#78716c'
  ctx.fillRect(38, -10, 6, h + 20)
  ctx.fillRect(w - 44, -10, 6, h + 20)

  // Scrolling lane dashes (118 mph!)
  const scroll = Math.floor(t * 260) % 36
  ctx.fillStyle = '#facc15'
  for (let y = -36 + scroll; y < h + 36; y += 36) {
    ctx.fillRect(114, y, 4, 20)
    ctx.fillRect(196, y, 4, 20)
  }

  // Innocent civilian traffic cars getting passed
  const civY = ((t * 110) % 280) - 40
  ctx.fillStyle = '#38bdf8'
  ctx.fillRect(66, civY, 24, 42)
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(69, civY + 10, 18, 18)

  // THE RUNAWAY SIDEWAYS YELLOW SPONGE CAR WITH FLOPPY PADDLE WHEELS!
  const carX = 156 + Math.sin(t * 3.8) * 44
  const carY = 82 + Math.cos(t * 6.2) * 8
  const bounce = Math.abs(Math.sin(t * 14)) * 5

  // Helicopter searchlight cone bright circle tracking the sponge car!
  ctx.fillStyle = 'rgba(254, 249, 195, 0.22)'
  ctx.beginPath()
  ctx.arc(carX, carY + 12, 54, 0, Math.PI * 2)
  ctx.fill()

  ctx.save()
  ctx.translate(carX, carY - bounce)
  // Drifting sideways Euler-bug rotation!
  ctx.rotate(Math.PI * 0.5 + Math.sin(t * 5.2) * 0.32)
  // Floppy Euler paddle wheels sticking out!
  const paddle = Math.sin(t * 24) * 5
  ctx.fillStyle = '#09090b'
  ctx.fillRect(-20, -17 - paddle * 0.3, 12, 6)
  ctx.fillRect(8, -17 + paddle * 0.3, 12, 6)
  ctx.fillRect(-20, 11 + paddle * 0.3, 12, 6)
  ctx.fillRect(8, 11 - paddle * 0.3, 12, 6)
  // Porous yellow kitchen-sponge body!
  ctx.fillStyle = '#fde047'
  ctx.fillRect(-22, -12, 44, 24)
  ctx.fillStyle = '#ca8a04'
  ctx.fillRect(-16, -7, 4, 4)
  ctx.fillRect(-4, 2, 5, 5)
  ctx.fillRect(9, -6, 4, 4)
  ctx.fillRect(12, 3, 3, 3)
  ctx.restore()

  // 3 Pursuing Police Cruisers with flashing red/blue lightbars!
  const flash = Math.floor(t * 16) % 2 === 0
  for (let i = 0; i < 2; i++) {
    const px = carX + (i === 0 ? -24 : 24) + Math.sin(t * 2.5 + i) * 8
    const py = 148 + i * 24
    ctx.fillStyle = '#f8fafc'
    ctx.fillRect(px - 11, py, 22, 38)
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(px - 11, py, 22, 11)
    ctx.fillRect(px - 11, py + 27, 22, 11)
    ctx.fillStyle = flash ? '#ef4444' : '#3b82f6'
    ctx.fillRect(px - 10, py + 16, 10, 4)
    ctx.fillStyle = flash ? '#3b82f6' : '#ef4444'
    ctx.fillRect(px, py + 16, 10, 4)
  }

  ctx.restore()

  // Chopper crosshair + telephoto zoom HUD
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)'
  ctx.lineWidth = 1
  ctx.strokeRect(24, 18, w - 48, 152)
  ctx.beginPath()
  ctx.moveTo(w / 2 - 12, 94)
  ctx.lineTo(w / 2 + 12, 94)
  ctx.moveTo(w / 2, 82)
  ctx.lineTo(w / 2, 106)
  ctx.stroke()

  ctx.fillStyle = '#dc2626'
  ctx.fillRect(24, 18, 86, 14)
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 9px monospace'
  ctx.fillText('LIVE SKY-CAM 6', 28, 28)

  ctx.fillStyle = 'rgba(2, 6, 23, 0.75)'
  ctx.fillRect(w - 106, 18, 82, 14)
  ctx.fillStyle = '#4ade80'
  ctx.fillText('ZOOM 47x  60i', w - 102, 28)

  // Sleazy Breaking News Lower Third Banner
  ctx.fillStyle = '#b91c1c'
  ctx.fillRect(0, 184, w, 20)
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 11px monospace'
  ctx.fillText('BREAKING: ROGUE SPONGE CAR REFUSES SI SCALE', 8, 198)

  ctx.fillStyle = '#0f172a'
  ctx.fillRect(0, 204, w, 36)
  ctx.fillStyle = '#fde047'
  ctx.font = 'bold 8px monospace'
  drawCaption(ctx, line, 10, 217, 12)
}

interface ToastOfficeBeat {
  speaker: 'clerk' | 'rambutan'
  line: string
  category: 'LOST MAIL' | 'POSTAGE DUE' | 'RETURN TO SENDER'
  bonk?: boolean
}

const TOAST_OFFICE: readonly ToastOfficeBeat[] = [
  {
    speaker: 'clerk',
    category: 'LOST MAIL',
    line: 'A slice of toast went missing in transit.',
  },
  {
    speaker: 'rambutan',
    category: 'LOST MAIL',
    line: 'HAVE YOU FOLLOWED THE CRUMBS?',
    bonk: true,
  },
  {
    speaker: 'clerk',
    category: 'POSTAGE DUE',
    line: 'They lead to a very large pigeon.',
  },
  {
    speaker: 'rambutan',
    category: 'POSTAGE DUE',
    line: 'THAT PIGEON IS OUR POSTMASTER!',
    bonk: true,
  },
  {
    speaker: 'clerk',
    category: 'RETURN TO SENDER',
    line: 'He left a note. It says, needs butter.',
  },
  {
    speaker: 'rambutan',
    category: 'RETURN TO SENDER',
    line: 'SEND HIM A PAT BY EXPRESS MAIL.',
    bonk: true,
  },
  {
    speaker: 'clerk',
    category: 'LOST MAIL',
    line: 'A postcard arrived with no picture and too much jam.',
  },
  {
    speaker: 'rambutan',
    category: 'LOST MAIL',
    line: 'THAT IS NOT A POSTCARD. THAT IS A SNACK WITH POSTAGE!',
    bonk: true,
  },
  {
    speaker: 'clerk',
    category: 'LOST MAIL',
    line: 'The stamp is a raisin. It keeps trying to leave.',
  },
  {
    speaker: 'rambutan',
    category: 'LOST MAIL',
    line: 'RETURN THE RAISIN TO THE FRUIT BOWL AT ONCE!',
    bonk: true,
  },
  {
    speaker: 'clerk',
    category: 'POSTAGE DUE',
    line: 'This envelope weighs one secret and a marble.',
  },
  {
    speaker: 'rambutan',
    category: 'POSTAGE DUE',
    line: 'SECRETS COST EXTRA AFTER THREE A M!',
    bonk: true,
  },
  {
    speaker: 'clerk',
    category: 'POSTAGE DUE',
    line: 'The sender paid in bottle caps and a polite nod.',
  },
  {
    speaker: 'rambutan',
    category: 'POSTAGE DUE',
    line: 'I ACCEPT THE NOD. THE CAPS GO IN THE TIN!',
    bonk: true,
  },
  {
    speaker: 'clerk',
    category: 'RETURN TO SENDER',
    line: 'The package says fragile crust. The crust is singing.',
  },
  {
    speaker: 'rambutan',
    category: 'RETURN TO SENDER',
    line: 'THEN MAIL IT A LULLABY AND A SMALL BOX!',
    bonk: true,
  },
  {
    speaker: 'clerk',
    category: 'RETURN TO SENDER',
    line: 'The address is just a drawing of a very brave door.',
  },
  {
    speaker: 'rambutan',
    category: 'RETURN TO SENDER',
    line: 'KNOCK TWICE. IF THE DOOR KNOCKS BACK, DELIVER!',
    bonk: true,
  },
  {
    speaker: 'clerk',
    category: 'LOST MAIL',
    line: 'I found a letter addressed to the concept of toast.',
  },
  {
    speaker: 'rambutan',
    category: 'LOST MAIL',
    line: 'READ IT. IF IT IS WARM, IT IS ALREADY DELIVERED!',
    bonk: true,
  },
  {
    speaker: 'clerk',
    category: 'LOST MAIL',
    line: 'The mailbag sneezed. Three letters became crumbs.',
  },
  {
    speaker: 'rambutan',
    category: 'LOST MAIL',
    line: 'SWEEP THE CRUMBS INTO A NEW ENVELOPE!',
    bonk: true,
  },
  {
    speaker: 'clerk',
    category: 'POSTAGE DUE',
    line: 'A pigeon wants overtime and a tiny hat.',
  },
  {
    speaker: 'rambutan',
    category: 'POSTAGE DUE',
    line: 'GIVE THE PIGEON THE HAT. KEEP THE PIGEON ON ROUTE!',
    bonk: true,
  },
  {
    speaker: 'clerk',
    category: 'POSTAGE DUE',
    line: 'This stamp is upside down and extremely confident.',
  },
  {
    speaker: 'rambutan',
    category: 'POSTAGE DUE',
    line: 'FLIP THE STAMP. DO NOT FLIP THE LETTER. THE LETTER IS SHY!',
    bonk: true,
  },
  {
    speaker: 'clerk',
    category: 'RETURN TO SENDER',
    line: 'The recipient moved into the envelope. For privacy.',
  },
  {
    speaker: 'rambutan',
    category: 'RETURN TO SENDER',
    line: 'THEN THE ENVELOPE IS THE HOUSE. STAMP THE DOORBELL!',
    bonk: true,
  },
  {
    speaker: 'clerk',
    category: 'RETURN TO SENDER',
    line: 'Night shift is over. The jam puddle wants a receipt.',
  },
  {
    speaker: 'rambutan',
    category: 'RETURN TO SENDER',
    line: 'GIVE THE PUDDLE A RECEIPT AND A VERY SMALL MOP!',
    bonk: true,
  },
]

function drawPostCap(ctx: CanvasRenderingContext2D, y: number) {
  ctx.fillStyle = '#1e40af'
  ctx.fillRect(-18, y - 11, 36, 11)
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(-22, y - 2, 42, 3)
  ctx.fillStyle = '#fde68a'
  ctx.fillRect(-6, y - 10, 12, 7)
  ctx.fillStyle = '#92400e'
  for (let i = 0; i < 3; i++) {
    ctx.fillRect(-6 + i * 2, y - 10 + i, 2, 1)
    ctx.fillRect(4 - i * 2, y - 10 + i, 2, 1)
  }
}

function renderToastOffice(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  silent: boolean,
): void {
  const beatDur = 3.8
  const idx = cableAudio.dialogueBeat(t, beatDur, silent) % TOAST_OFFICE.length
  const beat = TOAST_OFFICE[idx]
  const mouth = cableAudio.stepDialogue(`toast_${idx}`, beat.line, beat.speaker, t, silent)
  const localT = silent || !cableAudio.isEnabled() ? t % beatDur : cableAudio.dialogueElapsed(t)

  // Sorting room under the night light.
  ctx.fillStyle = '#363b1c'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#fef9c3'
  ctx.fillRect(70, 8, 180, 6)

  // Case title
  ctx.fillStyle = '#020617'
  ctx.fillRect(166, 20, 144, 18)
  ctx.strokeStyle = '#a3e635'
  ctx.lineWidth = 1
  ctx.strokeRect(166, 20, 144, 18)
  ctx.fillStyle = '#bef264'
  ctx.font = 'bold 8px monospace'
  ctx.fillText(beat.category, 172, 32)

  // Chartreuse puddle of goo on the floor down at 3AM
  ctx.fillStyle = '#65a30d'
  ctx.beginPath()
  ctx.ellipse(222, 176, 68, 11, 0, 0, Math.PI * 2)
  ctx.fill()

  // The mail clerk spins on each stamp.
  const bonkFly = beat.bonk ? Math.min(95, localT * 110) : 0
  const clerkSpin = beat.bonk ? localT * 7.5 : Math.sin(t * 2.5) * 0.04
  ctx.save()
  ctx.translate(220 + bonkFly, 128 - bonkFly * 0.65)
  ctx.rotate(clerkSpin)

  // Sorting trays on the postal uniform
  ctx.fillStyle = '#e2e8f0'
  ctx.fillRect(-30, -10, 60, 52)
  const tags = ['JAM', 'RYE', 'OAT']
  for (let c = 0; c < 3; c++) {
    ctx.fillStyle = '#a16207'
    ctx.fillRect(-26 + c * 19, -2, 15, 20)
    ctx.fillStyle = '#fef08a'
    ctx.font = 'bold 6px monospace'
    ctx.fillText(tags[c], -25 + c * 19, 10)
  }

  // Travel mug
  ctx.fillStyle = '#a855f7'
  ctx.fillRect(-52, 2, 16, 20)
  ctx.fillStyle = '#d8b4fe'
  ctx.fillRect(-54, -2, 20, 5)
  ctx.fillRect(-46, -6, 4, 4)

  // The clerk wears a blue peaked cap with a gold envelope badge.
  ctx.fillStyle = '#cbd5e1'
  ctx.fillRect(-20, -40, 40, 28)
  drawPostCap(ctx, -40)
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(-13, -32, 8, 2)
  ctx.fillRect(5, -32, 8, 2)
  ctx.fillRect(-10, -27, 4, 4)
  ctx.fillRect(6, -27, 4, 4)
  // Flapping jaw
  const cJaw = beat.speaker === 'clerk' ? Math.round(mouth * 10) : 2
  ctx.fillStyle = '#450a0a'
  ctx.fillRect(-13, -12, 26, cJaw + 2)
  ctx.fillStyle = '#94a3b8'
  ctx.fillRect(-18, -12 + cJaw, 36, 8)
  ctx.restore()

  // Queen Rambutan and the golden postmark stamp
  const rMouth = beat.speaker === 'rambutan' ? mouth : 0
  ctx.fillStyle = '#be123c'
  ctx.fillRect(46, 128, 56, 56)
  drawCutoutHead(ctx, 74, 108, 1.15, rMouth, 'rambutan', t)

  // Swing the stamp down on each reply.
  ctx.save()
  ctx.translate(102, 126)
  ctx.rotate(beat.bonk ? 0.55 : -0.65)
  ctx.fillStyle = '#facc15'
  ctx.fillRect(0, -3, 74, 5)
  if (beat.bonk) {
    // Giant "3:47 TRUTH" BONK Hammer head + comic impact starburst!
    ctx.fillStyle = '#ef4444'
    ctx.fillRect(62, -20, 28, 38)
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 8px monospace'
    ctx.fillText('OK', 70, 2)
  }
  ctx.restore()

  if (beat.bonk) {
    ctx.fillStyle = '#fde047'
    ctx.font = 'bold 16px monospace'
    ctx.fillText('STAMPED!', 122, 68)
  }

  // Sitcom Subtitle Box
  ctx.fillStyle = '#020617'
  ctx.fillRect(8, 188, w - 16, 46)
  ctx.strokeStyle = beat.bonk ? '#38bdf8' : '#a3e635'
  ctx.lineWidth = 2
  ctx.strokeRect(8, 188, w - 16, 46)

  ctx.fillStyle = beat.bonk ? '#38bdf8' : '#bef264'
  ctx.font = 'bold 9px monospace'
  ctx.fillText(beat.speaker === 'clerk' ? 'MAIL CLERK' : 'QUEEN RAMBUTAN', 14, 201)
  ctx.fillStyle = '#f8fafc'
  ctx.font = 'bold 8px monospace'
  drawCaption(ctx, beat.line, 14, 214, 12)
}

// Shared Home-Console + Arcade Cabinet State (zero-alloc fixed arrays)
interface ArcadeBolt {
  active: boolean
  x: number
  y: number
}

interface ArcadeTarget {
  active: boolean
  x: number
  y: number
  vx: number
  kind: 'clipboard' | 'sponge' | 'sippy'
}

const arcadeState = {
  phase: 'boot' as 'boot' | 'menu' | 'playing',
  cartIndex: 0,
  bootStartSec: -1,
  bootChimePlayed: false,
  playerX: 160,
  moveLeft: false,
  moveRight: false,
  boosting: false,
  score: 0,
  wave: 1,
  lastStepSec: 0,
  highwayZ: 0,
  rpgCursor: 0,
  rpgBossHp: 9999,
  rpgMaxHp: 9999,
  rpgFlashSec: 0,
  rpgLastAttack: 'THE NIGHT CLERK WANTS EXACT CHANGE.',
  lastBallastSec: 0,
  lastCrackCycle: -1,
  bolts: Array.from({ length: 8 }, (): ArcadeBolt => ({
    active: false,
    x: 0,
    y: 0,
  })),
  targets: Array.from({ length: 7 }, (_, i): ArcadeTarget => ({
    active: true,
    x: 42 + i * 38,
    y: 44 + (i % 2) * 24,
    vx: 44,
    kind: i % 3 === 0 ? 'clipboard' : i % 3 === 1 ? 'sponge' : 'sippy',
  })),
}

export function cycleConsoleCartridge(direction = 1): string {
  arcadeState.phase = 'menu'
  arcadeState.cartIndex = (arcadeState.cartIndex + direction + CONSOLE_CARTRIDGES.length) % CONSOLE_CARTRIDGES.length
  arcadeState.rpgBossHp = 9999
  arcadeState.rpgFlashSec = 0
  return CONSOLE_CARTRIDGES[arcadeState.cartIndex].title
}

export function getActiveCartridgeTitle(): string {
  return CONSOLE_CARTRIDGES[arcadeState.cartIndex].title
}

export function rebootMangosteenConsole(): void {
  arcadeState.phase = 'boot'
  arcadeState.bootStartSec = -1
  arcadeState.bootChimePlayed = false
  resetGame()
}

function resetGame() {
  arcadeState.rpgCursor = 0
  arcadeState.rpgFlashSec = 0
  arcadeState.score = 0
  arcadeState.wave = 1
  arcadeState.playerX = 160
  arcadeState.highwayZ = 0
  arcadeState.rpgBossHp = 9999
  for (let i = 0; i < arcadeState.bolts.length; i++) {
    arcadeState.bolts[i].active = false
  }
  respawnArcadeWave(1)
}

function respawnArcadeWave(wave: number): void {
  const speed = 42 + Math.min(85, wave * 12)
  for (let i = 0; i < arcadeState.targets.length; i++) {
    const tgt = arcadeState.targets[i]
    tgt.active = true
    tgt.x = 38 + i * 40
    tgt.y = 40 + (i % 2) * 26
    tgt.vx = wave % 2 === 0 ? -speed : speed
    tgt.kind = i % 3 === 0 ? 'clipboard' : i % 3 === 1 ? 'sponge' : 'sippy'
  }
}

const RPG_MOVES = [
  { label: 'BREAD HOOK', msg: 'A BAGEL SWINGS IN FROM THE RAFTERS!' },
  { label: 'STAMP IT', msg: 'THE STAMP IS STUCK TO THE BOSS!' },
  { label: 'JAM FLOOD', msg: 'THE MAIL CART IS STUCK IN JAM!' },
  { label: 'EXPRESS', msg: 'THE PIGEON DELIVERS A LEFT HOOK!' },
] as const

export function consoleStatus() {
  const { score, wave, playerX, rpgCursor, rpgBossHp } = arcadeState
  return { phase: arcadeState.phase, cartridge: getActiveCartridgeTitle(), score, wave, playerX, rpgCursor, rpgBossHp }
}

const held = new Set<string>()
const pulses = new Map<string, number>()

// Releasing a collaborator's button must never release the player's key.
export function pulseButton(key: 'left' | 'right' | 'fire') {
  window.clearTimeout(pulses.get(key))
  press(key, true)
  pulses.set(key, window.setTimeout(() => {
    pulses.delete(key)
    if (!held.has(key)) press(key, false)
  }, 180))
}

export function setArcadeInput(key: 'left' | 'right' | 'fire', down: boolean) {
  if (down) held.add(key)
  else held.delete(key)
  if (down || !pulses.has(key)) press(key, down)
}

function press(key: 'left' | 'right' | 'fire', down: boolean): void {
  const cartId = CONSOLE_CARTRIDGES[arcadeState.cartIndex].id
  if (key === 'left') {
    arcadeState.moveLeft = down
    if (down && cartId === 'ward-3am-rpg') {
      arcadeState.rpgCursor = (arcadeState.rpgCursor + RPG_MOVES.length - 1) % RPG_MOVES.length
      cableAudio.playButtonTactile(false)
    }
  } else if (key === 'right') {
    arcadeState.moveRight = down
    if (down && cartId === 'ward-3am-rpg') {
      arcadeState.rpgCursor = (arcadeState.rpgCursor + 1) % RPG_MOVES.length
      cableAudio.playButtonTactile(true)
    }
  } else if (key === 'fire') {
    arcadeState.boosting = down
    if (!down) return
    if (cartId === 'ward-3am-rpg') {
      const mv = RPG_MOVES[arcadeState.rpgCursor]
      arcadeState.rpgLastAttack = mv.msg
      arcadeState.rpgFlashSec = 0.45
      arcadeState.rpgBossHp = arcadeState.rpgBossHp <= 2500 ? 9999 : arcadeState.rpgBossHp - 3333
      arcadeState.score += 9999
      cableAudio.playRpgCritBonk()
      return
    }
    for (let i = 0; i < arcadeState.bolts.length; i++) {
      const b = arcadeState.bolts[i]
      if (!b.active) {
        b.active = true
        b.x = arcadeState.playerX
        b.y = 196
        cableAudio.playArcadeLaser()
        break
      }
    }
  }
}

export function consoleButton(action: 'up' | 'down' | 'left' | 'right' | 'fire' | 'menu') {
  if (action === 'menu' || arcadeState.phase === 'boot') {
    cableAudio.stopBroadcast()
    arcadeState.phase = 'menu'
    if (action === 'menu' || action === 'fire') return
  }
  if (arcadeState.phase === 'playing') {
    if (action === 'up' || action === 'down') arcadeState.phase = 'menu'
    else return pulseButton(action)
  }
  if (action === 'fire') {
    resetGame()
    arcadeState.phase = 'playing'
  } else cycleConsoleCartridge(action === 'up' || action === 'left' ? -1 : 1)
  cableAudio.playButtonTactile(true)
}

function renderDeck(ctx: CanvasRenderingContext2D) {
  ctx.save()
  ctx.fillStyle = '#170e30'
  ctx.fillRect(0, 0, 320, 240)
  ctx.textAlign = 'left'
  ctx.font = 'bold 19px monospace'
  ctx.fillStyle = '#ffde77'
  ctx.fillText('RambutanOS', 21, 35)
  ctx.font = 'bold 10px monospace'
  ctx.fillStyle = '#89ffdc'
  ctx.fillText('RF 03  /  GAME', 216, 33)
  CONSOLE_CARTRIDGES.forEach(({ title }, index) => {
    const y = 52 + index * 44
    const selected = arcadeState.cartIndex === index
    ctx.fillStyle = selected ? '#ffdc71' : '#342550'
    ctx.fillRect(20, y, 280, 38)
    ctx.fillStyle = selected ? '#221335' : '#fff3dc'
    ctx.font = 'bold 13px monospace'
    ctx.fillText((selected ? '> ' : '  ') + '0' + (index + 1) + '   ' + title, 28, y + 24)
  })
  ctx.font = 'bold 11px monospace'
  ctx.fillStyle = '#9df5e2'
  ctx.fillText('ARROWS  SELECT     ENTER / SPACE  PLAY', 26, 207)
  ctx.fillStyle = '#c6aedf'
  ctx.fillText('ESC  BACK TO TV', 26, 225)
  ctx.restore()
}

function renderMangosteenConsoleAndArcade(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  if (arcadeState.phase === 'boot') {
    if (arcadeState.bootStartSec < 0 || t < arcadeState.bootStartSec) arcadeState.bootStartSec = t
    const elapsed = t - arcadeState.bootStartSec
    if (!arcadeState.bootChimePlayed && elapsed < .2 && cableAudio.isEnabled()) {
      arcadeState.bootChimePlayed = true
      cableAudio.playConsoleColdBoot()
    }
    if (elapsed < RAMBUTAN_BOOT_DURATION_SEC) {
      ctx.save()
      renderRambutanBoot(ctx, w, h, elapsed, {
        kind: 'console', title: 'GAME DECK', subtitle: 'MANGOSTEEN-128', code: 'RF 03', accent: '#89ffdc',
      })
      ctx.restore()
      return
    }
    arcadeState.phase = 'menu'
  }
  if (arcadeState.phase === 'menu') return renderDeck(ctx)
  const dt = Math.min(0.05, Math.max(0.001, t - arcadeState.lastStepSec))
  arcadeState.lastStepSec = t
  const activeCart = CONSOLE_CARTRIDGES[arcadeState.cartIndex].id

  if (activeCart === 'long-blind') {
    renderJamExpress(ctx, w, h, t, dt)
    return
  }
  if (activeCart === 'ward-3am-rpg') {
    renderNightShiftRpg(ctx, w, h, t, dt, true)
    return
  }

  if (arcadeState.moveLeft) arcadeState.playerX = Math.max(24, arcadeState.playerX - 175 * dt)
  if (arcadeState.moveRight) arcadeState.playerX = Math.min(w - 24, arcadeState.playerX + 175 * dt)

  // Step targets & check wave bounce
  let hitEdge = false
  let anyAlive = false
  for (let i = 0; i < arcadeState.targets.length; i++) {
    const tgt = arcadeState.targets[i]
    if (!tgt.active) continue
    anyAlive = true
    tgt.x += tgt.vx * dt
    if (tgt.x < 22 || tgt.x > w - 22) hitEdge = true
  }
  if (hitEdge) {
    for (let i = 0; i < arcadeState.targets.length; i++) {
      const tgt = arcadeState.targets[i]
      tgt.vx = -tgt.vx
      tgt.y = Math.min(156, tgt.y + 8)
    }
  }
  if (!anyAlive) {
    arcadeState.wave++
    respawnArcadeWave(arcadeState.wave)
  }

  // Step bolts & check AABB hits against clipboards / sponge cars / sippy cups
  for (let i = 0; i < arcadeState.bolts.length; i++) {
    const b = arcadeState.bolts[i]
    if (!b.active) continue
    b.y -= 280 * dt
    if (b.y < 14) {
      b.active = false
      continue
    }
    for (let j = 0; j < arcadeState.targets.length; j++) {
      const tgt = arcadeState.targets[j]
      if (!tgt.active) continue
      if (Math.abs(b.x - tgt.x) < 16 && Math.abs(b.y - tgt.y) < 14) {
        tgt.active = false
        b.active = false
        arcadeState.score += 100
        cableAudio.playArcadeBonk()
        break
      }
    }
  }

  // Render crisp Arcade Starfield + Scoreboard
  ctx.fillStyle = '#090d1e'
  ctx.fillRect(0, 0, w, h)

  // Perspective neon C12 grid floor
  ctx.strokeStyle = '#1e3a8a'
  ctx.lineWidth = 1
  for (let gx = -80; gx <= w + 80; gx += 32) {
    ctx.beginPath()
    ctx.moveTo(160 + (gx - 160) * 0.25, 168)
    ctx.lineTo(gx, h)
    ctx.stroke()
  }
  // Top Arcade HUD
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(0, 0, w, 20)
  ctx.fillStyle = '#4ade80'
  ctx.font = 'bold 10px monospace'
  ctx.fillText(`1UP ${String(arcadeState.score).padStart(6, '0')}`, 10, 14)
  ctx.fillStyle = '#f472b6'
  ctx.fillText(`WAVE ${arcadeState.wave}`, 136, 14)
  ctx.fillStyle = '#38bdf8'
  ctx.fillText('A/D+SPC | C:CART R:BOOT', 176, 14)

  // Draw Invading Postal Clipboards, Sponge Cars & Purple Sippy Cups
  for (let i = 0; i < arcadeState.targets.length; i++) {
    const tgt = arcadeState.targets[i]
    if (!tgt.active) continue
    const tx = Math.round(tgt.x)
    const ty = Math.round(tgt.y)
    if (tgt.kind === 'clipboard') {
      ctx.fillStyle = '#a3e635'
      ctx.fillRect(tx - 10, ty - 11, 20, 22)
      ctx.fillStyle = '#365314'
      ctx.fillRect(tx - 5, ty - 13, 10, 4)
      ctx.fillStyle = '#0f172a'
      ctx.font = 'bold 7px monospace'
      ctx.fillText('PO', tx - 5, ty + 3)
    } else if (tgt.kind === 'sponge') {
      ctx.fillStyle = '#fde047'
      ctx.fillRect(tx - 13, ty - 8, 26, 16)
      ctx.fillStyle = '#ca8a04'
      ctx.fillRect(tx - 8, ty - 4, 4, 4)
      ctx.fillRect(tx + 3, ty + 1, 4, 4)
    } else {
      ctx.fillStyle = '#a855f7'
      ctx.fillRect(tx - 8, ty - 9, 16, 18)
      ctx.fillStyle = '#e9d5ff'
      ctx.fillRect(tx - 10, ty - 11, 20, 4)
    }
  }

  // Draw Fired Golden o7 Bolts
  ctx.fillStyle = '#facc15'
  for (let i = 0; i < arcadeState.bolts.length; i++) {
    const b = arcadeState.bolts[i]
    if (!b.active) continue
    ctx.fillRect(Math.round(b.x) - 2, Math.round(b.y) - 8, 4, 12)
  }

  // Draw Player Ship: Spiky Crimson Rambutan Starfighter at y = 204
  const px = Math.round(arcadeState.playerX)
  ctx.fillStyle = '#e11d48'
  ctx.beginPath()
  ctx.moveTo(px, 190)
  ctx.lineTo(px - 16, 212)
  ctx.lineTo(px + 16, 212)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#38bdf8'
  ctx.fillRect(px - 4, 198, 8, 8)
}

const JAM_STOPS = [
  { name: 'APRICOT', open: true, color: '#f59e0b' },
  { name: 'BLUEBERRY', open: true, color: '#38bdf8' },
  { name: 'RHUBARB', open: true, color: '#fb7185' },
  { name: 'GOOSEBERRY', open: true, color: '#22c55e' },
  { name: 'PINEAPPLE', open: true, color: '#facc15' },
  { name: 'PLUM', open: false, color: '#a855f7' },
  { name: 'TOAST', open: false, color: '#38bdf8' },
  { name: 'MARMALADE', open: false, color: '#eab308' },
] as const

function renderJamExpress(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  dt: number,
): void {
  const speedMps = arcadeState.boosting ? 95 : 52
  arcadeState.highwayZ += speedMps * dt
  if (arcadeState.moveLeft) arcadeState.playerX = Math.max(88, arcadeState.playerX - 135 * dt)
  if (arcadeState.moveRight) arcadeState.playerX = Math.min(w - 88, arcadeState.playerX + 135 * dt)

  // Clear-air desert dusk sky (ZERO FOG!)
  ctx.fillStyle = '#1e1b4b'
  ctx.fillRect(0, 0, w, 96)
  ctx.fillStyle = '#312e81'
  ctx.fillRect(0, 62, w, 34)

  // Sun on the +Z horizon
  ctx.fillStyle = '#fb923c'
  ctx.beginPath()
  ctx.arc(160, 88, 22, Math.PI, 0)
  ctx.fill()

  // Seamless [-144, +144] Desert Floor (NO X=0 SEAM!)
  ctx.fillStyle = '#78350f'
  ctx.fillRect(0, 96, w, h - 96)

  // Perspective +Z Straight Highway Trapezoid (0.00 deg drift!)
  ctx.fillStyle = '#334155'
  ctx.beginPath()
  ctx.moveTo(146, 96)
  ctx.lineTo(174, 96)
  ctx.lineTo(278, h)
  ctx.lineTo(42, h)
  ctx.closePath()
  ctx.fill()

  // White highway shoulder stripes
  ctx.strokeStyle = '#f8fafc'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(147, 96)
  ctx.lineTo(48, h)
  ctx.moveTo(173, 96)
  ctx.lineTo(272, h)
  ctx.stroke()

  // Perspective scrolling yellow centerline dashes
  ctx.fillStyle = '#facc15'
  for (let i = 0; i < 7; i++) {
    const u = (i / 7 + arcadeState.highwayZ * 0.025) % 1
    const p = u * u
    const y = 96 + p * (h - 96)
    const dh = Math.max(2, p * 18)
    const dw = Math.max(1, p * 4)
    ctx.fillRect(160 - dw * 0.5, y, dw, dh)
  }

  // Roadside jam stands
  const baseSlot = Math.floor(arcadeState.highwayZ / 32)
  for (let k = 4; k >= 0; k--) {
    const slot = baseSlot + k
    const slotZ = (slot + 1) * 32 - arcadeState.highwayZ
    if (slotZ <= 1 || slotZ > 160) continue
    const persp = Math.min(1.15, 22 / slotZ)
    const screenY = 96 + persp * 105
    const roadLeftX = 160 - (14 + persp * 112)
    const bbW = Math.max(16, 62 * persp)
    const bbH = Math.max(11, 38 * persp)
    const bbX = roadLeftX - bbW - 4 * persp
    const bbY = screenY - bbH - 12 * persp

    const stand = JAM_STOPS[slot % JAM_STOPS.length]

    // Open stands have a golden beacon.
    if (stand.open) {
      ctx.fillStyle = 'rgba(245, 158, 11, 0.35)'
      ctx.fillRect(bbX + bbW * 0.38, 18, Math.max(2, bbW * 0.24), screenY - 18)
    }

    // Gantry legs
    ctx.fillStyle = '#64748b'
    ctx.fillRect(bbX + bbW * 0.2, bbY + bbH, Math.max(1, 2 * persp), 12 * persp)
    ctx.fillRect(bbX + bbW * 0.75, bbY + bbH, Math.max(1, 2 * persp), 12 * persp)

    // Road sign
    ctx.fillStyle = '#09090b'
    ctx.fillRect(bbX, bbY, bbW, bbH)
    ctx.strokeStyle = stand.open ? '#facc15' : stand.color
    ctx.lineWidth = Math.max(1, 2 * persp)
    ctx.strokeRect(bbX, bbY, bbW, bbH)

    if (persp > 0.36) {
      ctx.fillStyle = '#ffffff'
      ctx.font = `bold ${Math.max(6, Math.round(8 * persp))}px monospace`
      ctx.fillText(`#${slot + 1}`, bbX + 3, bbY + Math.max(7, 10 * persp))
      ctx.fillStyle = stand.color
      ctx.fillText(stand.name, bbX + 3, bbY + Math.max(14, 21 * persp))
      if (stand.open && persp > 0.55) {
        ctx.fillStyle = '#fde047'
        ctx.fillText('OPEN LATE', bbX + 3, bbY + Math.max(21, 32 * persp))
      }
    }
  }

  // Delivery car with twin boosters
  const cx = Math.round(arcadeState.playerX)
  const cy = 198
  // Symmetric tires (x_L === -x_R, y_L === y_R!)
  ctx.fillStyle = '#09090b'
  ctx.fillRect(cx - 26, cy - 4, 8, 15)
  ctx.fillRect(cx + 18, cy - 4, 8, 15)
  // Low wide crimson supercar body
  ctx.fillStyle = '#e11d48'
  ctx.fillRect(cx - 22, cy - 10, 44, 18)
  ctx.fillStyle = '#38bdf8'
  ctx.fillRect(cx - 14, cy - 16, 28, 7)
  // Tail lights + Twin Cyan ThrustPropeller Rocket Flames on SPACE!
  ctx.fillStyle = '#fef08a'
  ctx.fillRect(cx - 19, cy - 6, 7, 4)
  ctx.fillRect(cx + 12, cy - 6, 7, 4)
  if (arcadeState.boosting) {
    const flame = 8 + Math.floor((Math.sin(t * 45) * 0.5 + 0.5) * 10)
    ctx.fillStyle = '#38bdf8'
    ctx.fillRect(cx - 11, cy + 8, 6, flame)
    ctx.fillRect(cx + 5, cy + 8, 6, flame)
  }

  // Top Highway Telemetry Bar
  ctx.fillStyle = '#020617'
  ctx.fillRect(0, 0, w, 20)
  const mph = Math.round(speedMps * 2.237)
  ctx.fillStyle = '#4ade80'
  ctx.font = 'bold 9px monospace'
  ctx.fillText(`JAM EXPRESS   EXIT ${baseSlot + 1}`, 6, 13)
  ctx.fillStyle = '#fde047'
  ctx.fillText(`${mph} MPH`, 180, 13)

  ctx.fillStyle = 'rgba(2, 6, 23, 0.82)'
  ctx.fillRect(0, h - 15, w, 15)
  ctx.fillStyle = '#a5f3fc'
  ctx.font = 'bold 8px monospace'
  ctx.fillText('JAM EXPRESS // A/D:LANE  SPACE:ROCKET  C:NEXT CART', 10, h - 5)
}

// Night Shift RPG (playable on AV-1 Cart 3 AND auto-battle on CH 66!)
function renderNightShiftRpg(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  dt: number,
  interactive: boolean,
): void {
  arcadeState.rpgFlashSec = Math.max(0, arcadeState.rpgFlashSec - dt)

  // Pulse the -63 cents Bb1 (56.19 Hz vs 60 Hz) fridge-ballast warble every 1.4s when tuned here
  if (t - arcadeState.lastBallastSec > 1.4) {
    arcadeState.lastBallastSec = t
    cableAudio.playWardFridgeBallast(1.35)
  }

  // Auto-play crit hits on CH 66 TV broadcast mode
  if (!interactive) {
    const autoBeat = Math.floor(t / 3.4)
    const phase = t % 3.4
    arcadeState.rpgCursor = autoBeat % RPG_MOVES.length
    if (phase < 0.12) {
      arcadeState.rpgFlashSec = 0.25
      arcadeState.rpgLastAttack = RPG_MOVES[arcadeState.rpgCursor].msg
    }
  }

  // Sorting room ceiling and floor
  const flashHit = arcadeState.rpgFlashSec > 0
  ctx.fillStyle = flashHit ? '#701a75' : '#262912'
  ctx.fillRect(0, 0, w, 132)

  ctx.fillStyle = '#eab308'
  ctx.fillRect(16, 12, 64, 5)
  ctx.fillRect(w - 80, 12, 64, 5)

  // Checkerboard Bayer-dithered green/chartreuse slime floor (128..240)
  ctx.fillStyle = '#14330b'
  ctx.fillRect(0, 132, w, h - 132)
  ctx.fillStyle = '#3f6212'
  for (let y = 132; y < 182; y += 6) {
    const shift = ((y / 6) | 0) % 2 === 0 ? 0 : 6
    for (let x = shift; x < w; x += 12) {
      ctx.fillRect(x, y, 6, 3)
    }
  }

  // Night clerk at the sorting desk
  const bossShake = flashHit ? Math.sin(t * 70) * 7 : Math.sin(t * 2.4) * 2
  const bx = 166 + bossShake
  const by = 88

  ctx.save()
  ctx.translate(bx, by)
  // Hulking patchwork corporate flesh-golem silhouette
  ctx.fillStyle = flashHit ? '#f43f5e' : '#9f7a72'
  ctx.beginPath()
  ctx.moveTo(-66, 56)
  ctx.lineTo(-54, -36)
  ctx.lineTo(0, -56)
  ctx.lineTo(56, -34)
  ctx.lineTo(68, 56)
  ctx.closePath()
  ctx.fill()

  drawPostCap(ctx, -57)
  ctx.fillStyle = '#d6b4ab'
  ctx.fillRect(-20, -57, 40, 26)
  ctx.fillStyle = '#450a0a'
  ctx.fillRect(-13, -40, 26, 6)

  // Sorting labels
  const boards = [
    { x: -44, y: -24, t1: 'AIR', t2: 'MAIL' },
    { x: 12, y: -24, t1: 'THIS END', t2: 'UP' },
    { x: -38, y: 8, t1: 'FRAGILE', t2: 'CRUST' },
    { x: 14, y: 8, t1: 'POSTAGE', t2: 'DUE' },
  ]
  for (const b of boards) {
    ctx.fillStyle = '#d6d3d1'
    ctx.fillRect(b.x, b.y, 34, 26)
    ctx.strokeStyle = '#57534e'
    ctx.strokeRect(b.x, b.y, 34, 26)
    ctx.fillStyle = '#0f172a'
    ctx.font = 'bold 6px monospace'
    ctx.fillText(b.t1, b.x + 2, b.y + 10)
    ctx.fillText(b.t2, b.x + 2, b.y + 19)
  }

  // Parcel scanner
  ctx.fillStyle = '#f472b6'
  ctx.fillRect(-78, 12, 34, 26)
  ctx.fillStyle = '#09090b'
  ctx.fillRect(-75, 15, 28, 16)
  ctx.fillStyle = '#f8fafc'
  ctx.font = '5px monospace'
  ctx.fillText('Parcel', -73, 22)
  ctx.fillText('missing', -74, 28)

  // Night shift coffee
  ctx.fillStyle = '#ec4899'
  ctx.fillRect(46, 10, 28, 6)
  ctx.fillStyle = '#f1f5f9'
  ctx.fillRect(48, 16, 24, 26)
  ctx.fillStyle = '#0f172a'
  ctx.font = 'bold 6px monospace'
  ctx.fillText('DECAF', 50, 28)
  ctx.fillText(':)', 56, 36)
  ctx.restore()

  if (flashHit) {
    ctx.fillStyle = '#fde047'
    ctx.font = 'bold 16px monospace'
    ctx.fillText('9,999 CRITICAL!!', 92, 46)
  }

  // Sorting desk readout
  ctx.fillStyle = '#ef4444'
  ctx.font = 'bold 7px monospace'
  ctx.fillText('NIGHT WINDOW OPEN', 104, 11)

  // Command menu and dialogue box
  ctx.fillStyle = '#070b24'
  ctx.fillRect(6, 172, 112, 62)
  ctx.strokeStyle = '#94a3b8'
  ctx.lineWidth = 2
  ctx.strokeRect(6, 172, 112, 62)

  ctx.font = 'bold 8px monospace'
  for (let i = 0; i < RPG_MOVES.length; i++) {
    const sel = arcadeState.rpgCursor === i
    ctx.fillStyle = sel ? '#fde047' : '#e2e8f0'
    ctx.fillText(`${sel ? '>' : ' '} ${RPG_MOVES[i].label}`, 11, 185 + i * 12)
  }

  ctx.fillStyle = '#070b24'
  ctx.fillRect(124, 172, w - 130, 62)
  ctx.strokeRect(124, 172, w - 130, 62)
  ctx.fillStyle = '#86efac'
  ctx.font = 'bold 8px monospace'
  ctx.fillText(`BOSS HP: ${arcadeState.rpgBossHp}/9999`, 130, 185)
  ctx.fillStyle = '#f8fafc'
  drawCaption(ctx, arcadeState.rpgLastAttack, 130, 201, 12, 34)
  ctx.fillStyle = '#38bdf8'
  ctx.font = '7px monospace'
  ctx.fillText(interactive ? 'A/D:SELECT  SPACE:BONK  C:CART' : 'CH 66 // NIGHT SHIFT', 130, 227)
}

// CH 24: 16-Bob Hallway Mach Pendulum Wave (| | | -> 2AM Sine -> 3AM Aliasing Skip -> 4AM Sine -> 4:47 CRACK!)
function renderPendulumWaveChannel(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
): void {
  const T_REVIVAL = 32.0
  const cycleIdx = Math.floor(t / T_REVIVAL)
  const u = (t % T_REVIVAL) / T_REVIVAL // 0 -> 1 revival phase!

  if (u < 0.04 && cycleIdx !== arcadeState.lastCrackCycle) {
    arcadeState.lastCrackCycle = cycleIdx
    cableAudio.playPendulumCrack()
  }

  ctx.fillStyle = '#060919'
  ctx.fillRect(0, 0, w, h)

  // Perspective Hallway Ceiling Beam & Floor Rails
  ctx.strokeStyle = '#1e3a8a'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(40, 26)
  ctx.lineTo(160, 48)
  ctx.lineTo(280, 26)
  ctx.moveTo(22, 192)
  ctx.lineTo(160, 120)
  ctx.lineTo(298, 192)
  ctx.stroke()

  // Unplugged "3AM BOT CANDY MAGNET" sitting bypassed under the zero-crossing!
  ctx.fillStyle = '#27272a'
  ctx.fillRect(138, 174, 44, 12)
  ctx.fillStyle = '#ef4444'
  ctx.font = 'bold 7px monospace'
  ctx.fillText('MAGNET:OFF', 140, 183)

  // 16 Graded-Length Pendulums: theta_n(t) = A * cos(2*pi * (N0 + n) * u)
  const BOBS = 16
  const N0 = 12
  const rainbow = ['#fb7185', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#818cf8', '#e879f9']
  for (let n = BOBS - 1; n >= 0; n--) {
    const depth = n / (BOBS - 1) // 0 = front (large), 1 = far down hallway
    const scale = 1.0 - depth * 0.58
    const pivotX = 160
    const pivotY = 28 + depth * 22
    const stringLen = 132 - depth * 56
    const freq = N0 + n
    const theta = 0.62 * Math.cos(Math.PI * 2 * freq * u)
    const bobX = pivotX + Math.sin(theta) * stringLen * 1.15
    const bobY = pivotY + Math.cos(theta) * stringLen

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(pivotX, pivotY)
    ctx.lineTo(bobX, bobY)
    ctx.stroke()

    ctx.fillStyle = rainbow[n % rainbow.length]
    ctx.beginPath()
    ctx.arc(bobX, bobY, Math.max(3.2, 7.5 * scale), 0, Math.PI * 2)
    ctx.fill()
  }

  // Phase Readout Banner
  let phaseLabel = '| | |  4:47 CRACK! EXACT REVIVAL LOCK!'
  let phaseCol = '#4ade80'
  if (u >= 0.06 && u < 0.32) {
    phaseLabel = '\\ / \\ /  2AM TRAVELING SINUSOID'
    phaseCol = '#38bdf8'
  } else if (u >= 0.32 && u < 0.68) {
    phaseLabel = '/|\\//\\  3AM ALIASING (ZERO BRAKING!)'
    phaseCol = '#fbbf24'
  } else if (u >= 0.68 && u < 0.94) {
    phaseLabel = '\\ / \\ /  4AM MIRROR SINUSOID'
    phaseCol = '#c084fc'
  }

  ctx.fillStyle = '#020617'
  ctx.fillRect(8, 196, w - 16, 38)
  ctx.strokeStyle = phaseCol
  ctx.lineWidth = 2
  ctx.strokeRect(8, 196, w - 16, 38)
  ctx.fillStyle = phaseCol
  ctx.font = 'bold 9px monospace'
  ctx.fillText(phaseLabel, 14, 211)
  ctx.fillStyle = '#cbd5e1'
  ctx.font = '8px monospace'
  ctx.fillText(`PHASE u = ${u.toFixed(3)}  |  KIN, NOT CLONE (w_n = sqrt(g/L_n))`, 14, 225)
}

const PEAR_TESTIMONY = [
  'THE WITNESS SAW A PAIR LEAVING THE BAKERY.',
  'THEN WHY IS THERE ONLY ONE SUSPECT?',
  'YOUR HONOR, I SAID A PEAR.',
  'LET THE RECORD SHOW THE DIFFERENCE.',
  'THE COURT REPORTER HAS RESIGNED.',
  'EXHIBIT B IS A NAPKIN WITH A TINY ALIBI.',
  'THE PEAR CLAIMS IT WAS AT THE LIBRARY, RIPENING.',
  'A PAIR OF SOCKS CANNOT TESTIFY. THEY ARE SOCKS.',
  'OBJECTION. THE PEAR IS LEADING THE WITNESS.',
  'YOUR HONOR, THE DANISH LEFT A CRUMB TRAIL TO LUNCH.',
  'I SWEAR I SAW TWO. THEN I BLINKED. THEN I SAW FRUIT.',
  'THE BAILIFF HAS CONFISCATED A SUSPICIOUS STEM.',
  'PLEASE SPEAK INTO THE PEAR. THE MICROPHONE IS A PEAR.',
  'THE DEFENSE REQUESTS A RECESS FOR SNACK AND DIGNITY.',
  'LET THE RECORD SHOW THE PEAR NODDED, THEN DENIED NODDING.',
  'A PAIR OF GLASSES WAS FOUND. THEY BELONG TO THE JUDGE.',
  'THE JURY ASKED IF A PEAR CAN BE A PAIR IF IT BRINGS A FRIEND.',
  'FRIENDS ARE NOT EVIDENCE. FRIENDS ARE FRIENDS.',
  'THE MISSING DANISH SENT A POSTCARD FROM THE BREAK ROOM.',
  'CROSS EXAMINE THE CRUMB. THE CRUMB HAS NOTES.',
  'YOUR HONOR, I OBJECT TO THE WORD PAIR ON PRINCIPLE.',
  'OVERRULED. THE WORD MAY SIT IN THE BACK AND BE QUIET.',
  'THE PEAR WOULD LIKE IT KNOWN THAT IT HAS NEVER BEEN A PAIR.',
  'THE PAIR WOULD LIKE IT KNOWN THAT IT HAS NEVER BEEN A PEAR.',
  'COURT IS ADJOURNED UNTIL SOMEBODY FINDS THE DANISH OR A SPOON.',
  'ALL RISE. EXCEPT THE PEAR. THE PEAR MAY ROLL.',
  'FINAL NOTE: SPELLING COUNTS. FRUIT COUNTS. PAIRS COUNT TWICE.',
  'CASE CLOSED. THE BAKERY IS OPEN. PLEASE BUY A PEAR, NOT A PAIR.',
  'THE GAVEL IS A BREADSTICK. COURT IS STILL IN SESSION.',
]

// CH 77. A courtroom sketch with a very nervous witness.
function renderPearCourt(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  silent: boolean,
): void {
  const idx = cableAudio.dialogueBeat(t, 4.4, silent) % PEAR_TESTIMONY.length
  const line = PEAR_TESTIMONY[idx]
  const mouth = cableAudio.stepDialogue(`court_${idx}`, line, 'rambutan', t, silent)
  ctx.fillStyle = '#160f23'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#6a3535'
  ctx.fillRect(10, 12, w - 20, 152)
  ctx.fillStyle = '#4b2430'
  for (let x = 12; x <= 300; x += 24) ctx.fillRect(x, 12, 3, 152)
  ctx.fillStyle = '#28192d'
  ctx.fillRect(18, 18, w - 36, 20)
  ctx.fillStyle = '#fde68a'
  ctx.font = 'bold 10px monospace'
  ctx.fillText('PEAR COURT     /     THE MISSING DANISH', 39, 32)

  ctx.save()
  ctx.translate(160, 100 + Math.sin(t * 3) * 2)
  ctx.fillStyle = '#b2c84d'
  ctx.beginPath()
  ctx.moveTo(-15, -24)
  ctx.bezierCurveTo(-11, -45, 11, -45, 15, -24)
  ctx.bezierCurveTo(19, -7, 38, -1, 35, 19)
  ctx.bezierCurveTo(32, 48, -32, 48, -35, 19)
  ctx.bezierCurveTo(-38, -1, -19, -7, -15, -24)
  ctx.fill()
  ctx.fillStyle = '#42221e'
  ctx.fillRect(-2, -49, 5, 13)
  ctx.fillStyle = '#6ba05b'
  ctx.beginPath()
  ctx.ellipse(10, -45, 12, 5, -0.35, 0, Math.PI * 2)
  ctx.fill()
  const glance = Math.sin(t * 2) * 3
  ctx.fillStyle = '#21142b'
  ctx.fillRect(-12 + glance, -8, 5, 8)
  ctx.fillRect(7 + glance, -8, 5, 8)
  ctx.fillRect(-6, 9, 12, 2 + mouth * 7)
  ctx.restore()

  ctx.fillStyle = '#372035'
  ctx.fillRect(78, 132, 164, 32)
  ctx.fillStyle = '#d78f52'
  ctx.fillRect(74, 130, 172, 6)
  ctx.fillStyle = '#fde68a'
  ctx.font = 'bold 10px monospace'
  ctx.fillText('EXHIBIT A', 133, 153)
  ctx.fillStyle = '#160f23'
  ctx.fillRect(18, 61, 77, 22)
  ctx.fillRect(225, 61, 77, 22)
  ctx.fillStyle = idx < 2 ? '#ffdb89' : '#c3b7cd'
  ctx.fillText('A PAIR?', 35, 76)
  ctx.fillStyle = idx < 2 ? '#c3b7cd' : '#ffdb89'
  ctx.fillText('A PEAR!', 241, 76)

  // Court transcript
  ctx.fillStyle = '#020617'
  ctx.fillRect(8, 172, w - 16, 60)
  ctx.strokeStyle = '#38bdf8'
  ctx.strokeRect(8, 172, w - 16, 60)
  ctx.fillStyle = '#38bdf8'
  ctx.font = 'bold 9px monospace'
  ctx.fillText('COURT TRANSCRIPT', 14, 186)
  ctx.fillStyle = '#f8fafc'
  ctx.font = 'bold 8px monospace'
  drawCaption(ctx, line, 14, 202, 14)
}

// CH 41: ANT-47 — Real Local Neural Model "Trained on 47 Genuine Fake Fruit Breakfasts!"
// Runs live forward passes through `/ant-47.weights.json` (136,424 int8-quantized weights,
// 195 -> 20 tanh -> 56 SiLU -> 2,304 RGB sigmoid, trained to 37.07 dB PSNR on 47 breakfasts!)
let lastAnt47Slot = -1

function renderStrangeTimeFruitsChannel(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  silent: boolean,
): void {
  if (renderDiner(ctx, t, silent)) return
  const model = ant47Runtime.getModel()
  const out = ant47Runtime.renderBroadcastBreakfast(t, 3.2, 1.2)

  // Deep midnight-indigo Ant diner CRT backdrop
  ctx.fillStyle = '#05040c'
  ctx.fillRect(0, 0, w, h)

  // Top Header Bar
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(0, 0, w, 19)
  ctx.fillStyle = '#00f5d4'
  ctx.font = 'bold 9px monospace'
  ctx.fillText('ANT-47 // 47 GENUINE FAKE FRUIT BREAKFASTS!', 8, 13)
  ctx.fillStyle = '#facc15'
  ctx.fillText(model ? `${model.finalPsnrDb.toFixed(1)}dB` : 'LOAD', w - 40, 13)

  const vx = 10
  const vy = 24
  const vw = 192
  const vh = 144

  if (out.canvas && out.entryA && model) {
    const activeEntry = out.morphAlpha > 0.5 && out.entryB ? out.entryB : out.entryA
    const intro = `ANT FORTY SEVEN SERVING BREAKFAST NUMBER ${activeEntry.index + 1}!`
    const dish = activeEntry.name.toUpperCase() + '!'
    cableAudio.stepDialogue(`ant47_${activeEntry.index}`, intro + ' ' + dish, 'pitchman', t, silent)

    if (!silent && lastAnt47Slot !== activeEntry.index) {
      lastAnt47Slot = activeEntry.index
      cableAudio.playButtonTactile(true)
    }

    // Crisp nearest-neighbor 6x upscale of live neural-decoded 32x24 RGB555 plate!
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(out.canvas, vx, vy, vw, vh)

    // Bezel glows magenta during latent-space morph, cyan when locked on a dish!
    const isMorphing = out.morphAlpha > 0.02 && out.morphAlpha < 0.98
    ctx.strokeStyle = isMorphing ? '#ff2a85' : '#00f5d4'
    ctx.lineWidth = 2
    ctx.strokeRect(vx, vy, vw, vh)

    // Overlay badge inside viewport: Slot #/47 + ANSI Key + Time + Resolution
    ctx.fillStyle = 'rgba(5, 4, 12, 0.84)'
    ctx.fillRect(vx + 4, vy + 4, 140, 13)
    ctx.fillStyle = '#fde047'
    ctx.font = 'bold 8px monospace'
    ctx.fillText(
      `#${String(activeEntry.index + 1).padStart(2, '0')}/47 [${activeEntry.key.toUpperCase()}] ${activeEntry.time} ${ANT47_W}x${ANT47_H}`,
      vx + 7,
      vy + 13,
    )

    if (isMorphing) {
      ctx.fillStyle = 'rgba(255, 42, 133, 0.88)'
      ctx.fillRect(vx + vw - 70, vy + vh - 15, 66, 12)
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 7px monospace'
      ctx.fillText(`LATENT ${Math.round(out.morphAlpha * 100)}%`, vx + vw - 66, vy + vh - 6)
    }

    // Latent morph progress bar under viewport
    ctx.fillStyle = '#1e293b'
    ctx.fillRect(vx, vy + vh + 3, vw, 6)
    ctx.fillStyle = isMorphing ? '#ff2a85' : '#00f5d4'
    ctx.fillRect(
      vx,
      vy + vh + 3,
      Math.round(vw * (isMorphing ? out.morphAlpha : (activeEntry.index + 1) / 47)),
      6,
    )

    // Right Panel: Real Trained Model Telemetry — Z_20 Latent Neurons + Real AdamW Loss Curve!
    const rx = 210
    const ry = 24
    ctx.fillStyle = '#0b1020'
    ctx.fillRect(rx, ry, 100, 153)
    ctx.strokeStyle = '#334155'
    ctx.lineWidth = 1
    ctx.strokeRect(rx, ry, 100, 153)

    ctx.fillStyle = '#38bdf8'
    ctx.font = 'bold 7px monospace'
    ctx.fillText('LOCAL WEIGHTS LIVE', rx + 6, ry + 11)
    ctx.fillStyle = '#94a3b8'
    ctx.font = '6px monospace'
    ctx.fillText(`${(model.paramCount / 1000).toFixed(1)}K INT8 PARAMS`, rx + 6, ry + 20)
    ctx.fillText(`MSE ${model.finalMse.toFixed(5)} (${model.epochs}ep)`, rx + 6, ry + 28)

    // Live 20-D latent vector `z in [-1, 1]^20` bar readout
    ctx.fillStyle = '#a3e635'
    ctx.font = 'bold 7px monospace'
    ctx.fillText('LATENT Z[0..19]', rx + 6, ry + 40)
    const zVec = ant47Runtime.getLatentView()
    const midX = rx + 50
    for (let i = 0; i < 20; i++) {
      const zv = zVec[i] ?? 0
      const by = ry + 44 + i * 3
      ctx.fillStyle = '#1e293b'
      ctx.fillRect(rx + 6, by, 88, 2)
      const bw = Math.round(Math.abs(zv) * 42)
      ctx.fillStyle = zv >= 0 ? '#00f5d4' : '#ff2a85'
      ctx.fillRect(zv >= 0 ? midX : midX - bw, by, Math.max(1, bw), 2)
    }

    // Real AdamW Training Loss Sparkline (Epoch 1 -> 240)!
    ctx.fillStyle = '#fde047'
    ctx.font = 'bold 7px monospace'
    ctx.fillText('TRAIN LOSS CURVE', rx + 6, ry + 116)
    const lx = rx + 6
    const ly = ry + 120
    const lw = 88
    const lh = 26
    ctx.fillStyle = '#020617'
    ctx.fillRect(lx, ly, lw, lh)
    ctx.strokeStyle = '#334155'
    ctx.strokeRect(lx, ly, lw, lh)

    const hist = model.lossHistory
    if (hist.length > 1) {
      const maxMse = Math.max(0.001, hist[0].mse)
      ctx.strokeStyle = '#4ade80'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      for (let i = 0; i < hist.length; i++) {
        const px = lx + 2 + (i / (hist.length - 1)) * (lw - 4)
        const py = ly + lh - 2 - (hist[i].mse / maxMse) * (lh - 5)
        if (i === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.stroke()
    }

    // Bottom Diner Menu Board + Controls
    ctx.fillStyle = '#090d1a'
    ctx.fillRect(10, 183, w - 20, 49)
    ctx.strokeStyle = isMorphing ? '#ff2a85' : '#facc15'
    ctx.lineWidth = 1
    ctx.strokeRect(10, 183, w - 20, 49)

    ctx.fillStyle = '#f8fafc'
    ctx.font = 'bold 8px monospace'
    ctx.fillText(intro, 15, 194, 290)
    ctx.fillStyle = '#fde047'
    ctx.font = 'bold 9px monospace'
    ctx.fillText(dish, 15, 205, 290)
    ctx.fillStyle = '#38bdf8'
    ctx.font = 'bold 7px monospace'
    ctx.fillText(`TOKENS: ${activeEntry.tags.join(' | ').toUpperCase()}`, 15, 216, 290)
    ctx.fillStyle = '#a3e635'
    ctx.font = 'bold 7px monospace'
    const modeTag = ant47Runtime.getMorphState().pinned
      ? 'A/D:PICK  SPACE:AUTO  ENTER:TALK  ESC:EAT TV'
      : 'AUTO-MORPH  A/D:PICK  ENTER:TALK  ESC:EAT TV'
    ctx.fillText(modeTag, 15, 227)
  } else {
    // Loading state while fetching /ant-47.weights.json
    ctx.fillStyle = '#0b1020'
    ctx.fillRect(vx, vy, vw, vh)
    ctx.strokeStyle = '#00f5d4'
    ctx.strokeRect(vx, vy, vw, vh)
    ctx.fillStyle = '#00f5d4'
    ctx.font = 'bold 10px monospace'
    ctx.fillText('HYDRATING ANT-47 WEIGHTS...', vx + 14, vy + 76)
  }
}

// ----------------------------------------------------------------------------
// CH 42: FOOD YUM TV — 1-Pixel Random RGB Inference Telephone Loop
// Samples 1 random pixel from the current 32x24 ant-47 frame, maps its RGB
// to one of the 47 breakfasts, warps ant-47 toward it, and shouts the guess!
// ----------------------------------------------------------------------------
const foodYumState = {
  lastStepBucket: -1,
  pxX: 16,
  pxY: 12,
  r: 180,
  g: 120,
  b: 90,
  currentIdx: 7,
  prevIdx: 0,
  chain: ['LYCHEE PARFAIT', 'MANGOSTEEN', 'WAFFLE', 'CROISSANT'] as string[],
}

function renderFoodYumTelephoneChannel(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  _inStatic: boolean,
): void {
  ant47Runtime.ensureLoaded()

  ctx.fillStyle = '#0b0816'
  ctx.fillRect(0, 0, w, h)

  // Header
  ctx.fillStyle = '#18102b'
  ctx.fillRect(0, 0, w, 24)
  ctx.fillStyle = '#ff6b9d'
  ctx.font = 'bold 10px monospace'
  ctx.fillText('FOOD YUM TV // 1-PX INFERENCE TELEPHONE', 10, 15)

  const bucket = Math.floor(t / 1.35)
  const model = ant47Runtime.getModel()
  if (model && bucket !== foodYumState.lastStepBucket) {
    foodYumState.lastStepBucket = bucket
    ant47Runtime.encodePromptIntoZ(model.breakfasts[foodYumState.currentIdx].name)
    ant47Runtime.decodeCurrentZToCanvas(false)
    const pixels = ant47Runtime.getPixelView()
    const rx = (bucket * 13 + Math.floor(t * 7)) % 32
    const ry = (bucket * 7 + Math.floor(t * 11)) % 24
    foodYumState.pxX = rx
    foodYumState.pxY = ry
    if (pixels) {
      const offset = (ry * ANT47_W + rx) * 4
      foodYumState.r = pixels[offset]
      foodYumState.g = pixels[offset + 1]
      foodYumState.b = pixels[offset + 2]
    }
    const nextIdx = (foodYumState.r * 3 + foodYumState.g * 5 + foodYumState.b * 7 + bucket) % 47
    foodYumState.prevIdx = foodYumState.currentIdx
    foodYumState.currentIdx = nextIdx
    const entry = model.breakfasts[nextIdx]
    foodYumState.chain.push(entry?.name ?? `PLATE #${nextIdx + 1}`)
    if (foodYumState.chain.length > 4) foodYumState.chain.shift()
  }

  const vx = 14
  const vy = 32
  const vw = 160
  const vh = 120

  const prompt = model?.breakfasts[foodYumState.currentIdx].name ?? 'DIALING...'
  const plate = ant47Runtime.renderPrompt(prompt, t)
  if (plate) {
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(plate, vx, vy, vw, vh)
    ctx.strokeStyle = '#ff6b9d'
    ctx.lineWidth = 2
    ctx.strokeRect(vx, vy, vw, vh)

    // Highlight the 1 sampled pixel
    const sx = vx + (foodYumState.pxX / 32) * vw
    const sy = vy + (foodYumState.pxY / 24) * vh
    ctx.strokeStyle = '#fde047'
    ctx.lineWidth = 1.5
    ctx.strokeRect(sx - 2, sy - 2, vw / 32 + 4, vh / 24 + 4)
  }

  // Right telemetry: 1-bit/RGB pixel readout + telephone chain
  const rx = 184
  ctx.fillStyle = '#141126'
  ctx.fillRect(rx, vy, 124, vh)
  ctx.strokeStyle = '#334155'
  ctx.lineWidth = 1
  ctx.strokeRect(rx, vy, 124, vh)

  ctx.fillStyle = '#fde047'
  ctx.font = 'bold 8px monospace'
  ctx.fillText(`1-PX (${foodYumState.pxX},${foodYumState.pxY})`, rx + 6, vy + 14)

  ctx.fillStyle = `rgb(${foodYumState.r},${foodYumState.g},${foodYumState.b})`
  ctx.fillRect(rx + 6, vy + 20, 16, 16)
  ctx.strokeStyle = '#ffffff'
  ctx.strokeRect(rx + 6, vy + 20, 16, 16)

  ctx.fillStyle = '#e2e8f0'
  ctx.font = '7px monospace'
  ctx.fillText(`R:${foodYumState.r} G:${foodYumState.g}`, rx + 28, vy + 27)
  ctx.fillText(`B:${foodYumState.b} -> #${foodYumState.currentIdx + 1}`, rx + 28, vy + 36)

  ctx.fillStyle = '#38bdf8'
  ctx.font = 'bold 8px monospace'
  ctx.fillText('TELEPHONE GUESS:', rx + 6, vy + 52)
  for (let i = 0; i < foodYumState.chain.length; i++) {
    ctx.fillStyle = i === foodYumState.chain.length - 1 ? '#fde047' : '#94a3b8'
    ctx.font = i === foodYumState.chain.length - 1 ? 'bold 7.5px monospace' : '7px monospace'
    ctx.fillText(
      `${i === foodYumState.chain.length - 1 ? '> ' : '  '}${foodYumState.chain[i]}`,
      rx + 6,
      vy + 64 + i * 13,
      112,
    )
  }

  // Bottom banner
  ctx.fillStyle = '#18102b'
  ctx.fillRect(14, 162, w - 28, 64)
  ctx.strokeStyle = '#ff6b9d'
  ctx.strokeRect(14, 162, w - 28, 64)
  ctx.fillStyle = '#fde047'
  ctx.font = 'bold 9px monospace'
  ctx.fillText(`"${prompt}?"`, 22, 182, w - 44)
  ctx.fillStyle = '#cbd5e1'
  ctx.font = '8px monospace'
  ctx.fillText('1-PIXEL RGB -> HASH -> ANT-47 AUTO-WARP LOOP', 22, 200)
  ctx.fillStyle = '#94a3b8'
  ctx.fillText('CH 43: MAKE YOUR BREAKFAST TALK', 22, 215)
}

export function renderCableBroadcastFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  channel: CableChannelSpec,
  broadcastTimeSec: number,
  staticTimerSec: number,
  osdTimerSec: number,
  harp: RainHarp | null,
): void {
  const inStatic = staticTimerSec > 0.04
  if (harp) {
    renderCradle(ctx, harp)
  } else if (channel.tuning) {
    broadcast(ctx, channel.id, broadcastTimeSec)
  } else if (channel.id === 0) {
    renderMangosteenConsoleAndArcade(ctx, w, h, broadcastTimeSec)
  } else if (channel.id === 4) {
    renderNewsChannel(ctx, w, h, broadcastTimeSec, inStatic)
  } else if (channel.id === 6) {
    renderChopperChase(ctx, w, h, broadcastTimeSec, inStatic)
  } else if (channel.id === 9) {
    renderToastOffice(ctx, w, h, broadcastTimeSec, inStatic)
  } else if (channel.id === 14) {
    renderPuppetTheater(ctx, w, h, broadcastTimeSec, inStatic)
  } else if (channel.id === 24) {
    renderPendulumWaveChannel(ctx, w, h, broadcastTimeSec)
  } else if (channel.id === 32) {
    renderStarvedVaeChannel(ctx, w, h, broadcastTimeSec, inStatic)
  } else if (channel.id === 41) {
    renderStrangeTimeFruitsChannel(ctx, w, h, broadcastTimeSec, inStatic)
  } else if (channel.id === 42) {
    renderFoodYumTelephoneChannel(ctx, w, h, broadcastTimeSec, inStatic)
  } else if (channel.id === 43) {
    renderAnt47Studio(ctx, broadcastTimeSec, inStatic)
  } else if (channel.id === 66) {
    renderNightShiftRpg(ctx, w, h, broadcastTimeSec, 1 / 15, false)
  } else if (channel.id === 77) {
    renderPearCourt(ctx, w, h, broadcastTimeSec, inStatic)
  } else {
    renderTeleShop(ctx, w, h, broadcastTimeSec, inStatic)
  }

  if (staticTimerSec > 0) {
    drawStaticBurst(ctx, w, h, Math.min(1, staticTimerSec / 0.11))
  }

  ctx.save()
  ctx.scale(w / 320, h / 240)
  drawScanlinesAndOsd(ctx, 320, 240, channel, harp || channel.id === 0 ? 0 : osdTimerSec, cableAudio.isEnabled())
  ctx.restore()
}

import { ANT47_W, ANT47_H, ant47Runtime, type Ant47BreakfastEntry } from './ant47Model'
import { cableAudio } from './cableAudio'

const TALK = 0
const TWINS = 1
const FEED = 2
const RAW = 3
const modes = ['IT TALKS', 'MITOSIS', 'SELF FEED', 'RAW SIGNAL'] as const
const demos = ['haunted waffle', 'egg with a twin', 'bottomless coffee', 'banana with teeth', 'illegal soup', 'ant eats ant']
const accents = ['#ffbe4a', '#5ef5c5', '#ff82b4', '#6bcaff']
const ink = '#160e29'
const cream = '#fff4d9'

// Two beats per bit. The second plate gets the last word in mitosis.
const lines = [
  [
    ['I remember being a seed.', 'I had a little bike.'],
    ['I know why you opened the fridge.', 'You wanted to feel something.'],
    ['The waiter said enjoy your meal.', 'I said you too. He did.'],
    ['Did you just say grace?', 'My name is Dennis.'],
    ['I have a recurring dream.', 'In it, I am the table.'],
    ['I can see your teeth.', 'Could you put those away?'],
  ],
  [
    ['One of us is a copy.', 'We rehearsed this, Gary.'],
    ['I got the house.', 'I got the little house key.'],
    ['We finish each other’s...', 'Tax returns.'],
    ['Mom said I was a surprise.', 'I was a rounding error.'],
    ['I can feel what he feels.', 'Then stop poking me.'],
    ['Quick! Which one is me?', 'Take your time. I get paid hourly.'],
  ],
  [
    ['Oh good, more of me.', 'I was getting low.'],
    ['This tastes familiar.', 'I used to live here.'],
    ['Just one more bite.', 'Where did my childhood go?'],
    ['I ate my own receipt.', 'Now I’m a business expense.'],
    ['I found a hair in myself.', 'It was holding me together.'],
    ['I think I’m full.', 'Of course I would say that.'],
  ],
]

const teethLines = ['These came in overnight.', 'All of them are baby teeth.']
const screamLines = ['I have an indoor voice.', 'I keep it in a drawer.']

const studio = {
  text: '',
  plate: null as Ant47BreakfastEntry | null,
  mode: TALK,
  demo: true,
  revision: 0,
}

export function sendPlateToStudio(plate: Ant47BreakfastEntry) {
  studio.text = plate.name
  studio.plate = plate
  studio.mode = TALK
  studio.demo = false
  studio.revision++
}

export function handleStudioKey(key: string): boolean {
  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    studio.mode = (studio.mode + (key === 'ArrowLeft' ? -1 : 1) + modes.length) % modes.length
    if (studio.demo && !studio.text) studio.text = demos[0]
  } else if (key === 'Escape') {
    studio.text = ''
    studio.plate = null
    studio.demo = true
    studio.revision++
    return true
  } else if (key === 'Enter') {
    const plates = ant47Runtime.getModel()?.breakfasts
    if (!plates) return true
    studio.plate = plates[Math.floor(Math.random() * plates.length)]
    studio.text = studio.plate.name
  } else if (key === 'Backspace') {
    studio.text = studio.demo ? '' : studio.text.slice(0, -1)
    studio.plate = null
  } else if (key.length === 1 && /^[a-zA-Z0-9 :?!&.'-]$/.test(key)) {
    if (studio.demo || studio.plate) studio.text = ''
    studio.text = (studio.text + key).slice(0, 80)
    studio.plate = null
  } else {
    return false
  }
  studio.demo = false
  studio.revision++
  return true
}

// Keep the original order and the last bite separate from the shared decoder.
// Other stations can borrow the model's canvas between any two studio frames.
const base = new Float32Array(20)
const meal = new Float32Array(base.length)
let revision = -1
let start = 0
let bite = 0
let nearest = 0
let caption = ''
let lastBeat = -1
let lineKey = ''
let teeth = false
let scream = false
let matched = 0

function startOrder(t: number, plates: Ant47BreakfastEntry[]) {
  start = t
  revision = studio.revision
  lastBeat = -1
  teeth = /\b(teeth|dentist)\b/i.test(studio.text)
  scream = /\bscream(ing)?\b/i.test(studio.text)
  bite = 0
  if (studio.plate) {
    base.set(studio.plate.latent)
    nearest = studio.plate.index
  } else {
    matched = ant47Runtime.encodePromptIntoZ(studio.text)
    base.set(ant47Runtime.getLatentView().subarray(0, base.length))
    let best = Infinity
    for (const plate of plates) {
      let distance = 0
      for (let d = 0; d < base.length; d++) distance += (plate.latent[d] - base[d]) ** 2
      if (distance < best) {
        best = distance
        nearest = plate.index
      }
    }
  }
  meal.set(base)
}

function clamp(x: number) {
  return Math.min(1, Math.max(-1, x))
}

// Each bite pools the actual decoded image into 5 x 4 patches, one per
// latent neuron. Rotate the wiring each time so the plate can eat its rim.
function takeBite(step: number) {
  ant47Runtime.getLatentView().set(meal)
  ant47Runtime.decodeCurrentZToCanvas(false)
  const rgb = ant47Runtime.getPixelView()
  if (!rgb) return
  for (let d = 0; d < meal.length; d++) {
    const col = d % 5
    const row = Math.floor(d / 5)
    const x0 = Math.floor(col * ANT47_W / 5)
    const x1 = Math.floor((col + 1) * ANT47_W / 5)
    const y0 = row * ANT47_H / 4
    const y1 = y0 + ANT47_H / 4
    let sum = 0
    const color = (step + d) % 3
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) sum += rgb[(y * ANT47_W + x) * 4 + color]
    }
    const i = (d + step * 7) % meal.length
    const signal = sum / ((x1 - x0) * (y1 - y0) * 127.5) - 1
    meal[i] = clamp(base[i] * 0.35 + meal[i] * 0.45 + signal * 0.95)
  }
}

type Pen = CanvasRenderingContext2D

function oval(ctx: Pen, x: number, y: number, rx: number, ry: number, fill: string) {
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI)
  ctx.fill()
}

function stage(ctx: Pen, t: number, accent: string) {
  ctx.fillStyle = '#342050'
  ctx.fillRect(0, 0, 320, 240)
  ctx.save()
  ctx.translate(160, 96)
  ctx.rotate(t * 0.12)
  ctx.fillStyle = '#492963'
  for (let i = 0; i < 16; i++) {
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(230, 0)
    ctx.lineTo(230, 42)
    ctx.fill()
    ctx.rotate(Math.PI / 8)
  }
  ctx.restore()
  ctx.fillStyle = accent
  for (let i = 0; i < 18; i++) {
    const x = (i * 137 + 18) % 320
    const y = (i * 53 + 45) % 112 + 34
    const r = Math.round(3 + Math.sin(t * 3 + i) * 2)
    ctx.fillRect(x - r, y, r * 2 + 1, 1)
    ctx.fillRect(x, y - r, 1, r * 2 + 1)
  }
}

function puppet(ctx: Pen, plate: HTMLCanvasElement, x: number, scale: number, t: number,
  jaw: number, gaze: number, accent: string) {
  ctx.save()
  ctx.translate(x, 94 + Math.sin(t * 3) * 3 - jaw * 3)
  ctx.scale(scale, scale)
  ctx.rotate(0.055 * Math.sin(t * 4) + gaze * 0.06)
  oval(ctx, 0, 4, 84, 57, ink)
  oval(ctx, 0, 0, 82, 56, accent)
  ctx.save()
  oval(ctx, 0, 0, 79, 53, ink)
  ctx.clip()
  ctx.drawImage(plate, -84, -63, 168, 126)
  ctx.restore()

  // Little ant feelers, wandering pupils, one worrying tooth.
  const blink = t % 3.7 < 0.13
  for (let side = -1; side <= 1; side += 2) {
    const ex = 17 * side
    const tip = 38 * side + 4 * Math.sin(t * 5)
    ctx.beginPath()
    ctx.moveTo(ex, -19)
    ctx.quadraticCurveTo(ex, -48, tip, -52)
    ctx.strokeStyle = ink
    ctx.lineWidth = 4
    ctx.stroke()
    oval(ctx, tip, -52, 6, 6, ink)
    oval(ctx, tip, -52, 4, 4, accent)
    const height = blink ? 2 : 18 + side * 2
    oval(ctx, ex, -12, 17, height + 2, ink)
    if (!blink) {
      oval(ctx, ex, -12, 14, height - 1, cream)
      const look = ex + (gaze || Math.round(Math.sin(t * 1.3))) * 5
      oval(ctx, look, -10, 6, 9, ink)
      oval(ctx, look - 2, -14, 2, 2, '#ffffff')
    }
  }
  const gap = (teeth ? 12 : 3) + jaw * (teeth ? 7 : 15)
  oval(ctx, 0, 18, teeth ? 36 : 26, gap, ink)
  if (teeth) {
    ctx.fillStyle = cream
    for (let i = -4; i <= 4; i++) {
      const y = (gap - 2) * Math.sqrt(1 - (i / 5) ** 2)
      const height = Math.min(9, y - 1)
      ctx.fillRect(i * 7 - 3, 18 - y, 6, height)
      ctx.fillRect(i * 7 - 3, 18 + y - height, 6, height)
    }
  } else if (jaw > 0.25) {
    oval(ctx, 1, 18 + gap * 0.52, 13, gap * 0.37, '#fc5075')
    ctx.fillStyle = cream
    ctx.fillRect(-10, 18 - gap + 1, 7, 6)
  }
  ctx.restore()
}

function rawSignal(ctx: Pen, plate: HTMLCanvasElement, accent: string) {
  ctx.fillStyle = ink
  ctx.fillRect(0, 28, 320, 130)
  ctx.drawImage(plate, 10, 33, 160, 120)
  ctx.font = 'bold 9px monospace'
  ctx.fillStyle = accent
  ctx.fillText('LATENT Z[0..19]', 194, 45)
  for (let i = 0; i < base.length; i++) {
    ctx.fillStyle = '#362b49'
    ctx.fillRect(184, 51 + i * 5, 124, 4)
    ctx.fillStyle = base[i] < 0 ? '#ff82b4' : accent
    ctx.fillRect(246, 51 + i * 5, Math.round(base[i] * 60), 4)
  }
}

export function renderAnt47Studio(ctx: Pen, t: number, silent: boolean) {
  const model = ant47Runtime.getModel()
  ctx.fillStyle = ink
  ctx.fillRect(0, 0, 320, 240)
  if (!model) {
    ctx.fillStyle = cream
    ctx.font = 'bold 12px monospace'
    ctx.fillText(ant47Runtime.getError() ? 'ANT-47 IS OFF THE AIR' : 'WARMING UP THE PLATES...', 20, 120)
    return
  }

  if (studio.demo && (revision !== studio.revision || t < start || t - start >= 8)) {
    const next = (demos.indexOf(studio.text) + 1) % demos.length
    studio.text = demos[next]
    studio.mode = next % 3
    studio.revision++
  }
  const plates = model.breakfasts
  if (revision !== studio.revision || t < start) startOrder(t, plates)
  const { mode, text } = studio
  const age = t - start
  const accent = accents[mode]
  const z = ant47Runtime.getLatentView()
  const beat = Math.floor(age / 4)
  const side = beat % 2
  const cycle = age % 8
  const chewing = (cycle * 1.25) % 1
  let jaw = 0
  if (beat !== lastBeat) {
    lastBeat = beat
    lineKey = 'ant-studio/' + revision + '/' + beat
    if (mode === RAW) {
      caption = studio.plate ? (studio.plate === plates[nearest] ? 'TRAINING PLATE #' : 'TV MIX / BASE #') + (nearest + 1)
        : matched + (matched === 1 ? ' KNOWN WORD' : ' KNOWN WORDS') + ' / NEAREST ' + plates[nearest].tags[0].toUpperCase()
    } else if (beat < 2 && (teeth || scream)) {
      caption = (teeth ? teethLines : screamLines)[side]
    } else {
      const bits = lines[mode]
      caption = bits[(nearest + Math.floor(beat / 2)) % bits.length][side]
    }
  }
  if (mode !== RAW && age > 0.4) {
    const voice = mode === FEED ? 'uhf' : side && mode === TWINS ? 'bob' : 'rambutan'
    jaw = cableAudio.stepDialogue(lineKey, caption, voice, t, silent)
    if (scream) jaw = 0.8 + Math.sin(t * 32) * 0.2
  }
  if (mode === FEED) {
    const target = Math.floor(cycle * 1.25)
    if (target < bite) {
      meal.set(base)
      bite = 0
    }
    while (bite < target) takeBite(++bite)
  }

  ctx.save()
  ctx.imageSmoothingEnabled = false
  stage(ctx, t, accent)
  const donor = plates[(nearest + 17) % plates.length]
  for (let n = 0; n < (mode === TWINS ? 2 : 1); n++) {
    const speaking = mode !== TWINS || n === side ? jaw : 0
    const sign = n ? -1 : 1
    for (let d = 0; d < base.length; d++) {
      if (mode === TALK) {
        // The voice excites different neurons on each syllable.
        z[d] = clamp(base[d] + (0.06 + speaking * 0.55) * Math.sin(t * 5 + d * 1.7))
      } else if (mode === TWINS) {
        // Inherit complementary patches from a second breakfast.
        const mix = 0.5 + sign * 0.5 * Math.sin(d * 2.4 + age * 1.2)
        z[d] = base[d] * mix + donor.latent[d] * (1 - mix)
      } else {
        z[d] = mode === FEED ? meal[d] : base[d]
      }
    }
    const plate = ant47Runtime.decodeCurrentZToCanvas()
    if (!plate) break
    if (mode === RAW) {
      rawSignal(ctx, plate, accent)
    } else if (mode === TWINS) {
      puppet(ctx, plate, n ? 237 : 83, 0.89, t + n * 2, speaking, sign, n ? '#ff82b4' : accent)
    } else if (mode === FEED) {
      puppet(ctx, plate, 107, 1, t, Math.max(jaw, chewing ** 3), 1, accent)
      // Each thumbnail goes into the mouth on the next feedback step.
      for (let i = 0; i < 3; i++) {
        const x = 107 + (i + 1 - chewing) * 75
        const size = Math.min(1, (x - 107) / 35)
        const y = 112 - Math.sin(chewing * Math.PI) * 16
        ctx.fillStyle = accent
        ctx.fillRect(x - 22 * size, y - 17 * size, 44 * size, 34 * size)
        ctx.drawImage(plate, x - 20 * size, y - 15 * size, 40 * size, 30 * size)
      }
      ctx.fillStyle = cream
      ctx.font = 'bold 12px monospace'
      ctx.fillText('BITE ' + (bite + 1) + '/10', 210, 61)
    } else {
      puppet(ctx, plate, 160, 1, t, speaking, 0, accent)
    }
  }

  ctx.fillStyle = ink
  ctx.fillRect(0, 0, 320, 28)
  ctx.fillRect(0, 158, 320, 82)
  ctx.fillStyle = accent
  ctx.fillRect(0, 26, 320, 2)
  ctx.fillRect(0, 158, 320, 24)
  ctx.font = 'italic 900 19px sans-serif'
  ctx.fillText('ANT-47', 9, 20)
  ctx.font = 'bold 12px monospace'
  ctx.fillStyle = cream
  ctx.fillText('< ' + modes[mode] + ' >', 99, 18)
  ctx.textAlign = 'right'
  ctx.fillStyle = accent
  ctx.font = 'bold 10px monospace'
  if (cableAudio.isEnabled()) ctx.fillText(studio.demo ? 'DEMO' : 'LIVE', 307, 17)
  ctx.textAlign = 'center'
  ctx.fillStyle = ink
  ctx.font = 'bold 13px sans-serif'
  ctx.fillText(caption, 160, 175, 300)
  ctx.textAlign = 'left'
  ctx.fillStyle = '#362b49'
  ctx.fillRect(8, 187, 304, 25)
  ctx.fillStyle = accent
  ctx.font = 'bold 11px monospace'
  ctx.fillText(studio.demo ? 'TRY' : '>', 14, 204)
  ctx.fillStyle = cream
  const cursor = !studio.demo && Math.floor(t * 2) % 2 === 0 ? '_' : ''
  ctx.fillText(text.slice(-38) + cursor, 40, 204, 266)
  ctx.font = 'bold 10px monospace'
  ctx.fillText('TYPE ANYTHING  ← → MODE  ENTER ROLL  ESC DEMO', 11, 228, 298)
  ctx.restore()
}

import { ANT47_W, ANT47_H, ant47Runtime, type Ant47BreakfastEntry, type Ant47LoadedModel } from './ant47Model'
import { PlateSampler } from './ant47Sampler'
import { writeScene, type Scene } from './ant47Writer'
import { cableAudio } from './cableAudio'

const TALK = 0
const TWINS = 1
const FEED = 2
const RAW = 3
const modes = ['IT TALKS', 'MITOSIS', 'SELF FEED', 'RAW SIGNAL'] as const
const acts = ['solo', 'twins', 'feedback'] as const
const demos = ['haunted waffle', 'egg with a twin', 'bottomless coffee', 'banana with teeth', 'illegal soup', 'ant eats ant']
const accents = ['#ffbe4a', '#5ef5c5', '#ff82b4', '#6bcaff']
const ink = '#160e29'
const cream = '#fff4d9'

const studio = {
  text: demos[0],
  mode: TALK,
  demo: true,
  plate: null as Ant47BreakfastEntry | null,
}

let sampler: PlateSampler
let vocabulary: string[]
// Each plate owns its code. The decoder and its output canvas are shared
// scratch space, also used by the diner and the telephone.
const base = new Float32Array(20)
const meal = new Float32Array(base.length)
let twins: [Float32Array, Float32Array] | null = null
let generation = 0
let needsImage = true
let needsCues = false
let cues = ''
let start = -1
let bite = 0
let nearest = 0
let matched = 0
let teeth = false
let scream = false
let side: 0 | 1 = 0
let caption = ''
let lineKey = ''
let lineStart = 0
let serial = 0
let scene: Scene | null = null
let queued: Scene | null = null
let pending: AbortController | null = null
let error = ''
let previous: Scene | undefined

// Abort in-flight work as well as discarding finished takes on a retune.
export function leaveAntStudio() {
  pending?.abort()
  pending = null
  scene = queued = null
  error = ''
  start = -1
}

function resetOrder(newImage: boolean) {
  previous = newImage ? undefined : scene ?? previous
  leaveAntStudio()
  cableAudio.stopDialogue()
  if (newImage) {
    needsImage = true
    cues = ''
    generation = 0
    twins = null
  }
}

export function sendPlateToStudio(plate: Ant47BreakfastEntry) {
  studio.text = plate.name
  studio.plate = plate
  studio.mode = TALK
  studio.demo = false
  resetOrder(true)
}

function demo(index: number) {
  studio.text = demos[index]
  studio.mode = index % 3
  studio.demo = true
  studio.plate = null
  resetOrder(true)
}

export function handleStudioKey(key: string): boolean {
  if (key === 'Escape') {
    demo(0)
    return true
  }
  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    studio.mode = (studio.mode + (key === 'ArrowLeft' ? -1 : 1) + modes.length) % modes.length
    studio.demo = false
    resetOrder(false)
    return true
  }
  if (key === 'Enter') {
    studio.demo = false
    if (error) {
      resetOrder(false)
    } else if (studio.mode === TWINS && twins) {
      // Split the current speaker again. Its sibling plays no part in the new pair.
      base.set(twins[side])
      needsCues = false
      twins = null
      resetOrder(false)
    } else {
      studio.plate = null
      resetOrder(true)
    }
    return true
  }
  if (key === 'Backspace') {
    studio.text = studio.demo ? '' : studio.text.slice(0, -1)
  } else if (key.length === 1 && /^[a-zA-Z0-9 ,:?!&.'-]$/.test(key)) {
    if (studio.demo || studio.plate) studio.text = ''
    if (studio.text.length >= 80) return true
    studio.text += key
  } else {
    return false
  }
  studio.demo = false
  studio.plate = null
  resetOrder(true)
  return true
}

function preparePlate(plates: Ant47BreakfastEntry[], t: number) {
  let best = Infinity
  for (const plate of plates) {
    let distance = 0
    for (let d = 0; d < base.length; d++) distance += (plate.latent[d] - base[d]) ** 2
    if (distance < best) {
      best = distance
      nearest = plate.index
    }
  }
  if (studio.mode === TWINS && !twins && (!needsCues || error)) {
    twins = [sampler.sample(base, 0.58), sampler.sample(base, 0.58)]
    generation++
  }
  start = t
  bite = 0
  meal.set(base)
}

function startOrder(t: number, model: Ant47LoadedModel) {
  sampler ??= new PlateSampler(model.breakfasts)
  vocabulary ??= model.vocab.filter(word => /^[a-z]{3,}$/.test(word))
  teeth = /\b(teeth|dentist)\b/i.test(studio.text)
  scream = /\bscream(ing)?\b/i.test(studio.text)
  side = 0
  if (needsImage) {
    needsImage = false
    needsCues = !studio.plate && !!studio.text.trim()
    if (studio.plate) {
      base.set(studio.plate.latent)
    } else {
      matched = ant47Runtime.encodePromptIntoZ(studio.text)
      const known = ant47Runtime.getLatentView().subarray(0, base.length)
      base.set(matched ? sampler.sample(known, 0.22) : sampler.sample())
    }
  }
  preparePlate(model.breakfasts, t)
}

function requestScene(plates: Ant47BreakfastEntry[]) {
  const controller = pending = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 20000)
  const prompt = studio.text.trim() || plates[nearest].tags.join(' ')
  const tags = plates[nearest].tags
  const prop = tags[Math.floor(Math.random() * tags.length)]
  writeScene({
    prompt, prop, act: acts[studio.mode],
    vocabulary: needsCues ? vocabulary : undefined,
    previous: scene ?? previous,
  }, controller.signal)
    .then(result => {
      if (pending === controller) queued = result
    })
    .catch(reason => {
      if (pending !== controller) return
      error = reason.message === 'No usable take' ? 'Retake needed' : 'Ollama unavailable'
    })
    .finally(() => {
      clearTimeout(timeout)
      if (pending === controller) pending = null
    })
}

function beginLine(t: number, speaker: 0 | 1) {
  side = speaker
  lineStart = t
  lineKey = 'ant-studio/' + ++serial
  caption = scene!.lines[side]
}

function perform(t: number, plates: Ant47BreakfastEntry[], silent: boolean): number {
  if (studio.mode === RAW) {
    caption = generation > 1 ? 'SPLIT ' + (generation - 1) + ' / PARENT'
      : cues || (studio.plate ? 'DISH FROM CH 41' : matched + ' MENU WORDS')
    return 0
  }
  if (error && studio.mode === TWINS && !twins) preparePlate(plates, t)
  const elapsed = t - lineStart
  const done = scene && elapsed >= 3.5 && (cableAudio.isDialogueDone(lineKey, t) || elapsed >= 14)
  if (done && side === 0) {
    beginLine(t, 1)
  } else if (done && studio.demo) {
    demo((demos.indexOf(studio.text) + 1) % demos.length)
    return 0
  } else if ((!scene || done) && queued) {
    scene = queued
    queued = null
    if (needsCues) {
      // Weight the user's exact matches twice. The writer supplies three
      // additional visual tokens from ANT-47's learned vocabulary.
      const words = scene.ingredients.join(' ')
      ant47Runtime.encodePromptIntoZ(studio.text + ' ' + studio.text + ' ' + words)
      base.set(sampler.sample(ant47Runtime.getLatentView().subarray(0, base.length), 0.22))
      needsCues = false
      cues = words.toUpperCase()
      preparePlate(plates, t)
    }
    beginLine(t, 0)
  }
  // Debounce edits and prepare one exchange ahead while the second voice speaks.
  if (!silent && !document.hidden && !pending && !queued && !error &&
    ((!scene && t - start >= 0.38) || (side === 1 && !studio.demo))) {
    requestScene(plates)
  }
  if (!scene || (done && error && side === 1)) {
    caption = error ? error + ' · Enter to retry' : '…'
    return 0
  }
  const voice = studio.mode === FEED ? 'uhf' : side && studio.mode === TWINS ? 'bob' : 'rambutan'
  const jaw = cableAudio.stepDialogue(lineKey, caption, voice, t, silent)
  return scream ? 0.8 + Math.sin(t * 32) * 0.2 : jaw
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

// Keep long takes intact at the native 320×240 resolution.
function drawLine(ctx: Pen) {
  ctx.font = 'bold 13px sans-serif'
  if (ctx.measureText(caption).width <= 300) {
    ctx.fillText(caption, 160, 175)
    return
  }
  const mid = Math.floor(caption.length / 2)
  const left = caption.lastIndexOf(' ', mid)
  const right = caption.indexOf(' ', mid)
  const cut = right < 0 || (left > 0 && mid - left <= right - mid) ? left : right
  if (cut < 0) {
    ctx.fillText(caption, 160, 175, 300)
    return
  }
  ctx.font = 'bold 11px sans-serif'
  ctx.fillText(caption.slice(0, cut), 160, 168, 300)
  ctx.fillText(caption.slice(cut + 1), 160, 179, 300)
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

  if (t < start) leaveAntStudio()
  if (start < 0) startOrder(t, model)
  const jaw = perform(t, model.breakfasts, silent)
  if (start < 0) {
    startOrder(t, model)
    caption = '…'
  }
  const { mode, text } = studio
  const age = t - start
  const accent = accents[mode]
  const z = ant47Runtime.getLatentView()
  const chewing = (age * 1.25) % 1
  if (mode === FEED) {
    if (bite < Math.floor(age * 1.25)) takeBite(++bite)
  }

  ctx.save()
  ctx.imageSmoothingEnabled = false
  stage(ctx, t, accent)
  // The separation happens once. Each child retains its own sampled code.
  const pair = mode === TWINS ? twins : null
  const phase = Math.min(1, age / 0.65)
  const split = phase * phase * (3 - 2 * phase)
  for (let n = 0; n < (pair ? 2 : 1); n++) {
    const speaking = !pair || n === side ? jaw : 0
    const sign = n ? -1 : 1
    for (let d = 0; d < base.length; d++) {
      if (mode === TALK) {
        z[d] = clamp(base[d] + (0.06 + speaking * 0.55) * Math.sin(t * 5 + d * 1.7))
      } else if (pair) {
        z[d] = base[d] + (pair[n][d] - base[d]) * split
      } else {
        z[d] = mode === FEED ? meal[d] : base[d]
      }
    }
    const plate = ant47Runtime.decodeCurrentZToCanvas()
    if (!plate) break
    if (mode === RAW) {
      rawSignal(ctx, plate, accent)
    } else if (pair) {
      puppet(ctx, plate, 160 - sign * 77 * split, 1 - 0.11 * split, t + n * 2 * split, speaking, sign * split, n ? '#ff82b4' : accent)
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
      ctx.fillText('BITE ' + (bite + 1), 210, 61)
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
  ctx.fillText(pair ? 'GEN ' + generation : studio.demo ? 'DEMO' : mode === RAW ? '32×24' : scene ? 'QWEN3' : '', 307, 17)
  ctx.textAlign = 'center'
  ctx.fillStyle = ink
  drawLine(ctx)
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
  const action = error ? 'RETRY' : pair ? 'SPLIT SPEAKER' : 'REMIX'
  ctx.fillText('← → MODE   ENTER ' + action + '   / SOUND   ESC DEMO', 11, 228, 298)
  ctx.restore()
}

export function readAntStudio() {
  return { plate: studio.plate?.name, mode: modes[studio.mode], prompt: studio.text, demo: studio.demo, generation, cues, error }
}

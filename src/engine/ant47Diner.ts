import { afterHours } from './afterHours'
import { begin, finish } from './afterHours/ink'
import { cableAudio } from './cableAudio'
import { ant47Runtime, dequantizeInt8, type Ant47BreakfastEntry } from './ant47Model'
import { alphabet, forward, imageInput, letterInput, type Net } from './ant47DinerNet'
import weights from './ant47Diner.weights.json'

function unpack(packed: typeof weights.vision): Net {
  return {
    w: dequantizeInt8(packed.w), b: dequantizeInt8(packed.b),
    out: dequantizeInt8(packed.out), bias: dequantizeInt8(packed.bias),
  }
}
const vision = unpack(weights.vision)
const spelling = unpack(weights.spelling)
const hidden = new Float32Array(vision.b.length)
const scores = new Float32Array(vision.bias.length)
const letters = new Float32Array(alphabet.length)

// Seed with two letters from the strongest visual match. Sample the rest
// one letter at a time. Reject copies of words already on the menu.
function invent(seed: string, latent: number[], vocab: Map<string, number>) {
  let word = ''
  for (let attempt = 0; attempt < 12; attempt++) {
    word = seed.slice(0, 2).toUpperCase()
    while (word.length < 12) {
      forward(spelling, letterInput(word, latent), hidden, letters)
      let sum = 0
      for (let i = 0; i < letters.length; i++) {
        letters[i] = i === 0 && word.length < 5 ? 0 : Math.exp(letters[i] / 1.12)
        sum += letters[i]
      }
      let sample = Math.random() * sum
      let next = 0
      while (next < letters.length - 1 && (sample -= letters[next]) >= 0) next++
      if (next === 0) break
      word += alphabet[next]
    }
    if (word.length < 12 && !vocab.has(word.toLowerCase()) && /[AEIOUY]/.test(word)) break
  }
  return word
}

// Nudge the image code toward the sampled spelling. Differentiate the
// letter log likelihood through the frozen classifier, updating only the
// plate. An invented word need never appear in the image vocabulary.
function season(latent: number[], word: string) {
  const gradient = new Float32Array(latent.length)
  for (let i = 2; i < word.length; i++) {
    const x = letterInput(word.slice(0, i), latent)
    forward(spelling, x, hidden, letters)
    const target = alphabet.indexOf(word[i])
    const peak = Math.max(...letters)
    let sum = 0
    for (let k = 0; k < letters.length; k++) sum += letters[k] = Math.exp(letters[k] - peak)
    for (let j = 0; j < hidden.length; j++) {
      const row = j * letters.length
      let delta = spelling.out[row + target]
      for (let k = 0; k < letters.length; k++) delta -= spelling.out[row + k] * letters[k] / sum
      delta *= (1 - hidden[j] ** 2) * 0.24
      for (let d = 0; d < latent.length; d++) {
        gradient[d] += delta * spelling.w[(x.length - latent.length + d) * hidden.length + j]
      }
    }
  }
  const scale = 0.75 / Math.max(0.001, Math.hypot(...gradient))
  for (let d = 0; d < latent.length; d++) latent[d] = Math.max(-1, Math.min(1, latent[d] + gradient[d] * scale))
}

type Special = Ant47BreakfastEntry & { parents: string; batch: number }
let special: Special | undefined
let source = 24 // Aquarium
let nextSource = source
let start = -Infinity
let generation = 0
let classic = false
let reheat = false
let serial = 0
let preview: CanvasRenderingContext2D | undefined
let sample: CanvasRenderingContext2D | undefined

export function currentSpecial() {
  return classic ? undefined : special
}

export function dinerKey(key: string) {
  if (key === 'Escape') {
    classic = !classic
    start = -Infinity
    reheat = false
    special = undefined
    return true
  }
  if (classic) return false
  if (key === ' ') {
    if (special) reheat = true
    return true
  }
  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    nextSource = (nextSource + (key === 'ArrowLeft' ? -1 : 1) + afterHours.length) % afterHours.length
    start = -Infinity
    reheat = false
    return true
  }
  return false
}

export function browseOriginals() {
  classic = true
  reheat = false
  special = undefined
}

function surface(width: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = width * 0.75
  return canvas.getContext('2d', { willReadFrequently: width === 32 })!
}

function tune(t: number) {
  const show = afterHours[source]
  const clock = t * show.tuning.speed.value
  begin(preview!, true)
  show.draw(clock, clock * show.bpm / 60, show.id, show.tuning.chaos.value)
  finish(show.id)
}

function cook(pixels: Uint8ClampedArray): Special {
  const model = ant47Runtime.getModel()!
  forward(vision, imageInput(pixels, 4), hidden, scores)
  const ranked = model.breakfasts.slice().sort((a, b) => scores[b.index] - scores[a.index])
  const first = ranked[0]
  const second = ranked.find(p => p.tags[0] !== first.tags[0])!
  const latent = first.latent.map((v, i) => 0.6 * v + 0.4 * second.latent[i])
  const word = invent(first.tags[0], latent, model.vocabMap)
  const food = second.name.split(' ').pop()!.toUpperCase()
  season(latent, word)
  return {
    ...first, name: word + ' ' + food, latent, batch: ++serial,
    parents: (first.tags[0] + ' + ' + second.tags[0]).toUpperCase(),
  }
}

type Pen = CanvasRenderingContext2D
const ink = '#1b1323'
const milk = '#fff4d5'
const gold = '#ffd349'
const red = '#eb3d42'
const mint = '#65f2cc'

function box(ctx: Pen, color: string, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = color
  ctx.fillRect(x, y, w, h)
}

function dot(ctx: Pen, color: string, x: number, y: number, r: number) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, r, 0, 2 * Math.PI)
  ctx.fill()
}

// The cook keeps its eyes on the input until the order is ready.
function cookAnt(ctx: Pen, t: number, jaw: number, ready: boolean) {
  ctx.save()
  ctx.translate(149, 111 + Math.round(Math.sin(t * 6) * 2))
  ctx.rotate(0.09 * Math.sin(4 * t) + (ready ? 0.12 : -0.14))
  dot(ctx, gold, 0, 16, 16)
  dot(ctx, '#e07a38', 0, 16, 14)
  box(ctx, mint, -11, 20, 22, 4)
  for (const side of [-1, 1]) {
    const x = side * 19
    ctx.strokeStyle = gold
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(0, 14)
    ctx.lineTo(x, 19)
    ctx.lineTo(x * 1.5, 5 + 4 * Math.cos(10 * t))
    ctx.moveTo(0, -9)
    ctx.lineTo(x, -30)
    ctx.stroke()
    dot(ctx, gold, x, -30, 4)
    dot(ctx, gold, x * 1.5, 5 + 4 * Math.cos(10 * t), 5)
  }
  dot(ctx, gold, 0, -1, 23)
  dot(ctx, '#f59e42', 0, -1, 21)
  for (const side of [-1, 1]) {
    dot(ctx, milk, side * 8, -5, 6)
    dot(ctx, ink, side * 8 + (ready ? 2 : -2), -5, 3)
  }
  box(ctx, ink, -6, 7, 12, 2 + Math.round(jaw * 6))
  box(ctx, milk, -11, -32, 22, 15)
  for (let i = -1; i <= 1; i++) dot(ctx, milk, i * 9, -32 - (i === 0 ? 6 : 0), 8)
  box(ctx, mint, -11, -21, 22, 3)
  ctx.restore()
}

function display(ctx: Pen, t: number, dish: Special, plate: HTMLCanvasElement, silent: boolean) {
  const age = t - start
  const show = afterHours[source]
  const ready = age > 1.4
  const order = dish.name + '!'
  const jaw = ready
    ? cableAudio.stepDialogue('order' + dish.batch, order, 'pitchman', t, silent)
    : Math.abs(Math.sin(t * 14))
  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.imageSmoothingEnabled = false
  box(ctx, ink, 0, 0, 320, 240)
  box(ctx, red, 0, 0, 320, 33)
  for (let i = 0; i < 40; i++) {
    box(ctx, milk, i * 8, 33 + (i % 2) * 7, 8, 7)
    box(ctx, '#392334', i * 8, 47, 2, 107)
  }
  ctx.font = 'italic 900 22px sans-serif'
  ctx.fillStyle = ink
  const titleX = cableAudio.isEnabled() ? 160 : 120
  ctx.fillText('ANT-47 EATS TV', titleX + 1, 27)
  ctx.fillStyle = milk
  ctx.fillText('ANT-47 EATS TV', titleX - 1, 25)

  box(ctx, mint, 7, 56, 116, 93)
  box(ctx, ink, 10, 59, 110, 87)
  ctx.drawImage(preview!.canvas, 13, 62, 104, 78)
  // A bite out of the station as the menu prints.
  const progress = Math.min(1, age / 1.4)
  for (let i = 0; i < 3; i++) {
    const radius = 14 * Math.min(1, Math.max(0, progress * 3 - i))
    dot(ctx, ink, 116, 83 + i * 18, radius)
  }
  box(ctx, gold, 171, 50, 143, 103)
  box(ctx, ink, 174, 53, 137, 97)
  ctx.drawImage(plate, 178, 54, 128, 96)
  ctx.font = 'bold 10px monospace'
  box(ctx, mint, 12, 50, 96, 14)
  ctx.fillStyle = ink
  ctx.fillText(generation ? 'LEFTOVERS ' + generation : show.label.toUpperCase(), 60, 61, 90)
  cookAnt(ctx, t, jaw, ready)
  if (!ready) {
    // Carry three actual morsels of the preview into the cook's mouth.
    const u = (progress * 3) % 1
    const size = 16 * (1 - u * u)
    const x = 105 + u * 42
    const y = 84 + Math.floor(progress * 3) * 18
    ctx.drawImage(preview!.canvas, 252, 48 + Math.floor(progress * 3) * 52, 42, 42,
      x - size / 2, y + (118 - y) * u - 9 * Math.sin(u * Math.PI) - size / 2, size, size)
  } else {
    // Individual wisps of steam on the output monitor.
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 9; j++) {
        const phase = ((age - 1.4) * 16 + i * 11 + j) % 25
        ctx.globalAlpha = 0.6 * (1 - phase / 25)
        box(ctx, milk, 221 + 21 * i + Math.round(2 * Math.sin(phase * 0.5 + t * 3)), 82 - phase, 2, 2)
      }
    }
    ctx.globalAlpha = 1
  }
  box(ctx, milk, 6, 157, 308, 51)
  ctx.fillStyle = '#93232d'
  ctx.fillText(dish.parents, 160, 170)
  ctx.font = '900 21px sans-serif'
  ctx.fillStyle = ink
  ctx.fillText(ready ? order : order.slice(0, Math.ceil(progress * order.length)), 160, 196, 290)
  box(ctx, red, 6, 206, Math.round(308 * Math.max(0, 1 - age / 8)), 3)
  ctx.font = 'bold 10px monospace'
  ctx.fillStyle = gold
  ctx.fillText('← → TUNE   SPACE EAT AGAIN   ENTER TALK', 160, 222)
  ctx.font = 'bold 9px monospace'
  ctx.fillStyle = milk
  ctx.fillText('ESC ORIGINAL MENU     V VOICE     M SOUND', 160, 234)
  ctx.restore()
}

// False lets CH 41 fall through to its original viewer, including loading.
export function renderDiner(ctx: Pen, t: number, silent: boolean) {
  if (classic || !ant47Runtime.getModel()) return false
  preview ??= surface(320)
  sample ??= surface(32)
  if (t < start || (t - start >= 8 && Number.isFinite(start))) {
    nextSource = (source + 7) % afterHours.length
  }
  if (reheat && special) {
    ant47Runtime.getLatentView().set(special.latent)
    const plate = ant47Runtime.decodeCurrentZToCanvas()!
    preview.imageSmoothingEnabled = false
    preview.drawImage(plate, 0, 0, 320, 240)
    special = cook(ant47Runtime.getPixelView()!)
    generation++
    start = t
    reheat = false
  } else if (!special || t < start || t - start >= 8) {
    source = nextSource
    generation = 0
    tune(t)
    sample.imageSmoothingQuality = 'high'
    sample.drawImage(preview.canvas, 0, 0, 32, 24)
    special = cook(sample.getImageData(0, 0, 32, 24).data)
    start = t
  } else if (!generation) {
    tune(t)
  }
  const z = ant47Runtime.getLatentView()
  const age = t - start
  for (let i = 0; i < special.latent.length; i++) {
    const ripple = Math.exp(-age * 2.5) * Math.sin(11 * age + i) * 0.65
    z[i] = Math.max(-1, Math.min(1, special.latent[i] + ripple))
  }
  display(ctx, t, special, ant47Runtime.decodeCurrentZToCanvas()!, silent)
  return true
}

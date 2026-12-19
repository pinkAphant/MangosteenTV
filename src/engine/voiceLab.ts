import type { ParlandoOptions, ParlandoVoice } from './parlandoTts'
import { LOOKS, SHOW_FORMAT, STYLES, VOICES, randomVoice, type CastMember, type Look, type Show } from './showScript'

// CH 46 settings. One puppet, a panel of touch buttons drawn into the same 480p buffer,
// and exact (un-wobbled) Parlando settings, so what you hear is what you copy out.
export const LAB_LINES = [
  'Breaking news: the moon is damp.',
  'I have a crumb and I am not afraid to use it.',
  'Please do not feed the hose.',
  'Why is the toaster humming my name?',
  'This is a very good boy and a very bad plan.',
  'Welcome back to the show about nothing at all.',
]

const LEVELS = [0, 0.6, 1.2, 1.8]
const KEY = 'mangosteen.voicelab'
// Older builds only know guy, dog, and bug. Keep those on the shared key so a rollback can start CH 46.
const LOOK_KEY = 'mangosteen.voicelab.look'
const LEGACY_LOOKS = new Set(['guy', 'dog', 'bug'])

export const lab = {
  look: 'dog' as Look,
  voice: 'EN_M1' as ParlandoVoice,
  style: { happy: 0.6 } as Record<string, number>,
  pitch: 0,
  speed: 1,
  range: 1,
  line: 0,
  nonce: 1, // bump to speak the current line
  version: 0, // bump on any visible change
  toast: '',
}

try {
  const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null')
  if (saved) Object.assign(lab, saved, { nonce: 1, version: 0, toast: '' })
  const savedLook = localStorage.getItem(LOOK_KEY) ?? lab.look
  lab.look = LOOKS.includes(savedLook as Look) ? savedLook as Look : 'dog'
  if (saved) persist()
} catch { /* first run */ }
if (!LOOKS.includes(lab.look)) lab.look = 'dog'

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const round = (v: number, d = 2) => +v.toFixed(d)

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ look: LEGACY_LOOKS.has(lab.look) ? lab.look : 'dog', voice: lab.voice, style: lab.style, pitch: lab.pitch, speed: lab.speed, range: lab.range, line: lab.line }))
    localStorage.setItem(LOOK_KEY, lab.look)
  } catch { /* private mode */ }
}

function touch() {
  lab.version++
  persist()
}

export function setLab(change: Partial<Pick<typeof lab, 'look' | 'voice' | 'style' | 'pitch' | 'speed' | 'range'>>, speak = false) {
  if (change.look && LOOKS.includes(change.look)) lab.look = change.look
  if (change.voice && VOICES.includes(change.voice)) lab.voice = change.voice
  if (change.style) {
    lab.style = Object.fromEntries(Object.entries(change.style).filter(([n, w]) => (STYLES as readonly string[]).includes(n) && n !== 'neutral' && w > 0).map(([n, w]) => [n, clamp(w, 0, 2.5)]))
  }
  if (change.pitch !== undefined) lab.pitch = clamp(round(change.pitch, 1), -8, 8)
  if (change.speed !== undefined) lab.speed = clamp(round(change.speed), 0.8, 1.3)
  if (change.range !== undefined) lab.range = clamp(round(change.range), 0.3, 2)
  if (speak) lab.nonce++
  touch()
}

export function labOptions(): ParlandoOptions {
  return { voice: lab.voice, style: { ...lab.style }, speed: lab.speed, pitchSemitones: lab.pitch, pitchRange: lab.range }
}

const COLORS: Record<Look, [string, string]> = {
  guy: ['#3b7a57', '#f2e2b8'], dog: ['#d9a24a', '#f6e3b4'], bug: ['#d6322f', '#f4f0e6'],
  frog: ['#3d9a45', '#c8e86a'], toad: ['#7a6a38', '#c4b06a'], bunny: ['#e8d8c8', '#f6eee4'], cat: ['#c46a2a', '#f0d0a0'],
}

export function labMember(): CastMember {
  const [color, accent] = COLORS[lab.look]
  return {
    name: 'LAB', look: lab.look, color, accent,
    scale: lab.look === 'bug' || lab.look === 'frog' || lab.look === 'toad' ? 1.2 : 1,
    hair: lab.look === 'guy' ? '#2b1b12' : undefined,
    voice: { voice: lab.voice, style: { ...lab.style }, speed: lab.speed, pitch: lab.pitch, range: lab.range },
  }
}

export function labShow(): Show {
  return {
    format: SHOW_FORMAT, title: 'VOICE LAB', seed: 0, set: 'yard',
    cast: { lab: labMember() },
    cues: [{ do: 'say', who: 'lab', text: LAB_LINES[lab.line % LAB_LINES.length] }],
  }
}

export function labSnapshot() {
  return { look: lab.look, voice: lab.voice, style: { ...lab.style }, pitch: lab.pitch, speed: lab.speed, range: lab.range, line: LAB_LINES[lab.line % LAB_LINES.length] }
}

// ---- panel -------------------------------------------------------------------------
type Kind = 'chip' | 'step' | 'action' | 'label' | 'value'
interface Button { kind: Kind; x: number; y: number; w: number; h: number; label: string; on?: boolean; fill?: number; run: () => void }

function buttons(): Button[] {
  const out: Button[] = []
  const add = (kind: Kind, x: number, y: number, w: number, h: number, label: string, run: () => void, on = false, fill?: number) => out.push({ kind, x, y, w, h, label, run, on, fill })
  VOICES.forEach((v, i) => add('chip', 64 + i * 74, 72, 70, 26, v, () => setLab({ voice: v }, true), lab.voice === v))
  LOOKS.forEach((l, i) => add('chip', 64 + (i % 4) * 78, 104 + Math.floor(i / 4) * 28, 74, 24, l.toUpperCase(), () => setLab({ look: l }, true), lab.look === l))
  STYLES.filter((s) => s !== 'neutral').forEach((s, i) => {
    const w = lab.style[s] ?? 0
    add('chip', 64 + (i % 4) * 78, 164 + Math.floor(i / 4) * 26, 74, 24, s, () => {
      const at = LEVELS.findIndex((l) => Math.abs(l - w) < 0.15)
      const next = LEVELS[(at + 1) % LEVELS.length]
      setLab({ style: { ...lab.style, [s]: next } }, true)
    }, w > 0, Math.min(1, w / 1.8))
  })
  const slider = (y: number, name: string, value: string, dec: () => void, inc: () => void) => {
    add('label', 64, y, 70, 26, name, () => {})
    add('step', 138, y, 32, 26, '-', () => { dec(); lab.nonce++ })
    add('value', 174, y, 70, 26, value, () => {})
    add('step', 248, y, 32, 26, '+', () => { inc(); lab.nonce++ })
  }
  slider(246, 'PITCH', `${lab.pitch >= 0 ? '+' : ''}${lab.pitch}st`, () => setLab({ pitch: lab.pitch - 1 }), () => setLab({ pitch: lab.pitch + 1 }))
  slider(274, 'SPEED', `x${lab.speed.toFixed(2)}`, () => setLab({ speed: lab.speed - 0.05 }), () => setLab({ speed: lab.speed + 0.05 }))
  slider(302, 'RANGE', `x${lab.range.toFixed(1)}`, () => setLab({ range: lab.range - 0.1 }), () => setLab({ range: lab.range + 0.1 }))
  add('action', 64, 338, 92, 30, 'SPEAK', () => { lab.nonce++; touch() })
  add('action', 162, 338, 112, 30, 'NEXT LINE', () => { lab.line++; lab.nonce++; touch() })
  add('action', 280, 338, 96, 30, 'RANDOM', () => {
    const r = randomVoice(Date.now() >>> 0)
    setLab({ voice: r.voice, style: r.style, pitch: r.pitch, speed: r.speed, range: r.range }, true)
  })
  add('action', 64, 374, 190, 26, 'COPY CAST JSON', () => {
    const { name: _n, ...rest } = labMember()
    const json = JSON.stringify({ name: 'NAME', ...rest }, null, 1)
    if (!navigator.clipboard) {
      lab.toast = 'NO CLIPBOARD HERE'
      touch()
      return
    }
    navigator.clipboard.writeText(json).then(
      () => { lab.toast = 'COPIED'; touch() },
      () => { lab.toast = 'CLIPBOARD BLOCKED'; touch() },
    )
  })
  return out
}

export function hitLab(x: number, y: number): boolean {
  const b = buttons().find((b) => (b.kind === 'chip' || b.kind === 'step' || b.kind === 'action') && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h)
  if (!b) return false
  lab.toast = ''
  b.run()
  return true
}

export function drawLab(ctx: CanvasRenderingContext2D, caption: string) {
  const text = (s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'left') => {
    ctx.font = `bold ${size}px "Courier New", monospace`
    ctx.textAlign = align
    ctx.textBaseline = 'middle'
    ctx.fillStyle = color
    ctx.fillText(s, x, y)
  }
  ctx.fillStyle = 'rgba(8,4,24,.86)'
  ctx.fillRect(56, 50, 332, 360)
  ctx.fillStyle = '#ff9a2e'
  ctx.fillRect(56, 50, 332, 3)
  text('VOICE LAB  CH 46', 64, 62, 16, '#7ef9a9')
  for (const b of buttons()) {
    if (b.kind === 'label') { text(b.label, b.x, b.y + b.h / 2, 14, '#9ad7ff'); continue }
    if (b.kind === 'value') { text(b.label, b.x + b.w / 2, b.y + b.h / 2, 15, '#ffda51', 'center'); continue }
    const lit = b.kind === 'chip' && b.on
    ctx.fillStyle = b.kind === 'chip' ? (lit && b.fill === undefined ? '#ffb347' : '#2a2150') : '#4a3585'
    ctx.fillRect(b.x, b.y, b.w, b.h)
    if (b.fill) {
      // Weighted style chips fill from the left in proportion to their blend weight.
      ctx.fillStyle = '#ffb347'
      ctx.fillRect(b.x, b.y, b.w * b.fill, b.h)
    }
    const darkText = lit && (b.fill === undefined || b.fill > 0.5)
    text(b.label, b.x + b.w / 2, b.y + b.h / 2, 14, darkText ? '#1b0b2e' : '#ffffff', 'center')
  }
  if (lab.toast) text(lab.toast, 264, 387, 14, '#ffda51')
  if (caption) {
    ctx.font = 'bold 16px "Courier New", monospace'
    const words = caption.split(' ')
    const lines: string[] = []
    let line = ''
    for (const w of words) {
      if (line && ctx.measureText(line + ' ' + w).width > 176) { lines.push(line); line = w } else line = line ? line + ' ' + w : w
    }
    lines.push(line)
    const h = lines.length * 20 + 12
    ctx.fillStyle = 'rgba(8,4,24,.86)'
    ctx.fillRect(396, 416 - h, 180, h)
    lines.slice(0, 5).forEach((l, i) => text(l, 402, 416 - h + 16 + i * 20, 16, '#ffffff'))
  }
}

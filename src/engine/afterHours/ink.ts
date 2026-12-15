import { cableAudio, type VoiceProfileId } from '../cableAudio'

// Immediate-mode cel stand. All shows share a 320 x 240 layout, including double-resolution masters.
export let c: CanvasRenderingContext2D
export const { sin: s, cos: k, abs: a, floor: f, PI } = Math,
  tau = 2 * PI
export const ink = '#16132c',
  milk = '#fff5db',
  gold = '#ffca43',
  rose = '#ff5063',
  mint = '#52f6cd'
export const digits = Array.from({ length: 1000 }, (_, i) => String(i))
export function wrap(n: number, m: number) {
  return ((n % m) + m) % m
}
export function hash(i: number) {
  return wrap(s(i * 82.483 + 12) * 4231.7, 1)
}
export function ramp(x: number) {
  return Math.min(1, Math.max(0, x))
}
const fonts = ['monospace', 'Arial, sans-serif', 'Georgia, serif', 'Impact, fantasy'].map((name) =>
  Array.from({ length: 90 }, (_, i) => 'bold ' + i + 'px ' + name),
)
let silentPreview = false
export function begin(ctx: CanvasRenderingContext2D, silent = false) {
  silentPreview = silent
  c = ctx
  c.save()
  c.scale(c.canvas.width / 320, c.canvas.height / 240)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
}
export function push(x: number, y: number, r = 0, z = 1, h = z) {
  c.save()
  c.translate(x, y)
  c.rotate(r)
  c.scale(z, h)
}
export function pop() {
  c.restore()
}
export function camera(x: number, y: number, z: number, r = 0) {
  push(160, 120, r, z)
  c.translate(-x, -y)
}
export function box(color: string, x: number, y: number, w: number, h: number) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}
export function bg(color: string) {
  box(color, -400, -400, 1200, 1200)
}
export function txt(
  str: string,
  x: number,
  y: number,
  size = 10,
  color = milk,
  font = 0,
  max = 300,
) {
  c.fillStyle = color
  c.font = fonts[font][size]
  c.fillText(str, x, y, max)
}
function paint(color: string, edge: string, width: number) {
  c.fillStyle = color
  c.fill()
  if (edge) {
    c.strokeStyle = edge
    c.lineWidth = width
    c.stroke()
  }
}
export function oval(color: string, x: number, y: number, w: number, h = w, edge = '', width = 2) {
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, tau)
  paint(color, edge, width)
}
export function line(color: string, w: number, x: number, y: number, u: number, v: number) {
  c.strokeStyle = color
  c.lineWidth = w
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(u, v)
  c.stroke()
}
export function poly(color: string, ...args: (number | string)[]) {
  const width = typeof args[args.length - 1] === 'number' ? Number(args.pop()) : 2
  const edge = typeof args[args.length - 1] === 'string' ? String(args.pop()) : ''
  c.beginPath()
  c.moveTo(Number(args[0]), Number(args[1]))
  for (let i = 2; i < args.length; i += 2) c.lineTo(Number(args[i]), Number(args[i + 1]))
  c.closePath()
  paint(color, edge, width)
}
export function star(
  color: string,
  x: number,
  y: number,
  r: number,
  n = 5,
  phase = 0,
  ratio = 0.48,
  edge = '',
) {
  c.beginPath()
  for (let i = 0; i < n * 2; i++) {
    const theta = phase + (i * PI) / n,
      length = i % 2 ? r * ratio : r
    c.lineTo(x + k(theta) * length, y + s(theta) * length)
  }
  c.closePath()
  paint(color, edge, 2)
}
export function face(x: number, y: number, t: number, mouth = 0, z = 1) {
  push(x, y, 0, z)
  for (let i = -1; i <= 1; i += 2) {
    oval(milk, 8 * i, 0, 7, 10, ink, 1)
    oval(ink, 8 * i + 3 * s(t), 1, 3, t % 3.7 < 0.14 ? 0.6 : 5)
    oval(rose, 14 * i, 10, 4, 2)
  }
  oval(ink, 0, 12, 6, 2 + 7 * mouth)
  oval(rose, 0, 13 + 4 * mouth, 3, 1 + 2 * mouth)
  pop()
}
export function say(lines: string[], t: number, profile: VoiceProfileId = 'bob', interval = 4) {
  const text = lines[f(t / interval) % lines.length]
  box('#100e22df', 12, 207, 296, 22)
  txt(text, 160, 218, 11, milk, 0, 286)
  return silentPreview ? 0 : cableAudio.stepDialogue(text, text, profile, t)
}
export function pine(x: number, y: number, h: number, color: string) {
  box(color, x - h * 0.04, y - h * 0.38, h * 0.08, h * 0.38)
  for (let i = 0; i < 3; i++) {
    const w = h * (0.3 - i * 0.055),
      v = y - h * (0.16 + i * 0.21)
    poly(color, x - w, v, x, v - h * 0.42, x + w, v)
  }
}

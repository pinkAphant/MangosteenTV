// World units are broadcast pixels. One cycle is two bars of eighth notes at 80 bpm.
const rhythm = [101, 206, 0, 160, 124, 0, 188, 222, 101, 0, 142, 206, 115, 0, 176, 0]
const eighth = 0.375
const step = 1 / 120
const scale = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24]
const colors = ['#ff83db', '#ae9bff', '#ff996f', '#ffdb65', '#93f99d', '#54f8f6']
const limit = 16

export type Point = { x: number; y: number }
export type Wire = {
  a: Point
  b: Point
  length: number
  hz: number
  color: string
  age: number
  hitX: number
  hitY: number
}
type Drop = Point & { vx: number; vy: number; last?: Wire; hits: number; heart: boolean }
type Pluck = (hz: number, x: number, strength: number) => void

export function point(x: number, y: number): Point {
  return { x: Math.round(Math.max(5, Math.min(315, x))), y: Math.round(Math.max(5, Math.min(214, y))) }
}

function wire(a: Point, b: Point): Wire {
  const length = Math.hypot(a.x - b.x, a.y - b.y)
  // Shortening a string by half raises it an octave, snapped to D minor pentatonic.
  const note = Math.max(0, Math.min(10, Math.round(5 * Math.log2(138 / length))))
  return {
    a,
    b,
    length,
    hz: 146.832 * 2 ** (scale[note] / 12),
    color: colors[note % colors.length],
    age: 1,
    hitX: 0,
    hitY: 0,
  }
}

function score(encoded: string | null): Wire[] {
  if (encoded === '-') return []
  if (encoded && encoded.length <= 8 * limit && /^(?:[a-z0-9]{8})+$/.test(encoded)) {
    const parsed: Wire[] = []
    for (let i = 0; i < encoded.length; i += 8) {
      const read = (n: number) => parseInt(encoded.slice(i + n, i + n + 2), 36)
      const s = wire(point(read(0), read(2)), point(read(4), read(6)))
      if (s.length >= 10) parsed.push(s)
    }
    if (parsed.length) return parsed
  }
  return [
    wire(point(54, 82), point(130, 104)),
    wire(point(186, 96), point(239, 77)),
    wire(point(133, 127), point(181, 135)),
    wire(point(73, 179), point(164, 157)),
    wire(point(192, 170), point(260, 187)),
  ]
}

function encode(n: number) {
  return n.toString(36).padStart(2, '0')
}

export class RainHarp {
  strings: Wire[]
  drops: Drop[] = Array.from({ length: 32 }, () => ({ x: 0, y: 250, vx: 0, vy: 0, hits: 0, heart: false }))
  time = 0
  purrUntil = 0
  private fraction = 0
  private tick = 0
  private next = 0
  private undoStack: Wire[][] = []
  private start?: Point
  private moving = -1
  preview?: Wire

  private pluck: Pluck

  constructor(encoded: string | null, pluck: Pluck) {
    this.pluck = pluck
    this.strings = score(encoded)
  }

  encode() {
    return (
      this.strings.map(({ a, b }) => encode(a.x) + encode(a.y) + encode(b.x) + encode(b.y)).join('') || '-'
    )
  }

  get editing() { return !!this.start }

  get canUndo() {
    return this.undoStack.length > 0
  }

  get full() {
    return this.strings.length >= limit
  }

  pet() {
    if (this.purrUntil - this.time > 0.75) return
    this.purrUntil = this.time + 1.25
    for (let i = -2; i <= 2; i++) {
      this.rain(160 + 19 * i, 57, true, 22 * i)
    }
  }

  private rain(x: number, y: number, heart = false, vx = 0) {
    const d = this.drops[this.next]
    this.next = (this.next + 1) % this.drops.length
    d.x = x
    d.y = y
    d.vx = vx
    d.heart = heart
    d.vy = 22
    d.hits = 0
    d.last = undefined
  }

  private strike(s: Wire, x: number, y: number, strength: number) {
    s.hitX = x
    s.hitY = y
    s.age = 0
    this.pluck(s.hz, x, strength)
  }

  // Swept segment intersection. Resolve the first contact, even for crossed
  // strings. Each drop can ring the same string again only after a different one.
  private fall(d: Drop) {
    d.vy += 220 * step
    const dx = d.vx * step,
      dy = d.vy * step
    let first = 1,
      hit: Wire | undefined
    if (d.hits < 4) {
      for (const s of this.strings) {
        if (s === d.last) continue
        const ux = s.b.x - s.a.x,
          uy = s.b.y - s.a.y
        const det = dx * uy - dy * ux
        if (Math.abs(det) < 0.0001) continue
        const ax = s.a.x - d.x,
          ay = s.a.y - d.y
        const along = (ax * dy - ay * dx) / det
        if (along < 0 || along > 1) continue
        const at = (ax * uy - ay * ux) / det
        if (at > 0 && at <= first) {
          hit = s
          first = at
        }
      }
    }
    d.x += dx * first
    d.y += dy * first
    if (!hit) return
    const nx = (hit.b.y - hit.a.y) / hit.length,
      ny = (hit.a.x - hit.b.x) / hit.length
    const normal = d.vx * nx + d.vy * ny
    this.strike(hit, d.x, d.y, Math.min(1, 0.32 + Math.abs(normal) / 200) * 0.83 ** d.hits)
    d.vx = 0.8 * d.vx - 1.32 * normal * nx
    d.vy = 0.8 * d.vy - 1.32 * normal * ny
    d.last = hit
    d.hits++
  }

  advance(seconds: number) {
    this.fraction += Math.min(0.1, seconds)
    while (this.fraction >= step) {
      this.fraction -= step
      if (this.time >= this.tick * eighth) {
        const x = rhythm[this.tick++ % rhythm.length]
        if (x) this.rain(x, 53)
      }
      for (const s of this.strings) s.age += step
      for (const d of this.drops) {
        if (d.y < 245 && d.x > -4 && d.x < 324) this.fall(d)
      }
      this.time += step
    }
  }

  begin(p: Point) {
    this.start = p
    // Pick up an existing tuning peg to redirect or retune a string.
    this.moving = this.strings.findIndex(
      ({ a, b }) => Math.hypot(p.x - a.x, p.y - a.y) < 7 || Math.hypot(p.x - b.x, p.y - b.y) < 7,
    )
  }

  move(p: Point) {
    if (!this.start) return
    const s = this.strings[this.moving]
    const anchor = s ? (Math.hypot(this.start.x - s.a.x, this.start.y - s.a.y) < 7 ? s.b : s.a) : this.start
    this.preview = wire(anchor, p)
  }

  cancel() {
    this.preview = this.start = undefined
    this.moving = -1
  }

  end(p: Point) {
    if (!this.start) return false
    this.move(p)
    const s = this.preview!
    const index = this.moving
    const tap = Math.hypot(this.start.x - p.x, this.start.y - p.y) < 5
    this.cancel()
    if (tap || (index < 0 && s.length < 10)) {
      for (const old of this.strings) {
        const { a, b, length } = old
        const k = Math.max(
          0,
          Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / (length * length)),
        )
        const x = a.x + k * (b.x - a.x),
          y = a.y + k * (b.y - a.y)
        if (Math.hypot(p.x - x, p.y - y) < 7) {
          this.strike(old, x, y, 1)
          return false
        }
      }
      if (p.x >= 88 && p.x <= 235 && p.y < 59) this.pet()
      else this.rain(p.x, p.y)
      return false
    }
    if (this.full && index < 0) return false
    this.undoStack.push(this.strings.slice())
    if (this.undoStack.length > 64) this.undoStack.shift()
    if (index >= 0) this.strings.splice(index, 1)
    if (s.length >= 10) {
      this.strings.push(s)
      this.strike(s, (s.a.x + s.b.x) / 2, (s.a.y + s.b.y) / 2, 1)
    }
    return true
  }

  undo() {
    const previous = this.undoStack.pop()
    if (!previous) return false
    this.cancel()
    this.strings = previous
    return true
  }
}

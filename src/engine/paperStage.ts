type Ctx = CanvasRenderingContext2D
const ink = '#211733'
const paths = new Map<string, Path2D>()

// The cutout paths are constant. Cache them lazily, including mirrored pieces.
export function piece(c: Ctx, d: string, color: string, width = 0, outline = ink) {
  let path = paths.get(d)
  if (!path) {
    path = new Path2D(d)
    paths.set(d, path)
  }
  c.fillStyle = color
  c.fill(path)
  if (width) {
    c.strokeStyle = outline
    c.lineWidth = width
    c.stroke(path)
  }
}

export function rect(c: Ctx, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}

export function oval(c: Ctx, x: number, y: number, rx: number, ry: number, color: string, edge = 0, outline = ink) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  c.fillStyle = color
  c.fill()
  if (edge) {
    c.strokeStyle = outline
    c.lineWidth = edge
    c.stroke()
  }
}

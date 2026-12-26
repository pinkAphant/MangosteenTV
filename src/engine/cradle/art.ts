import type { RainHarp, Wire } from './harp'

type Canvas = CanvasRenderingContext2D
const ink = '#130e35', cream = '#ffefba', ice = '#9cffff'
let city: HTMLCanvasElement | undefined

function box(c: Canvas, color: string, x: number, y: number, w: number, h: number) {
  c.fillStyle = color
  c.fillRect(Math.round(x), Math.round(y), w, h)
}

function star(c: Canvas, x: number, y: number, size: number, color: string) {
  box(c, color, x - size, y, 2 * size + 1, 1)
  box(c, color, x, y - size - 1, 1, 2 * size + 3)
  box(c, '#ffffff', x, y, 1, 1)
}

const letters: Record<string, number[]> = {
  C: [15,16,16,16,16,16,15], A: [14,17,17,31,17,17,17], T: [31,4,4,4,4,4,4],
  "'": [8,8,16,0,0,0,0], S: [15,16,16,14,1,1,30], R: [30,17,17,30,20,18,17],
  D: [30,17,17,17,17,17,30], L: [16,16,16,16,16,16,31], E: [31,16,16,30,16,16,31],
  F: [31,16,16,30,16,16,16], M: [17,27,21,21,17,17,17],
}

function logo(c: Canvas, word: string, x: number, y: number, scale: number, color: string) {
  for (let layer = 2; layer >= 0; layer--) {
    let left = x
    for (const ch of word) {
      letters[ch].forEach((row, j) => {
        for (let i = 0; i < 5; i++) {
          if (row & (16 >> i)) {
            box(c, layer === 2 ? ink : layer ? '#992f88' : j < 3 ? '#fffadb' : color,
              left + scale * i + Math.floor((7 - j) * scale * 0.28), y + (j + layer) * scale, scale, scale)
          }
        }
      })
      left += (ch === "'" ? 3 : 6) * scale
    }
  }
}

function backdrop() {
  const canvas = document.createElement('canvas')
  canvas.width = 320
  canvas.height = 240
  const c = canvas.getContext('2d')!
  let seed = 47
  const rand = (n: number) => Math.floor(((seed = seed * 16807 % 2147483647) / 2147483647) * n)
  const sky = c.createLinearGradient(0, 0, 0, 201)
  sky.addColorStop(0, '#160e40')
  sky.addColorStop(0.5, '#302764')
  sky.addColorStop(0.76, '#704194')
  sky.addColorStop(0.93, '#d1639e')
  sky.addColorStop(1, '#ff9f7c')
  c.fillStyle = sky
  c.fillRect(0, 0, 320, 240)
  for (let i = 0; i < 210; i++) box(c, i % 4 ? '#8678c0' : cream, rand(320), rand(173), 1, 1)
  for (let i = 0; i < 26; i++) box(c, '#ff99dc22', rand(340) - 20, 118 + rand(70), rand(40) + 7, 1 + rand(2))
  // Crescent behind high cirrus.
  for (let y = -18; y <= 18; y++) {
    const w = Math.round(Math.sqrt(324 - y * y))
    const cut = Math.sqrt(Math.max(0, 289 - (y + 7) ** 2))
    const end = y > 10 ? w : Math.min(w, Math.round(7 - cut))
    box(c, y < 8 ? cream : '#ffbd82', 276 - w, 33 + y, Math.max(0, w + end + 1), 1)
  }
  box(c, '#e98ccc', 246, 46, 30, 1)
  box(c, '#a56ec1', 252, 49, 24, 1)
  box(c, '#855cb1', 285, 39, 23, 1)
  logo(c, "CAT'S", 13, 13, 2, '#ffd272')
  logo(c, 'CRADLE', 10, 30, 2, '#fa99d8')
  logo(c, 'FM', 69, 18, 1, ice)

  // The gap in the middle leaves the lower strings legible against the sunset.
  for (let layer = 0; layer < 3; layer++) {
    for (let x = -4; x < 320;) {
      const w = 6 + rand(9) + layer * 6
      const y = 181 + layer * 18 - rand(25) - Math.round(55 * Math.pow(Math.abs(x - 157) / 160, 3))
      const wall = ['#553575', '#302356', ink][layer]
      box(c, wall, x, y, w, 240 - y)
      box(c, wall, x + 2, y - 3, w - 5, 3)
      if (rand(4) === 0) {
        box(c, wall, x + 4, y - 14, 1, 15)
        box(c, '#ff776e', x + 4, y - 14, 1, 1)
      }
      box(c, '#f393c54d', x, y, w, 1)
      box(c, '#41287777', x, y + 1, 3, 220 - y)
      for (let v = y + 4; v < 222; v += 5) {
        for (let u = x + 2; u < x + w - 2; u += 4) {
          if (rand(4) === 0) box(c, layer === 0 ? '#bb6aa5' : rand(3) ? '#ffb284' : '#62c5ce', u, v, 2, 2)
        }
      }
      x += w + rand(3)
    }
  }
  // Antenna and a rooftop neon sign.
  for (let i = 0; i < 5; i++) {
    box(c, ink, 293 - i, 90 + 11 * i, 1, 12)
    box(c, ink, 294 + i, 90 + 11 * i, 1, 12)
    box(c, ink, 292 - i, 100 + 11 * i, 4 + 2 * i, 2)
  }
  box(c, ink, 285, 140, 17, 100)
  box(c, ink, 8, 157, 38, 66)
  box(c, '#493065', 11, 160, 32, 45)
  for (let i = 0; i < 6; i++) box(c, i % 3 ? '#f084b0' : '#212050', 14, 164 + i * 7, 26, 2)
  box(c, ink, 13, 144, 2, 14)
  box(c, ink, 39, 144, 2, 14)
  box(c, ink, 6, 128, 42, 21)
  box(c, '#fa73aa', 8, 130, 38, 17)
  box(c, '#3e174e', 9, 131, 36, 15)
  c.font = 'bold 12px monospace'
  c.textAlign = 'center'
  c.fillStyle = '#ffb5c8'
  c.fillText('MISO', 27, 143, 33)
  box(c, ink, 0, 219, 320, 21)
  return canvas
}

// Two broadcast pixels per stitch. The paws hang over the cloud.
const cat = [
  '    ###                   ###    ',
  '   #ppp##               ##ppp#   ',
  '   #pwwpp##  #########  ##pwwp#   ',
  '   #wpprrpp##wooowooow##pprrpw#  ',
  '   #wprrrrpooowowowowowwprrrpw#  ',
  '   #wprrroooooowowowowwwwwrrpw#  ',
  '   #wproooooooowwwwwwwwwwwwrpw#  ',
  '  #woooooooooowwwwwwwwwwwwwwww#  ',
  '  #wooooooooowwwwwwwwwwwwwwwww#  ',
  ' #wooooooooowwwwwwwwwwwwwwwwwww# ',
  ' #woooo#ooo#wwwwwwwww#www#wwwww# ',
  ' #wooooo###wwwwwwwwwww###wwwwww# ',
  ' #wwprrwwwwwwwwpppwwwwwwwwrrpww# ',
  '###wwwwwwwwwwwww#wwwwwwwwwwwww###',
  '  #wwwwwwwwww#ww#ww#wwwwwwwwww#  ',
  '## #wwwwwwwwww##w##wwwwwwwwww# ##',
  '    ##ppwwwwwwwwwwwwwwwwwpp##    ',
  '      #p###############pp##      ',
]
const fur: Record<string, string> = { '#': ink, w: '#fff1ce', p: '#ffbf94', o: '#fa9249', r: '#ff8494' }
const tufts = [[-61,44,11],[-46,39,16],[-25,43,15],[0,43,16],[24,42,16],[46,37,17],[62,44,11]]

function heart(c: Canvas, x: number, y: number) {
  box(c, '#ff497b', x - 4, y - 2, 3, 2)
  box(c, '#ff497b', x + 1, y - 2, 3, 2)
  box(c, '#ff497b', x - 4, y, 8, 2)
  box(c, '#ff497b', x - 3, y + 2, 6, 1)
  box(c, '#ff497b', x - 2, y + 3, 4, 1)
  box(c, '#ff497b', x - 1, y + 4, 2, 1)
  box(c, '#ffedca', x - 3, y - 1, 2, 2)
}

function stormCat(c: Canvas, t: number, happy: boolean) {
  // A slow flick from the tip of the striped tail.
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < 24; i++) {
      const x = 206 + i * 1.45 + Math.sin(i * 0.25 + t * 1.6) * i * 0.16
      const y = 36 - i * 0.95 + Math.cos(i * 0.25 + t * 1.6) * i * 0.19
      const w = pass ? 7 : 11
      box(c, pass ? i >= 19 ? cream : i % 9 < 4 ? '#f8824e' : '#ffbb69' : ink, x - (w >> 1), y - (w >> 1), w, w)
    }
  }
  for (const [color, pad, dy] of cloudLayers) {
    for (const [x, y, r] of tufts) {
      for (let i = -r - pad; i <= r + pad; i++) {
        const w = Math.round(Math.sqrt((r + pad) ** 2 - i ** 2))
        box(c, color, 160 + x - w, y + dy + i, w * 2 + 1, 1)
      }
    }
  }
  box(c, '#d0b6fc', 117, 39, 86, 10)
  box(c, '#ebdaff', 102, 31, 9, 2)
  box(c, '#ebdaff', 196, 28, 10, 2)
  const y = happy ? 4 : 7 + Math.round(Math.sin(t * 1.75))
  for (let j = 0; j < cat.length; j++) {
    const row = cat[j]
    for (let i = 0; i < row.length; i++) {
      if (row[i] !== ' ') box(c, fur[row[i]], 127 + 2 * i, y + j * 2, 2, 2)
    }
  }
  for (let side = -1; side <= 1; side += 2) {
    if (happy) heart(c, 160 + side * 14, y + 20)
    const x = 160 + 21 * side
    box(c, ink, x - 7, 39, 14, 9)
    box(c, ink, x - 5, 37, 10, 13)
    box(c, '#ffbf94', x - 5, 40, 10, 8)
    box(c, '#fff1ce', x - 5, 40, 10, 6)
    box(c, '#fff1ce', x - 3, 38, 6, 2)
    box(c, '#f7a16c', x - 3, 44, 2, 4)
    box(c, '#f7a16c', x + 1, 44, 2, 4)
  }
}

const cloudLayers = [
  [ink, 2, 0], ['#7554be', 0, 0], ['#a28de7', -1, -2], ['#d0b6fc', -3, -3],
] as const

function peg(c: Canvas, x: number, y: number, color: string) {
  box(c, ink, x - 5, y - 3, 11, 7)
  box(c, ink, x - 3, y - 5, 7, 11)
  box(c, color, x - 3, y - 2, 7, 5)
  box(c, color, x - 2, y - 3, 5, 7)
  box(c, ink, x - 1, y - 1, 3, 3)
  box(c, '#fff', x - 2, y - 2, 2, 2)
}

function string(c: Canvas, s: Wire) {
  const { a, b, color, age } = s
  const wave = age > 0.4 ? 0 : 6 * Math.sin(57 * age) * Math.exp(-9 * age)
  const dx = b.x - a.x, dy = b.y - a.y
  c.beginPath()
  c.moveTo(a.x, a.y)
  c.quadraticCurveTo(a.x + dx / 2, a.y + dy / 2 + wave, b.x, b.y)
  c.lineWidth = 6
  c.strokeStyle = ink
  c.stroke()
  c.lineWidth = 3
  c.strokeStyle = color
  c.stroke()
  c.lineWidth = 1
  c.strokeStyle = age < 0.18 ? '#fff' : '#ffffff77'
  c.stroke()
  peg(c, a.x, a.y, color)
  peg(c, b.x, b.y, color)
  if (age < 0.35) {
    const r = 4 + age * 40
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + 0.45
      box(c, color, s.hitX + r * Math.cos(a), s.hitY + r * Math.sin(a), 2, 2)
    }
    star(c, s.hitX, s.hitY, Math.floor(6 - 17 * age), cream)
  }
}

export function renderCradle(c: Canvas, harp: RainHarp) {
  c.save()
  c.drawImage(city ??= backdrop(), 0, 0)
  const t = harp.time
  star(c, 294, 90, Math.round(1 + Math.sin(t * 3)), '#ff6985')
  star(c, 46, 69, Math.round(2 + Math.sin(t * 2)), '#ffb5e5')
  star(c, 250, 106, Math.round(2 + Math.cos(t * 2)), '#8defff')
  star(c, 90, 19, Math.round(1 + Math.cos(t * 1.8)), cream)
  star(c, 289, 21, 2, cream)
  stormCat(c, t, harp.purrUntil > t)
  for (const s of harp.strings) string(c, s)
  for (const d of harp.drops) {
    if (d.y > 218 || d.x < -4 || d.x > 324) continue
    const { x, y } = d
    if (d.heart) {
      heart(c, x, y)
      continue
    }
    const color = d.last?.color ?? ice
    c.globalAlpha = 0.4
    box(c, color, x - d.vx * 0.05, y - d.vy * 0.05, 2, 2)
    c.globalAlpha = 1
    box(c, ink, x - 3, y - 2, 7, 5)
    box(c, ink, x - 2, y - 4, 5, 8)
    box(c, color, x - 2, y - 1, 5, 3)
    box(c, color, x - 1, y - 3, 3, 6)
    box(c, '#fff', x - 1, y - 1, 2, 2)
  }
  if (harp.preview) {
    c.globalAlpha = 0.8
    string(c, harp.preview)
    c.globalAlpha = 1
  }
  c.font = 'bold 10px monospace'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = cream
  c.fillText(harp.full ? 'FULL  /  JOIN TWO ENDS TO CUT' : 'DRAG A STRING   /   TAP TO PLUCK', 112, 230, 202)
  c.fillStyle = ice
  c.fillText(harp.canUndo ? 'Z  UNDO' : 'PET MISO', 271, 230)
  c.restore()
}

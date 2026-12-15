import { mix, programIndex } from './broadcastSchedule'
import { cableAudio } from './cableAudio'
import { piece, rect, oval } from './paperStage'
import { wardCases } from './wardCases'

type Ctx = CanvasRenderingContext2D
type PuppetHead = (c: Ctx, x: number, y: number, scale: number, mouth: number, kind: 'rambutan', t: number) => void
const black = '#171206'
const paper = '#fae2af'
const yellow = '#fff348'
const brass = '#cf9023'
const sides = [-1, 1]
export const CASE_SEC = 20
const shots = ['request', 'reply', 'escalation', 'comeback'] as const

// Paint the one-point perspective corridor once, then move the camera within it.
let corridor: HTMLCanvasElement | undefined
let ident: HTMLImageElement | undefined
function hallway() {
  if (corridor) return corridor
  const canvas = document.createElement('canvas')
  canvas.width = 320
  canvas.height = 190
  const c = canvas.getContext('2d')!
  rect(c, 0, 0, 320, 190, '#645b25')
  piece(c, 'M0 0 H320 L176 96 H144Z', '#484222')
  piece(c, 'M0 190 L144 110 H176 L320 190Z', '#3d3816')
  piece(c, 'M60 190 L145 110 H174 L227 190Z', '#a69223')
  piece(c, 'M100 190 L150 110 H158 L137 190Z', '#d7c328')
  c.strokeStyle = '#211b0c'
  c.lineWidth = 1
  c.beginPath()
  for (let x = -320; x <= 640; x += 60) {
    c.moveTo(x, 0)
    c.lineTo(160, 107)
    c.lineTo(x, 190)
  }
  for (const y of [14, 39, 58, 72, 82, 90, 96, 115, 120, 127, 137, 153, 176]) {
    c.moveTo(0, y)
    c.lineTo(320, y)
  }
  c.stroke()
  for (const side of sides) {
    c.save()
    if (side === -1) { c.translate(320, 0); c.scale(-1, 1) }
    piece(c, 'M0 0 L150 94 V112 L0 190Z', '#b29650')
    piece(c, 'M0 79 L150 102 V112 L0 190Z', '#555017')
    piece(c, 'M0 175 L150 110 V112 L0 190Z', '#231d08')
    for (const z of [1, 0.59, 0.34, 0.2, 0.11]) {
      c.save()
      c.translate(160, 104)
      c.scale(z, z)
      piece(c, 'M-142 -64 L-104 -45 V56 L-142 76Z', '#1a140b')
      piece(c, 'M-137 -56 L-110 -42 V53 L-137 68Z', '#393010')
      piece(c, 'M-134 -53 L-120 -43 V55 L-134 66Z', '#0b0a04')
      rect(c, -111, -37, 2, 88, '#e3cc63')
      rect(c, -99, -20, 8, 5, paper)
      rect(c, -98, -18, 6, 1, black)
      rect(c, -118, 6, 4, 3, brass)
      rect(c, -147, -63, 2, 132, '#5b521b')
      c.restore()
    }
    c.restore()
  }
  rect(c, 146, 89, 28, 24, '#605414')
  rect(c, 151, 93, 18, 20, '#171305')
  rect(c, 153, 95, 14, 18, '#020303')
  for (const y of [7, 42, 65, 79, 87]) {
    const w = Math.round((100 - y) * 1.1)
    const h = Math.ceil(w / 11)
    rect(c, 158 - w / 2, y - 3, w + 4, h + 3, black)
    c.shadowColor = '#fff200'
    c.shadowBlur = h * 2
    rect(c, 160 - w / 2, y, w, h, '#fff34a')
    c.shadowBlur = 0
    rect(c, 161 - w / 2, y + 1, w - 2, Math.ceil(h * 0.5), '#ffffd5')
  }
  // Fixed print grain: no full-screen flashing or random noise per frame.
  for (let i = 0; i < 9600; i++) {
    const n = mix(i)
    rect(c, n % 320, (n >>> 12) % 190, 2, 1, i & 1 ? '#ffef9b1b' : '#0c080228')
  }
  corridor = canvas
  return canvas
}

function rivet(c: Ctx, x: number, y: number) {
  oval(c, x, y, 2.8, 2.8, brass, 1.2, black)
  rect(c, x - 1, y - 2, 1.8, 1.5, '#fffeaa')
}

function clod(c: Ctx, t: number, mouth: number, recoil: number, form: number) {
  c.save()
  oval(c, 225, 175, 45, 6, '#2b210af0')
  c.translate(224 + 82 * recoil, 76 - 45 * recoil)
  c.rotate(1.1 * recoil)
  for (const s of sides) {
    c.save()
    c.scale(s, 1)
    piece(c, 'M7 60 L23 60 20 84 22 94 12 95 11 85Z', '#c4aa89', 1.4, black)
    piece(c, 'M8 70 L15 68 14 92 12 87Z', '#766044')
    piece(c, 'M10 91 L22 86 31 98 29 102 10 100Z', paper, 1.8, black)
    piece(c, 'M11 93 L23 90 26 94 10 95Z', '#95704d')
    c.restore()
  }
  piece(c, 'M-19 20 L19 23 26 52 22 69 -22 69 -26 52Z', '#ecd3a9', 1.6, black)
  piece(c, 'M-24 49 L-17 25 20 27 24 46 4 66 13 45 0 48 -8 37Z', '#9d7951')
  for (let y = 47; y <= 65; y += 8) rect(c, 2, y, 3, 3, '#5c4329')
  c.rotate(-0.04 + 0.025 * Math.sin(t * 1.9))
  piece(c, 'M-14 -3 L-30 0 -40 17 -26 24 -18 34 18 34 28 23 37 12 29 -6 10 -9Z', '#eed6a7', 1.6, black)
  piece(c, 'M-40 14 L-29 4 -21 23 12 34 -19 34 -27 23Z M23 -4 L32 11 16 34 21 9Z', '#a48257')
  piece(c, 'M-15 -9 L1 17 15 -7Z', '#80512d')
  piece(c, 'M-15 -8 L-20 9 -10 8 -14 12 0 17Z M14 -9 L20 7 12 6 15 11 1 17Z', '#fff2d2', 1, black)
  rect(c, -19, 33, 39, 5, '#513623')
  rect(c, -4, 33, 9, 5, brass)
  rect(c, -2, 34, 5, 3, black)
  piece(c, 'M-39 16 L-55 35 -47 44 -25 22Z M24 18 L38 13 48 32 32 32Z', '#e6a874', 1.5, black)
  c.save()
  c.translate(-1, 10)
  c.scale(0.7, 0.57)
  // Three little HR files on lanyards.
  for (let i = -1; i <= 1; i++) {
    c.save()
    c.translate(i * 14, 22)
    c.rotate(0.1 * Math.sin(3 * t + i))
    rect(c, 0, 0, 1, 11, black)
    rect(c, -6, 10, 13, 18, '#673a1d')
    rect(c, -4, 12, 9, 14, paper)
    for (let k = 0; k < 3; k++) rect(c, -3, 16 + k * 3, 7, 1, '#84602d')
    rivet(c, 0, 9)
    c.restore()
  }

  c.restore()
  c.save()
  c.translate(-6, -13 + Math.round(1.5 * Math.sin(t * 2.3)))
  c.rotate(-0.29 + 0.06 * Math.sin(3 * t) * mouth)
  // Faceted bob and painted cheek planes. Only the mouth follows the voice.
  piece(c, 'M-31 3 L-23 -27 -11 -36 13 -35 24 -26 32 5 24 11 -24 10Z', '#27170f', 2, black)
  piece(c, 'M-30 3 L-18 -30 -11 -25 -22 6Z M18 -20 L26 4 31 3 23 -23Z', '#512b1d')
  piece(c, 'M-19 -14 L-12 -28 6 -31 19 -14 16 5 6 16 -7 15 -17 3Z', '#f4bf80', 1.4, black)
  piece(c, 'M-18 -13 L-3 -27 -4 -14 -11 -2 -17 0Z M0 14 L14 3 13 -11 18 -12 16 5 6 16Z', '#b07046')
  piece(c, 'M-15 -2 L-6 -3 -4 2 -15 1Z M6 -3 L17 -6 14 0 5 2Z', '#ffd598')
  piece(c, 'M-2 -12 L-5 -1 3 0 1 -10Z', '#925133')
  piece(c, 'M-1 -13 L3 -3 -3 -2Z', '#ffdb91')
  rect(c, -4, -2, 2, 1, black)
  rect(c, 0, -2, 2, 1, black)
  for (const s of sides) {
    c.save()
    c.scale(s, 1)
    piece(c, 'M3 -12 L13 -13 17 -8 9 -4 4 -6Z', '#7e482f')
    piece(c, 'M2 -18 L7 -15 17 -14 8 -13 4 -15Z', black)
    piece(c, 'M4 -8 L8 -11 15 -10 11 -7Z', black)
    if (t % 5 > 0.18) {
      piece(c, 'M5 -8 L11 -10 14 -9 9 -7Z', paper)
      rect(c, 8, -10, 3, 3, black)
    }
    c.restore()
  }
  piece(c, 'M-12 3 L-2 5 1 4 12 2 7 8 -2 10 -9 7Z', '#8b2631')
  c.save()
  c.translate(0, 5)
  c.scale(1, 0.25 + mouth * 1.3)
  piece(c, 'M-12 -2 Q-2 3 12 -2 Q1 11 -12 -2Z', '#270e0b')
  c.restore()
  piece(c, 'M-20 -15 L-23 -26 -10 -34 9 -32 -5 -27 -10 -18 -9 -25 -15 -16 -13 -24Z', '#351d12')
  piece(c, 'M-18 -30 L-19 -40 -8 -44 13 -43 18 -34 6 -36Z', '#fff1d4', 1.5, black)
  piece(c, 'M0 -36 C-11 -42 -2 -44 0 -41 C3 -45 9 -42 0 -36Z', '#8b2722')
  c.restore()
  c.save()
  c.translate(-51, 32 + Math.round(3 * Math.sin(t * 3)))
  c.rotate(-0.18)
  oval(c, 2, 3, 22, 13, '#692678', 1, black)
  oval(c, 2, 3, 18, 9, '#b6a37e')
  piece(c, 'M-13 -12 H14 L11 20 H-9Z', '#8534aa', 2, black)
  rect(c, -14, -15, 29, 6, '#c761cd')
  rect(c, -5, -22, 8, 8, '#de95e6')
  for (let i = 0; i < 5; i++) oval(c, 4 * Math.cos(i * 1.26), 4 * Math.sin(i * 1.26), 3, 3, paper)
  oval(c, 0, 0, 2, 2, brass)
  for (let i = 0; i < 3; i++) oval(c, -10, 8 + i * 5, 8, 3, paper, 1, black)
  c.restore()

  c.translate(44, 35 - mouth * 4)
  c.rotate(0.14)
  rect(c, -22, -30, 44, 61, black)
  rect(c, -20, -28, 40, 57, '#99521c')
  rect(c, -17, -25, 34, 51, '#fce1ab')
  rect(c, -9, -32, 18, 10, '#705845')
  rivet(c, 0, -31)
  for (let i = 0; i < 3; i++) {
    c.strokeStyle = black
    c.lineWidth = 1
    c.strokeRect(-13, -17 + i * 7, 4, 4)
    rect(c, -5, -16 + i * 7, 12 + ((form >>> (i * 4)) % 9), 1, black)
    oval(c, 19, i * 8, 7, 4, paper, 1, black)
  }
  piece(c, 'M-12 12 L-9 8 -4 13 9 2 12 5 -4 20Z', '#351c11')
  c.restore()
}

function rambutan(c: Ctx, head: PuppetHead, t: number, mouth: number, swing: number) {
  c.save()
  c.translate(71, 110)
  oval(c, 0, 68, 43, 6, '#261004')
  for (const side of sides) {
    rect(c, side * 12 - 4, 52, 8, 16, black)
    oval(c, side * 13, 66, 8, 4, black)
  }
  piece(c, 'M-16 9 L-33 58 30 58 16 8Z', '#a41343', 2, black)
  piece(c, 'M-14 12 L-6 56 10 55 16 8Z', '#f94664')
  piece(c, 'M-18 5 L1 30 20 6Z', paper, 1.5, black)
  head(c, 0, 0, 1.12, mouth, 'rambutan', t)
  c.save()
  c.translate(28, 31)
  c.rotate(-1.2 + swing * 1.04)
  rect(c, -8, -4, 103, 8, black)
  rect(c, -7, -2, 101, 4, brass)
  rect(c, 75, -23, 29, 46, black)
  rect(c, 77, -21, 25, 42, '#ba3426')
  rect(c, 77, -18, 25, 4, '#f28242')
  rect(c, 80, -19, 4, 38, brass)
  oval(c, 0, 1, 8, 7, paper, 1, black)
  c.restore()
  c.restore()
}

const statements = wardCases.map(([subject, request, reply, escalation, comeback, gag = 'bonk']) => ({
  subject,
  gag,
  lines: [request, reply, escalation, comeback].map(text => {
    // Split once at a word boundary. Keep the intact string for speech.
    const split = text.length <= 32 ? -1 : text.lastIndexOf(' ', 29)
    return { text, top: split < 0 ? text : text.slice(0, split), bottom: split < 0 ? '' : text.slice(split + 1) }
  }),
}))

export function wardFileAt(seed: number, time: number) {
  return statements[programIndex(seed, 9, Math.floor(time / CASE_SEC), statements.length)]
}

let lastBonk = -1
export function renderCarefaker(c: Ctx, time: number, silent: boolean, seed: number, head: PuppetHead) {
  const slot = Math.floor(time / CASE_SEC)
  const t = time % CASE_SEC
  const file = wardFileAt(seed, time)
  const beat = Math.min(shots.length - 1, Math.floor((t - 3) / 4))
  if (!silent) cableAudio.primeWard(file.lines, beat)
  const form = mix(seed ^ slot ^ 0xc10d)
  const number = 1000 + form % 9000
  if (!ident) {
    ident = new Image()
    ident.src = '/clod-09.webp'
  }
  if (slot % 3 === 0 && t < 3 && ident.complete && ident.naturalWidth) {
    c.drawImage(ident, 0, 0, 320, 240)
    return
  }

  const shot = shots[beat]
  const line = file.lines[beat]
  const speaking = shot === 'reply' || shot === 'escalation'
  const mouth = line
    ? cableAudio.stepWard('ward_' + seed + '_' + slot + '_' + beat, line.text,
        beat, time, t - (3 + beat * 4), silent)
    : 0
  const impact = Math.max(0, Math.min(1, (t - 18) * 5))
  if (!silent && t >= 18 && t < 18.15 && slot !== lastBonk) {
    lastBonk = slot
    if (file.gag === 'bonk') cableAudio.playArcadeBonk()
    else cableAudio.playButtonTactile(file.gag === 'blanket')
  }

  c.save()
  c.textAlign = 'center'
  c.textBaseline = 'alphabetic'
  c.lineJoin = 'round'
  c.save()
  // Slow push into the escalation, then cut back to both puppets for the payoff.
  if (speaking) {
    const zoom = shot === 'reply' ? 1.65 : 2.15 + (t - 11) * 0.34
    c.translate(160, 94)
    c.scale(zoom, zoom)
    c.translate(-218, shot === 'reply' ? -71 : -59)
  } else if (shot === 'request' && form % 2) {
    c.scale(1.7, 1.7)
    c.translate(0, -48)
  }
  c.drawImage(hallway(), 0, 0)
  if ((form >> 5) & 1) {
    const eyes = Math.sin(time * 1.7) > -0.8 ? 2 : 0
    rect(c, 156, 101, 2, eyes, yellow)
    rect(c, 162, 101, 2, eyes, yellow)
  }
  oval(c, 223, 179, 70, 9, '#414305')
  oval(c, 216, 177, 60, 7, '#aeb307')
  oval(c, 185, 175, 16, 1, yellow)
  oval(c, 264, 183, 19, 3, '#d1ce11')
  clod(c, time, speaking ? mouth : 0, file.gag === 'bonk' ? impact : 0, form)
  rambutan(c, head, time, speaking ? 0 : mouth,
    file.gag === 'bonk' ? Math.min(1, Math.max(0, (t - 17.7) * 3.33)) : 0)
  if (impact && file.gag === 'blanket') {
    c.save()
    c.translate(222, 142 * (impact - 1))
    piece(c, 'M-62 177 L-50 82 Q-45 9 0 10 Q47 13 50 95 L64 175 43 169 31 178 14 172 -4 180 -26 170 -45 176Z', '#fffdee', 2, black)
    piece(c, 'M-42 170 L-30 112 -27 170 -27 168 -35 139Z M22 171 L29 121 42 168 34 155 31 176Z', '#c4bb99')
    for (const side of sides) oval(c, side * 12, 64, 4, 6, black)
    c.restore()
  } else if (impact && file.gag === 'stamp') {
    c.save()
    c.translate(224, 97)
    c.rotate(-0.18)
    c.scale(impact, impact)
    rect(c, -72, -18, 144, 36, paper)
    c.strokeStyle = c.fillStyle = '#a31b14'
    c.lineWidth = 3
    c.strokeRect(-68, -14, 136, 28)
    c.font = 'bold 18px monospace'
    c.fillText('UNRESOLVED', 0, 6)
    c.restore()
  } else if (impact) {
    c.translate(208, 112)
    c.rotate(-0.24)
    c.scale(impact, impact)
    piece(c, 'M-47 -11 L-22 -12 -27 -30 -6 -19 4 -41 10 -20 40 -34 29 -9 52 2 29 9 40 30 10 19 3 38 -7 20 -33 31 -23 12 -49 15 -34 1Z', yellow, 3, black)
    c.fillStyle = black
    c.font = '900 20px sans-serif'
    c.fillText('BONK!', 0, 7)
  }
  c.restore()

  rect(c, 9, 9, 74, 17, black)
  c.font = 'bold 11px monospace'
  c.fillStyle = yellow
  c.fillText('03:00 AM', 46, 21)
  rect(c, 0, 187, 320, 53, '#110e09')
  rect(c, 0, 187, 320, 2, yellow)
  c.fillStyle = yellow
  c.font = 'bold 10px monospace'
  c.fillText('09   /   FILE ' + number + '   /   ' + (line ? speaking ? 'CLOD' : 'QUEEN RAMBUTAN' : 'INTAKE'), 160, 201)
  c.fillStyle = '#fffbe3'
  c.font = 'bold 14px sans-serif'
  c.fillText(line?.top ?? file.subject, 160, line?.bottom ? 217 : 225, 304)
  if (line?.bottom) c.fillText(line.bottom, 160, 233, 304)
  c.restore()
}

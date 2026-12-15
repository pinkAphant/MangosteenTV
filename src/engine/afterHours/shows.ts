import {
  c,
  s,
  k,
  a,
  f,
  tau,
  hash,
  ramp,
  push,
  pop,
  camera,
  box,
  bg,
  txt,
  oval,
  line,
  poly,
  star,
  face,
  say,
  pine,
  ink,
  milk,
  gold,
  rose,
  mint,
  digits,
  wrap,
} from './ink'
const recipes = ['POLYGON SOUP', 'RGB TOAST', 'INFINITE PIE']
const chef = [
  'Fold space into a microwave-safe bowl.',
  'If it blinks, dinner is ready.',
  'Separate your reds from your breads.',
  'Never look directly at the crust.',
  'One slice feeds all possible guests.',
  'Save the other half for yesterday.',
]
export function kitchen(t: number) {
  const u = t % 8,
    i = f(t / 8) % 3
  bg('#e9aa7b')
  const m = say(chef, t, 'pitchman')
  camera(160 + 45 * ramp(u - 4) * ramp(8 - u), 120, 1 + 0.35 * ramp(u - 4) * ramp(8 - u))
  for (let x = 0; x < 340; x += 25)
    for (let y = 0; y < 166; y += 25) box((x + y) % 2 ? '#f6c594' : '#f9d9a6', x, y, 23, 23)
  box('#23777b', 0, 166, 320, 74)
  box(ink, 111, 59, 198, 121)
  box('#a4c7c9', 115, 63, 190, 112)
  box(ink, 121, 71, 137, 95)
  box(u > 6 ? '#fe9756' : '#572948', 126, 76, 127, 85)
  box(ink, 262, 72, 39, 25)
  txt(digits[Math.max(0, 6 - f(u))], 281, 85, 20, mint)
  for (let j = 0; j < 9; j++)
    oval(j === 8 ? rose : milk, 270 + (j % 3) * 12, 110 + f(j / 3) * 19, 5)
  oval('#d2c5cd', 190, 146, 56, 9)
  push(190, 125 + 3 * s(20 * t), 0.1 * s(t * 8), 1 + 0.32 * ramp(u - 5))
  if (!i) {
    oval(milk, 0, 9, 36, 13)
    oval('#df4835', 0, 5, 34, 9)
    for (let j = 0; j < 9; j++)
      star(j % 2 ? gold : mint, 28 * s(t + j), -a(s(t * 2 + j)) * 30, 7, 3, t + j, 0.5)
  }
  if (i === 1)
    for (let j = 0; j < 3; j++) {
      push(13 * (j - 1), -6, 0.22 * (j - 1))
      box(j === 0 ? rose : j === 1 ? mint : '#5d86ff', -15, -20, 30, 40)
      oval('#ffce82', 0, -18, 18, 9)
      pop()
    }
  if (i === 2)
    for (let j = 0; j < 8; j++) {
      push(0, -6, t + j * 0.785, 1 - j * 0.1)
      poly(j % 2 ? rose : gold, -18, 18, 36, 0, -18, -22)
      pop()
    }
  if (u > 6) face(0, -8, t, 1, 0.86)
  pop()
  for (let j = 0; j < 13; j++) line('#ffffff18', 1, 127 + j * 10, 77, 127 + j * 10, 160)
  push(62 + 4 * s(t * 3), 99, 0.12 * s(t * 4))
  oval(milk, 0, 84, 49, 51, ink)
  oval('#e89067', 0, 0, 37, 42, ink)
  for (let j = -1; j <= 1; j++) oval(milk, j * 21, -48 - 9 * (1 - a(j)), 23, 23, ink)
  box(milk, -34, -51, 68, 22)
  face(0, -7, t, m, 1.48)
  for (let j = -1; j <= 1; j += 2) oval(ink, j * 12, 6, 13, 5)
  poly(rose, -20, 42, 20, 42, 0, 70)
  line(ink, 5, 33, 71, 64, 36 + 8 * s(8 * t))
  oval(milk, 64, 36 + 8 * s(8 * t), 12, 14, ink)
  pop()
  pop()
  txt(recipes[i], 212, 33, 17, ink, 1)
  say(chef, t, 'pitchman')
}
const whispers = [
  'Quiet. A cube is shedding its edges.',
  'Observe the mating call of the corner.',
  'A lone cone, miles from roadwork.',
  'It signals left. It has no left.',
]
export function forest(t: number) {
  bg('#c4d2be')
  const x = 160 + 46 * s(t * 0.8),
    y = 110 + 15 * k(t * 1.7),
    z = 1 + 0.56 * ramp((t % 8) - 3) * ramp(8 - (t % 8))
  camera(x + 9 * s(t), y, z, 0.025 * s(t))
  for (let j = 0; j < 5; j++) {
    const color = woods[j]
    box(color, -90, 127 + j * 28, 560, 130)
    for (let i = -3; i < 18; i++)
      pine(
        28 * i + hash(i + j) * 24 - s(t * 0.4) * j * 6,
        132 + j * 28,
        60 + hash(i + 41 * j) * 112,
        color,
      )
    if (j === 2) {
      oval('#17273377', x, 162, 22, 6)
      push(x, y, 0.2 * s(3 * t))
      if (t % 16 < 8) {
        const w = 22 * k(t),
          d = 22 * s(t)
        for (let n = 0; n < 4; n++) {
          const b = t + (n * tau) / 4,
            p = 31 * s(b),
            q = 31 * k(b)
          if (p < q)
            poly(
              n % 2 ? '#a979bc' : '#eeb2fa',
              p,
              -18 + k(b) * 8,
              q,
              -18 - s(b) * 8,
              q,
              24 - s(b) * 8,
              p,
              24 + k(b) * 8,
            )
        }
        poly(
          '#ffe4ff',
          w * 1.41,
          -18 - d * 0.36,
          d * 1.41,
          -18 + w * 0.36,
          -w * 1.41,
          -18 + d * 0.36,
          -d * 1.41,
          -18 - w * 0.36,
        )
      } else {
        box(ink, -28, 18, 56, 6)
        poly('#ff7628', -21, 18, 0, -33, 21, 18)
        poly(milk, -12, -3, 12, -3, 8, -13, -8, -13)
      }
      face(0, 0, t, 0.4, 0.61)
      pop()
    }
  }
  pop()
  c.beginPath()
  c.rect(0, 0, 320, 240)
  c.arc(160, 115, 104, 0, tau)
  c.fillStyle = '#0c191e'
  c.fill('evenodd')
  oval('transparent', 160, 115, 97, 97, '#fff8', 1)
  txt('GLASS', 33, 29, 12, mint)
  txt(z > 1.4 ? '6x' : '4x', 285, 29)
  say(whispers, t, 'clod')
}
const woods = ['#abbfb2', '#89a899', '#59817a', '#305554', '#17353b']
const cars = [rose, gold, mint, '#bd83f8', milk, '#6493ff']
export function race(t: number, b: number) {
  const theta = (b * tau) / 8,
    mode = f(b / 8) % 3
  bg('#4b9453')
  camera(
    mode === 1 ? 160 + 110 * k(theta) : 160,
    mode === 1 ? 120 + 64 * s(theta) : 120,
    mode === 1 ? 2.25 : 1.06,
    mode === 2 ? -theta - 0.4 : 0.04 * s(t),
  )
  for (let i = 0; i < 72; i++) {
    const q = (i * tau) / 72
    push(160 + 153 * k(q), 120 + 109 * s(q), q)
    box(i % 2 ? milk : rose, -6, -7, 12, 14)
    pop()
  }
  oval('#383956', 160, 120, 143, 96, milk, 3)
  oval('#59b87b', 160, 120, 77, 34, milk, 3)
  c.setLineDash(dash)
  oval('transparent', 160, 120, 110, 65, milk, 1)
  c.setLineDash(solid)
  txt('TURBO', 160, 114, 19, ink, 3)
  txt('OVAL 2001', 160, 133, 10)
  for (let i = 0; i < 14; i++)
    for (let j = 0; j < 3; j++) box((i + j) % 2 ? milk : ink, 238 + i * 4, 114 + j * 4, 4, 4)
  for (let i = 5; i >= 0; i--) {
    const q = theta - i * 0.74 + 0.5 * s(t * 0.9 + i * 8),
      r = 17 * s(t + i)
    push(160 + (110 + r) * k(q), 120 + (65 + r) * s(q), Math.atan2(65 * k(q), -110 * s(q)))
    line('#ffea8380', 4, -10, 0, -26 - hash(i + f(b * 8)) * 12, 0)
    poly(ink, -14, -9, 16, 0, -14, 9)
    poly(cars[i], -10, -8, 18, 0, -10, 8)
    poly('#92f2ff', -5, -4, 6, 0, -5, 4)
    pop()
  }
  pop()
  push(59, 34, -0.1, 1 + 0.2 * (1 - (b % 1)))
  box(ink, -45, -16, 90, 32)
  txt('LAP', -19, 0, 17, gold, 3)
  txt(digits[1 + (f(b / 8) % 99)], 19, 0, 26, milk, 3)
  pop()
  if (b % 8 < 1.4) txt(mode === 2 ? 'WHO MOVED THE ROAD?' : 'FASTER!!', 160, 187, 22, gold, 3)
}
const dash = [6, 6],
  solid: number[] = []
const sermon = [
  'Three points can hold each other up.',
  'Leave room for another face.',
  'May every edge find a neighbor.',
  'Together we make a gentle surface.',
]
const glass = ['#e68244', '#a74368', '#3175a8', '#7bbcac', '#f5c85d']
export function temple(t: number, b: number) {
  bg('#341f39')
  camera(160, 115 + 8 * k(t * 0.4), 1.06 + 0.06 * s(t * 0.5))
  for (let i = -1; i <= 1; i++) {
    push(160 + i * 125, 91 + 40 * a(i), 0, i ? 0.61 : 1)
    oval('#1f1936', 0, 0, 89, 89, gold, 4)
    for (let j = 0; j < 24; j++) {
      push(0, 0, (j * tau) / 24)
      poly(glass[(j + f(b / 4)) % 5], 0, 20, -11, 82, 11, 82, 0, 20, ink)
      poly(glass[(j + 2) % 5], 0, 31, -6, 67, 6, 67, 0, 31, ink)
      pop()
    }
    star(gold, 0, 0, 48, 3, -tau / 4, 0.5, ink)
    star('#7f3946', 0, 0, 35, 3, -tau / 4, 0.5)
    oval(milk, 0, 0, 10, 6)
    oval(ink, 3 * s(t), 0, 4)
    pop()
  }
  for (let j = 0; j < 80; j++)
    oval('#ffe197aa', hash(j) * 320, wrap(hash(j + 5) * 240 - t * 6, 240), 0.9 + 0.6 * s(j + t))
  for (let i = 0; i < 5; i++)
    poly('#fff2b613', 104 + i * 20, 66, 154 + i * 20, 66, 80 + i * 45, 240, -80 + i * 45, 240)
  pop()
  txt('T R I S T E M P L E', 160, 188, 16, gold, 2)
  say(sermon, t)
}
export function nursery(t: number, b: number) {
  bg('#a8deef')
  camera(160 + 6 * s(t * 0.5), 120, 1.08)
  for (let j = 0; j < 12; j++)
    oval('#fffbf5', wrap(47 * j - t * 4, 420) - 50, 35 + 19 * k(j), 27, 17)
  push(224 + 44 * s(t * 0.33), 63 + 8 * s(t * 0.6))
  for (let i = 0; i < 12; i++) {
    push(0, 0, (i * tau) / 12 + t * 0.19)
    oval('#ffe19e', 0, 32, 9, 15)
    pop()
  }
  oval('#fff195', 0, 0, 35)
  face(0, -6, t, 0.4)
  pop()
  oval('#a1e8bf', 140, 265, 290, 130)
  for (let j = 0; j < 3; j++) {
    const u = (b + j * 0.33) % 1,
      h = 1 - k(u * tau),
      x = 72 + j * 86 + 16 * s(t + j),
      y = 183 - 26 * h
    oval('#72c99f', x, 202, 34 - 6 * h, 7)
    push(x, y, 0, 1.15 - h * 0.13, 0.8 + h * 0.2)
    oval(pastel[(j + f(b / 4)) % 3], 0, 0, 35, 34)
    face(0, -8, t + j, 0.15 + h * 0.3, 1.15)
    pop()
  }
  pop()
}
const pastel = ['#ffafc4', '#bcadfa', '#ffdf85']
const radical = ['GRIND THE HORIZON!', 'MOM SAID WE CAN KEEP GRAVITY!', 'KICKFLIP THE MOON!']
export function skate(t: number, b: number) {
  bg('#26ccc8')
  const u = b % 8,
    h = a(s((u * tau) / 8)),
    m = say(radical, t, 'rambutan')
  for (let i = 0; i < 38; i++) {
    const x = wrap(hash(i) * 440 - t * 370, 440) - 60
    line(i % 2 ? milk : ink, 1 + (i % 3), x, hash(i + 8) * 240, x + 40, hash(i + 8) * 240)
  }
  poly('#a260c4', 0, 190, 320, 152, 320, 240, 0, 240)
  push(148 + 46 * s(t * 3), 144 - 51 * h, 0.22 * s(t * 5), 1 + 0.15 * h)
  line(ink, 10, -21, 0, -63, -21)
  line(gold, 5, -21, 0, -63, -21)
  for (let i = -1; i <= 1; i += 2) {
    line(ink, 10, 0, 4, 24 * i, 34)
    oval(milk, 26 * i, 34, 15, 7, ink, 3)
    line(ink, 9, 6, 0, i * 43, -20 * i)
    oval(gold, i * 43, -20 * i, 8, 9, ink)
  }
  poly(rose, -29, -20, 22, -24, 30, 12, -18, 15, ink, 4)
  for (let i = -1; i <= 1; i += 2)
    poly(gold, 30 * i, -42, 34 * i, -76, 4 * i, -58, 30 * i, -42, ink, 4)
  oval(gold, 0, -36, 36, 29, ink, 4)
  face(4, -42, t, m, 1.47)
  line(ink, 5, -20, -59, -6, -53)
  line(ink, 5, 24, -59, 12, -53)
  push(0, 49, h * tau)
  line(ink, 12, -48, 0, 48, 0)
  line(mint, 6, -48, 0, 48, 0)
  for (let j = -1; j <= 1; j += 2) oval(rose, 34 * j, 9, 7, 7, ink, 3)
  pop()
  pop()
  if (u < 2) {
    push(162, 108, -0.18, 0.9 + 0.12 * s(9 * t))
    star(gold, 0, 0, 132, 11, 0, 0.56, ink)
    txt('EXTREME!', 3, 4, 49, ink, 3)
    txt('EXTREME!', 0, 0, 49, rose, 3)
    pop()
  }
}
const rent = [
  'The alley got a new landlord.',
  'It was the alley.',
  'It raised the rent by one shadow.',
  'I moved into my other shoe.',
]
export function alley(t: number) {
  bg('#47607c')
  const m = say(rent, t, 'clod')
  camera(160 + 12 * s(t), 112, t % 8 > 4 ? 1.32 : 1.09, 0.055)
  oval('#82efd0', 165, 49, 27)
  for (let i = -1; i <= 1; i += 2) {
    push(160, 0, 0, i, 1)
    poly('#24203e', 41, 65, 220, -25, 220, 250, 41, 169)
    for (let j = 0; j < 8; j++)
      poly(
        j % 3 ? '#20505f' : '#cd5298',
        60 + (j % 2) * 45,
        74 + f(j / 2) * 30,
        90 + (j % 2) * 45,
        67 + f(j / 2) * 30,
        90 + (j % 2) * 45,
        85 + f(j / 2) * 30,
        60 + (j % 2) * 45,
        93 + f(j / 2) * 30,
      )
    pop()
  }
  poly('#184358', 0, 230, 139, 146, 320, 230, 320, 270)
  oval(ink, 158, 192, 67 + 27 * s(t), 9)
  push(143, 122, 0.05 * s(2 * t))
  poly('#883f99', -19, -9, 22, -1, 47, 72, -30, 65, ink, 4)
  poly('#69bfab', -39, -38, 45, -21, 15, 22, -18, 21, ink, 3)
  face(5, -6, t, m, 1.4)
  box('#69bfab', -18, -22, 48, 15)
  line(ink, 3, -16, -9, 27, -7)
  poly(ink, -43, -34, 7, -65, 53, -19)
  pop()
  box('#352546', 239, 122, 54, 65)
  oval('#718e94', 267, 122, 34, 7, ink)
  if (t % 8 > 4) face(266, 144, t, 1 - m)
  pop()
  say(rent, t, 'clod')
}
const warning = [
  'Get out of my polygon.',
  'You are standing in my fog.',
  'Fine. Take a lily pad.',
  'That one is load-bearing.',
]
export function swamp(t: number, b: number, id: number, chaos: number) {
  bg('#819554')
  const m = say(warning, t, 'uhf')
  camera(160 + 12 * s(t), 119, 1.1 + 0.18 * k(t * 0.8) ** 4, 0.025 * s(t * 4))
  for (let i = 0; i < 26; i++)
    pine(i * 17 - 40, 142, 80 + hash(i) * 130, i % 2 ? '#414c3c' : '#637341')
  box('#333335', -30, 132, 400, 150)
  for (let i = 0; i < 89; i++)
    line('#9cbb603f', 2, hash(i) * 320, 134 + i, hash(i) * 320 + 35, 135 + i)
  for (let j = 0; j < 8; j++)
    oval('#7d8e36', wrap(j * 91 + t * 9, 370) - 20, 148 + hash(j) * 70, 21, 6)
  push(154, 131 + 6 * k(t * 2), 0.1 * s(t), 1 + 0.09 * s(b * 3), 1 - 0.09 * s(b * 3))
  for (let i = 0; i < 22; i++) {
    const q = (i * tau) / 22,
      r = 58 + chaos * 9 * s(4 * q + t * 3)
    poly(
      i % 3 ? '#a3ae37' : '#8d9732',
      0,
      0,
      r * k(q),
      r * s(q),
      65 * k(q + 0.34),
      65 * s(q + 0.34),
    )
  }
  for (let i = 0; i < 65; i++) box('#54572865', hash(i) * 70 - 35, hash(i + 10) * 69 - 34, 6, 4)
  face(0, -10, t, m, 2.2)
  line(ink, 6, -35, -37, -8, -24)
  line(ink, 6, 35, -37, 8, -24)
  pop()
  for (let i = 0; i < 14; i++) oval('#e5ffb913', 160 + 152 * s(t * 0.34 + i), 116 + i * 6, 170, 17)
  pop()
  txt('H E C K', 53, 35, 19, milk, 2)
  say(warning, t, 'uhf')
}
const signs = ['FOOD COURT   →', 'NO DIVING', 'EXIT   →   EXIT']
export function mall(t: number) {
  const mode = f(t / 12) % 3
  bg(mode === 1 ? '#8acece' : '#c4ad90')
  camera(160 + 8 * s(t * 0.5), 120 + 2 * k(t * 1.3), 1.1, 0.013 * s(t * 0.7))
  // Nested portal planes, projected by reciprocal distance. The last doorway becomes the next hall.
  for (let i = 34; i >= 0; i--) {
    const z = 1 / (i + 1.15 - ((t * 0.75) % 1))
    push(160 + 25 * s(t * 0.35) * (1 - z), 113, 0, z)
    for (let j = -1; j <= 1; j += 2) {
      box(mode === 2 ? '#a88351' : '#557173', j === 1 ? 135 : -218, -123, 83, 233)
      box(mode === 1 ? '#a6dada' : '#e1d3b4', j === 1 ? 129 : -149, -132, 20, 261)
      line('#4d5358', 2, j * 129, -132, j * 129, 129)
      for (let n = 0; n < 6; n++) box('#17233855', j === 1 ? 150 : -217, -87 + n * 31, 67, 3)
    }
    box('#918472', -210, -138, 420, 6)
    box(hash(f(t * 8) + i) > 0.96 ? '#686051' : '#fffede', -54, -119, 108, 16)
    box('#fffedd50', -51, 91, 102, 14)
    line('#37334477', 2, -190, 128, 190, 128)
    box('#223b36', -48, -75, 96, 19)
    txt(signs[mode], 0, -65, 10)
    pop()
  }
  for (let i = -4; i <= 4; i++) line('#33333344', 1, 160, 115, 160 + i * 105, 254)
  if (mode === 1)
    for (let y = 132; y < 240; y += 2)
      line('#faffff65', 1, 160 + 86 * s(y * 4 + t), y, 160 + 92 * s(y * 4 + t) + 27, y)
  pop()
}

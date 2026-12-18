import {
  c,
  s,
  bg,
  box,
  txt,
  oval,
  line,
  poly,
  star,
  push,
  pop,
  say,
  milk,
  ink,
  gold,
  rose,
  mint,
} from './ink.ts'
const names = [
  'ORCHESTRAL',
  'BOOM BAP',
  'EDM / DJ',
  'SALSA',
  'THE MISSING BATON',
  'MODULAR NOISE',
  'LO-FI SYNTHWAVE',
  'JAZZ FUSION',
  'PUNK / GARAGE',
  'CHIPTUNE',
  'AMBIENT / DRONE',
  'HONKY-TONK',
  'REGGAE / DUB',
]
const scenes = [
  ['#26264b', '#f7c66b', 'ORCHESTRA SEAT 3'],
  ['#39263d', '#e94b67', 'MIC CHECK / CHECK'],
  ['#291f4b', '#5ff5df', 'DJ PULP ON DECK'],
  ['#8c293c', '#ffcf68', 'ONE MORE CLAVE!'],
  ['#f3eee2', '#121116', 'ROOM TONE'],
  ['#141927', '#ff634f', 'CABLES ARE NOT SNARES'],
  ['#282052', '#fc8967', 'TAPE WARP 1.04X'],
  ['#173c49', '#f1b45b', 'CHORDS ON PROBATION'],
  ['#e5c35d', '#26202a', 'GARAGE BAND #4'],
  ['#191b49', '#75f5c7', 'INSERT COIN?'],
  ['#172033', '#b88bff', 'INHALE...'],
  ['#59371f', '#f2ce8a', 'SALOON / NO WIFI'],
  ['#172b36', '#61e9cc', 'ECHO ECHO ECHO'],
]
export function music(t: number, b: number, id: number) {
  const n = id - 109,
    [sky, accent, sub] = scenes[n] ?? scenes[0]
  bg(sky)
  if (id === 113) {
    box('#c9c6bd', 0, 0, 320, 240)
    for (let i = 0; i < 14; i++) box('#d4d1c8', i * 26, 0, 1, 240)
    for (let i = 0; i < 10; i++) box('#d4d1c8', 0, i * 26, 320, 1)
    txt('INTERMISSION', 160, 36, 15, '#282530', 1)
    txt(names[n], 160, 59, 14, '#282530', 2)
    for (let j = 0; j < 4; j++) box('#25232e', 96 + j * 34, 95, 4, 48)
    oval('#16151d', 160, 143, 69, 9)
    const tip = 136 + Math.sin(t * 0.6) * 43
    box('#282530', tip, 146, 42, 2)
    box(gold, tip, 145, 10, 4)
    txt('HAS ANYONE CHECKED UNDER THE STAGE?', 160, 172, 10, '#57535a')
    const left = 227 - (Math.floor(t) % 228)
    box('#25232e', 57, 203, 206, 24)
    txt(
      'BACK IN   ' + Math.floor(left / 60) + ':' + ('0' + (left % 60)).slice(-2),
      160,
      215,
      13,
      milk,
    )
    return
  }
  for (let i = 0; i < 17; i++)
    poly(
      i % 2 ? '#ffffff0a' : '#00000013',
      i * 21 - 20,
      0,
      i * 21 - 2,
      0,
      i * 21 + 6,
      240,
      i * 21 - 30,
      240,
    )
  for (let j = 0; j < 5; j++) {
    const y = 50 + j * 14
    line('#ffffff22', 1, 22, y, 298, y)
    for (let x = 0; x < 44; x++)
      box(accent, x * 6.3 + 23, y + 4 * Math.sin(x * 0.53 + t * 2 + j), 3, 2)
  }
  if (id === 109) {
    for (let j = 0; j < 5; j++) {
      const x = 82 + j * 38
      oval('#c68b70', x, 146, 4, 19)
      line('#e3c5a8', 2, x, 117, x, 94)
      for (let q = 0; q < 4; q++) line('#edddca', 1, x, 102 + q * 6, x + 23, 104 + q * 6)
      line('#edddca', 2, x - 13, 142, x - 13, 171)
      line('#edddca', 2, x + 13, 142, x + 13, 171)
    }
  } else if (id === 110 || id === 111) {
    box('#15111d', 38, 109, 246, 66)
    box('#4b283b', 44, 115, 234, 53)
    for (let j = 0; j < 14; j++)
      box(
        (j + Math.floor(b)) % 2 ? accent : milk,
        51 + j * 16,
        119 + 6 * Math.sin(j + t * 3),
        10,
        3,
      )
    if (id === 110) {
      oval('#242334', 160, 139, 15, 31, milk)
      for (let j = 0; j < 3; j++) star(accent, 112 + j * 48, 137, 14, 4, t, 0.55)
    } else {
      oval('#27233b', 164, 134, 43, 37, milk, 3)
      oval(ink, 164, 134, 30, 26)
      oval(accent, 164, 134, 11 + 6 * (b % 1))
    }
  } else if (id === 112) {
    oval('#fd653c', 160, 112, 50)
    for (let j = 0; j < 13; j++)
      poly('#ebbf83', 136, 139 + j * 7, 182, 139 + j * 7, 244, 182 + j * 7, 74, 182 + j * 7)
    for (let j = 0; j < 3; j++) star('#ffd066', 40 + j * 125, 70, 17, 5, t + j)
  } else if (id === 114) {
    for (let j = 0; j < 6; j++) {
      box('#394357', 43 + j * 42, 77, 27, 48)
      for (let q = 0; q < 4; q++)
        oval(q === j % 4 ? rose : mint, 49 + (q % 2) * 14 + j * 42, 86 + Math.floor(q / 2) * 21, 3)
    }
    for (let j = 0; j < 15; j++) {
      c.strokeStyle = ['#f17155', '#62e5d4', '#eed36c', '#be8bef'][j % 4]
      c.lineWidth = 2 + (j % 2)
      c.beginPath()
      c.moveTo(56 + (j % 6) * 42, 124)
      c.bezierCurveTo(
        8 + j * 27,
        182 + 27 * Math.sin(t + j),
        298 - j * 15,
        32 + 28 * Math.sin(t + j),
        48 + (j % 6) * 42,
        154,
      )
      c.stroke()
    }
  } else if (id === 115) {
    for (let j = 0; j < 6; j++) box(j % 2 ? '#413670' : '#67517f', 138, 123 + j * 13, 44, 14)
    box('#231c42', 0, 179, 320, 61)
    for (let j = 0; j < 19; j++) {
      const x = j * 20 - 30
      line('#44e8e8', 1, x, 238, x + 120, 179)
      line('#e789be', 1, 160, 179, x, 240)
    }
    oval('#ffbf76', 160, 116, 34)
  } else if (id === 116) {
    for (let j = 0; j < 7; j++) {
      const x = 72 + j * 28
      oval('#d99547', x, 142, 4, 28)
      line('#f3cf86', 2, x, 123, x, 101)
      line('#eecc88', 1, x - 13, 102, x + 14, 102)
    }
  } else if (id === 117 || id === 118) {
    if (id === 117) {
      poly('#ddb181', 80, 106, 223, 106, 228, 169, 83, 169, ink, 3)
      for (let j = 0; j < 6; j++) line('#543a36', 1, 102 + j * 20, 126, 102 + j * 20, 164)
    } else {
      box('#9f364a', 64, 113, 194, 64)
      for (let j = 0; j < 8; j++) box(j % 2 ? '#262239' : '#f5c44f', 80 + j * 21, 123, 13, 29)
    }
  } else if (id === 119) {
    for (let j = 0; j < 4; j++)
      oval(j % 2 ? '#6ee0cb' : '#ba82ff', 160, 133, 69 + j * 17, 26 + j * 11, '#ffffff33', 1)
    oval('#f7e4b4', 160, 128, 31)
    for (let j = 0; j < 5; j++)
      oval('#f7e4b4', 160 + Math.cos(t + j) * 54, 132 + Math.sin(t + j) * 22, 3)
  } else if (id === 120) {
    poly('#b77841', 58, 94, 254, 94, 240, 139, 71, 139, ink, 3)
    for (let j = 0; j < 5; j++) oval('#e1bb82', 83 + j * 38, 112, 8, 7)
    line(milk, 3, 160, 84, 160, 62)
    line(milk, 1, 140, 64, 180, 58)
  } else {
    box('#242737', 39, 80, 55, 86)
    box('#242737', 226, 80, 55, 86)
    for (let j = 0; j < 4; j++)
      oval(
        j % 2 ? accent : '#e4d6c3',
        66 + (j % 2) * 191,
        96 + Math.floor(j / 2) * 42,
        13,
        13,
        ink,
        2,
      )
    for (let j = 0; j < 5; j++)
      line(accent, 2, 124 + j * 17, 70 + 14 * Math.sin(t * 1.3 + j), 124 + j * 17, 172)
  }
  txt(names[n] ?? names[0], 160, 29, 17, milk, 1)
  txt(sub, 160, 189, 10, accent)
  if (id !== 113) say([sub, names[n] + ' / ' + sub, 'CHECK CHECK 2—1'], t, 'anchor', 8)
}

import { piece, rect, oval } from './paperStage'
import { programIndex } from './broadcastSchedule'
import { cableAudio, type VoiceProfileId } from './cableAudio'

// CH 08. One act on the existing 320 x 240 cable clock. All stage positions
// are functions of airtime so tuning in mid-scene needs no catch-up ticks.
type Ctx = CanvasRenderingContext2D
type Role = 'herald' | 'stalk' | 'envoy'
type Shot = 'queen' | 'hall' | 'stalk' | 'herald' | 'chair' | 'envoy'
interface Cue {
  at: number
  shot: Shot
  role: Role
  top: string
  bottom?: string
}

const cast: Record<Role, { name: string; voice: VoiceProfileId }> = {
  herald: { name: 'LORD SHALLOT', voice: 'anchor' },
  stalk: { name: 'ASPARAGUS', voice: 'bob' },
  envoy: { name: 'THE AMBASSADOR', voice: 'rambutan' },
}
const HAIL = 20
const LAND = HAIL + 1.5
const ARRIVAL = 31
export const PERIOD = 37
// Each argument keeps its own reply and sight gag. Co-prime deck lengths
// give 35 different hearings before a ruling and a decree pair up again.
const hearings = [
  ['I said,', '“a spurious correlation.”', 'The minutes say,', '“asparagus coronation.”',
    'Every monarch so far has', 'attended their own coronation.', 'You’re here.', 'So is the chair.', 'The chair abstains.', 'ABSTAIN'],
  ['I applied for', 'a summer job.', 'Yes. We have a vacancy', 'at the very top.',
    'Your résumé says you work well', 'under pressure.', 'Do you?', 'Ask my chair.', 'It gave you a raise.', 'RAISE'],
  ['I ordered', 'a side of peas.', 'The kitchen heard,', '“a time of peace.”',
    'You’ve ended a war that', 'lasted six harvests.', 'Any terms?', 'A seat at the table.', 'We saved you one.', 'RESERVED'],
  ['I never ran', 'for office.', 'You stood in a field.', 'That counts.',
    'The electorate was asked', 'to pick a candidate.', 'They picked you.', 'Did the chair vote?', 'It was split.', '50 / 50'],
  ['I thought this was', 'a waiting room.', 'It was.', 'Then you waited the longest.',
    'The previous record stood', 'for eighty years.', 'Remarkable.', 'The chair was first.', 'Staff are exempt.', 'STAFF'],
] as const
const decrees = [
  ['Turn off dictation.', 'Turnip delegation?', 'We were told to be here.'],
  ['I demand a recount.', 'Send in the counters.', 'One. One. One.'],
  ['I want my roots back.', 'Your family is here.', 'We’re on your mother’s side.'],
  ['I need a minute.', 'Bring in the minutes.', 'We wrote down everything.'],
  ['A word in private.', 'Send in the privates.', 'We brought our own lunch.'],
  ['I hereby resign.', 'Bring the replacements.', 'We rule on alternating days.'],
  ['Can I go home?', 'Your ride is here.', 'We came on foot.'],
] as const

const scripts = hearings.map(h => decrees.map(d => {
  const cues: Cue[] = [
    { at: 2.5, shot: 'stalk', role: 'stalk', top: h[0], bottom: h[1] },
    { at: 6, shot: 'herald', role: 'herald', top: h[2], bottom: h[3] },
    { at: 9.5, shot: 'hall', role: 'herald', top: h[4], bottom: h[5] },
    { at: 14, shot: 'herald', role: 'herald', top: h[6] },
    { at: 16, shot: 'stalk', role: 'stalk', top: h[7] },
    { at: 18, shot: 'chair', role: 'herald', top: h[8] },
    { at: HAIL, shot: 'hall', role: 'herald', top: 'All hail Queen Asparagus!' },
    { at: 24, shot: 'hall', role: 'herald', top: 'Your first decree, Majesty?' },
    { at: 26.5, shot: 'stalk', role: 'stalk', top: d[0] },
    { at: 29, shot: 'herald', role: 'herald', top: d[1] },
    { at: ARRIVAL + 1.75, shot: 'envoy', role: 'envoy', top: d[2] },
  ]
  return { cues, sign: h[9], lines: cues.map(c => [c.top, c.bottom].join(' ').trim().replace(/[“”]/g, '')) }
}))

const ink = '#211733'
const gold = '#ffc441'
const ivory = '#fff6d2'
function sparkle(c: Ctx, x: number, y: number, r: number) {
  c.save()
  c.translate(x, y)
  c.scale(r, r)
  piece(c, 'M0 -1 L.22 -.2 1 0 .22 .2 0 1 -.22 .2 -1 0 -.22 -.2Z', '#fffde2')
  c.restore()
}

const sides = [-1, 1]
function palace(c: Ctx, t: number) {
  rect(c, 0, 0, 320, 190, '#60bded')
  rect(c, 0, 66, 320, 96, '#92def4')
  rect(c, 0, 96, 320, 64, '#ceefe9')
  for (let i = 0; i < 4; i++) {
    c.save()
    c.translate(15 + i * 83 + Math.round(8 * Math.sin(0.34 * t + i)), 41 + (i % 3) * 17)
    piece(c, 'M0 0 H5 V-5 H16 V-10 H20 V-16 H40 V-12 H45 V-6 H55 V-3 H64 V0Z', '#fffbee')
    rect(c, 8, 0, 48, 3, '#c7eefb')
    c.restore()
  }
  piece(c, 'M0 98 L28 67 52 97 87 63 133 107 199 82 213 95 264 63 320 100 V152 H0Z', '#7883c7')
  piece(c, 'M0 119 Q53 69 140 110 Q206 143 260 100 L320 82 V150 H0Z', '#6fa743')
  piece(c, 'M0 98 Q39 143 120 112 Q235 75 320 119 V150 H0Z', '#b6db55')
  // Balustrade, marble tiles, carpet and velvet swags.
  for (let x = 0; x < 320; x += 16) {
    rect(c, x, 127, 7, 24, '#d88573')
    rect(c, x, 127, 4, 24, ivory)
    rect(c, x - 2, 131, 11, 4, ivory)
  }
  rect(c, 0, 122, 320, 6, ivory)
  rect(c, 0, 128, 320, 2, '#b86a59')
  rect(c, 0, 149, 320, 44, '#b06c88')
  for (let i = -6; i < 6; i++) {
    rect(c, 160 + i * 32, 150, 31, 12, i % 2 ? '#ecb49a' : ivory)
    rect(c, 160 + i * 40, 163, 39, 22, i % 2 ? ivory : '#ecb49a')
  }
  piece(c, 'M119 148 H201 L242 192 H78Z', gold, 2)
  piece(c, 'M124 148 H196 L233 192 H87Z', '#b02563')
  piece(c, 'M131 148 H189 L222 192 H98Z', '#e14265')
  for (const side of sides) {
    c.save()
    c.translate(side === 1 ? 0 : 320, 0)
    c.scale(side, 1)
    piece(c, 'M0 0 H66 Q62 58 21 97 Q36 122 41 172 H0Z', '#471857', 2)
    piece(c, 'M0 0 H55 Q51 60 15 94 L27 164 H8 L6 93Z', '#83388e')
    piece(c, 'M0 0 H27 L10 88 12 31 0 123Z', '#bf4e98')
    piece(c, 'M0 0 H154 Q124 29 80 26 Q65 49 0 63Z', gold, 2)
    piece(c, 'M0 0 H152 Q120 26 78 21 Q52 49 0 58Z', '#672572')
    piece(c, 'M0 0 H115 Q96 13 61 12 Q45 33 0 39Z', '#a83b8c')
    piece(c, 'M0 0 H71 Q55 16 0 20Z', '#de6198')
    piece(c, 'M0 86 L26 93 24 102 0 98Z', gold, 2)
    oval(c, 24, 98, 4, 5, ivory, 1)
    piece(c, 'M24 102 L31 115 21 116Z', gold, 1)
    // Royal pennants
    piece(c, 'M88 18 H113 V64 L100 76 88 64Z', gold, 1.5)
    piece(c, 'M90 18 H111 V62 L100 72 90 62Z', '#177278')
    piece(c, 'M100 31 L105 44 100 58 95 44Z', gold)
    sparkle(c, 100, 44, 4)
    c.restore()
  }
}

function chair(c: Ctx, t: number, sign: string) {
  c.save()
  c.translate(249, 168)
  oval(c, 1, 0, 34, 5, '#8d4f6a')
  piece(c, 'M-23 0 L-27 -76 Q-22 -91 0 -88 Q22 -91 27 -76 L23 0 H15 V-17 H-15 V0Z', gold, 2)
  piece(c, 'M-18 -28 L-21 -73 Q0 -93 21 -73 L18 -28Z', '#842651', 1.5)
  piece(c, 'M-15 -34 L-17 -70 Q0 -84 17 -70 L15 -34Z', '#d24668')
  for (const side of sides) {
    oval(c, side * 25, -76, 4, 5, gold, 1.5)
    rect(c, side * 25 - 3, -38, 6, 18, gold)
    oval(c, side * 25, -39, 6, 4, gold, 1.5)
    for (let i = 0; i < 3; i++) oval(c, side * 9, -64 + i * 11, 1.7, 1.7, gold)
  }
  oval(c, 0, -87, 10, 8, gold, 2)
  oval(c, 0, -87, 5, 5, '#008880', 1)
  sparkle(c, -1, -89, 3)
  piece(c, 'M-24 -25 Q0 -33 24 -25 V-19 H-24Z', '#ff7481', 1.5)
  if (t >= 18.75) {
    c.translate(0, -49)
    c.scale(1, Math.min(1, (t - 18.75) * 7))
    c.rotate(-0.1)
    rect(c, -26, -9, 52, 18, ink)
    rect(c, -25, -8, 50, 16, ivory)
    c.fillStyle = ink
    c.font = 'bold 10px monospace'
    c.fillText(sign, 0, 3, 48)
  }
  c.restore()
}

// Small hinged paper faces. The jaw follows the same formant envelope as CH 14.
function face(c: Ctx, t: number, look: number, mouth: number, dry = false) {
  const blink = t % 3.65 < 0.16
  for (const side of sides) {
    const x = side * 6
    if (blink) {
      rect(c, x - 5, 0, 10, 2, ink)
    } else {
      oval(c, x, 0, 5.8, 7, '#fffef5', 1.5)
      oval(c, x + look * 2, 1, 2.1, 3.4, ink)
      rect(c, x + look * 2 - 1, -1, 1.5, 1.5, ivory)
      if (dry) rect(c, x - 5, -3, 10, 2, ink)
    }
    oval(c, side * 13, 7, 3, 1.8, '#ef8665')
  }
  const jaw = Math.round(mouth * 8)
  rect(c, -6, 10, 12, 2 + jaw, ink)
  if (jaw > 2) rect(c, -3, 10 + jaw, 7, 2, '#ff7b85')
}

function crown(c: Ctx, t: number) {
  const fall = Math.max(0, LAND - t)
  const bounce = Math.max(0, 1 - (t - LAND) * 2)
  c.save()
  c.translate(0, -104 - (fall ? 100 * fall * fall : 6 * bounce * Math.abs(Math.sin((t - LAND) * 12))))
  c.rotate(fall ? 0.12 * Math.sin(t * 12) : -0.09)
  piece(c, 'M-21 0 L-26 -23 -12 -13 0 -29 12 -13 26 -23 21 0Z', '#e78120', 2.5)
  piece(c, 'M-19 -5 L-24 -20 -12 -10 0 -26 12 -10 23 -20 19 -5Z', '#ffdc4c')
  for (const side of sides) {
    oval(c, side * 25, -23, 3.5, 3.5, gold, 1.5)
    oval(c, side * 14, -7, 3.3, 3.3, '#049eae', 1.5)
  }
  rect(c, -21, -3, 42, 3, '#ffffaa')
  piece(c, 'M-7 -9 L0 -18 7 -9 0 -1Z', '#e52964', 1.5)
  sparkle(c, -1, -12, 3)
  sparkle(c, 0, -29, 5 + Math.sin(t * 7) * 2)
  c.restore()
}

function asparagus(c: Ctx, t: number, mouth: number) {
  c.save()
  c.translate(160, 171)
  oval(c, 0, 0, 43, 5, '#721954')
  for (const side of sides) {
    oval(c, 10 * side, -4, 8, 5, ink)
    oval(c, 12 * side, -5, 3, 1, '#7f6096')
  }
  const impact = Math.max(0, 1 - Math.abs(t - LAND) * 4)
  const look = t >= 16 && t < HAIL || t >= ARRIVAL ? 1 : -1
  c.translate(0, Math.round(5 * impact - mouth * 2))
  c.rotate(0.025 * Math.sin(t * 2.1) + 0.045 * look)
  piece(c, 'M-19 -52 Q-32 -51 -41 -12 Q-17 0 0 -14 Q18 0 41 -12 Q32 -51 19 -52Z', '#542483', 2)
  for (const s of sides) {
    c.save()
    c.scale(s, 1)
    piece(c, 'M18 -48 L34 -15 22 -12Z', '#ac5ac3')
    piece(c, 'M14 -40 Q24 -32 31 -37 L34 -29 Q22 -22 14 -28Z', '#71a643', 2)
    oval(c, 34, -35, 6, 7, ivory, 1.8)
    c.restore()
  }
  // Spear, fluted stem and alternating bracts.
  piece(c, 'M-15 -10 L-19 -81 Q-18 -104 0 -122 Q18 -107 19 -81 L15 -10 Q0 -4 -15 -10Z', '#5ba544', 2.5)
  piece(c, 'M-13 -12 L-16 -81 Q-14 -98 -1 -111 L13 -86 8 -12 Q0 -7 -13 -12Z', '#badd46')
  rect(c, -12, -77, 3, 61, '#e0f85c')
  rect(c, 5, -38, 2, 26, '#96c335')
  piece(c, 'M-8 -109 Q-5 -120 0 -123 Q8 -117 9 -105 L0 -96Z', '#677a55', 1.6)
  for (const s of sides) {
    c.save()
    c.scale(s, 1)
    piece(c, 'M1 -93 Q-2 -108 12 -114 Q18 -100 12 -94Z', '#51965d', 1.6)
    piece(c, 'M6 -81 Q5 -94 20 -101 Q20 -87 14 -81Z', '#78b442', 1.6)
    piece(c, 'M10 -84 L18 -97 15 -87Z', '#c6df46')
    c.restore()
  }
  piece(c, 'M0 -84 Q-11 -91 0 -105 Q11 -91 0 -84Z', '#85bd39', 1.6)
  piece(c, 'M0 -101 L0 -87 -4 -93Z', '#d1ed56')
  c.save()
  c.translate(0, -72)
  face(c, t, look, mouth, t < ARRIVAL)
  c.restore()
  for (let i = -3; i <= 3; i++) {
    const x = i * 7, y = -41 - i * i
    oval(c, x, y, 6, 6, ivory, 1)
    rect(c, x, y - 2, 2, 3, ink)
  }
  oval(c, 0, -39, 7, 8, gold, 1.6)
  oval(c, 0, -39, 4, 5, '#038585', 1)
  sparkle(c, -1, -41, 3)
  if (t >= LAND - 1) crown(c, t)
  c.restore()
}

function herald(c: Ctx, t: number, mouth: number) {
  c.save()
  c.translate(64, 171)
  oval(c, 0, 0, 30, 4, '#a15c68')
  for (const side of sides) oval(c, side * 10, -4, 9, 5, ink)
  c.rotate(Math.sin(t * 4) * mouth * 0.065)
  piece(c, 'M-19 -40 H19 L24 -8 Q0 -3 -24 -8Z', '#17667a', 2)
  piece(c, 'M-17 -33 L18 -25 18 -17 -17 -25Z', '#d73954', 1)
  for (let i = 0; i < 3; i++) oval(c, 0, -26 + i * 7, 2, 2, gold, 0.8)
  for (let i = -3; i <= 3; i++) oval(c, i * 6, -33 - i * i, 5, 6, ivory, 1)
  c.save()
  c.translate(0, -61 - Math.round(3 * mouth))
  piece(c, 'M-6 -26 Q-22 -51 -11 -50 L0 -35 Q-8 -65 3 -56 L5 -40 Q20 -54 17 -45 L5 -25Z', '#80c759', 2)
  piece(c, 'M0 -36 C11 -15 28 -24 28 1 C28 33 -27 33 -27 1 Q-27 -17 -8 -25Z', '#df827b', 2.2)
  piece(c, 'M0 -33 Q-10 -14 -10 7 L-4 21 Q-22 11 -16 -5 Q-26 3 -17 14 Q-33 -6 -8 -21Z', '#ffc195')
  piece(c, 'M1 -32 C4 -16 25 -19 25 3 Q23 21 3 21 Q-14 5 1 -32Z', '#ffe2a5')
  c.translate(7, -1)
  face(c, t + 1.1, 1, mouth)
  oval(c, -6, 0, 8, 8, '#ffffff22', 1)
  sparkle(c, -11, -5, 3)
  c.restore()
  // Scroll in a white glove.
  c.translate(26, -28 - Math.round(mouth * 3))
  c.rotate(0.14)
  rect(c, -8, -11, 24, 27, ink)
  rect(c, -6, -9, 20, 23, ivory)
  for (let i = 0; i < 3; i++) rect(c, -3, -5 + i * 4, 13, 1, '#98583f')
  oval(c, 9, 10, 4, 4, '#d93956', 1)
  oval(c, -8, 3, 6, 6, ivory, 1.5)
  c.restore()
}

function delegation(c: Ctx, t: number, mouth: number) {
  for (let i = 2; i >= 0; i--) {
    const remaining = Math.max(0, ARRIVAL + 1.6 + i * 0.26 - t)
    const stride = remaining > 0 ? Math.sin(13 * t + i) : 0
    c.save()
    c.translate(205 + 42 * i + Math.round(remaining * 84), 169 + (i % 2) * 12)
    oval(c, 0, 0, 21, 3, '#6b375c')
    if (i) c.scale(0.84, 0.84)
    for (const side of sides) oval(c, side * 7, -4 - stride * side * 3, 6, 4, ink)
    c.translate(0, -35 - Math.abs(stride) * 3)
    c.rotate(0.12 * stride)
    piece(c, 'M-13 29 V8 H13 V29Z', '#243857', 2)
    piece(c, 'M-4 14 H4 L0 24Z', ivory)
    piece(c, 'M-3 -15 Q-25 -49 -1 -29 Q9 -60 7 -28 Q33 -42 4 -14Z', '#65bc43', 2)
    piece(c, 'M0 24 C-41 -5 -14 -21 0 -19 C20 -21 35 0 0 24Z', ivory, 2)
    piece(c, 'M-18 -5 Q-11 -23 1 -17 Q15 -19 18 -6 Q0 2 -18 -5Z', '#bf63ab')
    c.save()
    c.scale(0.86, 0.86)
    face(c, t + i * 0.7, -1, i ? 0 : mouth)
    c.restore()
    rect(c, 9, 18, 8, 7, ink)
    rect(c, 11, 19, 4, 5, gold)
    rect(c, 6, 22, 16, 12, ink)
    rect(c, 7, 23, 14, 10, '#ae5440')
    rect(c, 12, 23, 4, 4, gold)
    c.restore()
  }
}

const paper = [gold, '#ff4274', '#4fffdb', '#ffffff', '#8e53f3']
function salute(c: Ctx, t: number) {
  const since = t - LAND
  if (since < 0 || since > 3.6) return
  for (let i = 0; i < 94; i++) {
    const age = since - (i % 11) * 0.09
    if (age < 0) continue
    const x = (i * 113) % 320 + 9 * Math.sin(i + age * 5)
    const y = age * (75 + (i % 7) * 12)
    if (Math.abs(x - 160) < 24 && y > 35 && y < 135) continue
    rect(c, Math.round(x), Math.floor(y), 3, 1 + Math.round(4 * Math.abs(Math.sin(age * 8 + i))), paper[i % 5])
  }
}

const cameras: Record<Shot, [number, number, number]> = {
  queen: [160, 88, 1.5],
  hall: [160, 94, 1],
  herald: [80, 109, 2],
  stalk: [160, 97, 1.75],
  chair: [240, 120, 2],
  envoy: [221, 134, 1.6],
}

function caption(c: Ctx, cue: Cue | undefined, t: number) {
  rect(c, 0, 188, 320, 52, '#1b1435')
  rect(c, 0, 188, 320, 2, gold)
  piece(c, 'M92 189 L104 179 H216 L228 189 216 198 H104Z', gold, 1.5)
  c.fillStyle = ink
  c.font = 'bold 10px monospace'
  const name = cue?.role === 'stalk' && t > LAND ? 'HER MAJESTY' : cue ? cast[cue.role].name : t >= ARRIVAL ? 'STATE VISIT' : 'ROYAL FEED'
  c.fillText(name, 160, 192)
  c.fillStyle = ivory
  if (cue) {
    c.font = 'bold 14px sans-serif'
    c.fillText(cue.top, 160, cue.bottom ? 214 : 223, 302)
    if (cue.bottom) c.fillText(cue.bottom, 160, 231, 302)
  } else {
    c.font = 'bold 19px serif'
    c.fillText(t >= ARRIVAL ? 'The Turnip Delegation' : 'Asparagus Coronation', 160, 224, 225)
    sparkle(c, 39, 218, 5)
    sparkle(c, 281, 218, 5)
  }
}

export function hearingAt(seed: number, time: number) {
  const show = programIndex(seed, 8, Math.floor(time / PERIOD), hearings.length * decrees.length)
  return scripts[show % hearings.length][show % decrees.length]
}

let lastBell = -1
export function renderCoronation(c: Ctx, broadcastTime: number, silent: boolean, seed: number) {
  const cycle = Math.floor(broadcastTime / PERIOD)
  const t = broadcastTime % PERIOD
  const { cues, lines, sign } = hearingAt(seed, broadcastTime)
  let index = cues.length - 1
  while (index >= 0 && cues[index].at > t) index--
  const cue = cues[index]
  const entering = t >= ARRIVAL && t < cues[cues.length - 1].at
  const current = entering ? undefined : cue
  const mouth = current
    ? cableAudio.stepDialogue('court_' + seed + '_' + cycle + '_' + index, lines[index], cast[current.role].voice, broadcastTime, silent)
    : 0
  if (!silent && t >= LAND && t < LAND + 0.15 && lastBell !== cycle) {
    lastBell = cycle
    cableAudio.playPendulumCrack()
  }
  const [x, y, scale] = cameras[current?.shot === 'stalk' && t > LAND ? 'queen' : current?.shot ?? 'hall']
  c.save()
  c.textAlign = 'center'
  c.textBaseline = 'alphabetic'
  c.lineJoin = 'round'
  c.save()
  c.translate(160, 94)
  c.scale(scale, scale)
  c.translate(-x, -y)
  palace(c, t)
  chair(c, t, sign)
  herald(c, t, current?.role === 'herald' ? mouth : 0)
  asparagus(c, t, current?.role === 'stalk' ? mouth : 0)
  if (t >= ARRIVAL) delegation(c, t, current?.role === 'envoy' ? mouth : 0)
  c.restore()
  salute(c, t)
  caption(c, current, t)
  c.restore()
}

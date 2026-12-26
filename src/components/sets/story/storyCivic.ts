import { scene } from '../../setKit'

export const BOOKS = ['#e23b4e', '#ffc832', '#5a6fd0', '#58b14c', '#ff8fb8', '#f7efe0', '#8a5aa8']

export function school() {
  const s = scene('#d8c8a0')
  s.room('#f4e8c0', s.planks('#d0a068', '#b48650'), '#8a6a44')
  s.box('#a8703f', [0, 2.05, -3.12], [2, 0.88, 0.05], { line: 0.025 })
  const board = s.paint(128, 56, (c) => {
    c.fillStyle = '#2f6a54'
    c.fillRect(0, 0, 128, 56)
    c.fillStyle = '#f4fff4'
    c.font = 'bold 15px "Courier New", monospace'
    c.fillText('2 + 2 = FISH', 10, 20)
    c.fillText('TODAY: NAPS', 10, 40)
    c.strokeStyle = '#ffe14d'
    c.strokeRect(6, 6, 114, 19)
  })
  s.plane(3.8, 1.64, s.kit.toon('#ffffff', board), 0, 2.05, -3.05)
  s.box('#a8703f', [0, 1.12, -2.98], [1.9, 0.04, 0.1])
  s.box('#b5804e', [2.9, 0.5, -2.4], [0.75, 0.5, 0.36], { line: 0.025 })
  s.ball('#e23b4e', [2.6, 1.14, -2.35], [0.13, 0.13, 0.13])
  s.tube('#3f9a4a', [2.62, 1.3, -2.35], [0.014, 0.05, 0.014], { line: 0 })
  s.ball('#4f9ae0', [3.3, 1.32, -2.4], [0.25, 0.25, 0.25])
  s.ball('#58b14c', [3.36, 1.38, -2.22], [0.13, 0.1, 0.08], { line: 0 })
  s.tube('#8a5a36', [3.3, 1.05, -2.4], [0.13, 0.04, 0.13])
  s.shelf(-3.5, -2.8, 0.75, 2, '#b5804e', BOOKS)
  for (let i = 0; i < 6; i++) s.box(BOOKS[i], [-4 + i * 0.22, 2.2 + (i % 2) * 0.28, -3.12], [0.1, 0.13, 0.01], { line: 0.012 })
  s.tube('#fffaf0', [3.2, 2.75, -3.1], [0.3, 0.03, 0.3], { rot: [Math.PI / 2, 0, 0], line: 0.03 })
  s.box('#17121f', [3.2, 2.84, -3.05], [0.02, 0.1, 0.01], { line: 0 })
  s.box('#17121f', [3.27, 2.75, -3.05], [0.08, 0.02, 0.01], { line: 0 })
  return s.finish()
}

export function library() {
  const s = scene('#5a3a34')
  s.room('#8a5a48', s.planks('#a06a48', '#84543a'), '#5a3628')
  for (const [x, rows] of [[-4.1, 5], [-2.35, 5], [2.35, 5], [4.1, 5]]) s.shelf(x, -2.9, 0.84, rows, '#7a4a30', BOOKS)
  s.window(0, 2.1, -3.12, 0.75, 1, '#ffe2a8', '#5a3628')
  s.box('#7a4a30', [0, 0.7, -2.6], [1.1, 0.06, 0.4])
  for (const x of [-0.95, 0.95]) s.box('#7a4a30', [x, 0.35, -2.6], [0.06, 0.35, 0.34])
  for (const [i, c] of ['#e23b4e', '#5a6fd0', '#ffc832'].entries()) s.box(c, [-0.55, 0.81 + i * 0.1, -2.6], [0.26 - i * 0.03, 0.045, 0.18], { rot: [0, i * 0.35, 0], line: 0.012 })
  s.tube('#d9a441', [0.55, 0.92, -2.6], [0.03, 0.17, 0.03])
  s.ball('#58c08a', [0.55, 1.13, -2.6], [0.26, 0.11, 0.16], { glow: true, line: 0.02 })
  // Ladder
  for (const d of [-0.2, 0.2]) s.tube('#c98a4e', [-3.1 + d, 1.5, -2.45], [0.03, 1.6, 0.03], { rot: [-0.14, 0, 0] })
  for (let i = 0; i < 6; i++) s.tube('#c98a4e', [-3.1, 0.35 + i * 0.45, -2.3 - i * 0.063], [0.022, 0.2, 0.022], { rot: [0, 0, Math.PI / 2], line: 0.01 })
  s.sign('SHHH', 0, 3.4, -3.08, 0.9, '#fff0d0', '#5a3628', '#d9a441')
  s.rug(0, -0.7, 2.2, 1, '#8a2f40', '#d9a441')
  return s.finish({ ambient: '#e0c8d8', sun: '#ffe4b8' })
}

export function office() {
  const s = scene('#8a9aa8')
  s.room('#c4d0d4', '#8a94a4', '#6a7484')
  for (const x of [-3.4, 0, 3.4]) {
    s.box('#9aa8b8', [x, 0.75, -2.9], [1.5, 0.75, 0.06], { line: 0.025 })
    s.box('#d8c8a8', [x, 0.72, -2.5], [1.2, 0.05, 0.36])
    s.box('#e4dcc4', [x - 0.35, 1.06, -2.55], [0.32, 0.27, 0.22])
    s.box('#4fb88a', [x - 0.35, 1.08, -2.32], [0.23, 0.18, 0.01], { glow: true })
    for (let i = 0; i < 4; i++) s.box('#fffdf4', [x + 0.5, 0.79 + i * 0.05, -2.5], [0.2, 0.02, 0.15], { rot: [0, i * 0.25, 0], line: 0.008 })
    s.box('#ffe14d', [x + 0.5, 1.2, -2.83], [0.09, 0.09, 0.01], { line: 0.01 })
  }
  for (const x of [-3, 0, 3]) s.box('#ffffff', [x, 4, -2.4], [0.9, 0.04, 0.3], { glow: true, line: 0.02 })
  s.picture(-1.7, 2.3, -3.1, 0.5, 0.34, '#5a8fc8', '#ffffff', '#3a3550')
  s.sign('TEAMWORK-ISH', 1.8, 2.3, -3.08, 1.5, '#3a4a5a', '#f4f8fa', '#8a9aa8')
  // Cooler
  s.box('#f4f8fa', [4.2, 0.5, -1.9], [0.24, 0.5, 0.24])
  s.tube('#8fd8f4', [4.2, 1.3, -1.9], [0.2, 0.3, 0.2])
  const plant = s.at(-4.3, 0, -1.9)
  s.tube('#c8643c', [0, 0.2, 0], [0.2, 0.2, 0.2], { in: plant })
  for (let i = 0; i < 5; i++) s.ball('#4aa35a', [(i - 2) * 0.13, 0.7 - Math.abs(i - 2) * 0.07, 0], [0.08, 0.36, 0.05], { in: plant, rot: [0, 0, (2 - i) * 0.3] })
  return s.finish({ ambient: '#d8e4f0', sun: '#f4fff8', fx: s.burst(['#ffffff', '#fffdf4', '#ffe14d'], 0, 1, -2.2, 3.4, 4, 0.1) })
}

export function hospital() {
  const s = scene('#b8dce0')
  s.room('#d8f0ee', s.checks('#ffffff', '#d4ecec', 22), '#7fc8c0')
  s.box('#7fc8c0', [0, 1.15, -3.15], [9, 0.07, 0.03], { line: 0 })
  // Bed
  s.box('#f8fbff', [-2.6, 0.72, -2.2], [1.2, 0.14, 0.5], { line: 0.025 })
  s.box('#8fd0e8', [-2.25, 0.84, -2.2], [0.82, 0.1, 0.54], { line: 0.02 })
  s.ball('#ffffff', [-3.45, 0.95, -2.2], [0.26, 0.13, 0.34])
  for (const x of [-3.7, -1.5]) {
    s.box('#c5d0d8', [x, 0.75, -2.2], [0.04, 0.5, 0.48])
    s.ball('#5b5f78', [x, 0.12, -1.85], [0.1, 0.1, 0.06])
  }
  s.box('#ffffff', [0, 2.45, -3.1], [0.5, 0.5, 0.04], { line: 0.025 })
  s.box('#ff5f6a', [0, 2.45, -3.04], [0.32, 0.1, 0.01], { glow: true })
  s.box('#ff5f6a', [0, 2.45, -3.035], [0.1, 0.32, 0.01], { glow: true })
  // A machine that goes boop
  s.box('#e8eef4', [1.9, 1.35, -2.7], [0.46, 0.34, 0.2], { line: 0.025 })
  s.box('#143a34', [1.9, 1.38, -2.48], [0.36, 0.22, 0.01], { line: 0 })
  const blip = s.ball('#7ef9a9', [1.9, 1.38, -2.46], [0.035, 0.035, 0.01], { glow: true })
  s.tick((now) => {
    const u = (now * 0.7) % 1
    blip.position.set(1.57 + u * 0.66, 1.36 + (u > 0.4 && u < 0.6 ? Math.sin((u - 0.4) * 31) * 0.13 : 0), -2.46)
  })
  s.tube('#c5d0d8', [1.9, 0.5, -2.7], [0.04, 0.52, 0.04])
  s.box('#7fc8c0', [3.6, 0.6, -2.7], [0.6, 0.6, 0.34], { line: 0.025 })
  for (const [x, c] of [[3.3, '#ff8fb8'], [3.6, '#ffe14d'], [3.9, '#8fd0e8']] as const) s.tube(c, [x, 1.36, -2.7], [0.1, 0.15, 0.1])
  s.sign('FEEL BETTER', 3.5, 2.4, -3.08, 1.5, '#2f8f86', '#ffffff', '#7fc8c0')
  return s.finish({ sun: '#ffffff' })
}

export function courtroom() {
  const s = scene('#6a4632')
  s.room('#c89868', s.planks('#a06a42', '#845434'), '#6a4028')
  for (let i = -6; i <= 6; i++) s.box('#a87448', [i * 0.75, 1.5, -3.1], [0.31, 1.3, 0.03], { line: 0.014 })
  // The bench, set high so justice has to look up
  s.box('#8a5636', [0, 1.05, -2.6], [1.5, 1.05, 0.4], { line: 0.03 })
  s.box('#a8703f', [0, 2.13, -2.6], [1.62, 0.07, 0.5])
  s.ball('#ffd23e', [0, 1.15, -2.18], [0.36, 0.36, 0.03], { line: 0.02 })
  s.box('#5a3426', [0, 2.8, -2.95], [0.45, 0.75, 0.08], { line: 0.025 })
  s.box('#8a5636', [0.8, 2.26, -2.45], [0.14, 0.04, 0.1])
  s.tube('#a8703f', [0.8, 2.42, -2.45], [0.08, 0.14, 0.08], { rot: [0, 0, 1.3] })
  // Witness stand, jury box
  s.box('#8a5636', [-2.8, 0.5, -2.3], [0.6, 0.5, 0.45], { line: 0.025 })
  s.box('#a8703f', [-2.8, 1.03, -2.3], [0.67, 0.05, 0.52])
  for (const [y, z] of [[0.38, -2.1], [0.66, -2.6]]) s.box('#8a5636', [3.4, y, z], [1.2, y, 0.2], { line: 0.025 })
  for (let i = 0; i < 5; i++) {
    const c = ['#f2b54a', '#8fa6c8', '#f4a0b5', '#58b14c', '#c5b7c8'][i]
    s.ball(c, [2.5 + i * 0.45, 1.5, -2.6], [0.19, 0.2, 0.17])
    for (const d of [-0.06, 0.06]) s.ball('#17121f', [2.5 + i * 0.45 + d, 1.55, -2.42], [0.022, 0.032, 0.015], { line: 0 })
  }
  s.sign('ORDER-ISH', -2.8, 2.7, -3.02, 1.3, '#ffd23e', '#5a3426', '#ffd23e')
  return s.finish({ sun: '#ffeccc' })
}

export function museum() {
  const s = scene('#c0c4d4')
  s.room('#e4e0ec', s.checks('#f4f0f4', '#d0ccdc', 14), '#a8a4b8')
  s.picture(-3.5, 2, -3.1, 0.5, 0.62, '#2f4a6a', '#ffe14d')
  s.picture(-2, 2.1, -3.1, 0.4, 0.4, '#ffd9dc', '#e23b4e')
  s.picture(3.9, 2, -3.1, 0.5, 0.62, '#b8e0c0', '#5a6fd0')
  // Dinosaur, some assembly required
  const bone = '#fff6dc'
  s.box('#a8a4b8', [1.2, 0.12, -2.5], [1.5, 0.12, 0.5], { line: 0.025 })
  for (let i = 0; i < 9; i++) s.ball(bone, [0 + i * 0.26, 1.35 + Math.sin(i * 0.4) * 0.24, -2.5], [0.13, 0.11, 0.1], { line: 0.016 })
  for (let i = 0; i < 4; i++) s.tube(bone, [0.75 + i * 0.22, 1.2, -2.35], [0.028, 0.27, 0.028], { rot: [0.3, 0, 0.1], line: 0.012 })
  for (const x of [0.7, 1.5]) s.tube(bone, [x, 0.75, -2.5], [0.055, 0.5, 0.055], { rot: [0, 0, 0.1] })
  s.ball(bone, [-0.3, 1.7, -2.45], [0.36, 0.2, 0.2], { line: 0.022 })
  s.ball(bone, [-0.42, 1.48, -2.45], [0.28, 0.08, 0.16], { rot: [0, 0, 0.2] })
  s.ball('#17121f', [-0.22, 1.76, -2.25], [0.06, 0.07, 0.03], { line: 0 })
  // Priceless vase, rope
  s.box('#c8c4d4', [-1.9, 0.4, -2.3], [0.3, 0.4, 0.28])
  s.ball('#5a8fd0', [-1.9, 1.05, -2.3], [0.2, 0.26, 0.2])
  s.tube('#5a8fd0', [-1.9, 1.34, -2.3], [0.1, 0.07, 0.1])
  for (const x of [-0.6, 0.9, 2.4, 3.6]) {
    s.tube('#d9a441', [x, 0.38, -1.75], [0.03, 0.38, 0.03])
    s.ball('#d9a441', [x, 0.8, -1.75], [0.06, 0.06, 0.06])
  }
  for (const [x, w] of [[0.15, 0.72], [1.65, 0.72], [3, 0.58]]) s.box('#c8304a', [x, 0.64, -1.75], [w, 0.03, 0.03], { line: 0.012 })
  return s.finish({ sun: '#fffaf0' })
}

export function lab() {
  const s = scene('#2a4a5a')
  s.room('#5a8a98', s.checks('#c8dce0', '#a8c4cc', 22), '#3a5a6a')
  s.box('#d8e4ea', [0, 0.9, -2.55], [3.9, 0.06, 0.42], { line: 0.025 })
  for (const x of [-3.2, -1.1, 1.1, 3.2]) s.box('#8aa4b0', [x, 0.42, -2.6], [0.7, 0.42, 0.34], { line: 0.02 })
  const brews: [number, string][] = [[-3, '#7ef97a'], [-1.9, '#ff8fe0'], [-0.6, '#ffe14d'], [0.6, '#7fd6ff']]
  for (const [i, [x, c]] of brews.entries()) {
    if (i % 2) s.tube(c, [x, 1.2, -2.5], [0.12, 0.25, 0.12], { glow: true, line: 0.025 })
    else {
      s.ball(c, [x, 1.17, -2.5], [0.25, 0.23, 0.23], { glow: true, line: 0.025 })
      s.tube('#e8fbff', [x, 1.5, -2.5], [0.07, 0.15, 0.07])
    }
  }
  const bubbles = Array.from({ length: 8 }, (_, i) => s.ball(brews[i % 4][1], [brews[i % 4][0], 1.6, -2.5], [0.06, 0.06, 0.06], { glow: true, line: 0.012 }))
  s.tick((now) => bubbles.forEach((b, i) => {
    const u = (now * 0.5 + i * 0.29) % 1
    b.position.set(brews[i % 4][0] + Math.sin(u * 8 + i) * 0.08, 1.6 + u * 1.1, -2.5)
    b.visible = u < 0.9
  }))
  // The machine
  s.box('#4a5a78', [2.9, 1.65, -2.75], [0.8, 0.7, 0.3], { line: 0.03 })
  const lamps = Array.from({ length: 6 }, (_, i) => s.ball(['#ff5f6a', '#ffe14d', '#7ef9a9'][i % 3], [2.4 + (i % 3) * 0.26, 1.95 - Math.floor(i / 3) * 0.25, -2.43], [0.07, 0.07, 0.04], { glow: true, line: 0.016 }))
  s.tick((now) => lamps.forEach((l, i) => (l.visible = Math.floor(now * 3 + i * 1.7) % 3 > 0)))
  s.tube('#c5d0d8', [3.45, 2.7, -2.75], [0.03, 0.4, 0.03])
  s.ball('#ff5f6a', [3.45, 3.14, -2.75], [0.12, 0.12, 0.12])
  s.box('#e2483f', [3.35, 1.5, -2.42], [0.04, 0.2, 0.04], { rot: [0.5, 0, 0] })
  s.sign('OOPS LOG: FULL', -1.4, 2.8, -3.08, 1.9, '#7ef9a9', '#143a34', '#5ab8a0')
  return s.finish({ ambient: '#b8e0f0', fx: s.burst(['#7ef97a', '#ff8fe0', '#ffe14d', '#7fd6ff'], -1.2, 1.4, -2.2, 3, 4.4, 0.1) })
}

export function hideout() {
  const s = scene('#1c2238')
  s.room('#3a4468', '#4a5270', '#ffb03a', s.blocks('#424c74', '#343e60', 4, 2))
  // Wall of screens
  s.box('#20263e', [0, 2.1, -3.05], [2.3, 1, 0.08], { line: 0.03 })
  const feeds = ['#7ef9a9', '#7fd6ff', '#ff9a2e', '#ff8fe0', '#ffe14d', '#8577ee']
  const screens = feeds.map((c, i) => s.box(c, [-1.45 + (i % 3) * 1.45, 2.55 - Math.floor(i / 3) * 0.9, -2.94], [0.62, 0.36, 0.02], { glow: true, line: 0.03 }))
  const dots = screens.map((m) => s.ball('#20263e', [m.position.x, m.position.y, -2.9], [0.12, 0.12, 0.01], { glow: true }))
  s.tick((now) => dots.forEach((d, i) => (d.position.x = screens[i].position.x + Math.sin(now * (0.6 + i * 0.2) + i) * 0.42)))
  s.box('#5a6488', [0, 0.72, -2.55], [2, 0.2, 0.36], { rot: [0.25, 0, 0], line: 0.025 })
  for (let i = 0; i < 12; i++) s.ball(feeds[i % 6], [-1.6 + i * 0.29, 0.95, -2.3], [0.06, 0.05, 0.05], { glow: true, line: 0.012 })
  s.box('#3a4468', [0, 0.3, -2.6], [1.7, 0.3, 0.26])
  // One large button under a sensible amount of warning
  s.box('#ffc832', [3.4, 0.45, -2.2], [0.34, 0.45, 0.3], { line: 0.025 })
  s.tube('#e23b4e', [3.4, 0.97, -2.2], [0.2, 0.08, 0.2])
  s.sign('NO', 3.4, 1.6, -2.4, 0.6, '#ffffff', '#e23b4e', '#ffffff')
  s.crate(-3.6, -2.3, 0.36)
  s.crate(-3.5, -2.3, 0.24, 0.72)
  // Costume on a hook
  s.box('#e23b4e', [-3.5, 2.3, -3], [0.4, 0.55, 0.04], { line: 0.025 })
  s.cone('#e23b4e', [-3.5, 2.95, -3], [0.36, 0.2, 0.05])
  return s.finish({ ambient: '#b0b8f0', sun: '#ffe8d0' })
}

export function planetarium() {
  const s = scene('#0e0c2c')
  s.sky(['#060518', '#0c0a2a', '#161242', '#221a58'], s.stars('#fff6d2', 75))
  s.floor('#222048')
  // Ringed glowing planet drifting slowly across the dome
  const planet = s.at(-2.2, 3.1, -9.2)
  s.ball('#8577ee', [0, 0, 0], [1.1, 1.1, 0.5], { in: planet, glow: true, line: 0 })
  s.tube('#ffd9a0', [0, 0, 0.05], [1.75, 0.08, 0.5], { in: planet, rot: [0.3, 0, -0.25], glow: true, line: 0 })
  s.tick((now) => (planet.position.x = -2.2 + Math.sin(now * 0.25) * 2.4))
  // Central brass star projector with sweeping beam
  s.tube('#4a4674', [0, 0.6, -3], [0.42, 0.6, 0.42], { line: 0.025 })
  const dome = s.at(0, 1.38, -3)
  s.ball('#d9a441', [0, 0, 0], [0.38, 0.34, 0.38], { in: dome, line: 0.02 })
  s.cone('#fff6c0', [1.1, 0.9, 0], [0.55, 1.2, 0.08], { in: dome, rot: [0, 0, -0.9], glow: true, line: 0 })
  s.tick((now) => (dome.rotation.y = now * 0.55))
  s.sign('STAR STUFF', 0, 2.75, -3.6, 2.2, '#7ef9e0', '#0c0a2a', '#8577ee')
  s.motes('#fff6d2', 14, 0.035, 0.14, 4.2)
  return s.finish({ ambient: '#9aa0e8', sun: '#d8e0ff', fx: s.burst(['#ffe14d', '#7ef9e0', '#b08cff', '#ffffff'], 0, 2.2, -3.2, 4.2, 4.6, 0.1) })
}

export function dojo() {
  const s = scene('#ecdcc4')
  const tatami = s.checks('#d8c888', '#c8b878', 10)
  s.room('#fff8ec', tatami, '#6a4028')
  // Shoji paper sliding wall panels + bamboo frame
  for (let x = -4.2; x <= 4.2; x += 1.4) s.box('#6a4028', [x, 1.8, -3.08], [0.06, 1.8, 0.05], { line: 0 })
  for (let y = 0.9; y <= 2.7; y += 0.9) s.box('#6a4028', [0, y, -3.08], [4.5, 0.05, 0.05], { line: 0 })
  // Big red sun circle on the center screen
  s.ball('#e23b4e', [0, 1.85, -3.04], [0.78, 0.78, 0.04], { line: 0 })
  // Wooden training rack & red banner
  s.box('#6a4028', [-3.1, 0.55, -2.55], [0.85, 0.55, 0.12], { line: 0.02 })
  for (const y of [0.55, 0.92]) s.tube('#c8925a', [-3.1, y, -2.42], [0.03, 0.9, 0.03], { rot: [0, 0, Math.PI / 2], line: 0.012 })
  // Swaying paper lantern
  const lantern = s.at(3.1, 2.7, -2.4)
  s.tube('#2b1a1c', [0, -0.25, 0], [0.02, 0.25, 0.02], { in: lantern, line: 0 })
  s.ball('#ff6f61', [0, -0.64, 0], [0.24, 0.3, 0.24], { in: lantern, glow: true, line: 0.02 })
  s.tick((now) => (lantern.rotation.z = Math.sin(now * 1.3) * 0.14))
  s.sign('WAX ON-ISH', 0, 2.95, -3.02, 2.2, '#fff8ec', '#e23b4e', '#ffe14d')
  s.motes('#ffb8d0', 12, 0.045, -0.35, 3.8)
  return s.finish({ sun: '#fff4dc', fx: s.burst(['#ffb8d0', '#ffe4e8', '#e23b4e', '#ffffff'], 0, 2, -2.6, 3.8, 3.8, 0.1) })
}

export function greenhouse() {
  const s=scene('#abefdc')
  s.room('#ade5db',s.planks('#b58965','#995b42'),'#276656')
  for(let i=-3;i<=3;i++){
    const x=i*1.62
    s.window(x,2.12,-3.09,.73,1.36,'#b9f2ed','#377a64')
    s.box('#226345',[x,.67,-2.46],[.83,.08,.49])
    s.tube('#c05f3a',[x,1,-2.46],[.34,.27,.34])
    s.tube('#e99854',[x,1.24,-2.46],[.4,.09,.4])
    const stem=s.at(x,1.33,-2.46)
    const h=1+.31*Math.cos(i*4)
    s.tube('#417326',[0,h/2,0],[.032,h/2,.032],{in:stem})
    for(const d of [-1,1])s.ball('#72b23b',[.22*d,.43*h+.1*d,0],[.32,.11,.1],{in:stem,rot:[0,0,d*.5]})
    for(let j=0;j<7;j++){
      const a=j*Math.PI*2/7
      s.ball(i%2?'#ff7384':'#fff5b3',[.19*Math.cos(a),h+.19*Math.sin(a),0],[.145,.145,.07],{in:stem})
    }
    s.ball('#ffa825',[0,h,.06],[.15,.15,.07],{in:stem})
    s.tick(t=>{stem.rotation.z=.1*Math.sin(t*1.7+i)})
  }
  s.motes('#fffab1',21,.027,.3,3.2)
  return s.finish({fx:s.burst(['#ff9382','#ffe040','#fff9be'],0,2.3,-1,2,3,.07)})
}

export function radio() {
  const s=scene('#30233c')
  s.room('#29213d',s.planks('#765047','#563444'),'#342235',s.blocks('#453755','#241c32',14,5))
  s.sign('ON AIR',0,2.42,-2.95,1.84,'#fff1c5','#d51d3b','#ffa480')
  s.box('#251c34',[0,1.32,-2.94],[1.07,.42,.12])
  for(let i=0;i<17;i++) {
    const bar=s.box(i%4?'#4fe4c1':'#ffbc46',[(i-8)*.112,1.32,-2.76],[.031,.33,.025],{glow:true})
    s.tick(t=>{bar.scale.y=.06+.28*Math.abs(Math.sin(i*.75+t*3)*Math.cos(t*5+i))})
  }
  for(const x of [-2.53,2.53]) {
    s.box('#231e31',[x,1.42,-2.93],[.97,1.42,.17],{line:.02})
    s.box('#928593',[x,1.94,-2.73],[.82,.73,.075],{surf:'metal'})
    for(const d of [-1,1]) {
      const reel=s.at(x+.39*d,2.02,-2.59)
      s.tube('#252236',[0,0,0],[.35,.06,.35],{in:reel,rot:[Math.PI/2,0,0]})
      for(let i=0;i<3;i++) {
        const a=i*2*Math.PI/3
        s.ball('#ff9056',[Math.cos(a)*.21,Math.sin(a)*.21,.066],[.095,.095,.013],{in:reel,glow:true})
      }
      s.tick(t=>{reel.rotation.z=t*1.6})
    }
    s.box('#4c4050',[x,.55,-2.3],[1.06,.55,.48])
    for(let i=0;i<8;i++) {
      s.box(i%3?'#75e3ce':'#ff7777',[x-.84+i*.24,1.14,-2.21],[.065,.04,.12],{glow:true})
    }
  }
  s.rug(0,-.45,2.65,1.53,'#6b3151','#ce8251')
  return s.finish({ambient:'#c1b3da',sun:'#ffd3ad'})
}

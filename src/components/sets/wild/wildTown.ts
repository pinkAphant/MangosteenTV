import { CONFETTI, scene, walkers } from '../../setKit'

export function village() {
  const s = scene('#ffe6c8')
  s.sky(['#7fb8ea', '#a4cdee', '#d0dee0', '#ffe6c8'])
  s.floor('#8abf5c')
  s.tube('#d9c09a', [0, 0.006, -1.4], [4.2, 0.006, 2], { line: 0 })
  s.hills('#6aa85a', -10, 1.5)
  s.house(-3.9, -4.6, '#fff0d8', '#c8643c', 1.05, 0.35)
  s.house(-1.2, -6.4, '#f7dcc0', '#6a7fc0', 1)
  s.house(1.7, -6, '#fff0d8', '#a8503c', 1.1)
  s.house(4.5, -4.4, '#f0e0d0', '#5f9a6a', 1.05, -0.35)
  // Well
  s.tube('#a9aab8', [2.6, 0.3, -2.6], [0.46, 0.3, 0.42])
  for (const d of [-1, 1]) s.box('#7a4b2c', [2.6 + d * 0.38, 0.85, -2.6], [0.04, 0.5, 0.04])
  s.cone('#c8643c', [2.6, 1.5, -2.6], [0.66, 0.24, 0.5])
  s.barrel(-2.9, -2.5, 0.3)
  s.bush(-3.8, -2.6, 0.4)
  return s.finish({ sun: '#fff0d0' })
}

export function road() {
  const s = scene('#c4ecff')
  s.sky(['#62aef0', '#86c4f4', '#a8d8f8', '#c4ecff'])
  s.floor('#7cc957')
  s.box('#e0c08a', [0, 0.004, -5], [2.2, 0.004, 14], { line: 0 })
  s.hills('#5fae54', -11.5, 1.7)
  s.treadmill(6, (b) => {
    s.tree(-3.9, 0, 1.4, '#4fa84c', undefined, b)
    s.tree(4.2, -3, 1.6, '#62b850', undefined, b)
    for (const x of [-2.6, 2.6]) for (const z of [-2.4, -0.4, 1.6]) s.box('#f6f1e2', [x, 0.34, z], [0.05, 0.34, 0.05], { in: b, line: 0.014 })
    for (const x of [-2.6, 2.6]) s.box('#f6f1e2', [x, 0.48, -0.4], [0.03, 0.045, 3], { in: b, line: 0.014 })
    s.ball('#c9a468', [0.6, 0.006, 1], [0.2, 0.02, 0.14], { in: b, line: 0 })
    s.tube('#7a4b2c', [3.1, 0.6, 0.9], [0.05, 0.6, 0.05], { in: b })
    s.box('#e8b56a', [3.1, 1.12, 0.94], [0.42, 0.13, 0.03], { in: b, rot: [0, 0, 0.08] })
  })
  s.puff(-3, 5, -12, 1, '#ffffff', 0.2)
  s.puff(4, 5.8, -12, 0.8, '#ffffff', 0.14)
  return s.finish(walkers)
}

export function bridge() {
  const s = scene('#e8c8d8')
  s.sky(['#7a86c8', '#a094cc', '#c8a8cc', '#e8c8d8', '#f8dcd0'])
  s.plane(44, 30, s.kit.toon('#b4a0c8'), 0, -3, -8).rotation.x = -Math.PI / 2
  for (const d of [-1, 1]) {
    s.box('#8a6a70', [d * 6.2, -1.6, -1], [2.2, 1.55, 2.4], { line: 0.03 })
    s.box('#7cb85c', [d * 6.2, 0, -1], [2.24, 0.1, 2.44], { line: 0.025 })
    s.peak(d * 4.4, -10, 2.4, 2.4, '#9a88b8')
  }
  for (let i = -9; i <= 9; i++) s.box(i % 2 ? '#b5804e' : '#a06e40', [i * 0.46, -0.07, 0], [0.2, 0.05, 1.05], { line: 0.016 })
  for (const z of [-1.1, 1.1]) for (let i = -3; i <= 3; i++) {
    const y = z > 0 ? 0.22 : 0.45
    s.tube('#7a4b2c', [i * 1.35, y, z], [0.05, y, 0.05])
    if (i < 3) s.box('#d9c09a', [i * 1.35 + 0.675, y * 1.75, z], [0.66, 0.028, 0.028], { line: 0.012 })
  }
  s.puff(-2.4, -1.4, -5.5, 1.1, '#ffffff', 0.25)
  s.puff(3, -1.8, -6.4, 1.3, '#f4e8f8', 0.18)
  return s.finish({ sun: '#ffeadc' })
}

export function keep() {
  const s = scene('#b8d8f0')
  s.sky(['#5a9ae0', '#7cb2e8', '#9cc8ee', '#b8d8f0', '#dcecf4'])
  s.floor('#7cb85c')
  const stone = '#b9b6c8'
  const map = s.blocks('#ffffff', '#c9c6d6', 8, 3)
  s.box('#c9c6d8', [0, 1.5, -6], [4.2, 1.5, 0.5], { line: 0.03, map })
  for (let i = -6; i <= 6; i++) s.box(stone, [i * 0.64, 3.2, -5.8], [0.2, 0.22, 0.3])
  for (const x of [-4.3, 4.3]) {
    s.tube(stone, [x, 2, -5.8], [0.95, 2.1, 0.95], { line: 0.03 })
    s.cone('#5a6fd0', [x, 4.9, -5.8], [1.2, 0.85, 1.2], { line: 0.03 })
    s.box('#3a3550', [x, 2.6, -4.84], [0.12, 0.3, 0.05])
  }
  s.box('#8a5a36', [0, 0.95, -5.46], [0.8, 0.95, 0.06], { line: 0.03 })
  s.ball('#8a5a36', [0, 1.9, -5.46], [0.8, 0.5, 0.06], { line: 0.03 })
  for (const x of [-0.5, 0, 0.5]) s.box('#5a3a26', [x, 1.05, -5.38], [0.03, 1.05, 0.02], { line: 0 })
  s.banner(-1.9, 1.9, -5.4, '#e23b4e', '#ffd23e')
  s.banner(1.9, 1.9, -5.4, '#e23b4e', '#ffd23e')
  s.box('#4f9ccc', [0, 0.008, -4], [12, 0.008, 0.55], { line: 0 })
  s.box('#a8703f', [0, 0.03, -3.9], [0.85, 0.03, 0.95])
  s.bush(-3.4, -2.8, 0.45)
  s.bush(3.5, -2.8, 0.45)
  return s.finish({ fx: s.burst(CONFETTI, 0, 3.4, -5, 3, 4) })
}

export function graveyard() {
  const s = scene('#3a3868')
  s.sky(['#1c1a40', '#28265a', '#3a3878', '#5a4a90'], s.stars('#d8d0ff', 40))
  s.floor('#4a6a5a')
  s.ball('#fff6d2', [2.4, 3.8, -12], [1.2, 1.2, 0.4], { glow: true })
  s.hills('#2f4a50', -10, 1.4)
  for (const [x, z, r] of [[-3.3, -2.2, 0.1], [-1.5, -3.4, -0.08], [1.3, -3.1, 0.05], [3.2, -2.3, -0.12]]) {
    s.box('#a9a8c4', [x, 0.34, z], [0.32, 0.36, 0.1], { rot: [0, 0, r], line: 0.025 })
    s.ball('#a9a8c4', [x - r * 0.6, 0.7, z], [0.32, 0.22, 0.1], { line: 0.025 })
    s.ball('#6a9a70', [x, 0.04, z + 0.4], [0.5, 0.1, 0.4], { line: 0 })
  }
  s.sign('NAPPING', -3.3, 0.5, -2.08, 0.5, '#3a3550', '#a9a8c4', '#a9a8c4')
  // A bare tree, and one very small ghost who is doing his best
  s.tube('#4a3a50', [-4.6, 1.2, -4.6], [0.18, 1.2, 0.18])
  for (const [x, y, r] of [[-4.2, 2, -0.9], [-5, 2.2, 0.8], [-4.4, 2.6, -0.4]]) s.tube('#4a3a50', [x, y, -4.6], [0.07, 0.55, 0.07], { rot: [0, 0, r] })
  const boo = s.at(0, 1.4, -5)
  s.ball('#f4f0ff', [0, 0, 0], [0.32, 0.4, 0.26], { in: boo })
  for (const x of [-0.18, 0, 0.18]) s.ball('#f4f0ff', [x, -0.36, 0], [0.11, 0.13, 0.12], { in: boo, line: 0.016 })
  for (const x of [-0.11, 0.11]) s.ball('#17121f', [x, 0.08, 0.25], [0.04, 0.07, 0.03], { in: boo, line: 0 })
  s.tick((now) => boo.position.set(Math.sin(now * 0.4) * 2.4, 1.45 + Math.sin(now * 1.6) * 0.16, -5))
  s.ball('#f28a2e', [2.2, 0.24, -2], [0.3, 0.25, 0.28])
  return s.finish({ ambient: '#b8b0ff', sun: '#e8e0ff' })
}

export function street() {
  const s = scene('#bfe4f8')
  s.sky(['#6ab0ec', '#8cc4f0', '#aad6f4', '#bfe4f8'])
  s.floor('#7cbf60')
  s.box('#d8d4dc', [0, 0.005, -5], [2.3, 0.005, 14], { line: 0 })
  s.treadmill(6, (b) => {
    s.house(-4.4, -0.6, '#fff0d8', '#c8643c', 1.1, Math.PI / 2 - 0.2, b)
    s.house(4.5, -3, '#d8e8f8', '#5a6fb0', 1.1, -Math.PI / 2 + 0.2, b)
    s.box('#b8b4c0', [0, 0.012, 0], [2.3, 0.003, 0.03], { in: b, line: 0 })
    s.tube('#5a6fd0', [2.7, 0.4, 0.8], [0.05, 0.4, 0.05], { in: b })
    s.box('#5a6fd0', [2.7, 0.88, 0.8], [0.15, 0.13, 0.22], { in: b })
    s.tube('#e2483f', [-2.7, 0.22, -2.6], [0.13, 0.24, 0.13], { in: b })
    s.ball('#e2483f', [-2.7, 0.48, -2.6], [0.14, 0.12, 0.14], { in: b })
    s.ball('#4aa35a', [2.9, 0.22, -1.4], [0.4, 0.34, 0.5], { in: b })
  })
  s.puff(0, 5.4, -12, 1, '#ffffff', 0.2)
  return s.finish(walkers)
}

export function square() {
  const s = scene('#d8e8f8')
  s.sky(['#62a8ec', '#88c0f0', '#b0d6f4', '#d8e8f8'])
  s.ground(s.kit.toon('#ffffff', s.checks('#ecdcc4', '#dcc6a8', 16)))
  for (const [x, w, h, c, r] of [[-4.8, 1.1, 1.7, '#f7c8a8', '#c8643c'], [-2.6, 1, 1.4, '#b8dcd0', '#5f9a8a'], [2.7, 1, 1.5, '#f4e0a0', '#c88a3c'], [4.9, 1.1, 1.8, '#d8c0e8', '#7a5aa8']] as const) {
    s.box(c, [x, h, -6.4], [w, h, 0.6], { line: 0.03 })
    s.box(r, [x, h * 2 + 0.1, -6.3], [w * 1.06, 0.14, 0.7])
    for (const dx of [-0.45, 0.45]) for (const y of [0.55, 1.25]) s.box('#fff2b0', [x + dx * w, h * y + 0.2, -5.78], [0.16, 0.22, 0.02], { glow: true, line: 0.025 })
    s.box(r, [x, 0.95, -5.6], [w * 0.8, 0.05, 0.25])
  }
  // Clock tower
  s.box('#e8d8c0', [0, 2.2, -7], [0.7, 2.2, 0.6], { line: 0.03 })
  s.cone('#5a6fb0', [0, 5.1, -7], [1, 0.75, 1], { line: 0.03 })
  s.tube('#fffaf0', [0, 3.6, -6.36], [0.46, 0.03, 0.46], { rot: [Math.PI / 2, 0, 0] })
  const hand = s.at(0, 3.6, -6.28)
  s.box('#17121f', [0, 0.16, 0], [0.025, 0.17, 0.01], { in: hand, line: 0 })
  s.box('#17121f', [0.1, 3.6, -6.28], [0.11, 0.025, 0.01], { line: 0 })
  s.tick((now) => (hand.rotation.z = -now * 0.4))
  // Fountain
  s.tube('#c8ccd8', [0, 0.16, -3.6], [1.2, 0.16, 0.9])
  s.tube('#6ac4e4', [0, 0.33, -3.6], [1.05, 0.02, 0.76], { line: 0 })
  s.tube('#c8ccd8', [0, 0.6, -3.6], [0.14, 0.45, 0.14])
  s.tube('#c8ccd8', [0, 1.05, -3.6], [0.45, 0.06, 0.4])
  const jets = Array.from({ length: 8 }, (_, i) => s.ball('#d4f6ff', [0, 1, -3.6], [0.06, 0.08, 0.06], { glow: true }))
  s.tick((now) => jets.forEach((j, i) => {
    const u = (now * 0.8 + (i * 3) / 8) % 1
    const a = i * 0.785
    j.position.set(Math.cos(a) * u * 0.8, 1.1 + u * 0.9 - u * u * 1.7, -3.6 + Math.sin(a) * u * 0.55)
  }))
  s.lamp(-3.3, -3, 1.7)
  s.lamp(3.3, -3, 1.7)
  return s.finish({ fx: s.burst(CONFETTI, 0, 1, -2.6, 4, 4.6) })
}

export function playground() {
  const s = scene('#c8ecff')
  s.sky(['#5fb0f0', '#84c6f6', '#a8daf8', '#c8ecff'])
  s.floor('#86cc5e')
  s.tube('#f0d8a0', [0, 0.005, -2.4], [4.6, 0.005, 2.6], { line: 0 })
  // Slide
  s.box('#ffb03a', [-3, 1.35, -3.6], [0.4, 0.05, 0.4])
  for (const x of [-3.35, -2.65]) s.tube('#5a6fd0', [x, 0.9, -3.9], [0.04, 0.95, 0.04])
  for (let i = 0; i < 4; i++) s.box('#5a6fd0', [-3, 0.25 + i * 0.3, -3.9], [0.34, 0.025, 0.03], { line: 0.01 })
  s.box('#ff5f6a', [-2.05, 0.72, -3.45], [0.85, 0.04, 0.3], { rot: [0, 0, -0.78] })
  // Swings
  for (const x of [1.5, 4.1]) for (const d of [-1, 1]) s.tube('#e23b4e', [x, 1, -3.8 + d * 0.35], [0.045, 1.05, 0.045], { rot: [d * -0.33, 0, 0] })
  s.tube('#e23b4e', [2.8, 2, -3.8], [0.05, 1.36, 0.05], { rot: [0, 0, Math.PI / 2] })
  const swings = [2.25, 3.35].map((x) => {
    const g = s.at(x, 2, -3.8)
    for (const d of [-0.2, 0.2]) s.tube('#5b5f78', [d, -0.7, 0], [0.014, 0.7, 0.014], { in: g, line: 0 })
    s.box('#5a6fd0', [0, -1.42, 0], [0.26, 0.03, 0.12], { in: g })
    return g
  })
  s.tick((now) => swings.forEach((g, i) => (g.rotation.x = Math.sin(now * 1.9 + i * 1.4) * 0.4)))
  s.ball('#ff5f6a', [0.6, 0.2, -2.7], [0.2, 0.2, 0.2])
  s.tree(-5, -6, 1.6)
  s.tree(0, -7, 1.5, '#4fa84c')
  s.tree(5.4, -6.4, 1.7)
  s.puff(-2, 4.9, -12, 0.9, '#ffffff', 0.18)
  return s.finish()
}

export function rooftop() {
  const s = scene('#26225a')
  s.sky(['#14123a', '#201c50', '#342a70', '#56408c', '#8a5a98'], s.stars('#e8e0ff', 50))
  for (let i = 0; i < 11; i++) {
    const h = 1.1 + ((i * 7) % 5) * 0.45
    const x = -7.5 + i * 1.5
    const z = -8 - (i % 2)
    s.box(i % 2 ? '#342c68' : '#2a2458', [x, h - 1, z], [0.65, h, 0.5], { line: 0.025 })
    for (let j = 0; j < 4; j++) s.box('#ffd75e', [x - 0.3 + (j % 2) * 0.55, h * 1.5 - 0.9 - Math.floor(j / 2) * 0.5, z + 0.52], [0.09, 0.12, 0.02], { glow: true })
  }
  s.floor('#6a6690')
  s.box('#8a84b0', [0, 0.28, -2.9], [9, 0.28, 0.16], { line: 0.025 })
  s.ball('#fff6d2', [-2.6, 4.2, -12], [0.9, 0.9, 0.4], { glow: true })
  // Water tower
  for (const [x, z] of [[2.8, -2.1], [3.8, -2.1], [3.3, -2.5]]) s.tube('#4a4470', [x, 0.5, z], [0.04, 0.5, 0.04])
  s.tube('#a8703f', [3.3, 1.5, -2.3], [0.62, 0.52, 0.55], { line: 0.025 })
  s.cone('#7a4b2c', [3.3, 2.3, -2.3], [0.74, 0.28, 0.66], { line: 0.025 })
  s.box('#9aa4c0', [-3.2, 0.36, -2], [0.5, 0.36, 0.36])
  for (let i = 0; i < 4; i++) s.box('#5b5f88', [-3.2, 0.18 + i * 0.12, -1.62], [0.4, 0.018, 0.01], { line: 0 })
  s.tube('#4a4470', [-1.9, 0.9, -2.5], [0.025, 0.9, 0.025])
  for (const y of [1.25, 1.5, 1.72]) s.box('#c5d0d8', [-1.9, y, -2.5], [0.4 - (y - 1.25) * 0.4, 0.014, 0.014], { line: 0.008 })
  return s.finish({ ambient: '#b4acff', sun: '#ffe6c4', fx: s.burst(['#c8ccd8', '#8896ab', '#ffffff', '#34b59a', '#8b62b8'], 3.3, 2.5, -2.3, 3.4, 3.8, 0.085) })
}

export function sky() {
  const s = scene('#cfeaff')
  s.sky(['#4a94ec', '#6cb0f2', '#92caf8', '#b4def8', '#ffe4e8', '#ffd4dc'])
  // Solid enough to argue on
  for (const [x, z, w] of [[-3, 0, 1.6], [-1.4, 0.3, 1.5], [0.2, 0, 1.7], [1.8, 0.3, 1.5], [3.2, 0, 1.6], [-0.8, -1.2, 1.8], [1.6, -1.2, 1.8]]) s.ball('#ffffff', [x, -0.62, z], [w, 0.62, 1.1], { line: 0 })
  for (const [x, z, r] of [[-4.6, -2.4, 1], [4.6, -2.8, 1.2], [0, -5, 1.1]]) s.ball('#f4f8ff', [x, -0.3, z], [r * 1.5, r * 0.7, r], { line: 0 })
  s.puff(-5, 1.2, -7, 1.2, '#ffffff', 0.22)
  s.puff(2, 3.6, -9, 1.1, '#ffffff', 0.16)
  s.puff(6, 0.4, -8, 1.3, '#fff0f4', 0.3)
  // Rainbow
  for (const [i, c] of ['#ff7f8a', '#ffb86a', '#ffe97a', '#9ae08a', '#7ac4f8', '#b09af0'].entries()) for (let j = 0; j < 15; j++) {
    const a = (j / 14) * Math.PI
    const r = 5 - i * 0.2
    s.box(c, [Math.cos(a) * r, Math.sin(a) * r - 1, -11], [0.58, 0.1, 0.02], { glow: true, rot: [0, 0, a + Math.PI / 2] })
  }
  const balloon = s.at(3.4, 2.4, -6)
  s.ball('#ff6f61', [0, 0.5, 0], [0.7, 0.78, 0.7], { in: balloon, line: 0.03 })
  s.ball('#ffe14d', [0, 0.5, 0.06], [0.3, 0.79, 0.68], { in: balloon, line: 0 })
  s.box('#a8703f', [0, -0.62, 0], [0.2, 0.15, 0.2], { in: balloon })
  for (const x of [-0.17, 0.17]) s.tube('#6a4630', [x, -0.32, 0.1], [0.012, 0.2, 0.012], { in: balloon, line: 0 })
  s.tick((now) => (balloon.position.y = 2.4 + Math.sin(now * 0.6) * 0.25))
  return s.finish({ ambient: '#e4e4ff' })
}

export function moon() {
  const s = scene('#0c0a26')
  s.sky(['#06051a', '#0a0820', '#0e0c2a', '#141034'], s.stars())
  s.floor('#b8b4cc')
  s.hills('#9a96b4', -9.5, 1)
  // Home
  s.ball('#3f8fe0', [-2.6, 3.3, -11.5], [1.2, 1.2, 0.5], { glow: true })
  for (const [x, y, w, h] of [[-3, 3.6, 0.5, 0.32], [-2.2, 3, 0.42, 0.36], [-2.7, 2.5, 0.3, 0.14]]) s.ball('#58c070', [x, y, -11], [w, h, 0.1], { glow: true })
  for (const [x, z, r] of [[-3.2, -2.2, 0.7], [2.2, -3.6, 0.95], [-0.6, -4.8, 0.6], [4.2, -2, 0.5]]) {
    s.tube('#cfcbe0', [x, 0.012, z], [r * 1.15, 0.012, r * 0.55], { line: 0 })
    s.tube('#8a86a6', [x, 0.028, z], [r * 0.95, 0.01, r * 0.42], { line: 0 })
  }
  // Lander
  s.box('#d9a441', [3.2, 0.85, -4], [0.6, 0.36, 0.5], { line: 0.025 })
  s.ball('#e8e8f4', [3.2, 1.4, -4], [0.48, 0.42, 0.45], { line: 0.025 })
  s.ball('#7fd6ff', [3.2, 1.45, -3.6], [0.2, 0.17, 0.1], { glow: true, line: 0.02 })
  for (const d of [-1, 1]) {
    s.tube('#8a86a6', [3.2 + d * 0.7, 0.35, -3.8], [0.035, 0.42, 0.035], { rot: [0, 0, d * 0.45] })
    s.tube('#8a86a6', [3.2 + d * 0.88, 0.03, -3.8], [0.16, 0.03, 0.14])
  }
  s.tube('#e8e8f4', [0.6, 0.75, -2.9], [0.02, 0.75, 0.02])
  s.box('#ff9a2e', [0.95, 1.3, -2.9], [0.32, 0.2, 0.012])
  s.ball('#5a2a78', [0.95, 1.28, -2.87], [0.1, 0.1, 0.012], { line: 0 })
  return s.finish({ ambient: '#b0b0e8', sun: '#ffffff' })
}

export function market() {
  const s = scene('#d6eef8')
  s.sky(['#5aa4e6', '#7ec0f0', '#a8d8f8', '#d6eef8', '#fff4e0'])
  s.ground(s.kit.toon('#ffffff', s.checks('#eadac0', '#dac4a4', 18)))
  s.hills('#8cc06a', -10.5, 1.3)
  // Three striped market stalls behind the stage line
  const stalls: [number, string, string, readonly string[]][] = [
    [-3.4, '#e2483f', '#fff8ec', ['#ff6f61', '#ffb03a', '#7cc957']],
    [0, '#4f9ae0', '#fff8ec', ['#ffe14d', '#ff8fb8', '#7ef9e0']],
    [3.4, '#58b14c', '#fff8ec', ['#f28a2e', '#ff5fa2', '#ffe14d']],
  ]
  for (const [x, a, b, goods] of stalls) {
    s.box('#c9945a', [x, 0.56, -3.3], [1.2, 0.56, 0.55], { line: 0.025 })
    s.box('#a8703f', [x, 1.15, -3.26], [1.26, 0.05, 0.62], { line: 0.02 })
    for (const dx of [-1.1, 1.1]) s.tube('#7a4b2c', [x + dx, 1.65, -3.7], [0.05, 0.9, 0.05], { line: 0.015 })
    for (let i = 0; i < 6; i++) s.box(i % 2 ? b : a, [x - 1 + i * 0.4, 2.38, -3.32], [0.21, 0.08, 0.72], { rot: [0.3, 0, 0], line: 0.016 })
    for (let i = 0; i < 3; i++) {
      s.box('#a8703f', [x - 0.72 + i * 0.72, 1.28, -3.15], [0.28, 0.1, 0.22], { line: 0.014 })
      for (const dx of [-0.11, 0.11]) s.ball(goods[i], [x - 0.72 + i * 0.72 + dx, 1.44, -3.12], [0.11, 0.1, 0.1], { line: 0.014 })
    }
  }
  // Swaying bunting & pennant garland
  const bunting = Array.from({ length: 12 }, (_, i) => {
    const bx = -4.6 + i * 0.84
    const by = 2.95 - Math.sin((i / 11) * Math.PI) * 0.3
    return s.cone(CONFETTI[i % CONFETTI.length], [bx, by, -2.55], [0.22, 0.22, 0.03], { rot: [Math.PI, 0, 0], line: 0.014 })
  })
  s.tick((now) => bunting.forEach((p, i) => (p.rotation.z = Math.sin(now * 2.4 + i * 0.5) * 0.12)))
  s.crate(-4.2, -2.1, 0.28)
  s.barrel(4.2, -2.2, 0.34)
  s.puff(-3.2, 5.2, -11.5, 0.9, '#ffffff', 0.18)
  s.puff(4.2, 4.8, -11.8, 0.75, '#ffffff', 0.12)
  return s.finish({ sun: '#fff4d4', fx: s.burst(CONFETTI, 0, 1.5, -2.6, 3.6, 4.6, 0.09) })
}

export function harbor() {
  const s = scene('#b8dcf0')
  s.sky(['#4f96d8', '#74b4e8', '#9cd0f2', '#c8e8f8', '#ffe8d0'])
  s.plane(44, 24, s.kit.toon('#2b8bc2'), 0, -0.35, -7).rotation.x = -Math.PI / 2
  // Wooden pier deck
  s.ground(s.kit.toon('#ffffff', s.planks('#b88250', '#96663c', 6, 6)))
  for (let x = -4.5; x <= 4.5; x += 2.25) {
    s.tube('#6a4428', [x, 0.42, -2.9], [0.1, 0.44, 0.1], { line: 0.018 })
    s.ball('#8a5e3c', [x, 0.88, -2.9], [0.11, 0.06, 0.11], { line: 0.014 })
  }
  // Distant lighthouse on rock
  s.rock(-3.8, -7.8, 1.3, '#7a7e94', 0.55)
  for (let i = 0; i < 4; i++) s.tube(i % 2 ? '#e2483f' : '#ffffff', [-3.8, 1.05 + i * 0.72, -7.8], [0.62 - i * 0.07, 0.36, 0.62 - i * 0.07], { line: 0.025 })
  s.ball('#fff2a0', [-3.8, 3.9, -7.8], [0.3, 0.24, 0.3], { glow: true, line: 0.02 })
  s.cone('#e2483f', [-3.8, 4.35, -7.8], [0.46, 0.32, 0.46], { line: 0.025 })
  const beam = s.at(-3.8, 3.9, -7.8)
  s.box('#fff6c0', [1.8, 0, 0], [1.6, 0.16, 0.06], { in: beam, glow: true })
  s.tick((now) => (beam.rotation.y = now * 0.9))
  // Bobbing sailboat
  const boat = s.at(2.8, -0.1, -5.8)
  s.box('#e2483f', [0, 0.2, 0], [0.95, 0.25, 0.45], { in: boat, line: 0.025 })
  s.tube('#7a4b2c', [0, 1.25, 0], [0.05, 0.95, 0.05], { in: boat })
  s.cone('#fff8ec', [0.45, 1.25, 0], [0.55, 0.8, 0.05], { in: boat, rot: [0, 0, -0.15], line: 0.02 })
  s.tick((now) => {
    boat.position.y = -0.05 + Math.sin(now * 1.4) * 0.12
    boat.rotation.z = Math.sin(now * 1.1) * 0.06
  })
  // Red buoy & dock clutter
  const buoy = s.at(0.1, -0.05, -4.9)
  s.cone('#e23b4e', [0, 0.34, 0], [0.22, 0.38, 0.22], { in: buoy })
  s.ball('#ffe14d', [0, 0.72, 0], [0.08, 0.08, 0.08], { in: buoy, glow: true, line: 0.015 })
  s.tick((now) => (buoy.rotation.z = Math.sin(now * 1.8) * 0.18))
  s.barrel(-3.6, -2.1, 0.32)
  s.crate(3.9, -2, 0.26)
  s.puff(2.2, 5.1, -11.5, 0.9, '#ffffff', 0.2)
  return s.finish({ sun: '#fff0d0', fx: s.burst(['#d8fbff', '#7fd0ea', '#ffffff'], 0.2, 0.1, -3.2, 3.6, 4.4, 0.1) })
}

export function orchard() {
  const s = scene('#f4dfc0')
  s.sky(['#6aa8e8', '#98c8ea', '#d6e0c8', '#ffe4b8'])
  s.floor('#7ec054')
  s.hills('#62a84a', -10.5, 1.5)
  s.fence(-5.4, 5.4, -4.8, '#c9945a', 0.44)
  // Fruit trees with bright red & golden apples
  const spots: [number, number, number, string][] = [
    [-4.1, -3.3, 1.45, '#e23b4e'], [-1.4, -4.1, 1.65, '#ffb03a'],
    [1.6, -4.2, 1.55, '#e23b4e'], [4.2, -3.2, 1.5, '#ffb03a'],
  ]
  for (const [x, z, h, fruit] of spots) {
    s.tree(x, z, h, '#4fa84c', '#7a4b2c')
    for (const [dx, dy] of [[-0.36, 1.1], [0.24, 1.24], [0, 0.96], [0.42, 0.98]]) {
      s.ball(fruit, [x + dx * h, dy * h, z + 0.48], [0.1, 0.1, 0.08], { line: 0.014 })
    }
  }
  // Wooden ladder leaning on left tree
  for (const d of [-0.18, 0.18]) s.tube('#c98a4e', [-3.35 + d, 0.85, -2.55], [0.03, 0.95, 0.03], { rot: [-0.24, 0, -0.2] })
  for (let i = 0; i < 4; i++) s.tube('#c98a4e', [-3.42 + i * 0.08, 0.32 + i * 0.36, -2.42 - i * 0.08], [0.02, 0.18, 0.02], { rot: [0, 0, Math.PI / 2 - 0.2], line: 0.01 })
  // Apple baskets
  for (const [x, z, c] of [[-2.4, -2.2, '#e23b4e'], [2.9, -2.1, '#ffb03a']] as const) {
    s.tube('#b87e44', [x, 0.2, z], [0.3, 0.2, 0.3])
    for (const dx of [-0.12, 0.02, 0.14]) s.ball(c, [x + dx, 0.44, z], [0.1, 0.1, 0.1], { line: 0.014 })
  }
  s.barrel(0.2, -3, 0.34, '#a86e3c')
  s.motes('#ffd9e4', 12, 0.04, -0.35, 3.6)
  s.puff(-2.4, 5, -11.5, 0.9, '#fffaf0', 0.15)
  return s.finish({ sun: '#fff0c8', fx: s.burst(['#e23b4e', '#ffb03a', '#7cc957', '#ffe14d'], 0, 2.2, -2.8, 3.4, 3.6, 0.1) })
}

export function pumpkinpatch() {
  const s = scene('#f0b888')
  s.sky(['#4e4c9a', '#8c6aa8', '#d4867c', '#f4aa6e', '#ffd48c'])
  s.floor('#6c8f3f')
  s.hills('#5a6a38', -10.5, 1.4)
  s.fence(-5.4, 5.4, -4.6, '#8a5e3c', 0.4)
  // Friendly harvest pumpkins + one giant smug jack-o'-lantern
  for (const [x, z, r, c] of [
    [-3.8, -2.1, 0.32, '#f28a2e'], [-2.7, -2.8, 0.26, '#e86f24'],
    [2.6, -2.6, 0.3, '#f28a2e'], [3.7, -2, 0.25, '#ffb03a'], [-0.9, -3.5, 0.24, '#e86f24'],
  ] as const) {
    s.ball(c, [x, r * 0.78, z], [r, r * 0.78, r * 0.92])
    s.tube('#4f7a38', [x, r * 1.62, z], [0.04, 0.1, 0.04], { line: 0.012 })
  }
  // Giant smug pumpkin
  s.ball('#f28a2e', [0.8, 0.62, -3.1], [0.78, 0.62, 0.66], { line: 0.03 })
  s.tube('#4f7a38', [0.8, 1.32, -3.1], [0.09, 0.18, 0.09], { rot: [0, 0, -0.18] })
  for (const dx of [-0.24, 0.24]) s.cone('#ffe14d', [0.8 + dx, 0.74, -2.44], [0.14, 0.14, 0.05], { glow: true })
  s.box('#ffe14d', [0.8, 0.42, -2.42], [0.32, 0.08, 0.04], { glow: true })
  // Friendly scarecrow
  const crow = s.at(-2.8, 0, -3.9)
  s.tube('#7a4b2c', [0, 1.1, 0], [0.06, 1.1, 0.06], { in: crow })
  s.box('#7a4b2c', [0, 1.4, 0], [0.75, 0.05, 0.05], { in: crow })
  s.box('#5a7fd0', [0, 1.25, 0.04], [0.32, 0.38, 0.14], { in: crow })
  s.ball('#e8c488', [0, 1.85, 0.02], [0.24, 0.24, 0.22], { in: crow })
  s.cone('#8a5232', [0, 2.25, 0.02], [0.42, 0.28, 0.42], { in: crow })
  s.tick((now) => (crow.rotation.z = Math.sin(now * 1.1) * 0.06))
  // Hay bales
  s.box('#f0c24e', [3.6, 0.36, -3.8], [0.65, 0.36, 0.42])
  s.motes('#e87834', 14, 0.045, -0.45, 4)
  return s.finish({ sun: '#ffd8a0', fx: s.burst(['#f28a2e', '#ffe14d', '#e2483f', '#a8503c'], 0.8, 1.2, -2.6, 3.6, 4.4, 0.1) })
}

export function boardwalk() {
  const s = scene('#f4b4c8')
  s.sky(['#4e6ac8', '#8a7cc8', '#d48cb8', '#f4a89a', '#ffdca4'])
  s.plane(44, 24, s.kit.toon('#2b7eb4'), 0, -0.25, -7.5).rotation.x = -Math.PI / 2
  const foam = s.box('#ffffff', [0, -0.18, -4.4], [24, 0.01, 0.18], { glow: true })
  s.tick((now) => (foam.position.z = -4.4 + Math.sin(now * 0.9) * 0.22))
  s.ground(s.kit.toon('#ffffff', s.planks('#c89262', '#a47044', 6, 6)))
  // Back railing & warm globe lamps
  s.box('#fff4e0', [0, 0.72, -3.15], [10, 0.05, 0.06], { line: 0.014 })
  for (let x = -4.5; x <= 4.5; x += 1.5) s.tube('#fff4e0', [x, 0.36, -3.15], [0.05, 0.36, 0.05], { line: 0.012 })
  s.lamp(-3.9, -3.05, 1.85, '#3a4268', '#ffe48a')
  s.lamp(3.9, -3.05, 1.85, '#3a4268', '#ffe48a')
  // Prize booth & spinning wheel
  s.box('#ff6f91', [-2.2, 0.65, -3.9], [1.1, 0.65, 0.45], { line: 0.025 })
  for (let i = 0; i < 6; i++) s.box(i % 2 ? '#ffffff' : '#ff6f91', [-3.1 + i * 0.36, 1.85, -3.85], [0.19, 0.12, 0.55], { rot: [0.25, 0, 0], line: 0.014 })
  const wheel = s.at(2.1, 1.75, -3.7)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    s.box(CONFETTI[i % CONFETTI.length], [Math.cos(a) * 0.38, Math.sin(a) * 0.38, 0], [0.36, 0.16, 0.05], { in: wheel, rot: [0, 0, a], line: 0.014 })
  }
  s.ball('#ffe14d', [0, 0, 0.06], [0.12, 0.12, 0.06], { in: wheel, line: 0.014 })
  s.tick((now) => (wheel.rotation.z = now * 0.75))
  s.puff(-1.4, 4.9, -11.5, 0.85, '#ffe4e8', 0.18)
  return s.finish({ sun: '#ffdca8', fx: s.burst(CONFETTI, 2.1, 1.75, -3.2, 3.4, 4.4, 0.09) })
}

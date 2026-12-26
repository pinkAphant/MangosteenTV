import { scene, walkers } from '../../setKit'

export function tidepool() {
  const s = scene('#8fe8de')
  s.sky(['#468dd2', '#87ddec', '#fff4d7', '#60cfcc', '#258caa'])
  s.floor('#efd295')
  s.hills('#4995ae', -11, 1.3)
  s.box('#31b8c0', [0, 0, -6.6], [12, 0.03, 3.6], { surf: 'scales' })
  for (const side of [-1, 1]) {
    const x = side * 2.75
    s.tube('#51ced2', [x, 0.01, -1.9], [1.45, 0.015, 0.9], { surf: 'gloss' })
    for (let i = 0; i < 8; i++) {
      const a = i * 0.79
      s.ball(i % 2 ? '#77728a' : '#595974', [x + Math.cos(a) * 1.48, 0.04, -1.9 + Math.sin(a)], [0.44, 0.19 + i % 3 * 0.09, 0.36], { surf: 'stone' })
    }
    for (let i = -2; i <= 2; i++)
      s.ball('#fa7970', [x + i * 0.18, 0.38, -2.6], [0.105, 0.75 - Math.abs(i) * 0.14, 0.11], { rot: [0, 0, -i * 0.26] })
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 0.4
      s.ball('#ff9245', [x + Math.cos(a) * 0.14, 0.07, -1.58 + Math.sin(a) * 0.14], [0.21, 0.05, 0.08], { rot: [0, -a, 0] })
    }
  }
  for (let i = 0; i < 7; i++) {
    const foam = s.ball('#edffef', [(i - 3) * 1.55, 0.03, -3], [1.1, 0.08, 0.32])
    s.tick((t) => { foam.position.z = -3.12 + Math.sin(t * 1.6 + i * 0.48) * 0.19 })
  }
  s.motes('#dffff9', 14, 0.034, 0.24, 2.4)
  return s.finish({ ambient: '#cceffd', sun: '#fff3cc', fx: s.burst(['#d6ffff', '#71e6ff'], 0, 0.2, -1, 3.4, 3, 0.07) })
}

export function apiary() {
  const s = scene('#ffdda1')
  s.sky(['#74bdde', '#aae4ea', '#ffe9aa', '#ffd38a', '#ffc473'])
  s.floor('#96b94c')
  s.hills('#6b9a43', -10, 1.6)
  for (const side of [-1, 1]) {
    s.tree(side * 4.4, -5.6, 1.8)
    const hive = s.at(side * 2.55, 0, -3.2)
    hive.rotation.y = -side * 0.28
    for (const x of [-0.4, 0.4])
      s.box('#784531', [x, 0.23, 0], [0.08, 0.24, 0.35], { in: hive, surf: 'wood' })
    for (let i = 0; i < 5; i++)
      s.box(i % 2 ? '#f8aa38' : '#ffda69', [0, 0.54 + i * 0.22, 0], [0.55, 0.11, 0.45], { in: hive, surf: 'wood' })
    s.box('#3e2734', [0, 0.68, 0.46], [0.26, 0.05, 0.02], { in: hive })
    s.box('#a04431', [0, 0.6, 0.54], [0.34, 0.04, 0.16], { in: hive, surf: 'wood' })
    s.box('#288988', [0, 1.6, 0], [0.68, 0.09, 0.58], { in: hive, surf: 'wood' })
    const bee = s.at(0, 0, -2.4)
    s.ball('#ffb528', [0, 0, 0], [0.11, 0.075, 0.075], { in: bee })
    s.ball('#402134', [0, 0, 0], [0.04, 0.08, 0.08], { in: bee })
    for (const x of [-1, 1]) s.ball('#fffae9', [x * 0.04, 0.08, 0], [0.04, 0.065, 0.02], { in: bee, rot: [0, 0, -x * 0.55] })
    s.tick((t) => {
      bee.position.x = side * (2.1 + 0.7 * Math.cos(t * 1.7 + side))
      bee.position.y = 1.8 + Math.sin(t * 3 + side) * 0.28
    })
  }
  for (let i = 0; i < 28; i++)
    s.flower((i * 2.39) % 9 - 4.5, -1.6 - i % 4, ['#fffadc', '#ff9751', '#ff6093'][i % 3], 0.22 + i % 3 * 0.08)
  s.motes('#ffe869', 14, 0.03, 0.12, 3)
  return s.finish({ ambient: '#ffefcf', sun: '#fff2bd', fx: s.burst(['#ffbc29', '#fff5b1'], 0, 2.8, -1.8, 3, 2, 0.06) })
}

export function swamp() {
  const s = scene('#9eb06e')
  s.sky(['#557566', '#72906c', '#98ad72', '#c0c282', '#dcd298'])
  s.floor('#5b6b32')
  s.hills('#4c6b3d', -10, 1.8)
  const bubbles: ReturnType<typeof s.ball>[] = []
  for (const [x, z, w] of [[-3.4, -2.2, 1.3], [3.3, -1.9, 1.5], [0.4, -4, 2]]) {
    s.tube('#403220', [x, 0.005, z], [w * 1.08, 0.005, w * 0.42], { surf: 'ground' })
    s.tube('#5e4a2b', [x, 0.012, z], [w, 0.005, w * 0.36], { surf: 'scales' })
    bubbles.push(s.ball('#786238', [x + 0.15, 0.03, z], [0.09, 0.06, 0.09], { surf: 'gloss' }))
  }
  s.tick((now) => bubbles.forEach((b, i) => {
    const u = (now * 0.55 + i * 0.37) % 1
    b.scale.setScalar(u < 0.8 ? 0.5 + u * 1.1 : 0.01)
    b.position.y = 0.02 + Math.sin(u * Math.PI) * 0.05
  }))
  // A crooked stump cottage somebody calls home
  s.tube('#6b4a2e', [-2.2, 0.78, -4.4], [0.88, 0.78, 0.82], { surf: 'wood' })
  s.cone('#527a34', [-2.2, 1.98, -4.4], [1.26, 0.54, 1.14], { surf: 'felt' })
  s.box('#432818', [-2.2, 0.5, -3.56], [0.26, 0.46, 0.05], { surf: 'wood' })
  s.ball('#f4c442', [-2.02, 0.48, -3.5], [0.04, 0.04, 0.04], { surf: 'metal' })
  s.ball('#ffe58a', [-1.72, 0.98, -3.66], [0.14, 0.14, 0.04], { glow: true })
  const moss: ReturnType<typeof s.at>[] = []
  for (const [x, z, h] of [[-5, -4.6, 1.7], [2.6, -5, 1.9], [4.9, -4, 1.6]]) {
    s.tube('#544234', [x, h * 0.6, z], [0.21, h * 0.62, 0.21], { rot: [0, 0, x * 0.02], surf: 'wood' })
    for (const d of [-1, 1]) {
      s.ball('#5f7a38', [x + d * 0.5, h * 1.25, z], [0.72, 0.38, 0.52], { surf: 'felt' })
      const m = s.at(x + d * 0.75, h * 1.18, z + 0.2)
      s.tube('#7d9946', [0, -0.35, 0], [0.055, 0.38, 0.045], { in: m, surf: 'wool' })
      moss.push(m)
    }
  }
  s.tick((now) => moss.forEach((m, i) => (m.rotation.z = Math.sin(now * 1.2 + i * 1.3) * 0.09)))
  s.sign('GO AWAY', 2.3, 0.82, -2.9, 1.1, '#fff0d0', '#5a3a26', '#3a2418')
  s.tube('#5a3a26', [2.3, 0.35, -2.95], [0.05, 0.4, 0.05], { surf: 'wood' })
  s.mushroom(-3.6, -1.5, 0.34, '#c7743a')
  s.mushroom(-3.15, -1.7, 0.22, '#d89242')
  s.motes('#f4ff9a', 12, 0.036, 0.12, 2.7)
  return s.finish({ ambient: '#c8d6a8', sun: '#ffeec0', fx: s.burst(['#6f5634', '#4a3a26', '#8a6c40'], 3.1, 0, -1.7, 1.6, 4, 0.1) })
}

export function forest() {
  const s = scene('#8fd0a0')
  s.sky(['#5aa88a', '#74bd92', '#8fd0a0', '#b5e3b0'])
  s.floor('#5f9f4c')
  for (const [x, z, r] of [[-4.2, -3.4, 0.42], [-2, -5, 0.5], [0.8, -5.8, 0.45], [2.9, -4.4, 0.5], [5, -3.6, 0.4]]) {
    s.tube('#8a5a3a', [x, 3, z], [r, 3, r], { line: 0.03 })
    s.ball('#8a5a3a', [x + r, 0.08, z + 0.2], [r * 0.8, 0.2, 0.3])
  }
  for (const [x, y, z] of [[-4, 4.9, -3.2], [-1, 5.4, -4.6], [2.4, 5.1, -4], [5, 4.8, -3.4]]) s.ball('#3f9a56', [x, y, z], [1.9, 0.9, 1], { line: 0.03 })
  s.mushroom(-3, -1.9, 0.7)
  s.mushroom(-2.5, -1.6, 0.36, '#ffb03a')
  s.mushroom(3.4, -2, 0.5, '#8577ee')
  s.bush(1.5, -3, 0.6)
  s.bush(-1.1, -3.2, 0.5, '#3f9a56')
  s.motes('#fffbd0', 12, 0.03, 0.14, 3)
  return s.finish({ sun: '#f4ffc8', fx: s.burst(['#7cc957', '#3f9a56', '#e8a23a', '#c8642c', '#fffbd0'], 0, 3.4, -3.2, 4.2, 1.6, 0.09) })
}

export function trail() {
  const s = scene('#a8dcf0')
  s.sky(['#6db4e8', '#8ac8ee', '#a8dcf0', '#cfeef4'])
  s.floor('#6ab352')
  s.plane(1, 1, s.kit.toon('#d9b27c'), 0, 0.006, -3).scale.set(4.4, 30, 1)
  s.group.children.at(-1)!.rotation.x = -Math.PI / 2
  s.treadmill(5, (b) => {
    s.pine(-3.4, 0, 1.35, undefined, undefined, b)
    s.pine(3.7, -1.9, 1.6, undefined, undefined, b)
    s.pine(-4.8, -2.5, 1.7, undefined, undefined, b)
    s.ball('#8d8fa3', [2.7, 0.14, 0.6], [0.36, 0.26, 0.3], { in: b })
    s.ball('#4aa35a', [-2.6, 0.2, -1.8], [0.45, 0.35, 0.35], { in: b })
    s.ball('#c99f68', [0.7, 0.01, -1], [0.16, 0.03, 0.12], { in: b, line: 0 })
  })
  s.puff(-4, 5, -11, 1, '#ffffff', 0.15)
  return s.finish(walkers)
}

export function meadow() {
  const s = scene('#bfe8ff')
  s.sky(['#5fa8ee', '#82c0f4', '#a6d6fa', '#cdeeff'])
  s.floor('#7cc957')
  s.hills('#62b04c', -9.5, 1.7)
  s.ball('#fff2a0', [3.2, 4.2, -11.5], [0.8, 0.8, 0.5], { glow: true })
  const colors = ['#ff6f91', '#ffffff', '#ffb03a', '#b08cff']
  for (let i = 0; i < 22; i++) s.flower(((i * 2.37) % 9) - 4.5, -1.5 - ((i * 1.13) % 3.4), colors[i % 4], 0.16 + (i % 3) * 0.06)
  // Windmill
  s.cone('#fff4e0', [-3.1, 1.5, -7], [0.8, 1.7, 0.8], { line: 0.03 })
  const fan = s.at(-3.1, 2.4, -6.35)
  for (let i = 0; i < 4; i++) s.box('#e2483f', [Math.cos(i * 1.571) * 0.65, Math.sin(i * 1.571) * 0.65, 0], [0.55, 0.12, 0.02], { in: fan, rot: [0, 0, i * 1.571] })
  s.tick((now) => (fan.rotation.z = now * 0.5))
  s.tree(3.6, -5.2, 1.5)
  s.puff(-1, 4.6, -11, 1, '#ffffff', 0.2)
  s.puff(5, 5.4, -11.2, 0.8, '#ffffff', 0.13)
  return s.finish()
}

export function farm() {
  const s = scene('#ffe2b0')
  s.sky(['#7db8e8', '#a5cdea', '#d4dcd0', '#ffe2b0'])
  s.floor('#8fbf52')
  s.hills('#a8c95a', -10, 1.2)
  const barn = s.at(-2.5, 0, -5)
  s.box('#c8403a', [0, 1.1, 0], [1.5, 1.1, 1], { in: barn, line: 0.03 })
  for (const x of [-1, 1]) s.box('#7c3230', [x * 0.82, 2.6, 0], [1.02, 0.08, 1.12], { in: barn, rot: [0, 0, x * -0.62] })
  s.cone('#c8403a', [0, 2.55, 0], [1.4, 0.5, 0.9], { in: barn, line: 0 })
  s.box('#fff0dc', [0, 0.72, 1], [0.62, 0.72, 0.04], { in: barn })
  for (const r of [0.86, -0.86]) s.box('#c8403a', [0, 0.72, 1.05], [0.9, 0.05, 0.02], { in: barn, rot: [0, 0, r], line: 0 })
  s.tube('#d3dae4', [-0.2, 1.7, -6], [0.5, 1.7, 0.5], { line: 0.03 })
  s.ball('#c8403a', [-0.2, 3.4, -6], [0.52, 0.45, 0.52], { line: 0.03 })
  for (const [x, y, z] of [[2.9, 0.34, -2.8], [3.7, 0.34, -2.9], [3.3, 0.98, -2.9]]) {
    s.tube('#f0c24e', [x, y, z], [0.34, 0.4, 0.34], { rot: [Math.PI / 2, 0, 0.1] })
    s.tube('#d9a236', [x, y, z + 0.41], [0.2, 0.01, 0.2], { rot: [Math.PI / 2, 0, 0], line: 0 })
  }
  s.fence(1, 5.2, -4.2, '#a8703f')
  for (const [x, r] of [[-3.7, 0.28], [-3.2, 0.2]]) s.ball('#f28a2e', [x, r * 0.8, -1.9], [r, r * 0.8, r])
  return s.finish({ sun: '#fff0c4' })
}

export function beach() {
  const s = scene('#c8f0ff')
  s.sky(['#4fa4ee', '#78bff4', '#a2d8fa', '#c8f0ff', '#e8fbff'])
  s.floor('#f5dca0')
  s.box('#2f9fd0', [0, 0.01, -9.4], [20, 0.02, 5], { line: 0 })
  const foam = [0, 1].map((i) => s.box(i ? '#ffffff' : '#7fd8ea', [0, 0.03 + i * 0.004, -4.3], [20, 0.004, 0.22 - i * 0.12], { glow: true }))
  s.tick((now) => foam.forEach((f) => (f.position.z = -4.3 + Math.sin(now * 0.8) * 0.3)))
  s.ball('#fff2a0', [2.6, 4, -12], [0.9, 0.9, 0.4], { glow: true })
  s.palm(-3.7, -3, 2.5, 0.3)
  s.palm(4.6, -3.8, 2.8, -0.25)
  s.tube('#fff4e0', [2.7, 0.9, -2.4], [0.035, 0.95, 0.035], { rot: [0, 0, 0.12] })
  for (let i = 0; i < 3; i++) s.cone(i % 2 ? '#ffffff' : '#ff6f61', [2.58, 1.92 + i * 0.07, -2.4], [1 - i * 0.3, 0.2, 0.9 - i * 0.28], { rot: [0, 0, 0.12] })
  // Sandcastle, with planning permission pending
  for (const [x, h] of [[-2.5, 0.22], [-2.15, 0.34], [-1.8, 0.22]]) {
    s.tube('#e6c07a', [x, h, -2.1], [0.16, h, 0.16])
    s.cone('#e6c07a', [x, h * 2 + 0.1, -2.1], [0.17, 0.12, 0.17])
  }
  s.ball('#ff6f91', [1.5, 0.2, -2.1], [0.2, 0.2, 0.2])
  s.puff(-2, 4.8, -12, 0.8, '#ffffff', 0.18)
  return s.finish()
}

export function jungle() {
  const s = scene('#5fae7a')
  s.sky(['#2f7a5a', '#3f9468', '#5fae7a', '#8fcc8a'])
  s.floor('#4a8a3f')
  // Temple in the distance
  for (const i of [0, 1, 2, 3]) s.box(i % 2 ? '#b5aa86' : '#a39874', [1.7, 0.4 + i * 0.75, -7], [2 - i * 0.42, 0.38, 1.1 - i * 0.2], { line: 0.025 })
  s.box('#3a3328', [1.7, 0.42, -5.86], [0.34, 0.42, 0.04])
  // Waterfall
  s.box('#7a8a78', [-3.2, 2.4, -6.4], [1.3, 2.4, 0.6], { line: 0.03 })
  const falls = Array.from({ length: 7 }, (_, i) => s.box(i % 2 ? '#bff0ff' : '#7fd0ea', [-3.5 + i * 0.1, 2.4, -5.76], [0.06, 2.4, 0.03], { glow: true }))
  s.tick((now) => falls.forEach((f, i) => (f.position.z = -5.76 + Math.sin(now * 9 + i * 2) * 0.04)))
  s.tube('#5fc0dc', [-3.2, 0.01, -5], [1.5, 0.01, 0.8], { line: 0 })
  for (const [x, z, h] of [[-5, -3.6, 2.6], [4.6, -3.4, 2.8]]) s.palm(x, z, h, x < 0 ? 0.18 : -0.18)
  for (const x of [-4.2, -2.2, -0.4, 1.9, 3.6]) s.tube('#2f7a3f', [x, 4.2 - Math.abs(x) * 0.1, -2.6], [0.035, 1.2 + (Math.abs(x * 7) % 3) * 0.2, 0.035], { line: 0.01 })
  for (const [x, z] of [[-3.2, -2], [3.2, -2.2], [0.3, -3.4]]) for (let i = 0; i < 5; i++) s.ball(i % 2 ? '#3fa05a' : '#62c070', [x + (i - 2) * 0.2, 0.36 - Math.abs(i - 2) * 0.06, z], [0.1, 0.42, 0.05], { rot: [0, 0, (2 - i) * 0.4] })
  s.flower(-2.4, -1.8, '#ff5fa2', 0.4)
  s.flower(2.5, -1.9, '#ffb03a', 0.36)
  return s.finish({ ambient: '#c8ffd8', sun: '#fff6c0' })
}

export function desert() {
  const s = scene('#ffd9a0')
  s.sky(['#f08a5a', '#f7a568', '#ffc07e', '#ffd9a0', '#ffe9c0'])
  s.floor('#eebd72')
  for (const [x, z, w, h] of [[-5, -9.5, 1.8, 2.2], [1.2, -11, 1.3, 2.8], [5.6, -9, 2.2, 1.7]]) {
    s.box('#c8643c', [x, h / 2, z], [w, h / 2 + 0.2, 0.9], { line: 0.03 })
    s.box('#e08a52', [x, h * 0.72, z + 0.03], [w * 1.02, 0.14, 0.9], { line: 0 })
  }
  s.ball('#fff2c0', [-1.4, 3.6, -12], [0.9, 0.9, 0.4], { glow: true })
  for (const [x, z, h] of [[-3, -2.6, 0.95], [3.6, -3.4, 1.2], [1.6, -5.4, 0.8]]) {
    s.tube('#4f9a58', [x, h * 0.8, z], [0.19, h * 0.8, 0.19])
    s.ball('#4f9a58', [x, h * 1.6, z], [0.19, 0.2, 0.19])
    for (const d of [-1, 1]) {
      s.tube('#4f9a58', [x + d * 0.3, h * (0.8 + d * 0.12), z], [0.1, 0.16, 0.1], { rot: [0, 0, Math.PI / 2] })
      s.ball('#4f9a58', [x + d * 0.46, h * (1.02 + d * 0.12), z], [0.11, 0.3, 0.11])
    }
    s.ball('#ff6f91', [x, h * 1.6 + 0.2, z], [0.08, 0.06, 0.08])
  }
  s.rock(-1.4, -3.4, 0.35, '#d08a5a')
  const weed = s.at(0, 0.28, -2.4)
  for (let i = 0; i < 4; i++) s.box('#a8743f', [0, 0, 0], [0.27, 0.018, 0.018], { in: weed, rot: [i * 0.5, i * 0.8, i * 0.8], line: 0.01 })
  s.tick((now) => {
    const u = (now * 0.12) % 1
    weed.position.set(-7 + u * 14, 0.28 + Math.abs(Math.sin(now * 3)) * 0.2, -2.4)
    weed.rotation.z = -now * 4
  })
  return s.finish({ sun: '#ffe9b8' })
}

export function cave() {
  const s = scene('#2a2048')
  s.plane(26, 12, s.kit.toon('#4a3a6e'), 0, 4, -6.5)
  s.floor('#5a4a78')
  for (const [x, h, z] of [[-4.6, 1.6, -4], [-2.8, 1, -5], [-0.6, 0.7, -5.4], [1.9, 1.2, -5], [4.3, 1.8, -4]]) {
    s.cone('#6a5890', [x, h, z], [0.6, h, 0.5], { line: 0.03 })
    s.cone('#5a4a80', [x + 0.5, 5 - h * 0.4, z + 0.4], [0.5, h * 0.9, 0.45], { rot: [Math.PI, 0, 0], line: 0.03 })
  }
  for (const [x, z, c] of [[-3.3, -2.4, '#7ef9e0'], [3.2, -2.4, '#ff8fe0'], [0.5, -4.2, '#9ab0ff']] as const) for (let i = 0; i < 3; i++) {
    s.cone(c, [x + (i - 1) * 0.24, 0.32 + (i === 1 ? 0.16 : 0), z], [0.13, 0.36 + (i === 1 ? 0.18 : 0), 0.13], { glow: true, rot: [0, 0, (1 - i) * 0.3], line: 0.02 })
  }
  // Two somebodies, watching
  const eyes = [[-1.7, 2], [-1.45, 2]].map(([x, y]) => s.ball('#ffe14d', [x, y, -6.3], [0.07, 0.1, 0.03], { glow: true }))
  s.tick((now) => eyes.forEach((e) => (e.scale.y = now % 5 < 0.2 ? 0.01 : 0.1)))
  s.crate(1.9, -3.2, 0.26)
  return s.finish({ ambient: '#b8a8ff', sun: '#d8f4ff' })
}

export function volcano() {
  const s = scene('#7a3040')
  s.sky(['#3a1830', '#5a2238', '#8a3440', '#c8503c', '#f08a44'])
  s.floor('#5a4450')
  s.cone('#6a4650', [0, 1.9, -9], [4.2, 2.2, 2.4], { line: 0.03 })
  s.ball('#ff9a2e', [0, 3.7, -8.6], [0.75, 0.3, 0.5], { glow: true })
  for (const [x, w] of [[-0.35, 0.16], [0.3, 0.12]]) s.box('#ff7a2a', [x * 2.4, 2.4, -7.75], [w, 1.2, 0.04], { glow: true, rot: [-0.45, 0, x * -1] })
  const lava = [[-3.5, -2.6, 1.3], [3.6, -2.8, 1.4], [0.2, -5, 2]].map(([x, z, w]) => {
    s.tube('#3a2630', [x, 0.01, z], [w * 1.1, 0.01, w * 0.5], { line: 0 })
    return s.tube('#ff7a2a', [x, 0.025, z], [w, 0.01, w * 0.42], { glow: true })
  })
  s.tick((now) => lava.forEach((l, i) => l.scale.set(l.scale.x, 0.01 + Math.sin(now * 2 + i) * 0.004, l.scale.z)))
  s.rock(-2.2, -3.6, 0.5, '#4a3642')
  s.rock(2.3, -3.8, 0.45, '#4a3642')
  for (const [x, y, r] of [[-0.6, 4.8, 0.8], [0.8, 5.4, 1]]) s.puff(x, y, -9.5, r, '#6a4656', 0)
  s.motes('#ffb52e', 14, 0.035, 0.5, 4)
  return s.finish({ ambient: '#ffb8b0', sun: '#ffd09a', fx: s.burst(['#ff6a2b', '#ffb52e', '#fff2a0'], 0, 3.6, -7.6, 3.4, 4.6, 0.16) })
}

export function seabed() {
  const s = scene('#2a8fc0')
  s.sky(['#7fe0f0', '#58c4e4', '#3aa8d4', '#2a8fc0', '#2478a8'])
  s.floor('#e0cf9a')
  s.hills('#2f86a8', -9.5, 1.8)
  for (const [x, z, c] of [[-3.4, -2.4, '#ff7f6a'], [3.3, -2.8, '#ff8fd0'], [1, -4.6, '#ffb03a']] as const) for (let i = 0; i < 5; i++) {
    const a = (i - 2) * 0.42
    s.ball(c, [x + Math.sin(a) * 0.5, 0.3 + Math.cos(a) * 0.3, z], [0.09, 0.42, 0.09], { rot: [0, 0, -a] })
    s.ball(c, [x + Math.sin(a) * 0.85, 0.35 + Math.cos(a) * 0.65, z], [0.13, 0.13, 0.13])
  }
  const kelp = [-4.7, -2, 2.2, 4.8].map((x, n) => {
    const g = s.at(x, 0, -3.8 - (n % 2))
    for (let i = 0; i < 6; i++) s.ball(i % 2 ? '#3f9a56' : '#54b868', [Math.sin(i) * 0.1, 0.25 + i * 0.42, 0], [0.12, 0.28, 0.05], { in: g })
    return g
  })
  s.tick((now) => kelp.forEach((k, i) => (k.rotation.z = Math.sin(now * 0.9 + i) * 0.1)))
  const fish = [['#ffb03a', 2.4, -5, 0.35], ['#ff6f91', 3.2, -6, -0.28], ['#ffe14d', 1.7, -4.6, 0.22]].map(([c, y, z, v]) => {
    const g = s.at(0, y as number, z as number)
    const d = Math.sign(v as number)
    s.ball(c as string, [0, 0, 0], [0.26, 0.17, 0.08], { in: g })
    s.cone(c as string, [-0.32 * d, 0, 0], [0.14, 0.11, 0.05], { in: g, rot: [0, 0, d * -Math.PI / 2] })
    s.ball('#17121f', [0.13 * d, 0.04, 0.08], [0.03, 0.04, 0.02], { in: g, line: 0 })
    return { g, v: v as number }
  })
  s.tick((now) => fish.forEach(({ g, v }, i) => (g.position.x = ((((now * v * 2 + i * 4 + 6) % 12) + 12) % 12) - 6)))
  s.motes('#d8fbff', 16, 0.06, 0.6, 4.5, 0.012)
  s.ball('#f2e0c0', [-1.6, 0.1, -2.2], [0.2, 0.12, 0.16])
  return s.finish({ ambient: '#a8e4ff', sun: '#e8ffff', fx: s.burst(['#d8fbff', '#ffffff'], 0, 0.2, -1.4, 2, 5, 0.1) })
}

export function ice() {
  const s = scene('#cde6f6')
  s.sky(['#7aa4d4', '#9bc0e2', '#bcd6ee', '#d6ecf8', '#eef8fc'])
  s.floor('#e6f4fc')
  s.box('#448ab6', [0, 0.008, -8], [20, 0.01, 2.4], { surf: 'gloss' })
  for (const [x, z, w, h] of [[-4.6, -8, 1.5, 1.35], [0.8, -9, 1.95, 1.75], [5, -7.6, 1.35, 1.05]]) {
    s.rock(x, z, w * 0.82, '#edf7fc', h / (w * 0.72))
    s.rock(x + w * 0.55, z + 0.35, w * 0.46, '#a4d4ec', (h * 0.65) / (w * 0.46))
  }
  for (const [x, z, r] of [[-3.5, -2.8, 0.45], [3.6, -3, 0.55], [-1.6, -4.4, 0.4]]) {
    s.box('#b4dff2', [x, r * 0.6, z], [r, r * 0.6, r * 0.7], { rot: [0, x, 0.06], surf: 'gloss' })
    s.box('#ffffff', [x, r * 1.22, z], [r * 0.94, 0.055, r * 0.66], { rot: [0, x, 0.06], surf: 'ground' })
  }
  s.motes('#ffffff', 28, 0.036, -0.5, 4.5)
  return s.finish({ ambient: '#c8defc', sun: '#ffffff' })
}

export function rookery() {
  const s = scene('#f4d8d8')
  s.sky(['#9aa8d8', '#b8b8de', '#d8c4de', '#f4d8d8', '#ffe8d8'])
  s.floor('#dfe9f2')
  s.peak(-4.4, -9, 3, 1.7, '#b4c4da', '#ffffff')
  s.peak(3.4, -10, 4, 2.2, '#a4b6d0', '#ffffff')
  // Pebble nests. The egg is not for discussion.
  for (const [x, z, egg] of [[-3.1, -2.2, 1], [3.1, -2.4, 1], [0.2, -3.4, 0], [-1.7, -4.4, 1], [2, -4.8, 0]]) {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2
      s.ball(i % 2 ? '#8d93a8' : '#a9aec0', [x + Math.cos(a) * 0.36, 0.07, z + Math.sin(a) * 0.26], [0.12, 0.09, 0.1], { line: 0.014 })
    }
    if (egg) s.ball('#fffaf0', [x, 0.2, z], [0.15, 0.2, 0.15])
  }
  // Distant residents
  for (const [x, z] of [[-3.8, -6], [-3.2, -6.4], [1, -6.6], [4.2, -6], [4.8, -6.3]]) {
    s.ball('#2f4270', [x, 0.34, z], [0.2, 0.34, 0.18], { line: 0.018 })
    s.ball('#fbfbff', [x, 0.28, z + 0.07], [0.14, 0.25, 0.14], { line: 0 })
  }
  s.motes('#ffffff', 14, 0.03, -0.3, 4.5)
  return s.finish({ sun: '#ffeede' })
}

export function ridge() {
  const s = scene('#cfe0f2')
  s.sky(['#6a8cc4', '#8ca8d4', '#aec6e4', '#cfe0f2'])
  s.floor('#f2f8fd')
  s.peak(-5, -11, 4, 2.6, '#7d92b8', '#ffffff')
  s.peak(0.6, -12, 4.6, 3.2, '#6d84ae', '#ffffff')
  s.peak(5.6, -11, 3.6, 2.3, '#7d92b8', '#ffffff')
  s.treadmill(6, (b) => {
    s.ball('#ffffff', [-3.6, 0, 0], [1.1, 0.55, 1.3], { in: b, line: 0.025 })
    s.ball('#e2eef8', [3.8, 0, -2.4], [1.3, 0.65, 1.2], { in: b, line: 0.025 })
    s.ball('#8d9ab4', [2.7, 0.12, 0.8], [0.35, 0.28, 0.3], { in: b })
    s.tube('#c8643c', [-2.4, 0.55, -2], [0.035, 0.55, 0.035], { in: b })
    s.box('#e2483f', [-2.2, 0.98, -2], [0.2, 0.12, 0.015], { in: b })
  }, 0.8)
  s.motes('#ffffff', 30, 0.04, -0.9, 4.5)
  return s.finish({ ...walkers, sun: '#ffffff' })
}

export function hotspring() {
  const s = scene('#d8d4e8')
  s.sky(['#3c4e8a', '#6e76b0', '#b89ec4', '#f0b8c8', '#ffe0cc'])
  s.floor('#8f94a8')
  s.hills('#62708a', -10.5, 1.8)
  // Glowing turquoise pool + rim stones
  s.tube('#64c8d8', [0, 0.012, -2.9], [3.1, 0.012, 1.45], { line: 0 })
  s.tube('#8fe6f0', [0, 0.024, -2.9], [2.4, 0.008, 1.1], { glow: true, line: 0 })
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    s.ball(i % 2 ? '#8a8d9e' : '#707486', [Math.cos(a) * 3.15, 0.18, -2.9 + Math.sin(a) * 1.45], [0.46, 0.24, 0.38], { line: 0.02 })
  }
  // Bamboo privacy screen & pouring spout
  for (let x = -4.6; x <= 4.6; x += 0.38) s.tube(x % 0.76 === 0 ? '#b89e5a' : '#a88c4a', [x, 1, -5.2], [0.16, 1, 0.08], { line: 0.012 })
  s.tube('#5f8a4a', [2.1, 0.75, -3.5], [0.11, 0.7, 0.11], { rot: [0, 0, Math.PI / 2 - 0.18] })
  s.tube('#a8e8f4', [1.42, 0.38, -3.5], [0.06, 0.38, 0.06], { glow: true, line: 0 })
  // Red autumn tree & wooden tub
  s.tree(-4.2, -3.6, 1.65, '#e25740', '#5a3a2a')
  s.tube('#c8945a', [-2.2, 0.16, -2], [0.24, 0.16, 0.24])
  // Rising steam puffs
  const steam = Array.from({ length: 8 }, (_, i) => s.ball('#ffffff', [-2.2 + i * 0.62, 0.5, -2.8 - (i % 2) * 0.4], [0.34, 0.24, 0.24], { glow: true, line: 0 }))
  s.tick((now) => steam.forEach((p, i) => {
    const u = (now * 0.32 + i * 0.21) % 1
    p.position.y = 0.25 + u * 2.2
    p.scale.setScalar(0.28 + u * 0.42)
    p.visible = u < 0.88
  }))
  return s.finish({ ambient: '#d8d0f0', sun: '#ffe6d8', fx: s.burst(['#d8fbff', '#ffffff', '#8fe6f0'], 0, 0.2, -2.8, 3.2, 4.8, 0.12) })
}

export function ruins() {
  const s = scene('#d8e6c8')
  s.sky(['#5aa4dc', '#82c0ea', '#b8dcf0', '#e6f0d8'])
  s.floor('#78ab5a')
  s.hills('#62965a', -10.5, 1.6)
  // Mossy stone arch & broken columns
  const stone = s.blocks('#cfc8b4', '#aba492', 4, 4)
  for (const x of [-2.4, 2.4]) s.box('#cfc8b4', [x, 1.5, -4.4], [0.45, 1.5, 0.45], { map: stone, line: 0.025 })
  s.box('#cfc8b4', [0, 3.15, -4.4], [3.1, 0.36, 0.5], { map: stone, line: 0.025 })
  s.ball('#58a84e', [-2.1, 2.9, -3.95], [0.65, 0.22, 0.22], { line: 0.016 })
  s.ball('#58a84e', [1.8, 3.45, -4.1], [0.8, 0.2, 0.22], { line: 0.016 })
  for (const [x, h] of [[-4.1, 1.2], [4.1, 1.5], [-3.6, 0.65]]) s.tube('#c4bca8', [x, h, -3.1], [0.34, h, 0.34], { line: 0.022 })
  // Floating glowing rune crystal
  const gem = s.at(0, 1.9, -4.2)
  s.cone('#7ef9e0', [0, 0.34, 0], [0.32, 0.42, 0.32], { in: gem, glow: true, line: 0.02 })
  s.cone('#58c8e0', [0, -0.34, 0], [0.32, 0.42, 0.32], { in: gem, glow: true, rot: [Math.PI, 0, 0], line: 0.02 })
  s.tick((now) => {
    gem.position.y = 1.9 + Math.sin(now * 1.6) * 0.22
    gem.rotation.y = now * 0.9
  })
  s.torch(-2.4, 1.15, -3.75)
  s.torch(2.4, 1.15, -3.75)
  s.motes('#a8fff0', 10, 0.035, 0.22, 3.4)
  return s.finish({ sun: '#fff6d8', fx: s.burst(['#7ef9e0', '#ffe14d', '#ffffff', '#b08cff'], 0, 1.9, -3.8, 3.6, 4.4, 0.1) })
}

export function canyon() {
  const s = scene('#f4b488')
  s.sky(['#d86a4c', '#e88858', '#f4aa6e', '#ffd098', '#ffe8be'])
  s.floor('#d47a4c')
  // Stepped sandstone canyon walls
  for (const [x, z, w, h, c] of [
    [-6.2, -7.8, 2.8, 2.6, '#b85034'], [-3.8, -9.2, 2.2, 3.4, '#c8603c'],
    [3.8, -9, 2.4, 3.2, '#c8603c'], [6.4, -7.4, 2.6, 2.5, '#b85034'],
  ] as const) {
    s.box(c, [x, h * 0.5, z], [w, h * 0.5 + 0.4, 1.2], { line: 0.03 })
    s.box('#e28a54', [x, h * 0.68, z + 0.05], [w * 1.02, 0.18, 1.2], { line: 0 })
  }
  // Natural rock arch spanning the horizon
  s.box('#c8603c', [-1.8, 1.4, -8.8], [0.55, 1.4, 0.8], { line: 0.025 })
  s.box('#c8603c', [1.8, 1.4, -8.8], [0.55, 1.4, 0.8], { line: 0.025 })
  s.box('#d87248', [0, 2.95, -8.8], [2.4, 0.42, 0.85], { line: 0.025 })
  // Winding river ribbon in back
  s.box('#4fa4d4', [0, 0.01, -5.2], [18, 0.01, 0.9], { line: 0 })
  // Soaring bird silhouette
  const bird = s.at(0, 3.9, -7.2)
  for (const d of [-1, 1]) s.box('#3a2028', [d * 0.24, 0, 0], [0.26, 0.04, 0.04], { in: bird, rot: [0, 0, d * 0.22], line: 0 })
  s.tick((now) => {
    const u = (now * 0.14) % 1
    bird.position.set(-6.5 + u * 13, 3.8 + Math.sin(now * 2.2) * 0.2, -7.2)
  })
  s.rock(-3.2, -2.5, 0.44, '#b85034')
  s.rock(3.3, -2.4, 0.38, '#c8603c')
  s.motes('#ffe0b0', 10, 0.035, 0.08, 2.8)
  return s.finish({ sun: '#ffe6b0', fx: s.burst(['#e28a54', '#c8603c', '#ffe14d'], 0, 2.4, -4.6, 3.8, 4, 0.12) })
}

export function aurora() {
  const s = scene('#1c2a54')
  s.sky(['#0a102a', '#121c44', '#1a2c5a', '#243a68'], s.stars('#e8f8ff', 60))
  s.floor('#e6f4fc')
  s.hills('#a8cce4', -10.5, 1.6)
  // Waving glowing aurora ribbons across the night sky
  const bands = [
    ['#4ff9b8', 4.6, -10.8], ['#7ef9e0', 3.9, -10.2], ['#b87ef9', 5.2, -11.2],
  ].map(([c, y, z], bi) =>
    Array.from({ length: 10 }, (_, i) =>
      s.box(c as string, [-6.3 + i * 1.4, y as number, z as number], [0.85, 0.42, 0.03], { glow: true, line: 0 })))
  s.tick((now) => bands.forEach((row, bi) => row.forEach((b, i) => {
    b.position.y = [4.6, 3.9, 5.2][bi] + Math.sin(now * 0.9 + i * 0.65 + bi * 1.6) * 0.36
    b.rotation.z = Math.cos(now * 0.9 + i * 0.65 + bi) * 0.14
  })))
  // Cozy igloo with warm lit doorway
  s.ball('#f0faff', [-2.9, 0.05, -3.9], [1.4, 1.15, 1.2], { line: 0.025 })
  s.box('#ffe18a', [-2.9, 0.38, -2.72], [0.36, 0.38, 0.16], { glow: true, line: 0.02 })
  // Snowy pines
  s.pine(3.4, -3.6, 1.5, '#2b6a64', '#225652')
  s.pine(4.8, -4.4, 1.8, '#387e78', '#2b6a64')
  s.motes('#e8fbff', 22, 0.035, -0.45, 4.5)
  return s.finish({ ambient: '#a8d4f8', sun: '#d8f8ff', fx: s.burst(['#4ff9b8', '#7ef9e0', '#b87ef9', '#ffffff'], 0, 2.8, -4.4, 4.2, 3.2, 0.11) })
}

export function treehouse() {
  const s = scene('#b8e6ff')
  s.sky(['#4fa4ee', '#78c4f4', '#a8dcf8', '#cceeff'])
  // Distant canopy tops far below
  for (const [x, z, r] of [[-4.8, -5.6, 2.4], [0, -6.8, 2.8], [5.1, -5.4, 2.5]]) s.ball('#4ca852', [x, -1.6, z], [r, 1.1, r * 0.7], { line: 0.025 })
  // Wooden platform floor
  s.ground(s.kit.toon('#ffffff', s.planks('#b8824e', '#946638', 6, 6)))
  // Thick trunk & cabin wall at back
  s.tube('#7a4b2c', [0, 2.8, -4.3], [1.15, 2.8, 1.05], { line: 0.03 })
  s.box('#c8925a', [2.6, 1.5, -3.6], [1.7, 1.5, 0.7], { line: 0.028 })
  s.cone('#58a84e', [2.6, 3.55, -3.6], [2.4, 0.75, 1.2], { line: 0.028 })
  s.ball('#ffe58a', [2.6, 1.65, -2.86], [0.42, 0.42, 0.06], { glow: true, line: 0.025 })
  // Rope railing
  for (let x = -4.5; x <= 4.5; x += 1.5) s.tube('#8a5a32', [x, 0.44, -2.8], [0.06, 0.44, 0.06], { line: 0.015 })
  s.box('#e2c896', [0, 0.74, -2.8], [4.6, 0.04, 0.04], { line: 0.012 })
  // Swaying hanging lantern
  const lantern = s.at(-2.5, 2.4, -2.6)
  s.tube('#5a4430', [0, -0.35, 0], [0.02, 0.35, 0.02], { in: lantern, line: 0 })
  s.box('#ffe58a', [0, -0.82, 0], [0.18, 0.22, 0.18], { in: lantern, glow: true, line: 0.02 })
  s.tick((now) => (lantern.rotation.z = Math.sin(now * 1.4) * 0.18))
  // Lookout telescope on tripod
  s.tube('#7a4b2c', [-3.4, 0.45, -2.3], [0.04, 0.45, 0.04])
  s.tube('#d9a441', [-3.3, 0.96, -2.3], [0.09, 0.34, 0.09], { rot: [0.2, 0, Math.PI / 2 - 0.25] })
  s.motes('#a8e678', 10, 0.045, -0.35, 4)
  s.puff(-3.2, 4.9, -11.5, 1, '#ffffff', 0.18)
  return s.finish({ sun: '#fff4d8', fx: s.burst(['#7cc957', '#ffe14d', '#d9a441', '#ffffff'], -1.2, 2.6, -2.8, 3.6, 3.8, 0.1) })
}

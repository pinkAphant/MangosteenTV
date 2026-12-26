import { scene, walkers } from '../../setKit'

type Scene = ReturnType<typeof scene>
const BULBS = ['#ff3a4a', '#ffe14d', '#3ad86a', '#4aa8ff', '#ff8ad8'] as const

function twinkle(s: Scene, bulbs: { visible: boolean }[], rate = 2.4) {
  s.tick((now) => bulbs.forEach((b, i) => (b.visible = (Math.floor(now * rate) + i) % 3 !== 0)))
}

function candyCane(s: Scene, x: number, z: number, h = 0.55) {
  s.tube('#fbf6ee', [x, h, z], [0.05, h, 0.05], { surf: 'gloss' })
  for (let i = 0; i < 3; i++) s.tube('#d42a3c', [x, h * (0.5 + i * 0.5), z], [0.054, 0.035, 0.054], { surf: 'gloss', line: 0 })
  s.tube('#fbf6ee', [x + 0.1, h * 2 + 0.04, z], [0.048, 0.13, 0.048], { rot: [0, 0, -1.2], surf: 'gloss' })
  s.tube('#d42a3c', [x + 0.2, h * 2 - 0.04, z], [0.05, 0.07, 0.05], { surf: 'gloss' })
}

function snowPine(s: Scene, x: number, z: number, h: number) {
  s.pine(x, z, h, '#2a7258', '#215e4a')
  for (const i of [0, 1, 2]) s.cone('#f6faff', [x, h * (0.78 + i * 0.38), z], [h * (0.5 - i * 0.12), h * 0.12, h * (0.5 - i * 0.12)], { surf: 'wool', line: 0 })
}

export function northpole() {
  const s = scene('#2a3a6a')
  s.sky(['#0e1638', '#1c2a5c', '#3a4a84', '#9a86c0'], s.stars('#f4f8ff', 70))
  s.floor('#eef6fc')
  s.hills('#c8dcf0', -10.5, 1.4)
  // The pole: candy stripes and a gold ball
  for (let i = 0; i < 8; i++) s.tube(i % 2 ? '#fbf6ee' : '#d42a3c', [0.3, 0.2 + i * 0.4, -3.4], [0.17, 0.2, 0.17], { surf: 'gloss', line: 0.02 })
  s.ball('#f4c442', [0.3, 3.45, -3.4], [0.3, 0.3, 0.3], { surf: 'metal', line: 0.02 })
  s.ball('#dcebf8', [0.3, 0.05, -3.4], [0.6, 0.16, 0.55], { surf: 'wool' })
  s.tube('#7a4b2c', [-3.3, 0.6, -2.4], [0.04, 0.6, 0.04])
  s.sign('NORTH ENOUGH', -3.3, 1.25, -2.36, 1.5, '#fff4d0', '#a8203a', '#f4c442')
  // Santa's sleigh, loaded
  const sleigh = s.at(3.4, 0, -3.1, -0.35)
  for (const z of [-0.36, 0.36]) {
    s.tube('#f4c442', [0, 0.08, z], [0.035, 1.05, 0.035], { in: sleigh, rot: [0, 0, Math.PI / 2], surf: 'metal' })
    s.ball('#f4c442', [1.05, 0.2, z], [0.1, 0.16, 0.05], { in: sleigh, surf: 'metal' })
  }
  s.box('#c8283a', [0, 0.5, 0], [0.9, 0.34, 0.42], { in: sleigh, surf: 'gloss', line: 0.025 })
  s.ball('#c8283a', [0.85, 0.78, 0], [0.25, 0.42, 0.42], { in: sleigh, surf: 'gloss', line: 0.025 })
  s.box('#f4c442', [0, 0.86, 0], [0.92, 0.04, 0.44], { in: sleigh, surf: 'metal' })
  s.ball('#8a5a36', [-0.25, 1.15, 0], [0.48, 0.42, 0.36], { in: sleigh, surf: 'cloth', line: 0.02 })
  for (const [x, y, c] of [[0.2, 1.05, '#3ab85a'], [-0.6, 1.0, '#4aa8ff'], [-0.1, 1.52, '#ffe14d']] as const) {
    s.box(c, [x, y, 0.15], [0.16, 0.14, 0.16], { in: sleigh, surf: 'cloth' })
    s.box('#fbf6ee', [x, y, 0.15], [0.17, 0.15, 0.035], { in: sleigh, surf: 'cloth', line: 0 })
  }
  snowPine(s, -4.6, -4.2, 1.7)
  snowPine(s, -3.3, -5.4, 1.3)
  snowPine(s, 5.4, -5, 1.9)
  candyCane(s, -3.5, -1.0)
  candyCane(s, 3.1, -0.6, 0.45)
  s.motes('#ffffff', 24, 0.035, -0.45, 4.5)
  return s.finish({ ambient: '#b8c4f0', sun: '#ffe8c8', fx: s.burst(['#ffe14d', '#ffffff', '#d42a3c', '#3ab85a'], 0.3, 3.45, -3.4, 3.6, 3, 0.09) })
}

export function snowtown() {
  const s = scene('#3a3a6a')
  s.sky(['#141a40', '#2a2c60', '#5a4a84', '#d08aa0'], s.stars('#fff4e0', 40))
  s.floor('#eef4fa')
  s.box('#b8c4d4', [0, 0.005, -5], [2.3, 0.005, 14], { line: 0 })
  const bulbs: { visible: boolean }[] = []
  s.treadmill(6, (b) => {
    s.house(-4.4, -0.6, '#f0d8c0', '#f4f8ff', 1.1, Math.PI / 2 - 0.2, b)
    s.house(4.5, -3, '#c8dcf0', '#f4f8ff', 1.1, -Math.PI / 2 + 0.2, b)
    // Lamp post with a wreath
    s.tube('#2a2c40', [2.7, 0.95, 0.6], [0.05, 0.95, 0.05], { in: b, surf: 'metal' })
    s.ball('#fff0b0', [2.7, 2.0, 0.6], [0.15, 0.15, 0.15], { in: b, glow: true })
    s.cone('#2a2c40', [2.7, 2.2, 0.6], [0.2, 0.08, 0.2], { in: b, surf: 'metal' })
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      s.ball('#2a7a48', [2.7 + Math.cos(a) * 0.15, 1.3 + Math.sin(a) * 0.15, 0.67], [0.07, 0.07, 0.05], { in: b, surf: 'felt', line: 0 })
    }
    s.ball('#d42a3c', [2.7, 1.16, 0.72], [0.06, 0.045, 0.04], { in: b, surf: 'cloth' })
    // A neighbor's snowman
    s.ball('#f6faff', [-2.7, 0.28, -2.2], [0.3, 0.28, 0.3], { in: b, surf: 'plaster' })
    s.ball('#f6faff', [-2.7, 0.72, -2.2], [0.2, 0.19, 0.2], { in: b, surf: 'plaster' })
    s.cone('#ff8a24', [-2.7, 0.74, -1.95], [0.035, 0.1, 0.035], { in: b, rot: [Math.PI / 2, 0, 0] })
    // Snowbanks
    s.ball('#ffffff', [-2.6, 0, 1.3], [0.8, 0.3, 0.6], { in: b, surf: 'wool', line: 0 })
    s.ball('#e8f0fa', [3.0, 0, -1.4], [0.7, 0.26, 0.6], { in: b, surf: 'wool', line: 0 })
    // String lights along the left eave
    s.box('#2a2a30', [-3.05, 1.55, -0.1], [0.008, 0.008, 2.4], { in: b, line: 0 })
    for (let i = 0; i < 6; i++) {
      bulbs.push(s.ball(BULBS[i % BULBS.length], [-3.05, 1.52 - (i % 2) * 0.07, -2.4 + i * 0.92], [0.055, 0.075, 0.055], { in: b, glow: true }))
    }
  }, 0.9)
  twinkle(s, bulbs)
  s.motes('#ffffff', 26, 0.035, -0.6, 4.5)
  return s.finish({ ...walkers, ambient: '#b4b8ee', sun: '#ffe0c0' })
}

export function rink() {
  const s = scene('#24305e')
  s.sky(['#0c1232', '#1a2450', '#2c3a6c', '#506094'], s.stars('#eef6ff', 60))
  s.floor('#e8f2fa')
  // The ice, with a couple of skate scratches
  s.tube('#a8d8f0', [0, 0.012, -1.1], [4.3, 0.012, 2.3], { surf: 'gloss', line: 0 })
  for (const [x, z, r] of [[-1.4, -0.6, 0.4], [1.2, -1.8, -0.3], [0.2, 0.4, 0.15]] as const) {
    s.box('#d8f0fc', [x, 0.026, z], [0.7, 0.002, 0.012], { rot: [0, r, 0], line: 0 })
  }
  // Snowbank around the back
  for (let i = 0; i < 7; i++) s.ball(i % 2 ? '#ffffff' : '#eaf2fa', [-4.5 + i * 1.5, 0, -3.5 - (i % 2) * 0.15], [0.85, 0.32, 0.5], { surf: 'wool', line: 0 })
  // Posts and swagged string lights
  const bulbs: { visible: boolean }[] = []
  const posts = [-4.3, -1.45, 1.45, 4.3]
  for (const x of posts) {
    s.tube('#5a3a2a', [x, 1.05, -3.3], [0.05, 1.05, 0.05], { surf: 'wood' })
    s.ball('#f6faff', [x, 2.14, -3.3], [0.08, 0.05, 0.08], { surf: 'wool' })
  }
  for (let p = 0; p < posts.length - 1; p++) {
    for (let i = 1; i < 6; i++) {
      const t = i / 6
      const x = posts[p] + (posts[p + 1] - posts[p]) * t
      bulbs.push(s.ball(BULBS[(i + p) % BULBS.length], [x, 2.02 - Math.sin(t * Math.PI) * 0.38, -3.28], [0.055, 0.075, 0.055], { glow: true }))
    }
  }
  twinkle(s, bulbs)
  // Cocoa stand
  s.box('#8a5a36', [3.5, 0.65, -2.4], [0.75, 0.65, 0.4], { surf: 'wood', line: 0.025 })
  for (let i = 0; i < 5; i++) s.box(i % 2 ? '#fbf6ee' : '#d42a3c', [2.9 + i * 0.3, 1.5, -2.2], [0.15, 0.04, 0.45], { rot: [0.35, 0, 0], surf: 'cloth' })
  for (const x of [3.2, 3.65]) {
    s.tube('#fbf6ee', [x, 1.38, -2.05], [0.07, 0.08, 0.07], { surf: 'gloss' })
    s.ball('#ffffff', [x, 1.5, -2.05], [0.07, 0.04, 0.07], { surf: 'wool' })
  }
  s.sign('COCOA: HOT-ISH', 3.5, 0.75, -1.98, 1.25, '#fff4d0', '#5a2e1e', '#ffe14d')
  // Bench
  s.box('#7a4b2c', [-3.6, 0.42, -2.3], [0.7, 0.05, 0.22], { surf: 'wood' })
  s.box('#7a4b2c', [-3.6, 0.75, -2.5], [0.7, 0.18, 0.04], { surf: 'wood' })
  for (const x of [-4.2, -3.0]) s.box('#3a3550', [x, 0.2, -2.3], [0.04, 0.2, 0.2], { surf: 'metal' })
  snowPine(s, -5.6, -5.2, 1.7)
  snowPine(s, -2.8, -6.4, 1.4)
  snowPine(s, 2.6, -6.2, 1.5)
  snowPine(s, 5.9, -5.4, 1.9)
  s.motes('#ffffff', 18, 0.03, -0.4, 4.5)
  return s.finish({ ambient: '#b0c0f0', sun: '#ffe6cc', fx: s.burst(['#ffffff', '#e8f8ff', '#bfe6ff'], 0, 0.3, -1, 3.2, 3.2, 0.08) })
}

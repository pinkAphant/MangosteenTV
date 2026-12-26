import * as THREE from 'three'
import { CONFETTI, scene } from '../../setKit'

const XMAS_BULBS = ['#ff3a4a', '#ffe14d', '#3ad86a', '#4aa8ff', '#ff8ad8'] as const

export function beigemansion() {
  const s = scene('#dfd4be')
  // 100% tastefully graded beige, ecru, oatmeal, taupe, and sand
  s.room('#e8decb', s.checks('#efe7d8', '#ddd0b8', 18), '#bfa98a')
  // Four fluted beige marble columns framing the Business Bagel Brunch hall
  for (const x of [-4.0, -1.95, 1.95, 4.0]) {
    s.box('#cfc0a4', [x, 0.16, -2.85], [0.34, 0.16, 0.34], { surf: 'stone' })
    s.tube('#e2d6c0', [x, 1.8, -2.85], [0.22, 1.65, 0.22], { surf: 'stone' })
    s.box('#cfc0a4', [x, 3.45, -2.85], [0.34, 0.14, 0.34], { surf: 'stone' })
  }
  // Arched beige French windows looking onto sculpted beige topiary
  for (const x of [-2.95, 2.95]) {
    s.window(x, 2.0, -3.12, 0.58, 0.68, '#f0e7d6', '#c8b89a')
    s.ball('#cbbba0', [x, 1.55, -3.02], [0.24, 0.22, 0.04], { surf: 'felt' })
  }
  // Deadpan beige-on-beige oil painting (taupe frame, oatmeal canvas, sand circle)
  s.picture(0, 2.15, -3.1, 0.58, 0.44, '#dfd3bc', '#cbbba0', '#b49f7e')
  s.sign('BUSINESS BAGEL BRUNCH', 0, 3.05, -3.06, 2.95, '#6e5c44', '#f2eadc', '#c2b090')

  // Grand swaying beige chandelier overhead
  const chand = s.at(0, 3.85, -1.3)
  s.tube('#bfa98a', [0, -0.35, 0], [0.035, 0.35, 0.035], { in: chand, surf: 'metal' })
  s.tube('#cfc0a4', [0, -0.72, 0], [0.68, 0.04, 0.68], { in: chand, surf: 'metal' })
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    s.ball('#fff6e4', [Math.cos(a) * 0.64, -0.62, Math.sin(a) * 0.64], [0.09, 0.11, 0.09], { in: chand, glow: true })
  }
  s.tick((now) => (chand.rotation.z = Math.sin(now * 0.9) * 0.025))

  // Long beige brunch table with unopened plain bagel boxes, plain bagels (with holes!), and plain cream cheese
  s.table(0, -1.78, 1.85, 0.72, 0.48, '#c8b698')
  s.box('#f2eadc', [0, 0.76, -1.78], [1.9, 0.03, 0.52], { surf: 'cloth' })
  // Stack of unopened beige bagel boxes (leftover dream)
  for (const [bx, by, rot] of [[-1.18, 0.88, 0.04], [-1.16, 1.07, -0.05], [-1.18, 1.26, 0.02]] as const) {
    s.box('#d8c7aa', [bx, by, -1.76], [0.34, 0.09, 0.28], { rot: [0, rot, 0], surf: 'plaster' })
    s.box('#bfa98a', [bx, by + 0.092, -1.76], [0.35, 0.012, 0.29], { rot: [0, rot, 0], surf: 'wood' })
  }
  // Silver-beige platter with chunky 3D plain bagels (real torus rings with holes)
  s.tube('#dfd5c2', [0.05, 0.80, -1.74], [0.52, 0.02, 0.34], { surf: 'metal' })
  for (const [x, y, z] of [[-0.2, 0.86, -1.74], [0.06, 0.86, -1.72], [0.32, 0.86, -1.74], [-0.07, 0.95, -1.73], [0.19, 0.95, -1.73]] as const) {
    const bagel = new THREE.Mesh(
      s.kit.own(new THREE.TorusGeometry(0.115, 0.048, 10, 22)),
      s.kit.mat('#d9b480', 'felt'),
    )
    bagel.position.set(x, y, z)
    bagel.rotation.x = Math.PI / 2
    bagel.castShadow = true
    bagel.receiveShadow = true
    s.group.add(bagel)
  }
  // Tubs of plain cream cheese + lukewarm beige carafe
  for (const x of [0.85, 1.15]) {
    s.tube('#f4ede0', [x, 0.88, -1.74], [0.11, 0.09, 0.11], { surf: 'plaster' })
    s.tube('#d4c4a8', [x, 0.98, -1.74], [0.12, 0.02, 0.12], { surf: 'plaster' })
  }
  s.tube('#cfc0a4', [1.5, 0.96, -1.8], [0.11, 0.18, 0.11], { surf: 'metal' })
  s.rug(0, -0.4, 2.4, 1.25, '#e2d6c0', '#c4b294')

  return s.finish({
    ambient: '#e2d7c2',
    sun: '#fff4e0',
    fx: s.burst(['#f4ede0', '#e6dac4', '#d6c6aa', '#c2b090', '#fffaf0'], 0, 2.2, -1.4, 3.6, 3.8, 0.08),
  })
}

export function cottage() {
  const s = scene('#6a4636')
  s.room('#f0d8b0', s.planks('#b07a4c', '#8f5f38'), '#7a4b2c')
  for (const x of [-4.4, 0, 4.4]) s.box('#7a4b2c', [x, 3, -3.05], [0.12, 3.2, 0.08])
  s.box('#7a4b2c', [0, 3.7, -3.02], [9, 0.13, 0.1])
  // Hearth
  s.box('#a09aa8', [-2.6, 0.95, -2.85], [1, 0.95, 0.28], { line: 0.025 })
  s.box('#a09aa8', [-2.6, 2.8, -2.9], [0.6, 1, 0.22], { line: 0.025 })
  s.box('#2b1a24', [-2.6, 0.6, -2.56], [0.6, 0.6, 0.03], { line: 0.02 })
  s.box('#7a4b2c', [-2.6, 1.94, -2.75], [1.15, 0.07, 0.36])
  s.flame(-2.6, 0.1, -2.4, 1.7)
  s.window(1.6, 1.85, -3.1, 0.6, 0.55, '#ffd9a0', '#7a4b2c')
  s.table(3.5, -2.3, 0.6, 0.66, 0.4, '#a8703f')
  s.ball('#e8e0d0', [3.5, 0.86, -2.3], [0.2, 0.16, 0.2])
  for (const [x, c] of [[3.4, '#ff6f91'], [3.62, '#ffe14d']] as const) {
    s.tube('#3f9a4a', [x, 1.1, -2.3], [0.014, 0.14, 0.014], { line: 0 })
    s.ball(c, [x, 1.26, -2.3], [0.09, 0.08, 0.06], { line: 0.012 })
  }
  s.rug(0, -0.9, 2, 1.1, '#c8503c', '#f0c878')
  return s.finish({ sun: '#ffe2b8' })
}

export function throne() {
  const s = scene('#442452')
  s.room('#845494', s.checks('#efe2ef', '#c4a4cc', 18), '#f0c23c', s.blocks('#9464a4', '#7a4c8a', 8, 3))
  s.box('#c02c44', [0, 0.008, -1], [0.95, 0.008, 4], { surf: 'cloth' })
  for (const x of [-0.98, 0.98]) s.box('#f4c442', [x, 0.012, -1], [0.04, 0.008, 4], { surf: 'metal' })
  for (const [w, y] of [[1.7, 0.12], [1.3, 0.34]]) s.box('#d4c4dc', [0, y, -2.5], [w, 0.12, 0.62], { surf: 'stone' })
  // The gilded throne is far bigger than the job
  s.box('#f2c038', [0, 1.75, -2.75], [0.62, 1.3, 0.12], { surf: 'metal' })
  s.box('#c02c44', [0, 1.65, -2.62], [0.46, 1.05, 0.04], { surf: 'cloth' })
  s.box('#c02c44', [0, 0.85, -2.4], [0.5, 0.12, 0.32], { surf: 'cloth' })
  for (const x of [-0.6, 0.6]) {
    s.box('#f2c038', [x, 1.12, -2.4], [0.09, 0.07, 0.36], { surf: 'metal' })
    s.ball('#f2c038', [x, 3.12, -2.75], [0.14, 0.14, 0.14], { surf: 'metal' })
  }
  for (const x of [-0.3, 0, 0.3]) s.cone('#f2c038', [x, 3.2, -2.75], [0.13, 0.24, 0.1], { surf: 'metal' })
  for (const x of [-4.3, -2.1, 2.1, 4.3]) s.tube('#e2d6e8', [x, 2.6, -2.9], [0.24, 2.6, 0.22], { surf: 'stone' })
  s.torch(-1.45, 2.1, -2.92)
  s.torch(1.45, 2.1, -2.92)
  s.banner(-3.2, 2.1, -3, '#5268c8', '#f2c038', 0.85)
  s.banner(3.2, 2.1, -3, '#5268c8', '#f2c038', 0.85)
  return s.finish({ ambient: '#c8a8e2', sun: '#ffecd0', fx: s.burst(CONFETTI, 0, 2.6, -2, 4.2, 3.6) })
}

export function dungeon() {
  const s = scene('#2a2a40')
  s.room('#5a5a78', '#4a4860', '#3a3850', s.blocks('#6a6a88', '#4a4a64', 8, 3))
  s.box('#22203a', [0.4, 1.9, -3.1], [0.7, 0.5, 0.04], { line: 0.03 })
  s.ball('#fff6d2', [0.6, 2, -3.04], [0.16, 0.16, 0.02], { glow: true })
  for (let i = -2; i <= 2; i++) s.tube('#9aa0b8', [0.4 + i * 0.28, 1.9, -3], [0.035, 0.55, 0.035], { line: 0.012 })
  s.torch(-2, 1.9, -2.95)
  s.torch(2.8, 1.9, -2.95)
  s.box('#8a5a36', [-3.5, 0.42, -2.5], [0.8, 0.07, 0.36])
  for (const x of [-4.2, -2.8]) s.tube('#5b5f78', [x, 1.5, -2.8], [0.018, 1.1, 0.018], { rot: [0, 0, 0], line: 0.01 })
  s.barrel(3.9, -2.4, 0.42)
  s.rock(1.7, -2.7, 0.22, '#7a7a98')
  // The only other prisoner is a bucket
  s.tube('#9aa0b8', [-1.3, 0.2, -2.5], [0.2, 0.2, 0.2])
  for (const x of [-0.07, 0.07]) s.ball('#17121f', [-1.3 + x, 0.25, -2.28], [0.025, 0.035, 0.02], { line: 0 })
  return s.finish({ ambient: '#b0a8e8', sun: '#ffd8a8' })
}

export function tower() {
  const s = scene('#7a5a98')
  s.room('#c8a0c8', s.planks('#b07a58', '#8f5f42'), '#8a5a7a', s.blocks('#d0acd0', '#b890bc', 7, 3))
  // Big arched window, nothing but sky
  s.box('#8a5a7a', [0, 1.9, -3.12], [0.95, 1, 0.05], { line: 0.03 })
  s.ball('#8a5a7a', [0, 2.9, -3.12], [0.95, 0.75, 0.05], { line: 0.03 })
  s.box('#8fd0ff', [0, 1.9, -3.06], [0.82, 0.92, 0.03], { glow: true })
  s.ball('#8fd0ff', [0, 2.82, -3.06], [0.82, 0.66, 0.03], { glow: true })
  s.ball('#ffffff', [-0.3, 2.3, -3.02], [0.36, 0.13, 0.01], { glow: true })
  s.ball('#ffffff', [0.36, 2.7, -3.02], [0.28, 0.1, 0.01], { glow: true })
  s.box('#8a5a7a', [0, 0.92, -2.95], [1.1, 0.07, 0.22])
  // Canopy bed
  s.box('#ff9ac0', [-3.4, 0.45, -2.3], [0.9, 0.26, 0.6], { line: 0.025 })
  s.ball('#ffffff', [-4, 0.8, -2.3], [0.3, 0.14, 0.36])
  for (const x of [-4.25, -2.55]) s.tube('#ffd23e', [x, 1.2, -1.75], [0.04, 1.2, 0.04])
  s.box('#e85f98', [-3.4, 2.42, -2.3], [0.98, 0.12, 0.68], { line: 0.025 })
  s.picture(2.2, 2, -3.1, 0.36, 0.45, '#ffe9c9', '#f2b54a')
  s.box('#a8703f', [3.6, 0.5, -2.6], [0.5, 0.5, 0.3], { line: 0.025 })
  s.ball('#bfe8ff', [3.6, 1.5, -2.6], [0.38, 0.48, 0.05], { glow: true, line: 0.05 })
  s.rug(0, -0.8, 1.7, 0.9, '#ffd0e4', '#e85f98')
  return s.finish({ sun: '#fff0f4' })
}

export function kitchen() {
  const s = scene('#f4d08a')
  s.room('#ffe6a8', s.checks('#fff8ec', '#f0a890', 20), '#e88a6a')
  // Units
  for (const x of [-3.6, -2.5, 0.9, 2]) {
    s.box('#7fc8c0', [x, 0.5, -2.75], [0.53, 0.5, 0.4], { line: 0.02 })
    s.ball('#fff4e0', [x + 0.36, 0.68, -2.33], [0.04, 0.04, 0.03], { line: 0.01 })
    s.box('#7fc8c0', [x, 2.55, -2.95], [0.53, 0.42, 0.24], { line: 0.02 })
    s.ball('#fff4e0', [x + 0.36, 2.3, -2.7], [0.04, 0.04, 0.03], { line: 0.01 })
  }
  s.box('#fff8ec', [-3.05, 1.04, -2.72], [1.14, 0.05, 0.46])
  s.box('#fff8ec', [1.45, 1.04, -2.72], [1.14, 0.05, 0.46])
  // Stove
  s.box('#f4f4f8', [-0.8, 0.54, -2.72], [0.6, 0.54, 0.44], { line: 0.025 })
  s.box('#3a3550', [-0.8, 0.44, -2.27], [0.42, 0.26, 0.02])
  for (let i = 0; i < 4; i++) s.ball('#e23b4e', [-1.22 + i * 0.28, 0.92, -2.26], [0.05, 0.05, 0.03], { line: 0.01 })
  s.tube('#e2483f', [-1.05, 1.28, -2.65], [0.24, 0.18, 0.22])
  const lid = s.tube('#f07a6a', [-1.05, 1.5, -2.65], [0.26, 0.03, 0.24])
  s.tick((now) => (lid.position.y = 1.5 + Math.abs(Math.sin(now * 9)) * 0.03))
  s.window(-0.8, 2.3, -3.12, 0.55, 0.5)
  // Fridge, with the family's entire legal system on it
  s.box('#f8fbff', [3.7, 1.15, -2.6], [0.6, 1.15, 0.5], { line: 0.03 })
  s.box('#c5d0d8', [3.3, 1.5, -2.06], [0.04, 0.3, 0.03])
  s.box('#c5d0d8', [3.7, 0.95, -2.09], [0.6, 0.015, 0.01], { line: 0 })
  for (const [x, y, c] of [[3.65, 1.75, '#ffe14d'], [3.95, 1.5, '#ff8fb8'], [3.8, 1.2, '#7ef9e0']] as const) s.box(c, [x, y, -2.08], [0.1, 0.12, 0.01], { rot: [0, 0, x - 3.8], line: 0.01 })
  s.tube('#d9a066', [2.1, 1.2, -2.6], [0.15, 0.13, 0.15])
  return s.finish({ sun: '#fff4dc', fx: s.burst(['#ffffff', '#fff0d0', '#ffe6a8'], -1, 1.4, -2.4, 2.6, 3.6, 0.09) })
}

export function livingroom() {
  const s = scene('#c89a7a')
  const paper = s.paint(16, 16, (c) => {
    c.fillStyle = '#f2c4a0'
    c.fillRect(0, 0, 16, 16)
    c.fillStyle = '#ecb48c'
    c.fillRect(0, 0, 8, 16)
  }, [14, 5])
  s.room('#f2c4a0', s.planks('#b8845a', '#9a6a44'), '#fff0dc', paper)
  // The sofa
  s.box('#5a8fc8', [0, 1, -2.6], [1.6, 0.6, 0.22], { line: 0.03 })
  s.box('#6aa0d8', [0, 0.5, -2.15], [1.6, 0.28, 0.5], { line: 0.03 })
  for (const x of [-1.72, 1.72]) s.ball('#5a8fc8', [x, 0.62, -2.2], [0.26, 0.48, 0.6], { line: 0.03 })
  s.box('#ffc832', [-1.1, 0.98, -2.1], [0.26, 0.24, 0.1], { rot: [-0.2, 0.2, 0.3] })
  s.picture(0, 2.35, -3.1, 0.75, 0.42, '#bfe8ff', '#7cb85c')
  // A television, watching back
  s.table(3.5, -2.4, 0.6, 0.5, 0.38, '#8a5a36')
  s.box('#3a3550', [3.5, 1.02, -2.4], [0.52, 0.44, 0.34], { line: 0.025 })
  const glass = ['#7ef9e0', '#ff9a2e', '#8577ee', '#ffe14d'].map((c, i) => s.box(c, [3.42, 1.04, -2.05 + i * 0.001], [0.36, 0.32, 0.02], { glow: true }))
  s.tick((now) => glass.forEach((g, i) => (g.visible = Math.floor(now * 1.3) % 4 === i)))
  for (const d of [-1, 1]) s.tube('#c5d0d8', [3.5 + d * 0.16, 1.7, -2.4], [0.014, 0.28, 0.014], { rot: [0, 0, d * -0.5], line: 0.008 })
  s.tube('#8a5a36', [-3.2, 0.9, -2.5], [0.04, 0.9, 0.04])
  s.cone('#fff2b0', [-3.2, 2.05, -2.5], [0.42, 0.32, 0.42], { glow: true, line: 0.025 })
  s.window(-4.1, 2, -3.12, 0.45, 0.6)
  s.rug(0, -0.7, 2.3, 1, '#e88a6a', '#fff0dc')
  return s.finish({ sun: '#fff0d8' })
}

export function bedroom() {
  const s = scene('#2a2c5a')
  const paper = s.paint(32, 32, (c) => {
    c.fillStyle = '#4a50a0'
    c.fillRect(0, 0, 32, 32)
    c.fillStyle = '#ffe9a0'
    for (const [x, y] of [[5, 6], [21, 12], [12, 24], [28, 27]]) {
      c.fillRect(x, y - 1, 1, 3)
      c.fillRect(x - 1, y, 3, 1)
    }
  }, [5, 2])
  s.room('#4a50a0', s.planks('#8a6a88', '#705474'), '#8a90d8', paper)
  // Bed
  s.box('#a8703f', [-2.7, 0.95, -2.95], [1, 0.75, 0.1], { line: 0.025 })
  s.box('#ffffff', [-2.7, 0.5, -2.1], [0.95, 0.2, 0.9], { line: 0.025 })
  s.box('#ff8f6a', [-2.7, 0.56, -1.85], [0.99, 0.22, 0.68], { line: 0.025 })
  for (const x of [-3.15, -2.25]) s.ball('#f4f4ff', [x, 0.82, -2.6], [0.36, 0.16, 0.24])
  s.window(0.4, 2.1, -3.12, 0.65, 0.65, '#141a4a')
  s.ball('#fff6d2', [0.6, 2.35, -3.04], [0.2, 0.2, 0.02], { glow: true })
  // Night light, toys, the closet that is definitely just a closet
  s.table(-1.15, -2.7, 0.3, 0.55, 0.26, '#a8703f')
  s.ball('#fff2a0', [-1.15, 0.78, -2.7], [0.17, 0.18, 0.17], { glow: true, line: 0.02 })
  s.box('#c8a0d8', [3, 1.25, -2.95], [0.85, 1.25, 0.2], { line: 0.03 })
  s.box('#0e0c24', [3, 1.15, -2.74], [0.09, 1.1, 0.02], { line: 0 })
  for (const d of [-1, 1]) s.ball('#ffd23e', [3 + d * 0.2, 1.15, -2.72], [0.05, 0.05, 0.04], { line: 0.012 })
  const peep = [-0.035, 0.035].map((x) => s.ball('#ffffff', [3 + x, 1.5, -2.71], [0.026, 0.045, 0.01], { glow: true }))
  s.tick((now) => peep.forEach((e) => (e.visible = now % 9 > 6)))
  for (const [x, y, c] of [[1.5, 0.14, '#e23b4e'], [1.78, 0.14, '#ffe14d'], [1.63, 0.42, '#58b14c']] as const) s.box(c, [x, y, -2.4], [0.13, 0.13, 0.13])
  s.rug(0.6, -0.9, 1.6, 0.8, '#8a90d8', '#ffe9a0')
  return s.finish({ ambient: '#bcb4ff', sun: '#ffe6c0' })
}

export function attic() {
  const s = scene('#3c2e38')
  s.room('#6a5248', s.planks('#7a543c', '#5e402e', 5, 5), '#4a3228')
  // Slanted timber rafters
  for (const x of [-3.4, 3.4]) s.box('#4a3228', [x, 2.6, -2.9], [0.2, 2.4, 0.14], { rot: [0, 0, x < 0 ? -0.45 : 0.45], line: 0.02 })
  // Round dusty window
  s.tube('#4a3228', [0, 2.25, -3.1], [0.68, 0.06, 0.68], { rot: [Math.PI / 2, 0, 0], line: 0.02 })
  s.tube('#ffd9a0', [0, 2.25, -3.04], [0.58, 0.03, 0.58], { rot: [Math.PI / 2, 0, 0], glow: true, line: 0 })
  // Stacked cardboard boxes & old steamer trunk
  s.box('#c89a64', [-2.8, 0.45, -2.4], [0.62, 0.45, 0.48], { line: 0.022 })
  s.box('#b88a54', [-2.7, 1.12, -2.45], [0.46, 0.28, 0.38], { rot: [0, 0.2, 0], line: 0.02 })
  s.box('#7a4236', [2.6, 0.42, -2.45], [0.76, 0.42, 0.46], { line: 0.025 })
  s.box('#d9a441', [2.6, 0.54, -1.98], [0.12, 0.08, 0.04], { line: 0.012 })
  // Swaying bare bulb
  const bulb = s.at(1.2, 3.2, -2.3)
  s.tube('#241a20', [0, -0.4, 0], [0.02, 0.4, 0.02], { in: bulb, line: 0 })
  s.ball('#ffe58a', [0, -0.84, 0], [0.13, 0.16, 0.13], { in: bulb, glow: true, line: 0.016 })
  s.tick((now) => (bulb.rotation.z = Math.sin(now * 1.2) * 0.14))
  // Peeking eyes behind the boxes
  const eyes = [-0.1, 0.1].map((dx) => s.ball('#ffe14d', [-1.8 + dx, 0.55, -2.35], [0.045, 0.06, 0.02], { glow: true, line: 0 }))
  s.tick((now) => eyes.forEach((e) => (e.visible = now % 6 > 1.2)))
  s.sign('OLD HATS ONLY', 0, 3.2, -3.05, 2.4, '#ffe9c0', '#3a241c', '#d9a441')
  s.motes('#ffe4b0', 12, 0.03, 0.12, 3.6)
  return s.finish({ ambient: '#c8b09a', sun: '#ffe6b8', fx: s.burst(['#ffe4b0', '#c89a64', '#fff8ec'], -1.8, 1.1, -2.3, 3.2, 3.8, 0.09) })
}

export function fireside() {
  const s = scene('#3a2030')
  const paper = s.paint(32, 32, (c) => {
    c.fillStyle = '#2f5a44'
    c.fillRect(0, 0, 32, 32)
    c.fillStyle = '#d9b45a'
    for (const [x, y] of [[6, 6], [22, 14], [10, 24], [27, 28]]) c.fillRect(x, y, 2, 2)
  }, [10, 4])
  s.room('#2f5a44', s.planks('#8a5a36', '#6a4228'), '#e8d8b8', paper)
  // Brick fireplace, mantel, stockings
  const fx0 = -3.35
  s.box('#ffffff', [fx0, 0.95, -2.85], [1.05, 0.95, 0.28], { map: s.blocks('#b8503c', '#8a3a2c', 3, 2), line: 0.025 })
  s.box('#1e1018', [fx0, 0.55, -2.56], [0.6, 0.55, 0.03], { line: 0 })
  s.box('#6a4228', [fx0, 1.94, -2.75], [1.2, 0.07, 0.38], { surf: 'wood' })
  s.flame(fx0, 0.1, -2.45, 1.6)
  for (let i = 0; i < 6; i++) s.ball('#2a7a48', [fx0 - 0.95 + i * 0.38, 2.04, -2.6], [0.17, 0.08, 0.09], { surf: 'felt', line: 0 })
  for (const [dx, c] of [[-0.55, '#d42a3c'], [0, '#3ab85a'], [0.55, '#d42a3c']] as const) {
    const x = fx0 + dx
    s.box('#fbf6ee', [x, 1.8, -2.48], [0.12, 0.06, 0.05], { surf: 'wool' })
    s.box(c, [x, 1.6, -2.5], [0.09, 0.15, 0.045], { surf: 'wool' })
    s.ball(c, [x + 0.07, 1.46, -2.5], [0.12, 0.07, 0.05], { surf: 'wool' })
  }
  // The tree: chunky tiers, twinkling bulbs, a gold star, presents underneath
  const tx = 3.2
  const tz = -2.4
  s.tube('#5a3a22', [tx, 0.25, tz], [0.12, 0.25, 0.12], { surf: 'wood' })
  const tiers = [[0.85, 0.95], [1.4, 0.75], [1.9, 0.55], [2.35, 0.36]] as const
  tiers.forEach(([y, r], i) => s.cone(i % 2 ? '#2c8456' : '#226b46', [tx, y, tz], [r, 0.48, r], { surf: 'felt', line: 0.02 }))
  const bulbs: { visible: boolean }[] = []
  tiers.forEach(([y, r], ti) => {
    for (let k = 0; k < 5; k++) {
      const a = -1.2 + (k / 4) * 2.4 + (ti % 2) * 0.3
      const rr = r * 0.84
      bulbs.push(s.ball(XMAS_BULBS[(k + ti) % XMAS_BULBS.length], [tx + Math.sin(a) * rr, y - 0.3, tz + Math.cos(a) * rr], [0.055, 0.065, 0.055], { glow: true }))
    }
  })
  s.tick((now) => bulbs.forEach((b, i) => (b.visible = (Math.floor(now * 2) + i) % 3 !== 0)))
  s.ball('#ffe14d', [tx, 2.95, tz], [0.09, 0.09, 0.06], { glow: true })
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    s.cone('#ffe14d', [tx + Math.sin(a) * 0.13, 2.95 + Math.cos(a) * 0.13, tz], [0.06, 0.1, 0.03], { rot: [0, 0, -a], glow: true })
  }
  for (const [x, z, w, c, rb] of [[-0.6, 0.45, 0.2, '#d42a3c', '#ffe14d'], [0.15, 0.6, 0.16, '#4aa8ff', '#fbf6ee'], [0.7, 0.35, 0.22, '#ffe14d', '#d42a3c'], [-0.1, 0.05, 0.14, '#ff8ad8', '#fbf6ee']] as const) {
    s.box(c, [tx + x, w, tz + z], [w, w, w], { surf: 'cloth' })
    s.box(rb, [tx + x, w, tz + z], [w + 0.01, w + 0.01, 0.03], { surf: 'cloth', line: 0 })
  }
  // Frosty night window and a rug
  s.window(0.4, 2.1, -3.1, 0.6, 0.6, '#3a4a8a', '#e8d8b8')
  for (const [x, y] of [[0.2, 2.4], [0.6, 1.9], [0.3, 1.7], [0.7, 2.5]]) s.ball('#ffffff', [x, y, -3.03], [0.03, 0.03, 0.01], { glow: true })
  s.box('#fbf6ee', [0.4, 1.52, -3.0], [0.66, 0.06, 0.06], { surf: 'wool' })
  s.rug(0, -0.7, 2.3, 1, '#a8203a', '#f4c442')
  return s.finish({ ambient: '#d8b0a0', sun: '#ffd8a8', fx: s.burst(['#ffe14d', '#ffffff', '#ff5fa2', '#7ef9e0'], tx, 2.95, tz, 3.2, 3.4, 0.08) })
}

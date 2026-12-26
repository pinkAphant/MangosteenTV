import * as THREE from 'three'
import { CONFETTI, scene } from '../../setKit'

function tint(hex: string, amount: number): string {
  const c = new THREE.Color(hex)
  c.lerp(new THREE.Color(amount >= 0 ? '#ffffff' : '#16101e'), Math.min(1, Math.abs(amount)))
  return '#' + c.getHexString()
}

function addTorus(
  s: ReturnType<typeof scene>,
  parent: THREE.Object3D,
  color: string,
  pos: readonly [number, number, number],
  radius: number,
  tube: number,
  surf: 'metal' | 'leather' | 'felt' | 'wood' = 'leather',
  rot: readonly [number, number, number] = [0, 0, 0],
) {
  const mesh = new THREE.Mesh(
    s.kit.own(new THREE.TorusGeometry(radius, tube, 10, 24)),
    s.kit.mat(color, surf),
  )
  mesh.position.set(pos[0], pos[1], pos[2])
  mesh.rotation.set(rot[0], rot[1], rot[2])
  mesh.castShadow = true
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

interface CarPalette {
  trim?: string
  seat?: string
  dash?: string
  badge?: string
  beigeWorld?: boolean
}

// Classic green-screen TV sitcom fake-driving interior. Camera looks in through the windshield;
// scenery scrolls sideways behind the rear window while the driver fake-steers and talks.
function makeCarInterior(paint: string, opts: CarPalette = {}) {
  const beige = !!opts.beigeWorld
  const body = paint
  const bodyDark = tint(body, -0.22)
  const trim = opts.trim ?? (beige ? '#dfd4be' : tint(body, 0.25))
  const seat = opts.seat ?? (beige ? '#b9ab8f' : '#c8a67c')
  const dash = opts.dash ?? (beige ? '#a4957a' : '#2e3142')
  const badge = opts.badge ?? (beige ? '#e6dac0' : '#f4c442')

  const s = scene(beige ? '#ded4c0' : '#9ad0f0')

  // Rear-projection backdrop behind the car window
  if (beige) {
    s.sky(['#cfc3aa', '#dcd2bc', '#e8dfcd', '#f2ebdc'])
    s.box('#c8bba2', [0, 0.2, -9.5], [22, 1.1, 0.4], { line: 0 })
  } else {
    s.sky(['#4e9ee8', '#78bef4', '#a4daf8', '#d2f0ff'])
    s.box('#68b854', [0, 0.2, -9.5], [22, 1.1, 0.4], { line: 0 })
  }
  const roadStrip = s.at(0, 0, 0)
  for (let i = 0; i < 9; i++) {
    const x = -14 + i * 3.5
    if (beige) {
      s.house(x, -7.8 - (i % 2) * 0.8, i % 2 ? '#ddd2bc' : '#d2c4aa', '#b4a488', 0.85, 0, roadStrip)
      s.tree(x + 1.6, -6.2, 1.2 + (i % 3) * 0.16, i % 2 ? '#c2b498' : '#b4a588', '#928268', roadStrip)
    } else {
      s.tree(x, -6.5 - (i % 2) * 0.7, 1.3 + (i % 3) * 0.2, i % 2 ? '#54ab48' : '#3d9454', '#724426', roadStrip)
      if (i % 2 === 0) s.house(x + 1.5, -8.2, '#f2e6d0', i % 4 === 0 ? '#c8503c' : '#4a72b0', 0.75, 0, roadStrip)
    }
    // Passing utility pole for unmistakable rear-projection TV speed
    s.tube(beige ? '#8e8068' : '#6a5038', [x + 0.9, 1.6, -5.0], [0.04, 1.6, 0.04], { in: roadStrip, surf: 'wood' })
    s.box(beige ? '#8e8068' : '#6a5038', [x + 0.9, 2.75, -5.0], [0.36, 0.035, 0.035], { in: roadStrip, surf: 'wood' })
  }
  s.puff(-4, 2.55, -10.2, 0.65, beige ? '#f4ede0' : '#ffffff', 0.55)
  s.puff(4, 2.35, -10.4, 0.52, beige ? '#efe6d4' : '#ffffff', 0.42)
  s.tick((now) => {
    roadStrip.position.x = ((now * 3.8) % 7) - 3.5
  })

  // Cabin group with gentle engine idle + suspension bob + fx pothole jump
  const cabin = s.at(0, 0, 0)
  s.floor(beige ? '#8e8068' : '#3a3d4d', -0.18)

  // Rear cabin frame leaving a big panoramic green-screen window cutout
  s.box(bodyDark, [0, 0.34, -1.72], [3.1, 0.4, 0.14], { in: cabin, surf: 'metal' })
  s.box(body, [0, 2.56, -1.72], [3.1, 0.22, 0.16], { in: cabin, surf: 'metal' })
  for (const sx of [-1, 1]) {
    s.box(body, [sx * 2.65, 1.48, -1.72], [0.45, 1.15, 0.16], { in: cabin, surf: 'metal' })
    // Side door panels & armrests
    s.box(bodyDark, [sx * 2.25, 0.45, -0.35], [0.16, 0.52, 1.45], { in: cabin, surf: 'metal' })
    s.box(trim, [sx * 2.1, 0.72, -0.2], [0.1, 0.07, 1.1], { in: cabin, surf: 'leather' })
  }
  // Rear parcel shelf + tiny plain bagel (with a hole!) riding in the back window
  s.box(dash, [0, 0.68, -1.52], [2.2, 0.05, 0.26], { in: cabin, surf: 'cloth' })
  addTorus(s, cabin, '#d9b078', [-0.12, 0.77, -1.48], 0.11, 0.045, 'felt', [Math.PI / 2, 0, 0])

  // Back bench & plush front bucket seats with headrests (behind the puppets)
  s.box(seat, [0, 0.46, -1.25], [1.65, 0.46, 0.14], { in: cabin, surf: 'leather' })
  for (const sx of [-1, 1]) {
    const x = sx * 0.78
    s.box(seat, [x, 0.52, -0.36], [0.46, 0.48, 0.12], { in: cabin, surf: 'leather' })
    s.box(tint(seat, 0.1), [x, 1.14, -0.38], [0.24, 0.16, 0.09], { in: cabin, surf: 'leather' })
    for (const px of [-0.09, 0.09]) {
      s.tube('#b8bcc8', [x + px, 0.98, -0.37], [0.018, 0.09, 0.018], { in: cabin, surf: 'metal' })
    }
  }

  // Low foreground dashboard + speedometer + glowing 3:47 clock (never blocks puppet faces)
  s.box(dash, [0, 0.34, 0.86], [2.35, 0.24, 0.34], { in: cabin, surf: 'leather' })
  s.box(body, [0, 0.56, 1.18], [2.42, 0.06, 0.28], { in: cabin, surf: 'metal' })
  s.box('#1c202a', [0.78, 0.54, 0.68], [0.34, 0.12, 0.06], { in: cabin, surf: 'metal' })
  s.box('#7ef9a9', [0.0, 0.48, 0.68], [0.16, 0.055, 0.02], { in: cabin, glow: true })
  // Glovebox latch on passenger side
  s.box(trim, [-0.78, 0.44, 0.68], [0.36, 0.1, 0.025], { in: cabin, surf: 'metal' })

  // Animated fake-driving steering wheel on US driver side (+x when looking in through windshield)
  const wheel = s.at(0.78, 0.72, 0.56, 0, cabin)
  wheel.rotation.x = 0.22
  addTorus(s, wheel, beige ? '#7d6e56' : '#222430', [0, 0, 0], 0.25, 0.032, 'leather')
  s.box(trim, [0, -0.02, 0], [0.23, 0.026, 0.02], { in: wheel, surf: 'metal' })
  s.box(trim, [0, -0.12, 0], [0.028, 0.12, 0.02], { in: wheel, surf: 'metal' })
  s.ball(badge, [0, 0, 0.02], [0.07, 0.08, 0.03], { in: wheel, surf: 'metal' })
  s.tube(dash, [0.78, 0.62, 0.7], [0.045, 0.18, 0.045], { in: cabin, rot: [Math.PI / 2 - 0.22, 0, 0], surf: 'metal' })

  // Windshield A-pillars, top header, rearview mirror & swaying air freshener
  s.box(body, [0, 2.54, 0.98], [2.65, 0.16, 0.14], { in: cabin, surf: 'metal' })
  for (const sx of [-1, 1]) {
    s.box(body, [sx * 2.4, 1.54, 0.98], [0.14, 1.08, 0.14], { in: cabin, rot: [0, 0, sx * 0.12], surf: 'metal' })
  }
  s.tube('#282a36', [0, 2.38, 0.9], [0.022, 0.12, 0.022], { in: cabin, surf: 'metal' })
  s.box('#282a36', [0, 2.24, 0.88], [0.34, 0.085, 0.05], { in: cabin, surf: 'metal' })
  s.box('#c8d8e8', [0, 2.24, 0.85], [0.3, 0.065, 0.015], { in: cabin, glow: true })
  const charm = s.at(0, 2.18, 0.88, 0, cabin)
  s.tube('#eee6d8', [0, -0.08, 0], [0.008, 0.08, 0.008], { in: charm, surf: 'cloth' })
  s.cone(beige ? '#e4d6bc' : '#4ec26a', [0, -0.22, 0], [0.085, 0.13, 0.02], { in: charm, surf: 'felt' })

  // Fake steering wobble, cabin road hum, and fx speed-bump bounce
  let bumpAt = -9
  s.tick((now) => {
    wheel.rotation.z = Math.sin(now * 2.1) * 0.34 + Math.sin(now * 4.7) * 0.11
    charm.rotation.z = Math.sin(now * 2.9) * 0.22
    const bt = now - bumpAt
    const bump = bt >= 0 && bt < 0.9 ? Math.sin(bt * Math.PI * 3.3) * 0.11 * (1 - bt / 0.9) : 0
    cabin.position.y = Math.sin(now * 8.4) * 0.014 + bump
    cabin.rotation.z = Math.sin(now * 2.6) * 0.009 + bump * 0.22
  })

  const pop = s.burst(
    beige ? ['#f4ede0', '#dfd4be', '#cbbba0', '#b9ab8f'] : CONFETTI,
    0, 0.85, 0.45, 2.6, 3.6, 0.075,
  )

  return s.finish({
    sun: beige ? '#f4ead8' : '#fff4dc',
    ambient: beige ? '#d6ccb8' : '#c6d8f8',
    marks: (i, n) => {
      if (i === 0) return { x: n === 1 ? 0.65 : 0.78, y: -0.06, z: 0.04, ry: -0.14 }
      if (i === 1) return { x: -0.78, y: -0.06, z: 0.04, ry: 0.14 }
      return { x: i === 2 ? -0.52 : 0.52, y: 0.08, z: -0.88, ry: i === 2 ? 0.08 : -0.08 }
    },
    fx: (now) => {
      bumpAt = now
      pop(now)
    },
  })
}

export function car(color?: string) {
  return makeCarInterior(color ?? '#d64042')
}

export function beigecar(color?: string) {
  return makeCarInterior(color ?? '#cbbba0', { beigeWorld: true })
}

export function station() {
  const s = scene('#c8b8a0')
  s.room('#e0c8a0', s.checks('#d8d0c8', '#c4bab0', 20), '#8a5a44', s.blocks('#d8a080', '#c08a6c', 10, 5))
  // Train, waiting to be late
  s.box('#2f8f6a', [1.9, 1.4, -2.75], [2.9, 1, 0.3], { line: 0.03 })
  s.box('#ffe9b0', [1.9, 1.02, -2.43], [2.9, 0.07, 0.02], { line: 0 })
  for (const x of [-0.1, 1, 3.1, 4.2]) s.box('#bfe8ff', [x, 1.72, -2.44], [0.4, 0.33, 0.02], { glow: true, line: 0.03 })
  s.box('#24705a', [2.05, 1.35, -2.43], [0.38, 0.8, 0.03], { line: 0.02 })
  for (const x of [0, 1.2, 2.9, 4]) s.tube('#3a3550', [x, 0.28, -2.5], [0.28, 0.06, 0.28], { rot: [Math.PI / 2, 0, 0] })
  s.box('#ffe14d', [0, 0.008, -1.9], [9, 0.008, 0.09], { line: 0 })
  // Clock and board
  s.tube('#3a3550', [-2.9, 3.1, -2.6], [0.03, 0.5, 0.03])
  s.tube('#fffaf0', [-2.9, 2.5, -2.5], [0.36, 0.06, 0.36], { rot: [Math.PI / 2, 0, 0], line: 0.03 })
  const hand = s.at(-2.9, 2.5, -2.42)
  s.box('#17121f', [0, 0.12, 0], [0.02, 0.13, 0.01], { in: hand, line: 0 })
  s.tick((now) => (hand.rotation.z = -Math.floor(now) * 0.105))
  s.sign('ALL TRAINS: LATER', -2.9, 1.75, -3.05, 2, '#ffb52e', '#1c1a24', '#5b5f78')
  s.box('#a8703f', [-3.2, 0.42, -2.4], [0.85, 0.05, 0.26])
  for (const x of [-3.9, -2.5]) s.box('#3a3550', [x, 0.2, -2.4], [0.04, 0.2, 0.22])
  s.box('#c8643c', [-2, 0.26, -2.2], [0.3, 0.24, 0.14], { line: 0.022 })
  s.box('#5a3426', [-2, 0.55, -2.2], [0.1, 0.04, 0.03])
  return s.finish()
}

export function train() {
  const s = scene('#8ac0e0')
  // The countryside goes by outside, so the carriage can stay put
  s.sky(['#62aef0', '#86c4f4', '#a8d8f8', '#c4ecff'])
  s.box('#7cc957', [0, 0.4, -8], [14, 0.9, 0.4], { line: 0 })
  const land = s.at(0, 0, 0)
  for (let i = 0; i < 8; i++) {
    s.tree(-12 + i * 3, -6.6 - (i % 2) * 0.6, 1.3 + (i % 3) * 0.2, i % 2 ? '#58b14c' : '#3f9a56', undefined, land)
  }
  s.tick((now) => (land.position.x = -((now * 2.4) % 6) + 3))
  s.ground(s.kit.toon('#ffffff', s.planks('#a06a58', '#8a5848', 5, 5)))
  // Carriage wall with three windows cut by its own panels
  s.box('#c8944e', [0, 0.55, -3], [7, 0.55, 0.08], { line: 0.025 })
  s.box('#c8944e', [0, 3.6, -3], [7, 0.75, 0.08], { line: 0.025 })
  for (const x of [-4.6, -1.55, 1.55, 4.6]) s.box('#c8944e', [x, 2, -3], [0.28, 1, 0.08], { line: 0.025 })
  s.box('#7a4a30', [0, 1.14, -2.9], [7, 0.06, 0.12])
  s.box('#7a4a30', [0, 2.9, -2.9], [7, 0.06, 0.12])
  for (const x of [-3.1, 0, 3.1]) {
    for (const d of [-1, 1]) s.box('#c8304a', [x + d * 1.12, 2.1, -2.86], [0.14, 0.78, 0.04])
    s.box('#8a2f40', [x, 0.9, -2.55], [1, 0.5, 0.12], { line: 0.025 })
    s.box('#a83c50', [x, 0.44, -2.25], [1, 0.14, 0.34], { line: 0.025 })
  }
  for (const x of [-1.55, 1.55]) s.ball('#fff2a0', [x, 2.4, -2.8], [0.13, 0.16, 0.1], { glow: true, line: 0.02 })
  const straps = [-2.4, -0.8, 0.8, 2.4].map((x) => {
    const g = s.at(x, 3.3, -1.6)
    s.box('#7a4a30', [0, -0.2, 0], [0.025, 0.2, 0.012], { in: g, line: 0.01 })
    s.tube('#fff0dc', [0, -0.46, 0], [0.09, 0.02, 0.09], { in: g, rot: [Math.PI / 2, 0, 0] })
    return g
  })
  s.tick((now) => straps.forEach((g, i) => (g.rotation.z = Math.sin(now * 2.2 + i * 0.3) * 0.16)))
  return s.finish({ sun: '#fff0d4' })
}

export function ship() {
  const s = scene('#b4def4')
  s.sky(['#4a98e4', '#70b2ec', '#94caf0', '#b4def4', '#dcf0f4'])
  const sea = s.at(0, 0, 0)
  for (const [i, c] of ['#2a7fb8', '#3590c8', '#2a7fb8'].entries()) {
    s.box(c, [0, -0.1 + i * -0.18, -8.6 + i * 1.5], [18, 0.6, 0.6], { in: sea, line: 0 })
    for (let j = 0; j < 12; j++) s.ball('#ffffff', [-9 + j * 1.6 + i * 0.7, 0.5 - i * 0.18, -8.2 + i * 1.5], [0.36, 0.05, 0.2], { in: sea, glow: true })
  }
  s.ball('#5fae54', [4.4, 0.6, -10.4], [1.8, 0.7, 0.5], { in: sea, line: 0 })
  // The boat does not move. The ocean is very rude.
  s.tick((now) => {
    sea.rotation.z = Math.sin(now * 0.8) * 0.045
    sea.position.y = Math.sin(now * 0.8 + 1) * 0.14
  })
  s.ground(s.kit.toon('#ffffff', s.planks('#c08a54', '#a06e3e', 5, 8)))
  for (let i = -6; i <= 6; i++) s.tube('#fff0dc', [i * 0.78, 0.4, -3], [0.06, 0.4, 0.06], { line: 0.014 })
  s.box('#7a4a2c', [0, 0.84, -3], [6, 0.06, 0.1], { line: 0.025 })
  s.tube('#8a5a36', [-1.6, 2.6, -2.6], [0.15, 2.7, 0.15], { line: 0.025 })
  s.box('#fff8ec', [-1.6, 3.1, -2.4], [1.5, 0.95, 0.04], { line: 0.03 })
  s.ball('#5a2a78', [-1.6, 3.15, -2.33], [0.42, 0.42, 0.02], { line: 0 })
  s.ball('#58b14c', [-1.6, 3.56, -2.31], [0.26, 0.1, 0.02], { line: 0 })
  s.tube('#8a5a36', [-1.6, 4.08, -2.45], [0.05, 1.65, 0.05], { rot: [0, 0, Math.PI / 2] })
  // Helm
  const helm = s.at(2.8, 1.05, -2.3)
  for (let i = 0; i < 4; i++) s.box('#a8703f', [0, 0, 0], [0.52, 0.035, 0.03], { in: helm, rot: [0, 0, (i * Math.PI) / 4], line: 0.014 })
  s.tube('#8a5a36', [0, 0, 0.01], [0.36, 0.03, 0.36], { in: helm, rot: [Math.PI / 2, 0, 0] })
  s.tube('#c98a4e', [0, 0, 0.03], [0.26, 0.03, 0.26], { in: helm, rot: [Math.PI / 2, 0, 0], line: 0 })
  s.ball('#ffd23e', [0, 0, 0.08], [0.08, 0.08, 0.05], { in: helm })
  s.tick((now) => (helm.rotation.z = Math.sin(now * 0.8) * 0.5))
  s.box('#7a4a2c', [2.8, 0.4, -2.45], [0.12, 0.42, 0.12])
  s.barrel(-3.7, -2.3, 0.36)
  s.crate(4.1, -2, 0.28)
  return s.finish({ fx: s.burst(['#ffffff', '#bfe8ff', '#7fd0ea'], 0, 0.6, -3.3, 4, 4.6, 0.1) })
}

export function spaceship() {
  const s = scene('#141430')
  s.sky(['#06051a', '#0a0822', '#100c2e', '#0a0822'])
  const stars = Array.from({ length: 34 }, (_, i) => s.box('#ffffff', [0, 0.9 + ((i * 0.73) % 2.6), -9 + (i % 3)], [0.05 + (i % 3) * 0.06, 0.018, 0.01], { glow: true }))
  s.tick((now) => stars.forEach((b, i) => (b.position.x = 7 - ((now * (2 + (i % 3) * 1.4) + i * 1.9) % 14))))
  const planet = s.at(0, 2.5, -10.5)
  s.ball('#ff9a6a', [0, 0, 0], [0.85, 0.85, 0.3], { in: planet, glow: true })
  s.ball('#ffd9a0', [0, 0.05, 0.1], [1.45, 0.14, 0.24], { in: planet, glow: true, rot: [0, 0, 0.3] })
  s.tick((now) => (planet.position.x = 6 - ((now * 0.12) % 12)))
  s.ground(s.kit.toon('#ffffff', s.checks('#8a94b8', '#7c86ac', 12)))
  // Window frame
  s.box('#a4aed0', [0, 0.45, -3], [7, 0.48, 0.1], { line: 0.03 })
  s.box('#a4aed0', [0, 3.75, -3], [7, 0.6, 0.1], { line: 0.03 })
  for (const x of [-4.1, -1.4, 1.4, 4.1]) s.box('#a4aed0', [x, 2, -3], [0.12, 1.3, 0.1], { line: 0.025 })
  s.box('#ff9a2e', [0, 0.72, -2.88], [7, 0.04, 0.01], { glow: true })
  // Consoles
  for (const x of [-2.9, 2.9]) {
    s.box('#5a6490', [x, 0.5, -2.2], [0.95, 0.5, 0.3], { line: 0.025 })
    s.box('#7a84b0', [x, 1.02, -2.15], [1, 0.05, 0.4], { rot: [0.3, 0, 0], line: 0.02 })
    for (let i = 0; i < 6; i++) s.ball(['#ff5f6a', '#ffe14d', '#7ef9a9', '#7fd6ff'][i % 4], [x - 0.7 + i * 0.28, 1.12, -2], [0.07, 0.05, 0.06], { glow: true, line: 0.014 })
  }
  s.box('#e8ecf8', [0, 0.85, -2.5], [0.5, 0.75, 0.12], { line: 0.03 })
  s.box('#ff9a2e', [0, 0.95, -2.36], [0.36, 0.5, 0.02], { line: 0 })
  s.box('#e8ecf8', [0, 0.42, -2.2], [0.5, 0.1, 0.36], { line: 0.025 })
  return s.finish({ ambient: '#bcc0f4', sun: '#f4f4ff' })
}

export function elevator() {
  const s = scene('#3c2e28')
  const wood = s.planks('#a87248', '#8c5a36', 4, 4)
  s.room('#b88456', s.checks('#d8d0c4', '#b4aca0', 14), '#d9a441', wood)
  // Sliding brass elevator doors in center
  s.box('#3a2c24', [0, 1.35, -3.08], [1.28, 1.35, 0.06], { line: 0.025 })
  const doorL = s.box('#d9a441', [-0.62, 1.35, -3.02], [0.6, 1.32, 0.04], { line: 0.02 })
  const doorR = s.box('#d9a441', [0.62, 1.35, -3.02], [0.6, 1.32, 0.04], { line: 0.02 })
  let openAt = -9
  s.tick((now) => {
    const t = now - openAt
    const k = t >= 0 && t < 2.2 ? Math.sin(Math.min(1, t / 2.2) * Math.PI) : 0
    doorL.position.x = -0.62 - k * 0.65
    doorR.position.x = 0.62 + k * 0.65
  })
  // Brass handrail
  s.tube('#ffd23e', [0, 0.88, -2.75], [0.04, 3.6, 0.04], { rot: [0, 0, Math.PI / 2], line: 0.014 })
  // Floor indicator arc lights
  const lamps = Array.from({ length: 5 }, (_, i) => s.ball('#ffe14d', [-0.72 + i * 0.36, 2.95, -2.96], [0.08, 0.08, 0.04], { glow: true, line: 0.014 }))
  s.tick((now) => lamps.forEach((l, i) => (l.visible = Math.floor(now * 1.1) % 5 === i)))
  s.sign('FLOOR: MAYBE', 0, 3.35, -3.04, 2.3, '#ffe14d', '#241a18', '#d9a441')
  const pop = s.burst(CONFETTI, 0, 1.4, -2.6, 3.2, 4, 0.09)
  return s.finish({ sun: '#ffe8c4', fx: (now) => { openAt = now; pop(now) } })
}

export function submarine() {
  const s = scene('#1c3a4c')
  s.room('#3c6a7a', s.checks('#4a5a68', '#3c4a58', 16), '#d9a441')
  // Giant yellow hull ribs + portholes with passing fish
  for (const x of [-3.6, 0, 3.6]) s.box('#2c4e5c', [x, 1.6, -3.05], [0.16, 1.8, 0.08], { line: 0.02 })
  for (const x of [-2.1, 2.1]) {
    s.tube('#d9a441', [x, 1.85, -3.08], [0.68, 0.06, 0.68], { rot: [Math.PI / 2, 0, 0], line: 0.025 })
    s.tube('#2a8fc0', [x, 1.85, -3.02], [0.56, 0.04, 0.56], { rot: [Math.PI / 2, 0, 0], glow: true, line: 0 })
  }
  const fish = s.ball('#ffb03a', [-2.1, 1.85, -2.98], [0.16, 0.1, 0.04], { glow: true, line: 0.012 })
  s.tick((now) => (fish.position.x = -2.1 + Math.sin(now * 1.3) * 0.28))
  // Pulsing sonar screen
  s.box('#142c24', [0, 1.55, -2.95], [0.7, 0.5, 0.06], { line: 0.025 })
  const ping = s.tube('#7ef9a9', [0, 1.55, -2.89], [0.32, 0.02, 0.32], { rot: [Math.PI / 2, 0, 0], glow: true, line: 0 })
  s.tick((now) => {
    const u = (now * 0.7) % 1
    ping.scale.set(0.1 + u * 0.9, 0.02, 0.1 + u * 0.9)
  })
  // Red valve wheel & periscope
  s.tube('#e23b4e', [-3.1, 1.1, -2.6], [0.28, 0.04, 0.28], { rot: [Math.PI / 2, 0, 0], line: 0.02 })
  s.tube('#c5d0d8', [3.2, 2.2, -2.5], [0.1, 1.4, 0.1], { line: 0.02 })
  s.sign('BLIP: FRIEND?', 0, 2.85, -3.04, 2.5, '#7ef9a9', '#142c24', '#d9a441')
  s.motes('#a8f4ff', 8, 0.045, 0.4, 3.6)
  return s.finish({ ambient: '#a8d8e8', sun: '#e0f8ff', fx: s.burst(['#7ef9a9', '#d8fbff', '#ffe14d'], 0, 1.75, -2.6, 3.4, 4.2, 0.1) })
}

export function airplane() {
  const s = scene('#d0e4f8')
  s.room('#f0ece8', '#5a6a8c', '#c8ccd8')
  // Overhead luggage bins
  s.box('#e2e0ec', [0, 2.95, -2.8], [9, 0.36, 0.4], { line: 0.022 })
  // Oval sky windows with drifting clouds
  const clouds = [-3.2, -1.6, 0, 1.6, 3.2].map((x) => {
    s.ball('#c8ccd8', [x, 1.72, -3.12], [0.46, 0.62, 0.06], { line: 0.02 })
    s.ball('#6db8f4', [x, 1.72, -3.06], [0.38, 0.52, 0.03], { glow: true, line: 0 })
    return s.ball('#ffffff', [x, 1.62, -3.02], [0.18, 0.09, 0.02], { glow: true, line: 0 })
  })
  s.tick((now) => clouds.forEach((c, i) => (c.position.x = [-3.2, -1.6, 0, 1.6, 3.2][i] + Math.sin(now * 0.6 + i) * 0.14)))
  // Blue seat backs
  for (const x of [-2.8, 0, 2.8]) {
    s.box('#4a72b0', [x, 0.62, -2.5], [0.72, 0.62, 0.2], { line: 0.022 })
    s.box('#ffffff', [x, 1.08, -2.42], [0.56, 0.14, 0.06], { line: 0.012 })
  }
  const lamp = s.sign('SNACK SOON', 0, 2.88, -2.32, 2.1, '#ffe14d', '#243054', '#7ef9e0')
  let shake = -9
  s.tick((now) => {
    const t = now - shake
    s.group.position.y = t >= 0 && t < 1.2 ? Math.sin(t * 28) * 0.08 * (1 - t / 1.2) : 0
    lamp.visible = Math.floor(now * 2) % 8 !== 7
  })
  const pop = s.burst(['#e2b878', '#ffe14d', '#ffffff', '#7ef9e0'], 0, 1.8, -2.3, 3.6, 4.2, 0.09)
  return s.finish({ sun: '#ffffff', fx: (now) => { shake = now; pop(now) } })
}

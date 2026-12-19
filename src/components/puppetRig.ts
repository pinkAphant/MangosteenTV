import * as THREE from 'three'
import type { Anim, CastMember, SetName } from '../engine/showScript'

// Everything here is a primitive with few segments and flat shading, so the
// puppets read as N64-era polygon people. The mouth is one hinged jaw: open or shut.
export interface Puppet {
  group: THREE.Group
  body: THREE.Group
  head: THREE.Group
  jaw: THREE.Object3D
  armL: THREE.Object3D
  armR: THREE.Object3D
  tail?: THREE.Object3D
  antennae: THREE.Object3D[]
  height: number
  dispose: () => void
}

type Geo = THREE.BufferGeometry

export function makePuppet(member: CastMember): Puppet {
  const owned: (Geo | THREE.Material | THREE.Texture)[] = []
  const mat = (color: string, extra: THREE.MeshLambertMaterialParameters = {}) => {
    const m = new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra })
    owned.push(m)
    return m
  }
  const add = (parent: THREE.Object3D, geo: Geo, material: THREE.Material, x = 0, y = 0, z = 0) => {
    owned.push(geo)
    const m = new THREE.Mesh(geo, material)
    m.position.set(x, y, z)
    parent.add(m)
    return m
  }
  const black = mat('#101015')
  const white = mat('#f4f0e6')
  const accentColor = member.accent ?? '#f2e2b8'
  const accent = mat(accentColor)
  const main = mat(member.color)
  const skin = mat(member.look === 'guy' ? '#f1b98a' : member.color)
  const mouthInside = new THREE.MeshBasicMaterial({ color: '#3a0710' })
  owned.push(mouthInside)

  const group = new THREE.Group()
  const body = new THREE.Group()
  group.add(body)
  const head = new THREE.Group()
  body.add(head)
  const jaw = new THREE.Group()
  head.add(jaw)
  const armL = new THREE.Group()
  const armR = new THREE.Group()
  body.add(armL, armR)
  const antennae: THREE.Object3D[] = []
  let tail: THREE.Object3D | undefined

  const eye = (parent: THREE.Object3D, x: number, y: number, z: number, r: number) => {
    add(parent, new THREE.SphereGeometry(r, 6, 4), white, x, y, z)
    add(parent, new THREE.BoxGeometry(r * 0.7, r * 0.9, r * 0.5), black, x, y, z + r * 0.8)
  }
  const arm = (g: THREE.Object3D, side: number, shoulderY: number, color: THREE.Material, w = 0.12, len = 0.5) => {
    g.position.set(side * (0.34 + w * 0.4), shoulderY, 0)
    add(g, new THREE.BoxGeometry(w, len, w), color, 0, -len / 2, 0)
    add(g, new THREE.SphereGeometry(w * 0.7, 6, 4), member.look === 'guy' ? skin : accent, 0, -len, 0)
  }

  let height = 1.7

  if (member.look === 'guy') {
    add(body, new THREE.BoxGeometry(0.58, 0.72, 0.34), main, 0, 0.78, 0)
    add(body, new THREE.BoxGeometry(0.1, 0.4, 0.04), accent, 0, 0.82, 0.18)
    add(body, new THREE.BoxGeometry(0.22, 0.5, 0.2), mat('#2a2f4a'), -0.14, 0.25, 0)
    add(body, new THREE.BoxGeometry(0.22, 0.5, 0.2), mat('#2a2f4a'), 0.14, 0.25, 0)
    add(body, new THREE.CylinderGeometry(0.08, 0.09, 0.12, 6), skin, 0, 1.2, 0)
    head.position.set(0, 1.46, 0)
    add(head, new THREE.SphereGeometry(0.28, 8, 6), skin)
    add(head, new THREE.ConeGeometry(0.06, 0.16, 4), skin, 0, -0.02, 0.3).rotation.x = Math.PI / 2
    eye(head, -0.1, 0.07, 0.23, 0.055)
    eye(head, 0.1, 0.07, 0.23, 0.055)
    add(head, new THREE.BoxGeometry(0.13, 0.025, 0.03), black, -0.1, 0.16, 0.25).rotation.z = 0.12
    add(head, new THREE.BoxGeometry(0.13, 0.025, 0.03), black, 0.1, 0.16, 0.25).rotation.z = -0.12
    const hair = mat(member.hair ?? '#2b1b12')
    add(head, new THREE.SphereGeometry(0.295, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.42), hair, 0, 0.03, -0.01)
    if (member.hair && member.glasses) add(head, new THREE.BoxGeometry(0.62, 0.3, 0.2), hair, 0, -0.08, -0.14)
    if (member.glasses) {
      for (const s of [-1, 1]) add(head, new THREE.TorusGeometry(0.075, 0.012, 4, 8), black, s * 0.1, 0.07, 0.27)
      add(head, new THREE.BoxGeometry(0.1, 0.012, 0.012), black, 0, 0.08, 0.28)
    }
    add(head, new THREE.BoxGeometry(0.22, 0.03, 0.18), mouthInside, 0, -0.14, 0.12)
    jaw.position.set(0, -0.12, 0.02)
    add(jaw, new THREE.BoxGeometry(0.3, 0.1, 0.26), skin, 0, -0.04, 0.1)
    arm(armL, -1, 1.06, main)
    arm(armR, 1, 1.06, main)
    height = 1.8
  } else if (member.look === 'frog') {
    // Kolmogorov frog: squat ball, two eye bumps, wide grin. Color and accent re-skin it.
    add(body, new THREE.SphereGeometry(0.36, 6, 4), main, 0, 0.46, 0).scale.set(1.2, 0.8, 1.05)
    add(body, new THREE.SphereGeometry(0.22, 6, 4), accent, 0, 0.38, 0.16).scale.set(1.15, 0.8, 0.7)
    for (const s of [-1, 1]) add(body, new THREE.BoxGeometry(0.18, 0.16, 0.24), main, s * 0.28, 0.1, 0.06)
    head.position.set(0, 0.9, 0.04)
    add(head, new THREE.SphereGeometry(0.3, 6, 4), main).scale.set(1.15, 0.82, 1)
    for (const s of [-1, 1]) eye(head, s * 0.16, 0.24, 0.08, 0.1)
    add(head, new THREE.BoxGeometry(0.42, 0.04, 0.16), mouthInside, 0, -0.1, 0.2)
    jaw.position.set(0, -0.1, 0.1)
    add(jaw, new THREE.BoxGeometry(0.46, 0.08, 0.2), accent, 0, -0.03, 0.12)
    arm(armL, -1, 0.6, main, 0.1, 0.32)
    arm(armR, 1, 0.6, main, 0.1, 0.32)
    height = 1.35
  } else if (member.look === 'toad') {
    // Kolmogorov toad: wider and flatter than the frog, three wart boxes, side eyes.
    add(body, new THREE.SphereGeometry(0.4, 6, 4), main, 0, 0.42, 0).scale.set(1.3, 0.68, 1.1)
    add(body, new THREE.SphereGeometry(0.24, 6, 4), accent, 0, 0.34, 0.16).scale.set(1.2, 0.65, 0.65)
    for (const [x, y, z] of [[-0.16, 0.58, 0.1], [0.18, 0.54, 0.14], [0.0, 0.64, -0.08]] as const) {
      add(body, new THREE.BoxGeometry(0.08, 0.06, 0.08), accent, x, y, z)
    }
    for (const s of [-1, 1]) add(body, new THREE.BoxGeometry(0.2, 0.12, 0.22), main, s * 0.32, 0.08, 0.04)
    head.position.set(0, 0.82, 0.06)
    add(head, new THREE.SphereGeometry(0.32, 6, 4), main).scale.set(1.28, 0.68, 1.05)
    for (const s of [-1, 1]) eye(head, s * 0.26, 0.1, 0.16, 0.075)
    add(head, new THREE.BoxGeometry(0.46, 0.035, 0.14), mouthInside, 0, -0.12, 0.2)
    jaw.position.set(0, -0.11, 0.1)
    add(jaw, new THREE.BoxGeometry(0.5, 0.08, 0.18), accent, 0, -0.03, 0.1)
    arm(armL, -1, 0.54, main, 0.11, 0.28)
    arm(armR, 1, 0.54, main, 0.11, 0.28)
    height = 1.28
  } else if (member.look === 'bunny') {
    // Kolmogorov bunny: oval, two tall ear boxes, buck teeth, puff tail.
    add(body, new THREE.SphereGeometry(0.3, 6, 4), main, 0, 0.7, 0).scale.set(1, 1.2, 0.9)
    add(body, new THREE.SphereGeometry(0.18, 6, 4), accent, 0, 0.58, 0.16)
    for (const s of [-1, 1]) add(body, new THREE.BoxGeometry(0.16, 0.36, 0.18), main, s * 0.14, 0.2, 0)
    head.position.set(0, 1.28, 0.02)
    add(head, new THREE.SphereGeometry(0.26, 6, 4), main)
    add(head, new THREE.BoxGeometry(0.1, 0.08, 0.08), accent, 0, -0.04, 0.26)
    eye(head, -0.1, 0.06, 0.2, 0.055)
    eye(head, 0.1, 0.06, 0.2, 0.055)
    for (const s of [-1, 1]) add(head, new THREE.BoxGeometry(0.1, 0.62, 0.06), main, s * 0.12, 0.46, -0.02).rotation.z = s * 0.12
    add(head, new THREE.BoxGeometry(0.16, 0.025, 0.12), mouthInside, 0, -0.14, 0.16)
    jaw.position.set(0, -0.12, 0.08)
    add(jaw, new THREE.BoxGeometry(0.18, 0.06, 0.14), accent, 0, -0.02, 0.1)
    add(jaw, new THREE.BoxGeometry(0.08, 0.07, 0.04), white, 0, -0.01, 0.16)
    tail = new THREE.Group()
    tail.position.set(0, 0.48, -0.22)
    add(tail, new THREE.SphereGeometry(0.1, 5, 4), accent)
    body.add(tail)
    arm(armL, -1, 0.92, main, 0.1, 0.4)
    arm(armR, 1, 0.92, main, 0.1, 0.4)
    height = 2.05
  } else if (member.look === 'cat') {
    // Kolmogorov cat: box body, two cone ears, two whiskers, one tail stick.
    add(body, new THREE.BoxGeometry(0.5, 0.7, 0.34), main, 0, 0.78, 0)
    add(body, new THREE.BoxGeometry(0.28, 0.42, 0.05), accent, 0, 0.74, 0.18)
    for (const s of [-1, 1]) add(body, new THREE.BoxGeometry(0.16, 0.48, 0.16), main, s * 0.13, 0.24, 0)
    head.position.set(0, 1.4, 0)
    add(head, new THREE.SphereGeometry(0.27, 6, 4), main)
    add(head, new THREE.BoxGeometry(0.16, 0.1, 0.14), accent, 0, -0.06, 0.26)
    eye(head, -0.1, 0.07, 0.22, 0.055)
    eye(head, 0.1, 0.07, 0.22, 0.055)
    for (const s of [-1, 1]) {
      add(head, new THREE.ConeGeometry(0.1, 0.28, 4), main, s * 0.16, 0.28, -0.02).rotation.z = s * -0.25
      add(head, new THREE.BoxGeometry(0.22, 0.012, 0.012), black, s * 0.22, -0.06, 0.28).rotation.z = s * -0.1
    }
    add(head, new THREE.BoxGeometry(0.16, 0.025, 0.12), mouthInside, 0, -0.13, 0.18)
    jaw.position.set(0, -0.12, 0.1)
    add(jaw, new THREE.BoxGeometry(0.18, 0.06, 0.14), accent, 0, -0.02, 0.08)
    tail = new THREE.Group()
    tail.position.set(0.04, 0.52, -0.18)
    add(tail, new THREE.BoxGeometry(0.06, 0.06, 0.55), main, 0, 0.18, -0.22).rotation.x = 0.85
    body.add(tail)
    arm(armL, -1, 1.02, main, 0.1, 0.46)
    arm(armR, 1, 1.02, main, 0.1, 0.46)
    height = 1.85
  } else if (member.look === 'dog') {
    add(body, new THREE.BoxGeometry(0.6, 0.74, 0.4), main, 0, 0.8, 0)
    add(body, new THREE.BoxGeometry(0.36, 0.5, 0.05), accent, 0, 0.78, 0.21)
    for (const s of [-1, 1]) add(body, new THREE.BoxGeometry(0.2, 0.5, 0.2), main, s * 0.15, 0.25, 0)
    head.position.set(0, 1.46, 0)
    add(head, new THREE.SphereGeometry(0.3, 8, 6), main)
    add(head, new THREE.BoxGeometry(0.26, 0.17, 0.3), accent, 0, -0.07, 0.3)
    add(head, new THREE.SphereGeometry(0.055, 6, 4), black, 0, 0.03, 0.46)
    eye(head, -0.12, 0.1, 0.24, 0.06)
    eye(head, 0.12, 0.1, 0.24, 0.06)
    for (const s of [-1, 1]) {
      const ear = add(head, new THREE.BoxGeometry(0.13, 0.38, 0.07), mat('#6b4423'), s * 0.3, 0.02, -0.02)
      ear.rotation.z = s * 0.35
    }
    add(head, new THREE.BoxGeometry(0.2, 0.03, 0.22), mouthInside, 0, -0.17, 0.3)
    jaw.position.set(0, -0.15, 0.17)
    add(jaw, new THREE.BoxGeometry(0.23, 0.06, 0.26), accent, 0, -0.02, 0.1)
    add(jaw, new THREE.BoxGeometry(0.11, 0.035, 0.14), mat('#e0627d'), 0, 0.02, 0.1)
    tail = new THREE.Group()
    tail.position.set(0, 0.5, -0.2)
    add(tail, new THREE.BoxGeometry(0.07, 0.07, 0.4), main, 0, 0.1, -0.2).rotation.x = 0.5
    body.add(tail)
    arm(armL, -1, 1.06, main)
    arm(armR, 1, 1.06, main)
    height = 1.8
  } else {
    // bug: bean body, huge eyes, antennae, wings, little mandible
    add(body, new THREE.SphereGeometry(0.36, 8, 6), main, 0, 0.62, 0).scale.set(1, 1.15, 0.9)
    add(body, new THREE.SphereGeometry(0.27, 8, 5), accent, 0, 0.5, -0.3)
    for (const [i, y] of [0.35, 0.5, 0.65].entries()) {
      for (const s of [-1, 1]) {
        const leg = add(body, new THREE.CylinderGeometry(0.02, 0.02, 0.4, 4), black, s * 0.38, y - 0.18 - i * 0.04, 0.05 * (i - 1))
        leg.rotation.z = s * 0.9
      }
    }
    for (const s of [-1, 1]) {
      const wing = add(
        body,
        new THREE.BoxGeometry(0.5, 0.02, 0.26),
        mat(accentColor, { transparent: true, opacity: 0.62, emissive: accentColor, emissiveIntensity: 0.12 }),
        s * 0.32, 0.98, -0.2,
      )
      wing.rotation.z = s * -0.5
      wing.rotation.y = s * 0.3
    }
    head.position.set(0, 1.15, 0.06)
    add(head, new THREE.SphereGeometry(0.28, 8, 6), main)
    for (const s of [-1, 1]) {
      eye(head, s * 0.14, 0.1, 0.18, 0.115)
      const ant = new THREE.Group()
      ant.position.set(s * 0.1, 0.24, 0.05)
      add(ant, new THREE.CylinderGeometry(0.012, 0.012, 0.34, 4), black, s * 0.08, 0.17, 0).rotation.z = s * -0.4
      add(ant, new THREE.SphereGeometry(0.04, 5, 4), accent, s * 0.16, 0.34, 0)
      head.add(ant)
      antennae.push(ant)
    }
    add(head, new THREE.BoxGeometry(0.2, 0.03, 0.16), mouthInside, 0, -0.14, 0.14)
    jaw.position.set(0, -0.12, 0.08)
    add(jaw, new THREE.BoxGeometry(0.22, 0.07, 0.17), black, 0, -0.02, 0.1)
    arm(armL, -1, 0.7, black, 0.07, 0.36)
    arm(armR, 1, 0.7, black, 0.07, 0.36)
    height = 1.5
  }

  group.scale.setScalar(member.scale ?? 1)
  return {
    group, body, head, jaw, armL, armR, tail, antennae,
    height: height * (member.scale ?? 1),
    dispose: () => owned.forEach((o) => o.dispose()),
  }
}

// Animation offsets. Called every broadcast tick with seconds since the act began.
export function animatePuppet(p: Puppet, anim: Anim | null, t: number, speaking: boolean, now: number) {
  p.body.position.y = 0
  p.body.rotation.set(0, 0, 0)
  p.head.rotation.set(0, 0, 0)
  p.armL.rotation.set(0, 0, 0)
  p.armR.rotation.set(0, 0, 0)
  p.group.rotation.y = 0
  if (speaking) {
    p.head.rotation.x = Math.sin(now * 9) * 0.05
    p.head.rotation.y = Math.sin(now * 3.1) * 0.12
    p.armR.rotation.z = -0.2 + Math.sin(now * 7) * 0.1
  } else {
    p.body.position.y = Math.abs(Math.sin(now * 1.7)) * 0.01
    p.head.rotation.z = Math.sin(now * 0.9) * 0.03
  }
  if (p.tail) p.tail.rotation.y = Math.sin(now * (speaking ? 14 : 6)) * 0.5
  p.antennae.forEach((a, i) => (a.rotation.z = Math.sin(now * 4 + i * 2) * 0.18))
  if (!anim) return
  const u = Math.min(1, t / 0.8)
  switch (anim) {
    case 'nod': p.head.rotation.x = Math.sin(u * Math.PI * 4) * 0.35; break
    case 'shrug':
      p.armL.rotation.z = p.armR.rotation.z = Math.sin(u * Math.PI) * 0.9
      p.armL.rotation.z *= -1
      p.body.position.y = Math.sin(u * Math.PI) * 0.04
      break
    case 'bonk':
      p.head.rotation.x = u < 0.35 ? -0.5 * (u / 0.35) : -0.5 + 1.1 * Math.min(1, (u - 0.35) / 0.15) * (1 - Math.max(0, (u - 0.5) * 2))
      p.armR.rotation.x = -2.6 * Math.sin(u * Math.PI)
      break
    case 'hop': p.body.position.y = Math.abs(Math.sin(u * Math.PI * 2)) * 0.45; break
    case 'spin': p.group.rotation.y = u * Math.PI * 2; break
    case 'wiggle': p.body.rotation.z = Math.sin(u * Math.PI * 8) * 0.18; break
    case 'wave':
      p.armR.rotation.z = -1.35 + Math.sin(u * Math.PI * 6) * 0.4
      p.armR.rotation.x = -0.25
      break
  }
}

// ---- sets --------------------------------------------------------------------------
function pixelTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat = false) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const tex = new THREE.CanvasTexture(canvas)
  tex.magFilter = tex.minFilter = THREE.NearestFilter
  tex.colorSpace = THREE.SRGBColorSpace
  tex.generateMipmaps = false
  if (repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  return tex
}

export function makeSet(name: SetName): { group: THREE.Group; background: string; fog: string; dispose: () => void } {
  const owned: { dispose: () => void }[] = []
  const group = new THREE.Group()
  const mesh = (geo: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) => {
    owned.push(geo, material)
    const m = new THREE.Mesh(geo, material)
    m.position.set(x, y, z)
    group.add(m)
    return m
  }
  const lam = (color: string) => new THREE.MeshLambertMaterial({ color, flatShading: true })
  const basic = (color: string) => new THREE.MeshBasicMaterial({ color })

  if (name === 'yard') {
    const grass = pixelTexture(32, 32, (c) => {
      c.fillStyle = '#4c9a3f'
      c.fillRect(0, 0, 32, 32)
      for (let i = 0; i < 90; i++) {
        c.fillStyle = i % 3 ? '#3f8a35' : '#66b34f'
        c.fillRect((i * 13) % 32, (i * 29) % 32, 2, 1)
      }
    }, true)
    grass.repeat.set(10, 10)
    owned.push(grass)
    mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshLambertMaterial({ map: grass }), 0, 0, -4).rotation.x = -Math.PI / 2
    const sky = pixelTexture(8, 64, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 64)
      g.addColorStop(0, '#4f8fe8')
      g.addColorStop(1, '#bfe6ff')
      c.fillStyle = g
      c.fillRect(0, 0, 8, 64)
    })
    owned.push(sky)
    mesh(new THREE.PlaneGeometry(40, 16), new THREE.MeshBasicMaterial({ map: sky, fog: false }), 0, 7, -12)
    const planks = lam('#f6f1e2')
    for (let i = -8; i <= 8; i++) {
      const plank = mesh(new THREE.BoxGeometry(0.34, 1.3 + (i % 3) * 0.06, 0.08), planks, i * 0.42, 0.65, -2.4)
      plank.rotation.z = (i % 2) * 0.01
    }
    mesh(new THREE.BoxGeometry(7.2, 0.1, 0.1), planks, 0, 0.45, -2.3)
    mesh(new THREE.BoxGeometry(7.2, 0.1, 0.1), planks, 0, 1.0, -2.3)
    const sun = mesh(new THREE.IcosahedronGeometry(0.7, 0), basic('#fff07a'), 3, 3.6, -8)
    sun.name = 'sun'
    mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.6, 6), lam('#7a4b26'), -5, 0.8, -4)
    mesh(new THREE.IcosahedronGeometry(1.1, 0), lam('#2f8f3e'), -5, 2.2, -4)
    mesh(new THREE.BoxGeometry(1, 0.9, 1), lam('#c0392b'), 3.4, 0.45, -3.4)
    mesh(new THREE.ConeGeometry(0.85, 0.6, 4), lam('#7b2a20'), 3.4, 1.2, -3.4).rotation.y = Math.PI / 4
    mesh(new THREE.BoxGeometry(0.34, 0.34, 0.05), basic('#101015'), 3.4, 0.35, -2.88)
    return { group, background: '#bfe6ff', fog: '#bfe6ff', dispose: () => owned.forEach((o) => o.dispose()) }
  }

  if (name === 'alley') {
    const bricks = pixelTexture(32, 32, (c) => {
      c.fillStyle = '#6a3a32'
      c.fillRect(0, 0, 32, 32)
      c.fillStyle = '#8a4a3e'
      for (let y = 0; y < 32; y += 8) {
        for (let x = (y / 8) % 2 ? 0 : 8; x < 32; x += 16) c.fillRect(x, y + 1, 14, 6)
      }
    }, true)
    bricks.repeat.set(6, 3)
    owned.push(bricks)
    const ground = pixelTexture(16, 16, (c) => {
      c.fillStyle = '#3a3a42'
      c.fillRect(0, 0, 16, 16)
      c.fillStyle = '#2c2c34'
      for (let i = 0; i < 18; i++) c.fillRect((i * 5) % 16, (i * 9) % 16, 2, 1)
    }, true)
    ground.repeat.set(8, 8)
    owned.push(ground)
    mesh(new THREE.PlaneGeometry(24, 18), new THREE.MeshLambertMaterial({ map: ground }), 0, 0, -2).rotation.x = -Math.PI / 2
    mesh(new THREE.PlaneGeometry(16, 6), new THREE.MeshLambertMaterial({ map: bricks }), 0, 3, -4.2)
    mesh(new THREE.BoxGeometry(1.4, 1.1, 1.1), lam('#3d6b3a'), -3.2, 0.55, -2.6)
    mesh(new THREE.BoxGeometry(1.5, 0.08, 1.2), lam('#2a4a28'), -3.2, 1.14, -2.6)
    mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.7, 5), lam('#6a6a72'), 3.1, 0.35, -2.4)
    mesh(new THREE.BoxGeometry(0.7, 0.45, 0.5), lam('#c4a06a'), 2.2, 0.22, -2.8)
    // In front of the brick wall (z=-4.2) so the wide and close-up cameras can see it.
    const moon = mesh(new THREE.IcosahedronGeometry(0.45, 0), basic('#f4f0c8'), -2.6, 3.55, -3.55)
    moon.name = 'sun'
    return { group, background: '#1a1830', fog: '#1a1830', dispose: () => owned.forEach((o) => o.dispose()) }
  }

  // desk: news set
  const wall = pixelTexture(64, 32, (c) => {
    c.fillStyle = '#1d1550'
    c.fillRect(0, 0, 64, 32)
    c.fillStyle = '#2d2380'
    for (let x = 0; x < 64; x += 8) c.fillRect(x, 0, 1, 32)
    c.fillStyle = '#ffcf5a'
    for (let i = 0; i < 24; i++) c.fillRect((i * 17) % 64, 18 + ((i * 7) % 12), 2, 2)
    c.fillStyle = '#0b0828'
    for (let x = 0; x < 64; x += 7) c.fillRect(x, 20 - ((x * 5) % 9), 6, 12)
  })
  owned.push(wall)
  mesh(new THREE.PlaneGeometry(9, 4.5), new THREE.MeshBasicMaterial({ map: wall }), 0, 2.2, -2.6)
  const desk = mesh(new THREE.BoxGeometry(5.4, 0.9, 0.8), lam('#6d4a8e'), 0, 0.45, 0.62)
  desk.name = 'desk'
  mesh(new THREE.BoxGeometry(5.5, 0.06, 0.9), lam('#d9c7ef'), 0, 0.93, 0.62)
  mesh(new THREE.BoxGeometry(1.4, 0.34, 0.03), lam('#ffcf5a'), 0, 0.5, 1.03)
  const mango = mesh(new THREE.IcosahedronGeometry(0.45, 0), lam('#ff9a2e'), 0, 3.0, -2.2)
  mango.name = 'sun'
  const floor = mesh(new THREE.PlaneGeometry(12, 10), lam('#2a2447'), 0, 0, 1)
  floor.rotation.x = -Math.PI / 2
  return { group, background: '#0b0828', fog: '#0b0828', dispose: () => owned.forEach((o) => o.dispose()) }
}

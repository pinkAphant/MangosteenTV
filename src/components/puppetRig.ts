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

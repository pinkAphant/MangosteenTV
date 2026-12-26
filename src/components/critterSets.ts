import * as THREE from 'three'
import type { SetName } from '../engine/showScript'
import { INK, ToonKit } from './critterRig'

export interface Mark { x: number; y: number; z: number; ry: number }

export interface StageSet {
  group: THREE.Group
  background: string
  fog: string
  /** Light colors. Left out, the show uses the normal daylight. */
  ambient?: string
  sun?: string
  /** Where cast member i of n stands. Left out, they line up side by side. */
  marks?: (i: number, n: number) => Mark
  /** The cast walks on the spot while the scenery moves. */
  walk?: boolean
  /** The scene's one party trick, fired by an `fx` cue. */
  fx?: (now: number) => void
  /** Small loops: ripples, flames. Called once per broadcast frame. */
  tick?: (now: number) => void
  dispose: () => void
}

type Paint = (c: CanvasRenderingContext2D) => void

// Shared stage tools: painted theatrical cyclorama skies, shadow-receiving floors, and crisp textures.
export function stage(fog: string) {
  const kit = new ToonKit()
  const group = new THREE.Group()
  const paint = (w: number, h: number, draw: Paint, repeat?: [number, number]) => {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    draw(canvas.getContext('2d')!)
    const tex = kit.own(new THREE.CanvasTexture(canvas))
    tex.magFilter = THREE.LinearFilter
    tex.minFilter = THREE.LinearMipmapLinearFilter
    tex.generateMipmaps = true
    tex.colorSpace = THREE.SRGBColorSpace
    if (repeat) {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping
      tex.repeat.set(...repeat)
    }
    return tex
  }
  const plane = (w: number, h: number, material: THREE.Material, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(kit.own(new THREE.PlaneGeometry(w, h)), material)
    m.position.set(x, y, z)
    if (!(material instanceof THREE.MeshBasicMaterial)) m.receiveShadow = true
    group.add(m)
    return m
  }
  const floor = (material: THREE.Material, y = 0) => {
    const m = plane(44, 30, material, 0, y, -3)
    m.rotation.x = -Math.PI / 2
    m.receiveShadow = true
    return m
  }
  // Smooth painterly cyclorama sky with horizon glow and soft atmospheric cloud wisps.
  const sky = (bands: string[], extra?: Paint) => {
    const map = paint(256, 128, (c) => {
      const grad = c.createLinearGradient(0, 0, 0, 128)
      if (bands.length <= 1) {
        grad.addColorStop(0, bands[0] ?? fog)
        grad.addColorStop(1, bands[0] ?? fog)
      } else {
        bands.forEach((b, i) => grad.addColorStop(i / (bands.length - 1), b))
      }
      c.fillStyle = grad
      c.fillRect(0, 0, 256, 128)
      // Subtle painted atmospheric grain & distant wispy cloud strata
      for (let i = 0; i < 14; i++) {
        const cx = ((i * 53 + 17) % 256)
        const cy = 18 + ((i * 29) % 72)
        const rw = 24 + (i % 4) * 16
        const rh = 4 + (i % 3) * 3
        c.fillStyle = 'rgba(255, 250, 240, 0.065)'
        c.beginPath()
        c.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2)
        c.fill()
      }
      // Subtle horizon atmospheric bloom
      const glow = c.createLinearGradient(0, 82, 0, 128)
      glow.addColorStop(0, 'rgba(255,255,255,0)')
      glow.addColorStop(1, 'rgba(255,244,224,0.16)')
      c.fillStyle = glow
      c.fillRect(0, 82, 256, 46)
      if (extra) {
        c.save()
        c.scale(2, 2)
        extra(c)
        c.restore()
      }
    })
    plane(42, 17, kit.own(new THREE.MeshBasicMaterial({ map, fog: false })), 0, 6.8, -13)
  }
  const done = (extra: Partial<StageSet> = {}): StageSet => ({ group, background: fog, fog, dispose: () => kit.dispose(), ...extra })
  return { kit, group, paint, plane, floor, sky, done }
}

function pond(): StageSet {
  const { kit, group, floor, sky, done } = stage('#ffc9a8')
  sky(['#4f63c8', '#837ed8', '#c094dc', '#f0a6c4', '#ffc0a6', '#ffe0a8'])
  const water = kit.mat('#2f9db0', 'gloss')
  water.roughness = 0.2
  water.metalness = 0.14
  floor(water, -0.12)
  const sun = kit.part(group, 'ball', kit.glow('#fff4b8', 1.1), [-2.6, 3.1, -11], [1, 1, 0.6], { shadow: false })
  sun.name = 'sun'
  for (const [x, w] of [[-8, 4.2], [-2, 5.2], [5, 5.6], [10, 4.2]]) {
    kit.part(group, 'rock', kit.mat('#479168', 'ground'), [x, -0.25, -10], [w, 1.55, 1.3], { shadow: false })
  }

  // Giant sculpted lily pad with radiating leaf veins
  const pad = new THREE.Mesh(kit.own(new THREE.CylinderGeometry(3.5, 3.5, 0.1, 32, 1, false, 2.75, Math.PI * 2 - 0.4)), kit.mat('#4fa846', 'felt'))
  pad.position.set(0, -0.05, 0)
  pad.scale.z = 0.62
  pad.receiveShadow = true
  group.add(pad)
  for (let i = 0; i < 9; i++) {
    const t = (i / 9) * Math.PI * 2
    kit.part(group, 'box', kit.mat('#74c45c', 'felt'), [Math.cos(t) * 1.7, 0.004, Math.sin(t) * 1.05], [1.4, 0.004, 0.02], { rot: [0, -Math.atan2(Math.sin(t) * 0.62, Math.cos(t)), 0], shadow: false })
  }
  for (const [x, z, r] of [[-4.6, -3.2, 0.8], [4.3, -2.8, 1], [2.1, -4.6, 0.7], [-1.9, -5, 0.6]]) {
    kit.part(group, 'tube', kit.mat('#429640', 'felt'), [x, -0.08, z], [r, 0.03, r * 0.8], { shadow: false })
  }
  // Sculpted lotuses
  for (const [x, z] of [[4.3, -2.8], [-1.9, -5]]) {
    for (let i = 0; i < 6; i++) {
      const t = (i / 6) * Math.PI * 2
      kit.part(group, 'egg', kit.mat('#f888b2', 'cloth'), [x + Math.cos(t) * 0.17, 0.12, z + Math.sin(t) * 0.17], [0.13, 0.2, 0.08], { rot: [0, -t, -0.5] })
    }
    kit.part(group, 'ball', kit.mat('#ffe048', 'wool'), [x, 0.16, z], [0.1, 0.08, 0.1])
  }
  // Swaying cattails
  const reeds: THREE.Group[] = []
  for (const [x, z, h] of [[-3.5, -2.4, 1.1], [-3.1, -2.9, 0.85], [-4, -2.9, 0.95], [3.2, -3.4, 1], [3.7, -3.8, 0.8]]) {
    const g = new THREE.Group()
    g.position.set(x, 0, z)
    group.add(g)
    kit.part(g, 'tube', kit.mat('#3a8244', 'wood'), [0, h, 0], [0.03, h, 0.03])
    kit.part(g, 'capsule', kit.mat('#724022', 'wool'), [0, h * 1.95, 0], [0.095, 0.22, 0.095])
    reeds.push(g)
  }
  const rings = [[-3.1, 1.1], [3.6, 0.2], [0.6, -3.4]].map(([x, z]) => {
    const ring = new THREE.Mesh(kit.own(new THREE.RingGeometry(0.92, 1, 28)), kit.flat('#a8eeef'))
    ring.rotation.x = -Math.PI / 2
    ring.position.set(x, -0.105, z)
    group.add(ring)
    return ring
  })
  return done({
    tick: (now) => {
      rings.forEach((ring, i) => {
        const u = (now * 0.3 + i / 3) % 1
        ring.scale.setScalar(0.1 + u * 0.9)
        ring.visible = u < 0.85
      })
      reeds.forEach((r, i) => (r.rotation.z = Math.sin(now * 1.3 + i * 1.7) * 0.05))
    },
  })
}

function camp(): StageSet {
  const { kit, group, floor, sky, done } = stage('#1c2552')
  sky(['#0a0e30', '#121842', '#1c2552', '#2c376c'], (c) => {
    for (let i = 0; i < 85; i++) {
      c.fillStyle = i % 5 ? '#b9c6ff' : '#ffffff'
      const r = i % 7 === 0 ? 1.5 : 1
      c.fillRect((i * 37) % 128, (i * 23) % 58, r, r)
    }
  })
  floor(kit.mat('#376046', 'ground'))
  const moon = kit.part(group, 'ball', kit.glow('#fff6d2', 1.1), [3.4, 3.7, -11], [0.9, 0.9, 0.5], { shadow: false })
  moon.name = 'sun'
  const trees: THREE.Group[] = []
  for (const [x, z, h] of [[-5.2, -5, 1.5], [-3.4, -6.4, 1.8], [-1.2, -7.5, 1.5], [1.4, -7, 1.7], [4.9, -6.5, 1.9], [6.4, -4.8, 1.4]]) {
    const g = new THREE.Group()
    g.position.set(x, 0, z)
    group.add(g)
    kit.part(g, 'tube', kit.mat('#583726', 'wood'), [0, 0.32, 0], [0.16, 0.32, 0.16])
    for (const i of [0, 1, 2]) {
      kit.part(g, 'cone', kit.mat(i % 2 ? '#2c7256' : '#235e47', 'felt'), [0, h * (0.65 + i * 0.5), 0], [h * (0.62 - i * 0.14), h * 0.42, h * (0.62 - i * 0.14)])
    }
    trees.push(g)
  }
  // Canvas tent with warm glowing interior
  const tent = new THREE.Mesh(kit.own(new THREE.ConeGeometry(1.38, 1.75, 4)), kit.mat('#e87e34', 'cloth'))
  tent.position.set(3.1, 0.87, -3.6)
  tent.rotation.y = Math.PI / 4 - 0.2
  tent.castShadow = true
  tent.receiveShadow = true
  group.add(tent)
  kit.part(group, 'cone', kit.glow('#ffcf78', 0.65), [2.96, 0.45, -2.78], [0.34, 0.46, 0.1], { rot: [-0.45, -0.2, 0], shadow: false })
  for (const [x, z, r] of [[-3, -1.7, 0.3], [0, -2.2, 0]]) {
    kit.part(group, 'tube', kit.mat('#7e4e2e', 'wood'), [x, 0.2, z], [0.2, 0.85, 0.2], { rot: [0, r, Math.PI / 2] })
  }
  // Campfire with stone ring, glowing embers, flames & rising sparks
  const fire = new THREE.Group()
  fire.position.set(0.72, 0, 1.15)
  group.add(fire)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    kit.part(fire, 'rock', kit.mat('#6e7080', 'stone'), [Math.cos(a) * 0.29, 0.05, Math.sin(a) * 0.26], [0.08, 0.06, 0.08])
  }
  for (let i = 0; i < 3; i++) kit.part(fire, 'tube', kit.mat('#623820', 'wood'), [0, 0.05, 0], [0.045, 0.26, 0.045], { rot: [Math.PI / 2, 0, (i * Math.PI) / 3] })
  const flames = [['#ff5e22', 0.17, 0.24], ['#ffb228', 0.12, 0.17], ['#fff4a8', 0.065, 0.1]].map(([col, w, h], i) =>
    kit.part(fire, 'cone', kit.glow(col as string, 1.25), [0, 0.08 + (h as number), i * 0.04], [w as number, h as number, w as number], { shadow: false }))
  const sparks = Array.from({ length: 6 }, () => kit.part(fire, 'ball', kit.glow('#ffd258', 1.3), [0, 0.4, 0], [0.022, 0.022, 0.022], { shadow: false }))
  const fireLight = new THREE.PointLight('#ff9a40', 1.6, 6.5, 1.6)
  fireLight.position.set(0, 0.55, 0)
  fire.add(fireLight)
  const heights = flames.map((f) => f.scale.y)
  return done({
    ambient: '#9ea2ee',
    sun: '#ffd4a0',
    tick: (now) => {
      flames.forEach((f, i) => {
        f.scale.y = heights[i] * (1 + Math.sin(now * (11 + i * 4) + i) * 0.18)
        f.position.y = 0.08 + f.scale.y
        f.position.x = Math.sin(now * (7 + i * 3)) * 0.016
      })
      fireLight.intensity = 1.45 + Math.sin(now * 13) * 0.28
      sparks.forEach((sp, i) => {
        const u = (now * 0.65 + i * 0.17) % 1
        sp.position.set(Math.sin(now * 3 + i * 2) * 0.18, 0.2 + u * 1.4, Math.cos(now * 2.5 + i) * 0.14)
        sp.scale.setScalar((1 - u) * 0.028)
      })
      trees.forEach((t, i) => (t.rotation.z = Math.sin(now * 0.7 + i) * 0.015))
    },
  })
}

function counter(): StageSet {
  const { kit, group, paint, plane, floor, done } = stage('#1f6d78')
  const checks = paint(64, 64, (c) => {
    c.fillStyle = '#f2ead8'
    c.fillRect(0, 0, 64, 64)
    c.fillStyle = '#84c6c0'
    c.fillRect(0, 0, 32, 32)
    c.fillRect(32, 32, 32, 32)
    c.strokeStyle = 'rgba(40,56,64,0.22)'
    c.lineWidth = 2
    c.strokeRect(1, 1, 30, 30)
    c.strokeRect(33, 33, 30, 30)
  }, [22, 15])
  floor(kit.mat('#ffffff', 'stone', checks))
  plane(16, 6, kit.mat('#44aca8', 'plaster'), 0, 3, -3.2)
  const goods = ['#dc3648', '#f6c232', '#f4ead8', '#6454d8', '#f688b0', '#50a648']
  for (const [row, y] of [1.15, 1.95].entries()) {
    kit.part(group, 'bevelBox', kit.mat('#ecd8b0', 'wood'), [-1.6, y, -2.9], [2.1, 0.045, 0.25])
    for (let i = 0; i < 9; i++) {
      const h = 0.14 + ((i * 5 + row * 3) % 4) * 0.04
      kit.part(group, (i + row) % 3 ? 'bevelBox' : 'tube', kit.mat(goods[(i * 2 + row) % goods.length], 'gloss'), [-3.4 + i * 0.45, y + 0.045 + h, -2.9], [0.13, h, 0.12])
    }
  }
  const neon = paint(192, 64, (c) => {
    c.fillStyle = '#200e34'
    c.fillRect(0, 0, 192, 64)
    c.strokeStyle = '#ff5fa2'
    c.lineWidth = 4
    c.strokeRect(5, 5, 182, 54)
    c.font = 'bold 34px "Courier New", monospace'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#7ef9e0'
    c.fillText('OPEN-ISH', 96, 34)
  })
  plane(2.1, 0.7, kit.own(new THREE.MeshBasicMaterial({ map: neon })), 2, 2.45, -3.1)

  kit.part(group, 'bevelBox', kit.mat('#cf3c48', 'wood'), [-1.3, 0.42, 0], [1.6, 0.42, 0.36])
  kit.part(group, 'bevelBox', kit.mat('#e4ecf0', 'stone'), [-1.3, 0.87, 0], [1.68, 0.045, 0.42])
  const till = new THREE.Group()
  till.position.set(-0.35, 0.91, -0.02)
  till.rotation.y = 0.25
  group.add(till)
  kit.part(till, 'bevelBox', kit.mat('#6656d6', 'metal'), [0, 0.08, 0], [0.27, 0.08, 0.22])
  kit.part(till, 'bevelBox', kit.mat('#8274e8', 'metal'), [0, 0.22, -0.04], [0.23, 0.08, 0.14], { rot: [0.5, 0, 0] })
  for (let i = 0; i < 9; i++) kit.part(till, 'bevelBox', kit.mat(i === 8 ? '#e23b4e' : '#f8ecd0', 'gloss'), [-0.12 + (i % 3) * 0.12, 0.215 + Math.floor(i / 3) * 0.04, 0.115 - Math.floor(i / 3) * 0.06], [0.035, 0.018, 0.02])
  const drawer = kit.part(till, 'bevelBox', kit.mat('#4a3cb0', 'metal'), [0, 0.06, 0.06], [0.22, 0.045, 0.18])
  const tag = document.createElement('canvas')
  tag.width = 96
  tag.height = 32
  const ink = tag.getContext('2d')!
  const price = kit.own(new THREE.CanvasTexture(tag))
  price.magFilter = price.minFilter = THREE.LinearFilter
  price.generateMipmaps = false
  let shown = ''
  const show = (s: string) => {
    if (s === shown) return
    shown = s
    ink.fillStyle = '#0f261b'
    ink.fillRect(0, 0, 96, 32)
    ink.fillStyle = '#7ef9a9'
    ink.font = 'bold 26px "Courier New", monospace'
    ink.textAlign = 'right'
    ink.textBaseline = 'middle'
    ink.fillText(s, 90, 17)
    price.needsUpdate = true
  }
  show('0.00')
  kit.part(till, 'bevelBox', kit.mat('#2b2440', 'metal'), [0, 0.42, -0.1], [0.23, 0.09, 0.03])
  const flag = new THREE.Mesh(kit.own(new THREE.PlaneGeometry(0.42, 0.14)), kit.own(new THREE.MeshBasicMaterial({ map: price })))
  flag.position.set(0, 0.42, -0.062)
  till.add(flag)
  kit.part(group, 'bevelBox', kit.mat('#d29a60', 'wood'), [-0.92, 1.06, 0.12], [0.13, 0.15, 0.09])
  const coin = kit.part(group, 'tube', kit.mat('#ffe048', 'metal'), [0, 0, 0], [0.08, 0.015, 0.08])
  coin.visible = false
  let sold = -9
  return done({
    sun: '#fff0dc',
    marks: (i) => i === 0 ? { x: -1.5, y: 0.34, z: -0.75, ry: 0.3 } : { x: 0.75 + (i - 1) * 1.05, y: 0, z: 0.25 - (i - 1) * 0.2, ry: -0.5 },
    fx: (now) => (sold = now),
    tick: (now) => {
      const t = now - sold
      coin.visible = t < 0.5
      if (coin.visible) {
        const u = t / 0.5
        coin.position.set(0.45 - u * 0.8, 1 + u * 0.1 + Math.sin(u * Math.PI) * 0.6, 0.3 - u * 0.2)
        coin.rotation.x = t * 22
      }
      drawer.position.z = 0.06 + 0.26 * Math.max(0, Math.min(1, (t - 0.5) * 9, (2.2 - t) * 5))
      show(t < 0.5 || t > 4 ? '0.00' : '3.47')
    },
  })
}

function alley(): StageSet {
  const { kit, group, paint, floor, sky, done } = stage('#1a1840')
  sky(['#0c0b28', '#14133a', '#1e1c50', '#302b6e'], (c) => {
    for (let x = 0; x < 128; x += 9) {
      const h = 12 + ((x * 5) % 22)
      c.fillStyle = '#09081e'
      c.fillRect(x, 64 - h, 8, h)
      c.fillStyle = '#ffcf5e'
      for (let y = 66 - h; y < 62; y += 5) c.fillRect(x + 1 + ((x + y) % 3) * 2, y, 1, 2)
    }
  })
  floor(kit.mat('#444060', 'ground'))
  const moon = kit.part(group, 'ball', kit.glow('#fff6d2', 1.1), [0.9, 4.4, -11], [0.7, 0.7, 0.4], { shadow: false })
  moon.name = 'sun'
  const bricks = (base: string, joint: string) => paint(64, 64, (c) => {
    c.fillStyle = joint
    c.fillRect(0, 0, 64, 64)
    for (let y = 0; y < 4; y++) for (let x = -1; x < 3; x++) {
      c.fillStyle = base
      c.fillRect(x * 32 + (y % 2) * 16 + 1, y * 16 + 1, 30, 14)
      c.fillStyle = 'rgba(0,0,0,0.08)'
      if ((x + y) % 2) c.fillRect(x * 32 + (y % 2) * 16 + 1, y * 16 + 1, 30, 14)
    }
  }, [5, 5])
  const wallL = kit.mat('#ffffff', 'stone', bricks('#944e5c', '#5e3040'))
  const wallR = kit.mat('#ffffff', 'stone', bricks('#595c98', '#3c3e6c'))
  const LEN = 6
  const street = new THREE.Group()
  group.add(street)
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Group()
    b.position.z = 9 - i * LEN
    street.add(b)
    kit.part(b, 'box', wallL, [-3.5, 2.5, 0], [0.3, 2.5, LEN / 2])
    kit.part(b, 'box', wallR, [3.5, 2.5, 0], [0.3, 2.5, LEN / 2])
    kit.part(b, 'box', kit.mat('#6a6690', 'stone'), [0, 0.004, 0], [0.05, 0.004, 0.7], { shadow: false })
    kit.part(b, 'bevelBox', kit.mat('#2a867e', 'wood'), [-3.18, 0.85, -1], [0.04, 0.85, 0.45])
    kit.part(b, 'cone', kit.mat('#ebb838', 'metal'), [-3.02, 2.15, -1], [0.2, 0.1, 0.2])
    kit.part(b, 'ball', kit.glow('#fff2a0', 1.2), [-3.02, 2.03, -1], [0.09, 0.08, 0.09], { shadow: false })
    for (const [z, h] of [[0.9, 0.42], [1.5, 0.36]]) {
      kit.part(b, 'tube', kit.mat('#9ca4bc', 'metal'), [-2.8, h, z], [0.26, h, 0.26])
      kit.part(b, 'tube', kit.mat('#c4cce0', 'metal'), [-2.8, h * 2 + 0.04, z], [0.29, 0.04, 0.29])
    }
    kit.part(b, 'bevelBox', kit.mat('#3a9256', 'metal'), [2.75, 0.5, 0.4], [0.4, 0.42, 0.8])
    kit.part(b, 'bevelBox', kit.mat('#2c7244', 'metal'), [2.7, 0.96, 0.4], [0.46, 0.05, 0.85], { rot: [0, 0, 0.1] })
    for (const [x, z] of [[3.18, -1.4], [3.18, 1.6], [-3.18, 1.4]]) {
      kit.part(b, 'bevelBox', kit.glow(z < 0 ? '#ffd75e' : '#7fd6ff', 0.9), [x, 2.5, z], [0.03, 0.45, 0.35], { shadow: false })
      kit.part(b, 'box', kit.flat(INK), [x * 0.99, 2.5, z], [0.03, 0.45, 0.02], { shadow: false })
    }
    kit.part(b, 'box', kit.flat('#d8d4f0'), [0, 3.6, -2], [3.3, 0.01, 0.01], { shadow: false })
    for (const [x, col] of [[-1.5, '#f486b0'], [-0.7, '#f8d846'], [1.2, '#76eed8']] as const) {
      kit.part(b, 'bevelBox', kit.mat(col, 'cloth'), [x, 3.32, -2], [0.24, 0.27, 0.02])
    }
  }
  return done({
    ambient: '#b2aaf8',
    sun: '#ffe0a8',
    walk: true,
    marks: (i, n) => ({ x: (i - (n - 1) / 2) * 1.3, y: 0, z: i % 2 ? -0.35 : 0.1, ry: 0 }),
    tick: (now) => (street.position.z = -((now * 1.1) % LEN)),
  })
}

function club(): StageSet {
  const { kit, group, paint, plane, floor, done } = stage('#1b0f24')
  floor(kit.mat('#34203a', 'wood'), -0.2)
  const bricks = paint(128, 128, (c) => {
    c.fillStyle = '#502428'
    c.fillRect(0, 0, 128, 128)
    for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) {
      c.fillStyle = (x * 3 + y * 5) % 4 ? '#98463e' : '#aa5448'
      c.fillRect(x * 32 + (y % 2) * 16 + 2, y * 16 + 2, 28, 12)
    }
  }, [5, 2])
  plane(13, 5.4, kit.mat('#ffffff', 'stone', bricks), 0, 2.4, -1.9)
  kit.part(group, 'tube', kit.mat('#c0824a', 'wood'), [0, -0.1, -0.4], [3.1, 0.1, 1.5])
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    kit.part(group, 'tube', kit.mat(i % 2 ? '#a61c38' : '#ca2646', 'cloth'), [s * (2.9 + i * 0.36), 2.2, -1.5], [0.22, 2.4, 0.2])
  }
  const sign = paint(256, 64, (c) => {
    c.fillStyle = '#180c20'
    c.fillRect(0, 0, 256, 64)
    c.strokeStyle = '#d9a441'
    c.lineWidth = 3
    c.strokeRect(4, 4, 248, 56)
    c.font = 'bold 34px "Courier New", monospace'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#ffe14d'
    c.fillText('THE DRY HAM', 128, 34)
  })
  plane(2.6, 0.65, kit.own(new THREE.MeshBasicMaterial({ map: sign })), 0, 2.62, -1.85)
  const on = kit.glow('#fff2a0', 1.2)
  const off = kit.mat('#844e22', 'gloss')
  const bulbs = Array.from({ length: 20 }, (_, i) => {
    const top = i < 10
    return kit.part(group, 'ball', on, [-1.4 + (i % 10) * 0.311, top ? 3.05 : 2.19, -1.8], [0.05, 0.05, 0.05], { shadow: false })
  })
  const haze = kit.own(new THREE.MeshBasicMaterial({ color: '#fff0c0', transparent: true, opacity: 0.06, depthWrite: false, side: THREE.DoubleSide }))
  const beam = new THREE.Mesh(kit.own(new THREE.CylinderGeometry(0.15, 0.95, 4.4, 20, 1, true)), haze)
  beam.position.set(0, 2.2, -0.3)
  group.add(beam)
  kit.part(group, 'tube', kit.glow('#ffe2a0', 0.4), [0, 0.004, -0.3], [0.95, 0.004, 0.75], { shadow: false })
  kit.part(group, 'tube', kit.mat('#343048', 'metal'), [0.36, 0.03, 0.35], [0.17, 0.03, 0.17])
  kit.part(group, 'tube', kit.mat('#c5d0d8', 'metal'), [0.36, 0.48, 0.35], [0.017, 0.46, 0.017])
  kit.part(group, 'tube', kit.mat('#343048', 'metal'), [0.32, 0.96, 0.34], [0.028, 0.09, 0.028], { rot: [-0.3, 0, 0.9] })
  kit.part(group, 'ball', kit.mat('#9ca4b4', 'metal'), [0.24, 1.02, 0.32], [0.062, 0.062, 0.062])
  kit.part(group, 'tube', kit.mat('#724428', 'wood'), [-0.95, 0.3, -0.75], [0.04, 0.3, 0.04])
  kit.part(group, 'tube', kit.mat('#8a5634', 'wood'), [-0.95, 0.62, -0.75], [0.24, 0.04, 0.24])
  kit.part(group, 'tube', kit.gloss('#bceeff'), [-0.95, 0.75, -0.75], [0.06, 0.09, 0.06])
  const crowd = [-2.6, -1.7, -0.85, 0.1, 0.95, 1.8, 2.7].map((x, i) =>
    kit.part(group, 'ball', kit.flat(i % 2 ? '#130a1c' : '#1d1028'), [x, -0.02, 2.2 + (i % 2) * 0.15], [0.3, 0.34 + (i % 3) * 0.04, 0.25], { shadow: false }))
  const rest = crowd.map((c) => c.position.y)
  let hit = -9
  return done({
    ambient: '#c0a0e0',
    sun: '#ffebc4',
    marks: (i) => i === 0 ? { x: 0, y: 0, z: -0.3, ry: 0 } : { x: [1.6, -1.75, 2.6][i - 1] ?? 2.6 + i * 0.4, y: -0.1, z: 0.35, ry: [-0.55, 0.55, -0.6][i - 1] ?? 0 },
    fx: (now) => (hit = now),
    tick: (now) => {
      const t = now - hit
      const laughing = t < 1.6
      bulbs.forEach((b, i) => (b.material = Math.floor(now * (laughing ? 12 : 2) + i) % 2 ? on : off))
      crowd.forEach((c, i) => (c.position.y = rest[i] + (laughing ? Math.abs(Math.sin(now * 13 + i * 1.9)) * 0.14 : 0)))
      haze.opacity = laughing ? 0.11 : 0.06
    },
  })
}

export const CRITTER_SETS = { pond, camp, alley, counter, club } satisfies Partial<Record<SetName, () => StageSet>>

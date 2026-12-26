import * as THREE from 'three'
import { stage, type StageSet } from './critterSets'
import type { SculptShape, SurfaceKind } from './puppetMaterials'

// The handcrafted miniature prop box. Upgrades here elevate every single outdoor and indoor
// scene across wildSets.ts and storySets.ts: beveled wood/stone architecture, faceted rocks,
// layered swaying trees & pines, chimney smoke, wainscot rooms, brass hardware, and warm glow.
type Vec = readonly [number, number, number]
interface Opt { rot?: Vec; line?: number; glow?: boolean; in?: THREE.Object3D; map?: THREE.Texture; surf?: SurfaceKind }
type Tick = (now: number) => void

const PUFFS = [[-0.6, 0, 0.55], [0.1, 0.22, 0.75], [0.75, 0, 0.5]] as const

function shade(hex: string, amount: number): string {
  const c = new THREE.Color(hex)
  c.lerp(new THREE.Color(amount >= 0 ? '#ffffff' : '#16101e'), Math.min(1, Math.abs(amount)))
  return '#' + c.getHexString()
}

export function scene(fog: string) {
  const { kit, group, paint, plane, floor: ground, sky, done } = stage(fog)
  const ticks: Tick[] = []
  const put = (shape: SculptShape, defaultSurf: SurfaceKind = 'plaster') =>
    (color: string, at: Vec, size: Vec, o: Opt = {}) => {
      // Automatically chamfer chunky boxes so miniature props catch directional & rim highlights
      const effectiveShape: SculptShape =
        shape === 'box' && Math.min(size[0], size[1], size[2]) >= 0.025 && !o.map
          ? 'bevelBox'
          : shape
      const mat = o.glow
        ? kit.glow(color, 0.92)
        : kit.mat(color, o.surf ?? (o.map ? 'stone' : defaultSurf), o.map)
      return kit.part(o.in ?? group, effectiveShape, mat, at, size, { rot: o.rot, line: o.line, shadow: !o.glow })
    }
  const ball = put('ball', 'felt')
  const cone = put('cone', 'felt')
  const tube = put('tube', 'wood')
  const box = put('box', 'plaster')
  const rockShape = put('rock', 'stone')
  const rockShapeB = put('rockB', 'stone')

  const at = (x: number, y: number, z: number, ry = 0, parent: THREE.Object3D = group) => {
    const g = new THREE.Group()
    g.position.set(x, y, z)
    g.rotation.y = ry
    parent.add(g)
    return g
  }
  const tick = (f: Tick) => void ticks.push(f)
  const floor = (color: string, y = 0) => ground(kit.mat(color, 'ground'), y)

  // High-craft procedural floor & wall tileables (128x128 with grout, woodgrain, nails, and brick variance)
  const checks = (a: string, b: string, n = 22) => paint(128, 128, (c) => {
    c.fillStyle = a
    c.fillRect(0, 0, 128, 128)
    c.fillStyle = b
    c.fillRect(0, 0, 64, 64)
    c.fillRect(64, 64, 64, 64)
    // Grout lines & subtle specular tile edge bevel
    c.strokeStyle = 'rgba(20, 18, 28, 0.24)'
    c.lineWidth = 3
    c.strokeRect(1.5, 1.5, 61, 61)
    c.strokeRect(65.5, 1.5, 61, 61)
    c.strokeRect(1.5, 65.5, 61, 61)
    c.strokeRect(65.5, 65.5, 61, 61)
    c.fillStyle = 'rgba(255, 255, 255, 0.08)'
    c.fillRect(4, 4, 56, 4)
    c.fillRect(68, 68, 56, 4)
  }, [n, n * 0.68])

  const planks = (a: string, b: string, rx = 5, ry = 5) => paint(128, 128, (c) => {
    c.fillStyle = a
    c.fillRect(0, 0, 128, 128)
    const rows = 4
    const rh = 128 / rows
    for (let y = 0; y < rows; y++) {
      // Subtle board-to-board warm/cool variation
      c.fillStyle = y % 2 ? 'rgba(255,244,220,0.06)' : 'rgba(20,10,4,0.07)'
      c.fillRect(0, y * rh, 128, rh)
      // Woodgrain striations
      c.fillStyle = 'rgba(30, 16, 6, 0.08)'
      for (let g = 0; g < 5; g++) c.fillRect(0, y * rh + 4 + g * 5.5, 128, 1.4)
      // Plank horizontal seam
      c.fillStyle = b
      c.fillRect(0, y * rh, 128, 2.5)
      // Staggered vertical board butt joint + twin nail heads
      const jx = ((y * 49 + 21) % 108) + 10
      c.fillRect(jx, y * rh, 2.5, rh)
      c.fillStyle = 'rgba(18, 14, 22, 0.45)'
      c.fillRect(jx - 6, y * rh + 7, 2.5, 2.5)
      c.fillRect(jx - 6, y * rh + rh - 10, 2.5, 2.5)
      c.fillRect(jx + 6, y * rh + 7, 2.5, 2.5)
      c.fillRect(jx + 6, y * rh + rh - 10, 2.5, 2.5)
    }
  }, [rx, ry])

  const blocks = (a: string, b: string, rx = 6, ry = 3) => paint(128, 128, (c) => {
    c.fillStyle = b
    c.fillRect(0, 0, 128, 128)
    for (let y = 0; y < 4; y++) {
      for (let x = -1; x < 3; x++) {
        const bx = x * 64 + (y % 2) * 32 + 3
        const by = y * 32 + 3
        c.fillStyle = a
        c.fillRect(bx, by, 58, 26)
        // Individual stone hue variation & top-edge highlight
        const v = (x * 7 + y * 11 + 17) % 5
        c.fillStyle = v === 0 ? 'rgba(0,0,0,0.1)' : v === 1 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.03)'
        c.fillRect(bx, by, 58, 26)
        c.fillStyle = 'rgba(255,255,255,0.12)'
        c.fillRect(bx, by, 58, 3)
      }
    }
  }, [rx, ry])

  const stars = (color = '#ffffff', n = 70): ((c: CanvasRenderingContext2D) => void) => (c) => {
    for (let i = 0; i < n; i++) {
      c.fillStyle = i % 4 === 0 ? '#ffe8a8' : color
      const r = i % 9 === 0 ? 1.5 : 1
      c.fillRect((i * 37) % 128, (i * 23) % 60, r, r)
    }
  }

  /** Crafted miniature room: textured back wall with subtle ambient cornice & wainscot molding, shadow-receiving floor. */
  const room = (wall: string, boards: string | THREE.Texture, trim: string, map?: THREE.Texture) => {
    plane(18, 7, kit.mat(map ? '#ffffff' : wall, map ? 'stone' : 'plaster', map), 0, 3.2, -3.2)
    if (typeof boards === 'string') floor(boards)
    else ground(kit.mat('#ffffff', 'wood', boards))
    // Baseboard trim + wainscot dado rail + top crown cornice for real architectural depth
    box(trim, [0, 0.13, -3.14], [9, 0.13, 0.06], { surf: 'wood' })
    box(shade(trim, 0.08), [0, 1.05, -3.17], [9, 0.035, 0.03], { surf: 'wood' })
    box(shade(trim, -0.14), [0, 3.92, -3.12], [9, 0.09, 0.08], { surf: 'wood' })
  }

  const sign = (text: string, x: number, y: number, z: number, w: number, ink = '#7ef9e0', back = '#241038', edge = '#ff5fa2') => {
    const px = Math.max(96, text.length * 22 + 28)
    const map = paint(px, 56, (c) => {
      c.fillStyle = back
      c.fillRect(0, 0, px, 56)
      c.strokeStyle = edge
      c.lineWidth = 4
      c.strokeRect(4, 4, px - 8, 48)
      c.font = 'bold 34px "Courier New", monospace'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = ink
      c.fillText(text, px / 2, 30)
    })
    const h = (w * 56) / px
    // Dark wooden/metal backing frame so the sign reads as a physical mounted placard
    box(shade(back, -0.28), [x, y, z - 0.025], [w * 0.515, h * 0.54, 0.022], { surf: 'wood' })
    return plane(w, h, kit.own(new THREE.MeshBasicMaterial({ map })), x, y, z)
  }

  const window = (x: number, y: number, z: number, w: number, h: number, glass = '#9fe0ff', frame = '#fff4e0') => {
    box(frame, [x, y, z], [w + 0.08, h + 0.08, 0.045], { surf: 'wood' })
    box(shade(frame, -0.08), [x, y - h - 0.05, z + 0.05], [w + 0.14, 0.04, 0.08], { surf: 'wood' })
    box(glass, [x, y, z + 0.03], [w, h, 0.025], { glow: true })
    box(frame, [x, y, z + 0.06], [0.032, h, 0.022], { surf: 'wood' })
    box(frame, [x, y, z + 0.06], [w, 0.032, 0.022], { surf: 'wood' })
  }

  const door = (x: number, z: number, color: string, h = 0.95) => {
    box(shade(color, -0.22), [x, h, z - 0.01], [0.54, h + 0.05, 0.05], { surf: 'wood' })
    box(color, [x, h, z], [0.48, h, 0.05], { surf: 'wood' })
    for (const py of [h * 0.5, h * 1.42]) {
      box(shade(color, -0.1), [x, py, z + 0.048], [0.34, h * 0.34, 0.016], { surf: 'wood' })
    }
    ball('#f4c442', [x + 0.34, h * 0.95, z + 0.09], [0.052, 0.052, 0.052], { surf: 'metal' })
  }

  const picture = (x: number, y: number, z: number, w: number, h: number, art: string, dot: string, frame = '#d9a441') => {
    box(frame, [x, y, z], [w + 0.065, h + 0.065, 0.035], { surf: 'metal' })
    box(art, [x, y, z + 0.032], [w, h, 0.012], { surf: 'cloth' })
    ball(dot, [x, y - h * 0.15, z + 0.048], [w * 0.48, h * 0.52, 0.012], { surf: 'felt' })
  }

  const table = (x: number, z: number, w: number, h: number, d: number, color: string, parent?: THREE.Object3D) => {
    box(color, [x, h, z], [w, 0.048, d], { in: parent, surf: 'wood' })
    box(shade(color, -0.14), [x, h - 0.07, z], [w - 0.09, 0.045, d - 0.09], { in: parent, surf: 'wood' })
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      tube(shade(color, -0.08), [x + sx * (w - 0.08), h / 2, z + sz * (d - 0.08)], [0.042, h / 2, 0.042], { in: parent, surf: 'wood' })
    }
  }

  const shelf = (x: number, z: number, w: number, rows: number, wood: string, colors: readonly string[], ry = 0) => {
    const g = at(x, 0, z, ry)
    const h = rows * 0.31 + 0.08
    box(wood, [0, h, 0], [w, h, 0.18], { in: g, surf: 'wood' })
    for (let r = 0; r < rows; r++) {
      const y = 0.16 + r * 0.62
      box('#231520', [0, y + 0.24, 0.17], [w - 0.07, 0.25, 0.02], { in: g, surf: 'wood' })
      let cx = -w + 0.17
      for (let i = r; cx < w - 0.13; i++) {
        const t = 0.045 + ((i * 7) % 3) * 0.014
        const tall = 0.15 + ((i * 5) % 4) * 0.022
        box(colors[(i * 3 + r) % colors.length], [cx, y + tall, 0.2], [t, tall, 0.055], { in: g, surf: 'cloth' })
        cx += t * 2 + 0.025
      }
    }
  }

  const lamp = (x: number, z: number, h: number, pole = '#3a3550', light = '#fff2a0') => {
    tube(pole, [x, 0.08, z], [0.14, 0.08, 0.14], { surf: 'metal' })
    tube(pole, [x, h / 2, z], [0.045, h / 2, 0.045], { surf: 'metal' })
    ball(light, [x, h + 0.14, z], [0.175, 0.175, 0.175], { glow: true })
    cone(pole, [x, h + 0.35, z], [0.22, 0.085, 0.22], { surf: 'metal' })
  }

  const flame = (x: number, y: number, z: number, s = 1, parent?: THREE.Object3D) => {
    const parts = [['#ff5e22', 0.13, 0.22], ['#ffb52e', 0.09, 0.15], ['#fff4a8', 0.045, 0.09]].map(([c, w, h], i) =>
      cone(c as string, [x, y, z + i * 0.035 * s], [(w as number) * s, (h as number) * s, (w as number) * s], { glow: true, in: parent }))
    const rest = parts.map((p) => p.scale.y)
    tick((now) => parts.forEach((p, i) => {
      p.scale.y = rest[i] * (1 + Math.sin(now * (11 + i * 4) + x * 3 + i) * 0.18)
      p.position.y = y + p.scale.y
    }))
  }

  const torch = (x: number, y: number, z: number) => {
    tube('#4a465c', [x, y - 0.18, z - 0.08], [0.04, 0.04, 0.12], { rot: [Math.PI / 2, 0, 0], surf: 'metal' })
    cone('#744528', [x, y - 0.18, z], [0.085, 0.2, 0.085], { rot: [Math.PI, 0, 0], surf: 'wood' })
    flame(x, y - 0.02, z, 1.1)
  }

  const banner = (x: number, y: number, z: number, color: string, mark: string, h = 0.7) => {
    tube('#e2b244', [x, y + h, z], [0.03, 0.42, 0.03], { rot: [0, 0, Math.PI / 2], surf: 'metal' })
    for (const s of [-1, 1]) ball('#f0c248', [x + s * 0.43, y + h, z], [0.048, 0.048, 0.048], { surf: 'metal' })
    const drape = at(x, y + h, z)
    box(color, [0, -h, 0], [0.32, h, 0.02], { in: drape, surf: 'cloth' })
    cone(color, [0, -h * 2 - 0.12, 0], [0.32, 0.14, 0.02], { in: drape, rot: [Math.PI, 0, 0], surf: 'cloth' })
    ball(mark, [0, -h + 0.1, 0.03], [0.15, 0.17, 0.016], { in: drape, surf: 'metal' })
    tick((now) => (drape.rotation.x = Math.sin(now * 1.4 + x) * 0.035))
  }

  const rug = (x: number, z: number, w: number, d: number, color: string, edge: string) => {
    tube(edge, [x, 0.008, z], [w, 0.008, d], { surf: 'cloth' })
    tube(color, [x, 0.015, z], [w * 0.84, 0.008, d * 0.8], { surf: 'cloth' })
  }

  // Tiered swaying alpine pine with bark trunk & shaded needle boughs
  const pine = (x: number, z: number, h: number, a = '#2c8456', b = '#226b46', parent?: THREE.Object3D) => {
    const g = at(x, 0, z, 0, parent)
    tube('#644028', [0, 0.34, 0], [0.14, 0.34, 0.14], { in: g, surf: 'wood' })
    for (const i of [0, 1, 2, 3]) {
      const c = i === 3 ? shade(a, 0.12) : i % 2 ? a : b
      cone(c, [0, h * (0.58 + i * 0.38), 0], [h * (0.64 - i * 0.12), h * 0.36, h * (0.64 - i * 0.12)], { in: g, surf: 'felt' })
    }
    tick((now) => (g.rotation.z = Math.sin(now * 0.85 + x * 0.9 + z * 0.4) * 0.022))
  }

  // Handcrafted leafy tree: flared root buttress, wood trunk, 5-cluster multi-tone crown + breeze sway
  const tree = (x: number, z: number, h: number, leaf = '#54ab48', trunk = '#724426', parent?: THREE.Object3D) => {
    const g = at(x, 0, z, 0, parent)
    tube(trunk, [0, h * 0.5, 0], [h * 0.095, h * 0.52, h * 0.095], { in: g, surf: 'wood' })
    cone(trunk, [0, h * 0.12, 0], [h * 0.18, h * 0.14, h * 0.18], { in: g, surf: 'wood' })
    const darkLeaf = shade(leaf, -0.18)
    const brightLeaf = shade(leaf, 0.12)
    for (const [dx, dy, dz, r, col] of [
      [-0.32, 1.0, 0.05, 0.36, darkLeaf],
      [0.34, 0.98, -0.04, 0.35, leaf],
      [0, 1.3, 0, 0.42, brightLeaf],
      [-0.14, 1.15, 0.24, 0.28, brightLeaf],
      [0.18, 1.12, -0.22, 0.3, darkLeaf],
    ] as const) {
      ball(col, [dx * h, dy * h, dz * h], [r * h, r * h * 0.88, r * h * 0.82], { in: g, surf: 'felt' })
    }
    tick((now) => (g.rotation.z = Math.sin(now * 0.95 + x * 0.7) * 0.02))
  }

  // Coastal swaying palm with curved ringed trunk, arching fronds & coconuts
  const palm = (x: number, z: number, h: number, lean = 0.2) => {
    const g = at(x, 0, z)
    for (let i = 0; i < 5; i++) {
      tube(i % 2 ? '#a87240' : '#925e32', [lean * (i / 4) ** 2 * h * 0.5, (i + 0.5) * h * 0.2, 0], [0.12 - i * 0.008, h * 0.11, 0.12 - i * 0.008], { in: g, rot: [0, 0, -lean * i * 0.2], surf: 'wood' })
    }
    const top = [lean * h * 0.6, h * 1.02] as const
    const crown = at(top[0], top[1], 0, 0, g)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3
      ball(i % 2 ? '#3a9854' : '#50b464', [Math.cos(a) * 0.52, -0.06, Math.sin(a) * 0.32], [0.58, 0.075, 0.17], { in: crown, rot: [0, -a * 0.6, Math.cos(a) * -0.45], surf: 'felt' })
    }
    for (const s of [-1, 1]) ball('#663e22', [s * 0.11, -0.16, 0.14], [0.1, 0.1, 0.1], { in: crown, surf: 'wood' })
    tick((now) => (crown.rotation.z = Math.sin(now * 1.15 + x) * 0.04))
  }

  // Sculpted faceted stone boulder pair (replaces smooth spheres!)
  const rock = (x: number, z: number, r: number, color = '#8d8fa3', squat = 0.65) => {
    rockShape(color, [x, r * squat * 0.55, z], [r, r * squat, r * 0.82], { rot: [0, x * 1.1, 0], surf: 'stone' })
    rockShapeB(shade(color, -0.1), [x + r * 0.72, r * 0.22, z + r * 0.28], [r * 0.48, r * 0.38, r * 0.44], { rot: [0, z * 0.9, 0], surf: 'stone' })
  }

  const bush = (x: number, z: number, r: number, color = '#469e56') => {
    const g = at(x, 0, z)
    PUFFS.forEach(([dx, dy, s], i) => {
      const c = i === 1 ? shade(color, 0.12) : i === 0 ? shade(color, -0.1) : color
      ball(c, [dx * r, r * (0.35 + dy), 0], [s * r, s * r, s * r * 0.82], { in: g, surf: 'felt' })
    })
    tick((now) => (g.rotation.z = Math.sin(now * 1.2 + x * 1.3) * 0.018))
  }

  const flower = (x: number, z: number, color: string, h = 0.22) => {
    const g = at(x, 0, z)
    tube('#3a9244', [0, h / 2, 0], [0.014, h / 2, 0.014], { in: g, surf: 'felt' })
    ball('#48a650', [0.04, h * 0.45, 0], [0.045, 0.02, 0.02], { in: g, rot: [0, 0, 0.5], surf: 'felt' })
    ball(color, [0, h + 0.04, 0], [0.088, 0.078, 0.052], { in: g, surf: 'cloth' })
    ball('#ffe14d', [0, h + 0.04, 0.046], [0.036, 0.036, 0.022], { in: g, surf: 'wool' })
    tick((now) => (g.rotation.z = Math.sin(now * 1.7 + x * 2) * 0.06))
  }

  const mushroom = (x: number, z: number, h: number, cap = '#dc443c') => {
    tube('#f4e6d2', [x, h * 0.45, z], [h * 0.16, h * 0.45, h * 0.16], { surf: 'felt' })
    ball(cap, [x, h * 0.95, z], [h * 0.52, h * 0.34, h * 0.52], { surf: 'leather' })
    for (const [dx, dy] of [[-0.24, 1.06], [0.18, 1.12], [0.02, 0.92]]) {
      ball('#fff6e8', [x + dx * h, dy * h, z + h * 0.43], [h * 0.08, h * 0.07, h * 0.045], { surf: 'felt' })
    }
  }

  const puff = (x: number, y: number, z: number, r: number, color = '#ffffff', drift = 0) => {
    const g = at(x, y, z)
    for (const [dx, dy, s] of PUFFS) ball(color, [dx * r, dy * r, 0], [s * r, s * r * 0.78, s * r * 0.58], { in: g, surf: 'wool' })
    if (drift) tick((now) => (g.position.x = ((((x + now * drift + 14) % 28) + 28) % 28) - 14))
    return g
  }

  const hills = (color: string, z = -10, h = 1.5) => {
    for (const [x, w] of [[-9, 4.6], [-3, 5.2], [4, 5.6], [10, 4.2]]) {
      rockShape(color, [x, -0.35, z], [w, h * (w / 4.8), 1.6], { surf: 'ground' })
    }
  }

  const peak = (x: number, z: number, w: number, h: number, color: string, snow?: string) => {
    // Sculpted faceted alpine crag (main ridge + shoulder) instead of a smooth party-hat cone
    rockShape(color, [x, h * 0.52, z], [w * 0.88, h * 1.05, w * 0.56], { rot: [0, x * 0.7, 0], surf: 'stone' })
    rockShapeB(shade(color, -0.1), [x + w * 0.42, h * 0.32, z + 0.18], [w * 0.56, h * 0.68, w * 0.42], { rot: [0, z * 0.5, 0], surf: 'stone' })
    if (snow) rockShape(snow, [x, h * 1.12, z + 0.05], [w * 0.44, h * 0.42, w * 0.32], { rot: [0, x * 0.7, 0], surf: 'ground' })
  }

  // Storybook timber-framed cottage with shingled roof, glowing paned windows & rising chimney smoke
  const house = (x: number, z: number, wall: string, roof: string, s = 1, ry = 0, parent?: THREE.Object3D) => {
    const g = at(x, 0, z, ry, parent)
    g.scale.setScalar(s)
    box(wall, [0, 0.7, 0], [0.9, 0.7, 0.7], { in: g, surf: 'plaster' })
    // Timber corner posts & cross beam
    for (const sx of [-0.88, 0.88]) box('#5f3a26', [sx, 0.7, 0.69], [0.055, 0.7, 0.04], { in: g, surf: 'wood' })
    box('#5f3a26', [0, 1.32, 0.69], [0.94, 0.06, 0.05], { in: g, surf: 'wood' })
    const r = new THREE.Mesh(kit.own(new THREE.ConeGeometry(1.54, 0.98, 4)), kit.mat(roof, 'wood'))
    r.position.y = 1.86
    r.rotation.y = Math.PI / 4
    r.scale.z = 0.86
    r.castShadow = true
    r.receiveShadow = true
    g.add(r)
    box('#6a3f2a', [0, 0.42, 0.7], [0.22, 0.42, 0.035], { in: g, surf: 'wood' })
    for (const sx of [-1, 1]) {
      box('#5f3a26', [sx * 0.55, 0.82, 0.69], [0.21, 0.23, 0.03], { in: g, surf: 'wood' })
      box('#ffe58a', [sx * 0.55, 0.82, 0.715], [0.16, 0.18, 0.02], { in: g, glow: true })
    }
    box('#a86854', [0.5, 2.05, -0.1], [0.14, 0.36, 0.14], { in: g, surf: 'stone' })
    // Gentle rising chimney smoke wisp
    const puffA = ball('#f2eef6', [0.5, 2.55, -0.1], [0.11, 0.09, 0.11], { in: g, surf: 'wool' })
    tick((now) => {
      const u = (now * 0.32 + x * 0.17) % 1
      puffA.position.set(0.5 + Math.sin(u * 4 + x) * 0.14, 2.48 + u * 0.72, -0.1)
      puffA.scale.setScalar(0.08 + u * 0.12)
      puffA.visible = u < 0.88
    })
    return g
  }

  const crate = (x: number, z: number, r: number, y = 0, color = '#c48448') => {
    box(color, [x, y + r, z], [r, r, r], { rot: [0, x * 0.7, 0], surf: 'wood' })
    box(shade(color, -0.18), [x, y + r, z], [r * 1.03, r * 0.16, r * 1.03], { rot: [0, x * 0.7, 0], surf: 'wood' })
  }

  const barrel = (x: number, z: number, h: number, color = '#ae6c3a') => {
    tube(color, [x, h, z], [h * 0.66, h, h * 0.66], { surf: 'wood' })
    for (const y of [0.5, 1.5]) tube('#52586e', [x, h * y, z], [h * 0.69, h * 0.08, h * 0.69], { surf: 'metal' })
  }

  const fence = (x0: number, x1: number, z: number, color = '#f0e8d6', h = 0.42) => {
    for (let x = x0; x <= x1 + 0.01; x += 0.7) box(color, [x, h, z], [0.052, h, 0.052], { surf: 'wood' })
    for (const y of [0.7, 1.4]) box(color, [(x0 + x1) / 2, h * y, z], [(x1 - x0) / 2, 0.045, 0.032], { surf: 'wood' })
  }

  const treadmill = (length: number, build: (block: THREE.Group) => void, speed = 1.1) => {
    const street = at(0, 0, 0)
    for (let i = 0; i < 5; i++) build(at(0, 0, 4 - i * length, 0, street))
    tick((now) => (street.position.z = -((now * speed) % length)))
  }

  const motes = (color: string, n: number, size: number, rise: number, top = 4, line = 0) => {
    void line
    // Depth reads through the flakes: far ones (z -4.7) are ~45% smaller and half as bright as near
    // ones (z -1.2). Glow is bucketed into 3 cached materials, so the frame loop stays allocation-free.
    const bits = Array.from({ length: n }, (_, i) => {
      const z = -1.2 - ((i * 1.37) % 3.5)
      const far = (-1.2 - z) / 3.5
      const s = size * (0.7 + ((i * 7) % 6) * 0.12) * (1 - far * 0.45)
      const m = ball(color, [((i * 2.71) % 9) - 4.5, 0, z], [s, s, s], { glow: true })
      m.material = kit.glow(color, [0.95, 0.68, 0.45][Math.min(2, Math.floor(far * 3))])
      return m
    })
    tick((now) => bits.forEach((b, i) => {
      const u = (((now * rise) / top + i / n) % 1 + 1) % 1
      b.position.y = u * top
      b.position.x = ((i * 2.71) % 9) - 4.5 + Math.sin(now * 0.9 + i * 2) * 0.28
    }))
  }

  const burst = (colors: readonly string[], x: number, y: number, z: number, spread = 2.2, up = 4.2, size = 0.07) => {
    const bits = Array.from({ length: 24 }, (_, i) => ball(colors[i % colors.length], [x, y, z], [size, size, size * 0.6], { glow: true }))
    bits.forEach((b) => (b.visible = false))
    let t0 = -9
    tick((now) => {
      const t = now - t0
      bits.forEach((b, i) => {
        b.visible = t < 1.9
        if (!b.visible) return
        const a = i * 2.4
        const v = up * (0.65 + ((i * 7) % 10) / 22)
        b.position.set(x + Math.cos(a) * spread * t * 0.55, Math.max(0.03, y + v * t - 4.2 * t * t), z + Math.sin(a) * spread * t * 0.3)
        b.rotation.z = t * 9 + i
      })
    })
    return (now: number) => void (t0 = now)
  }

  const finish = (extra: Partial<StageSet> = {}) => done({ ...(ticks.length ? { tick: (now: number) => ticks.forEach((f) => f(now)) } : {}), ...extra })
  return {
    kit, group, paint, plane, ground, sky, stars, floor, ball, cone, tube, box, at, tick, checks, planks, blocks, room, sign, window, door, picture, table,
    shelf, lamp, flame, torch, banner, rug, pine, tree, palm, rock, bush, flower, mushroom, puff, hills, peak, house, crate, barrel, fence,
    treadmill, motes, burst, finish,
  }
}

export const CONFETTI = ['#ff5fa2', '#ffe14d', '#7ef9e0', '#8577ee', '#ffffff']
export const walkers = { walk: true, marks: (i: number, n: number) => ({ x: (i - (n - 1) / 2) * 1.3, y: 0, z: i % 2 ? -0.35 : 0.1, ry: 0 }) }

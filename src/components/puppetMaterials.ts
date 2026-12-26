import * as THREE from 'three'

// Shared procedural tactile PBR surface library + sculpted stop-motion geometries.
// Tuned for clean, velvety micro-grain (no blotchy noise or chicken-wire seams on 480p CRT).

export type SurfaceKind =
  | 'felt'
  | 'fur'
  | 'wool'
  | 'scales'
  | 'feathers'
  | 'cloth'
  | 'wood'
  | 'stone'
  | 'metal'
  | 'leather'
  | 'ground'
  | 'plaster'
  | 'gloss'
  | 'ghost'

export type SculptShape =
  | 'ball'
  | 'egg'
  | 'cone'
  | 'tube'
  | 'box'
  | 'bevelBox'
  | 'capsule'
  | 'rock'
  | 'rockB'
  | 'dome'

export interface SurfacePack {
  albedo: THREE.CanvasTexture
  bump: THREE.CanvasTexture
  roughness: number
  metalness: number
  bumpScale: number
}

function hash2(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041)
  n = (n ^ (n >>> 13)) * 1274126177
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  return [canvas, canvas.getContext('2d')!]
}

function finishTex(canvas: HTMLCanvasElement, srgb: boolean, repeat = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(repeat, repeat)
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
  tex.magFilter = THREE.LinearFilter
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}

function buildSurface(kind: SurfaceKind): SurfacePack {
  const S = 128
  const [ac, a] = makeCanvas(S)
  const [bc, b] = makeCanvas(S)

  // Clean bright-centered multiplier (236..255) so surface craft reads as soft tactile
  // felt/fur/plumage/wood without muddying pastel or white puppets.
  a.fillStyle = '#f8f7f4'
  a.fillRect(0, 0, S, S)
  b.fillStyle = '#808080'
  b.fillRect(0, 0, S, S)

  if (kind === 'felt' || kind === 'fur') {
    const strokes = kind === 'fur' ? 900 : 650
    const seed = kind === 'fur' ? 11 : 23
    for (let y = 0; y < S; y += 4) {
      for (let x = 0; x < S; x += 4) {
        const v = hash2(x, y, seed)
        const lum = Math.round(240 + v * 14)
        a.fillStyle = `rgb(${lum},${lum},${lum - 1})`
        a.fillRect(x, y, 4, 4)
        const bv = Math.round(114 + v * 28)
        b.fillStyle = `rgb(${bv},${bv},${bv})`
        b.fillRect(x, y, 4, 4)
      }
    }
    for (let i = 0; i < strokes; i++) {
      const x = hash2(i, 1, seed) * S
      const y = hash2(i, 2, seed) * S
      const len = kind === 'fur' ? 5 + hash2(i, 3, seed) * 7 : 3 + hash2(i, 3, seed) * 5
      const ang = kind === 'fur'
        ? Math.PI / 2 + (hash2(i, 4, seed) - 0.5) * 0.34
        : hash2(i, 4, seed) * Math.PI * 2
      const bright = hash2(i, 5, seed) > 0.45
      const shade = bright ? 255 : 226
      const bShade = bright ? 196 : 76
      const dx = Math.cos(ang) * len
      const dy = Math.sin(ang) * len
      a.strokeStyle = `rgba(${shade},${shade},${shade},0.34)`
      a.lineWidth = 1.0
      b.strokeStyle = `rgba(${bShade},${bShade},${bShade},0.42)`
      b.lineWidth = 1.0
      for (const ox of [-S, 0, S]) {
        for (const oy of [-S, 0, S]) {
          if (x + ox < -10 || x + ox > S + 10 || y + oy < -10 || y + oy > S + 10) continue
          a.beginPath()
          a.moveTo(x + ox, y + oy)
          a.lineTo(x + ox + dx, y + oy + dy)
          a.stroke()
          b.beginPath()
          b.moveTo(x + ox, y + oy)
          b.lineTo(x + ox + dx, y + oy + dy)
          b.stroke()
        }
      }
    }
    return {
      albedo: finishTex(ac, true, 3),
      bump: finishTex(bc, false, 3),
      roughness: kind === 'fur' ? 0.84 : 0.9,
      metalness: 0.0,
      bumpScale: kind === 'fur' ? 0.012 : 0.01,
    }
  }

  if (kind === 'wool') {
    a.fillStyle = '#f0eee8'
    a.fillRect(0, 0, S, S)
    b.fillStyle = '#686868'
    b.fillRect(0, 0, S, S)
    for (let i = 0; i < 200; i++) {
      const x = hash2(i, 1, 37) * S
      const y = hash2(i, 2, 37) * S
      const r = 5 + hash2(i, 3, 37) * 6
      for (const ox of [-S, 0, S]) {
        for (const oy of [-S, 0, S]) {
          if (x + ox < -r || x + ox > S + r || y + oy < -r || y + oy > S + r) continue
          const g = a.createRadialGradient(x + ox - r * 0.25, y + oy - r * 0.25, 1, x + ox, y + oy, r)
          g.addColorStop(0, '#ffffff')
          g.addColorStop(0.75, '#f2f0ec')
          g.addColorStop(1, '#dedad2')
          a.fillStyle = g
          a.beginPath()
          a.arc(x + ox, y + oy, r, 0, Math.PI * 2)
          a.fill()

          const bg = b.createRadialGradient(x + ox, y + oy, 1, x + ox, y + oy, r)
          bg.addColorStop(0, '#eaeaea')
          bg.addColorStop(0.75, '#a8a8a8')
          bg.addColorStop(1, '#4c4c4c')
          b.fillStyle = bg
          b.beginPath()
          b.arc(x + ox, y + oy, r, 0, Math.PI * 2)
          b.fill()
        }
      }
    }
    return { albedo: finishTex(ac, true, 2), bump: finishTex(bc, false, 2), roughness: 0.94, metalness: 0, bumpScale: 0.01 }
  }

  if (kind === 'scales') {
    const step = 16
    a.fillStyle = '#e6e6e2'
    a.fillRect(0, 0, S, S)
    b.fillStyle = '#5c5c5c'
    b.fillRect(0, 0, S, S)
    for (let row = -1; row <= S / step + 1; row++) {
      for (let col = -1; col <= S / step + 1; col++) {
        const cx = col * step + (row & 1 ? step * 0.5 : 0)
        const cy = row * (step * 0.78)
        const r = step * 0.54
        const v = hash2(col + 10, row + 10, 53)
        const top = Math.round(244 + v * 11)
        const edge = Math.round(222 + v * 14)
        const g = a.createRadialGradient(cx, cy - r * 0.2, 1, cx, cy, r)
        g.addColorStop(0, `rgb(${top},${top},${top})`)
        g.addColorStop(0.85, `rgb(${edge},${edge},${edge})`)
        g.addColorStop(1, '#d2d2ce')
        a.fillStyle = g
        a.beginPath()
        a.arc(cx, cy, r, 0, Math.PI * 2)
        a.fill()

        const bg = b.createRadialGradient(cx, cy - r * 0.15, 1, cx, cy, r)
        bg.addColorStop(0, '#e4e4e4')
        bg.addColorStop(0.78, '#a0a0a0')
        bg.addColorStop(1, '#4a4a4a')
        b.fillStyle = bg
        b.beginPath()
        b.arc(cx, cy, r, 0, Math.PI * 2)
        b.fill()
      }
    }
    return { albedo: finishTex(ac, true, 2), bump: finishTex(bc, false, 2), roughness: 0.58, metalness: 0.02, bumpScale: 0.007 }
  }

  if (kind === 'feathers') {
    // Soft silky directional plumage — fine subtle barbs without dark fishnet outlines!
    for (let y = 0; y < S; y += 2) {
      for (let x = 0; x < S; x += 2) {
        const v = hash2(x, y, 71)
        const lum = Math.round(243 + v * 11)
        a.fillStyle = `rgb(${lum},${lum},${lum})`
        a.fillRect(x, y, 2, 2)
        const bv = Math.round(118 + v * 22)
        b.fillStyle = `rgb(${bv},${bv},${bv})`
        b.fillRect(x, y, 2, 2)
      }
    }
    for (let i = 0; i < 620; i++) {
      const x = hash2(i, 1, 73) * S
      const y = hash2(i, 2, 73) * S
      const len = 7 + hash2(i, 3, 73) * 8
      const ang = Math.PI / 2 + (hash2(i, 4, 73) - 0.5) * 0.18
      const bright = hash2(i, 5, 73) > 0.42
      a.strokeStyle = bright ? 'rgba(255,255,255,0.28)' : 'rgba(222,224,230,0.22)'
      a.lineWidth = 1.1
      b.strokeStyle = bright ? 'rgba(186,186,186,0.38)' : 'rgba(84,84,84,0.34)'
      b.lineWidth = 1.1
      const dx = Math.cos(ang) * len
      const dy = Math.sin(ang) * len
      a.beginPath()
      a.moveTo(x, y)
      a.lineTo(x + dx, y + dy)
      a.stroke()
      b.beginPath()
      b.moveTo(x, y)
      b.lineTo(x + dx, y + dy)
      b.stroke()
    }
    return { albedo: finishTex(ac, true, 3), bump: finishTex(bc, false, 3), roughness: 0.68, metalness: 0.02, bumpScale: 0.011 }
  }

  if (kind === 'cloth') {
    // Soft low-contrast twill grain so 640x480 CRT never moirés like a pixel checkerboard
    for (let y = 0; y < S; y += 2) {
      for (let x = 0; x < S; x += 2) {
        const twill = ((x + y) >> 1) & 1
        const jitter = Math.round((hash2(x, y, 89) - 0.5) * 6)
        const lum = (twill ? 248 : 241) + jitter
        a.fillStyle = `rgb(${lum},${lum},${lum})`
        a.fillRect(x, y, 2, 2)
        const bv = (twill ? 138 : 118) + jitter
        b.fillStyle = `rgb(${bv},${bv},${bv})`
        b.fillRect(x, y, 2, 2)
      }
    }
    return { albedo: finishTex(ac, true, 2), bump: finishTex(bc, false, 2), roughness: 0.88, metalness: 0, bumpScale: 0.006 }
  }

  if (kind === 'wood') {
    a.fillStyle = '#e8e2da'
    a.fillRect(0, 0, S, S)
    b.fillStyle = '#848484'
    b.fillRect(0, 0, S, S)
    for (let y = 0; y < S; y++) {
      const band = Math.sin(y * 0.24) * 10 + Math.sin(y * 0.67) * 5
      for (let x = 0; x < S; x += 2) {
        const wave = Math.sin((y + Math.sin(x * 0.08) * 3.5) * 0.42) * 13
        const n = (hash2(x >> 2, y, 101) - 0.5) * 12
        const lum = Math.max(190, Math.min(254, Math.round(234 + band * 0.45 + wave * 0.65 + n)))
        a.fillStyle = `rgb(${lum},${Math.round(lum * 0.985)},${Math.round(lum * 0.96)})`
        a.fillRect(x, y, 2, 1)
        const bv = Math.max(46, Math.min(220, Math.round(128 + wave * 2.0 + n * 1.1)))
        b.fillStyle = `rgb(${bv},${bv},${bv})`
        b.fillRect(x, y, 2, 1)
      }
    }
    for (let i = 0; i < 14; i++) {
      const y = hash2(i, 2, 107) * S
      a.fillStyle = 'rgba(110,94,80,0.18)'
      a.fillRect(0, y, S, 1.2)
      b.fillStyle = 'rgba(46,46,46,0.45)'
      b.fillRect(0, y, S, 1.3)
    }
    return { albedo: finishTex(ac, true, 1), bump: finishTex(bc, false, 1), roughness: 0.76, metalness: 0, bumpScale: 0.024 }
  }

  if (kind === 'stone' || kind === 'ground' || kind === 'plaster') {
    const seed = kind === 'stone' ? 131 : kind === 'ground' ? 149 : 163
    const cell = kind === 'plaster' ? 4 : 3
    for (let y = 0; y < S; y += cell) {
      for (let x = 0; x < S; x += cell) {
        const v1 = hash2(x, y, seed)
        const v2 = hash2(x >> 2, y >> 2, seed + 7)
        const mix = v1 * 0.55 + v2 * 0.45
        const contrast = kind === 'plaster' ? 14 : kind === 'ground' ? 28 : 38
        const lum = Math.round(250 - contrast + mix * contrast)
        a.fillStyle = `rgb(${lum},${lum},${lum})`
        a.fillRect(x, y, cell, cell)
        const bv = Math.round(74 + mix * 112)
        b.fillStyle = `rgb(${bv},${bv},${bv})`
        b.fillRect(x, y, cell, cell)
      }
    }
    if (kind === 'stone') {
      for (let i = 0; i < 55; i++) {
        const x = hash2(i, 1, 173) * S
        const y = hash2(i, 2, 173) * S
        const r = 2 + hash2(i, 3, 173) * 5
        const dark = hash2(i, 4, 173) > 0.5
        a.fillStyle = dark ? 'rgba(155,155,164,0.22)' : 'rgba(255,255,255,0.22)'
        a.fillRect(x, y, r, r * 0.7)
        b.fillStyle = dark ? 'rgba(54,54,54,0.38)' : 'rgba(214,214,214,0.36)'
        b.fillRect(x, y, r, r * 0.7)
      }
    }
    if (kind === 'ground') {
      for (let i = 0; i < 200; i++) {
        const x = hash2(i, 1, 181) * S
        const y = hash2(i, 2, 181) * S
        const bright = hash2(i, 3, 181) > 0.46
        a.fillStyle = bright ? 'rgba(255,255,248,0.22)' : 'rgba(148,154,148,0.24)'
        a.fillRect(x, y, 2, 4)
        b.fillStyle = bright ? 'rgba(208,208,208,0.35)' : 'rgba(72,72,72,0.35)'
        b.fillRect(x, y, 2, 4)
      }
    }
    return {
      albedo: finishTex(ac, true, kind === 'ground' ? 6 : 2),
      bump: finishTex(bc, false, kind === 'ground' ? 6 : 2),
      roughness: kind === 'plaster' ? 0.88 : 0.84,
      metalness: 0.0,
      bumpScale: kind === 'stone' ? 0.028 : kind === 'ground' ? 0.022 : 0.011,
    }
  }

  if (kind === 'metal') {
    for (let y = 0; y < S; y++) {
      const v = hash2(0, y, 197)
      const lum = Math.round(240 + v * 14)
      a.fillStyle = `rgb(${lum},${lum},${lum})`
      a.fillRect(0, y, S, 1)
      const bv = Math.round(120 + v * 18)
      b.fillStyle = `rgb(${bv},${bv},${bv})`
      b.fillRect(0, y, S, 1)
    }
    return { albedo: finishTex(ac, true, 1), bump: finishTex(bc, false, 1), roughness: 0.34, metalness: 0.55, bumpScale: 0.005 }
  }

  if (kind === 'leather') {
    for (let y = 0; y < S; y += 3) {
      for (let x = 0; x < S; x += 3) {
        const v = hash2(x, y, 211)
        const lum = Math.round(234 + v * 20)
        a.fillStyle = `rgb(${lum},${lum},${lum})`
        a.fillRect(x, y, 3, 3)
        const bv = Math.round(104 + v * 48)
        b.fillStyle = `rgb(${bv},${bv},${bv})`
        b.fillRect(x, y, 3, 3)
      }
    }
    return { albedo: finishTex(ac, true, 2), bump: finishTex(bc, false, 2), roughness: 0.42, metalness: 0.04, bumpScale: 0.012 }
  }

  if (kind === 'ghost') {
    return { albedo: finishTex(ac, true, 1), bump: finishTex(bc, false, 1), roughness: 0.55, metalness: 0.0, bumpScale: 0.006 }
  }

  return { albedo: finishTex(ac, true, 1), bump: finishTex(bc, false, 1), roughness: 0.14, metalness: 0.08, bumpScale: 0.003 }
}

const SURFACE_CACHE = new Map<SurfaceKind, SurfacePack>()

export function getSurface(kind: SurfaceKind): SurfacePack {
  let pack = SURFACE_CACHE.get(kind)
  if (!pack) {
    pack = buildSurface(kind)
    SURFACE_CACHE.set(kind, pack)
  }
  return pack
}

let SHADOW_TEX: THREE.CanvasTexture | null = null
export function getSoftShadowTexture(): THREE.CanvasTexture {
  if (SHADOW_TEX) return SHADOW_TEX
  const [c, ctx] = makeCanvas(64)
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 31)
  g.addColorStop(0, 'rgba(12, 8, 24, 0.5)')
  g.addColorStop(0.55, 'rgba(14, 10, 28, 0.24)')
  g.addColorStop(1, 'rgba(14, 10, 28, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  SHADOW_TEX = new THREE.CanvasTexture(c)
  SHADOW_TEX.colorSpace = THREE.SRGBColorSpace
  SHADOW_TEX.needsUpdate = true
  return SHADOW_TEX
}

const GEO_CACHE = new Map<SculptShape, THREE.BufferGeometry>()

function makeEggGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 22, 16)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    // Gentle organic pear weighting (8% taper) so torsos feel sculpted without misaligning belly/arms
    const belly = 1 - y * 0.08 + Math.max(0, -y) * 0.03
    pos.setXYZ(i, x * belly, y, z * belly)
  }
  geo.computeVertexNormals()
  return geo
}

function makeBevelBoxGeometry(): THREE.BufferGeometry {
  const s = 0.88
  const shape = new THREE.Shape()
  const r = 0.12
  shape.moveTo(-s, -s - r)
  shape.lineTo(s, -s - r)
  shape.quadraticCurveTo(s + r, -s - r, s + r, -s)
  shape.lineTo(s + r, s)
  shape.quadraticCurveTo(s + r, s + r, s, s + r)
  shape.lineTo(-s, s + r)
  shape.quadraticCurveTo(-s - r, s + r, -s - r, s)
  shape.lineTo(-s - r, -s)
  shape.quadraticCurveTo(-s - r, -s - r, -s, -s - r)
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.76,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.12,
    bevelSegments: 2,
    curveSegments: 3,
  })
  geo.center()
  const pos = geo.attributes.position
  const norm = geo.attributes.normal
  const uvs = new Float32Array(pos.count * 2)
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
    const nx = Math.abs(norm.getX(i)), ny = Math.abs(norm.getY(i)), nz = Math.abs(norm.getZ(i))
    if (ny >= nx && ny >= nz) {
      uvs[i * 2] = x * 0.5 + 0.5
      uvs[i * 2 + 1] = z * 0.5 + 0.5
    } else if (nx >= nz) {
      uvs[i * 2] = z * 0.5 + 0.5
      uvs[i * 2 + 1] = y * 0.5 + 0.5
    } else {
      uvs[i * 2] = x * 0.5 + 0.5
      uvs[i * 2 + 1] = y * 0.5 + 0.5
    }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  return geo
}

function makeRockGeometry(seed: number): THREE.BufferGeometry {
  const base = new THREE.IcosahedronGeometry(1, 1)
  const geo = base.toNonIndexed()
  base.dispose()
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
    const kx = Math.round(x * 100)
    const ky = Math.round(y * 100)
    const kz = Math.round(z * 100)
    const h = hash2(kx * 31 + ky, kz * 17 + ky, seed)
    const scale = 0.78 + h * 0.34
    const flatBottom = y < -0.35 ? 0.82 : 1.0
    pos.setXYZ(i, x * scale, y * scale * flatBottom, z * scale)
  }
  geo.computeVertexNormals()
  return geo
}

export function getSculptShape(s: SculptShape): THREE.BufferGeometry {
  let geo = GEO_CACHE.get(s)
  if (geo) return geo
  switch (s) {
    case 'ball': geo = new THREE.SphereGeometry(1, 22, 16); break
    case 'egg': geo = makeEggGeometry(); break
    case 'cone': geo = new THREE.ConeGeometry(1, 2, 16); break
    case 'tube': geo = new THREE.CylinderGeometry(1, 1, 2, 18); break
    case 'box': geo = new THREE.BoxGeometry(2, 2, 2); break
    case 'bevelBox': geo = makeBevelBoxGeometry(); break
    case 'capsule': {
      geo = new THREE.CapsuleGeometry(1, 0.5, 8, 14)
      // Normalize half-height from 1.25 -> 1.0 so capsule fits exact [-1..1] half-extents in X, Y, Z.
      geo.scale(1, 0.8, 1)
      break
    }
    case 'rock': geo = makeRockGeometry(401); break
    case 'rockB': geo = makeRockGeometry(709); break
    case 'dome': geo = new THREE.SphereGeometry(1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55); break
  }
  GEO_CACHE.set(s, geo)
  return geo
}

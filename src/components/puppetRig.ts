import { toonEye, type FaceEye } from './eyeRig'
import * as THREE from 'three'
import { isCritter } from '../engine/critters'
import type { Anim, CastMember, SetName } from '../engine/showScript'
import { blobShadow, dress, makeCritter, ToonKit } from './critterRig'
import { makeMouth } from './mouthRig'
import { makeFace, MOODS, type Face, type Mood } from './faces'
import { CRITTER_SETS, type StageSet } from './critterSets'
import { getSurface } from './puppetMaterials'
import { STORY_SETS } from './storySets'
import { WILD_SETS } from './wildSets'

// One interface, three builds. All puppets share handcrafted tactile PBR materials,
// sculpted anatomy, glossy stop-motion eyes, articulated ears/limbs, and the shared face kit.
export interface Puppet {
  group: THREE.Group
  body: THREE.Group
  head: THREE.Group
  jaw: THREE.Object3D
  armL: THREE.Object3D
  armR: THREE.Object3D
  tail?: THREE.Object3D
  /** Antennae and hinged ears. `userData.sway` sets how far they swing. */
  antennae: THREE.Object3D[]
  wings?: THREE.Object3D[]
  face: Face
  /** Left, right. Step in scenes that walk. */
  feet: THREE.Object3D[]
  height: number
  /** Where a close-up looks, as a fraction of height. Critters are mostly head, so theirs is lower. */
  aim: number
  dispose: () => void
}

export function makePuppet(member: CastMember): Puppet {
  const { look } = member
  if (isCritter(look)) return makeCritter({ ...member, look })
  if (look === 'dog') return makeDog(member)
  if (look === 'bug') return makeBug(member)
  return makeGuy(member)
}

const LINE = 0.016

function skeleton() {
  const group = new THREE.Group()
  const body = new THREE.Group()
  const head = new THREE.Group()
  const jaw = new THREE.Group()
  const armL = new THREE.Group()
  const armR = new THREE.Group()
  group.add(body)
  body.add(head, armL, armR)
  head.add(jaw)
  return { group, body, head, jaw, armL, armR }
}

// Hair is the skull itself, pushed outward: nothing at the hairline, thickest at the crown.
function growHair(...skull: [number, number, number]) {
  const edge = Math.PI * 0.44
  const geo = new THREE.SphereGeometry(1, 32, 14, 0, Math.PI * 2, 0, edge)
  const at = geo.attributes.position
  const p = new THREE.Vector3()
  for (let i = 0; i < at.count; i++) {
    p.fromBufferAttribute(at, i)
    p.multiplyScalar(1 + 0.1 * (1 - (Math.acos(Math.min(1, p.y)) / edge) ** 4))
    at.setXYZ(i, p.x, p.y, p.z)
  }
  geo.rotateX(-0.4).scale(...skull).computeVertexNormals()
  return geo
}

// Handcrafted stop-motion clay-and-cloth person with sculpted lapels, hair, collar, and enamel eyes.
function makeGuy(member: CastMember): Puppet {
  const kit = new ToonKit()
  const rawAccent = member.accent ?? '#9e2a3b'
  const accentHsl = { h: 0, s: 0, l: 0 }
  new THREE.Color(rawAccent).getHSL(accentHsl)
  // Avoid cream-on-cream disappearing tie against the #f4efe4 dress shirt
  const tieHex = accentHsl.l > 0.72 && accentHsl.s < 0.45 ? '#9e2a3b' : rawAccent
  const main = kit.mat(member.color, 'cloth')
  const lapelMat = kit.mat('#' + new THREE.Color(member.color).multiplyScalar(0.84).getHexString(), 'cloth')
  const accent = kit.mat(tieHex, 'cloth')
  const shirt = kit.mat('#f4efe4', 'cloth')
  const trousers = kit.mat('#2a3048', 'cloth')
  const shoe = kit.mat('#261d1c', 'leather')
  const skinColor = '#eeb584'
  const skin = kit.mat(skinColor, 'felt')
  const hair = kit.mat(member.hair ?? '#2b1b12', 'wool')
  const metal = kit.mat('#24202c', 'metal')
  const mouthInside = kit.flat('#3a0710')
  const { group, body, head, jaw, armL, armR } = skeleton()

  const santa = (member.wear ?? []).includes('santahat')
  if (santa) {
    // Jolly round Santa coat with white fur trim, belt, and gold buckle
    const fur = kit.mat('#fbf8f2', 'wool')
    const belt = kit.mat('#241c1d', 'leather')
    const buckle = kit.mat('#f4c442', 'metal')
    kit.part(body, 'ball', main, [0, 0.72, 0.02], [0.43, 0.44, 0.36])
    kit.part(body, 'tube', fur, [0, 0.43, 0.02], [0.39, 0.07, 0.34])
    kit.part(body, 'bevelBox', fur, [0, 0.76, 0.365], [0.055, 0.31, 0.028])
    kit.part(body, 'tube', belt, [0, 0.67, 0.02], [0.42, 0.065, 0.355])
    kit.part(body, 'bevelBox', buckle, [0, 0.67, 0.388], [0.075, 0.065, 0.022])
  } else {
    // Tailored suit torso + crisp V-neck shirt + knotted pointed tie + overlapping lapels + buttons
    kit.part(body, 'bevelBox', main, [0, 0.78, 0], [0.29, 0.36, 0.175])
    kit.part(body, 'bevelBox', shirt, [0, 0.96, 0.172], [0.105, 0.17, 0.018])
    // Tie knot, blade, and pointed tip sitting cleanly proud of the shirt front
    kit.part(body, 'bevelBox', accent, [0, 1.075, 0.196], [0.032, 0.026, 0.016])
    kit.part(body, 'bevelBox', accent, [0, 0.92, 0.194], [0.032, 0.135, 0.013])
    kit.part(body, 'cone', accent, [0, 0.75, 0.194], [0.034, 0.042, 0.014], { rot: [0, 0, Math.PI] })
    // Slightly shaded lapels clearly overlapping the outer shirt edges
    for (const s of [-1, 1]) {
      kit.part(body, 'bevelBox', lapelMat, [s * 0.108, 0.955, 0.184], [0.052, 0.185, 0.018], { rot: [0, 0, s * -0.24] })
    }
    for (const by of [0.58, 0.68]) {
      kit.part(body, 'ball', kit.mat('#e8c45a', 'metal'), [0, by, 0.184], [0.016, 0.016, 0.012], { shadow: false })
    }
  }
  // Articulated legs + leather shoes
  const feet = [-1, 1].map((s) => {
    const leg = new THREE.Group()
    leg.position.set(s * 0.14, 0.25, 0)
    body.add(leg)
    kit.part(leg, 'capsule', trousers, [0, 0.04, 0], [0.105, 0.19, 0.105])
    kit.part(leg, 'bevelBox', shoe, [0, -0.19, 0.055], [0.105, 0.065, 0.145])
    return leg
  })
  kit.part(body, 'tube', skin, [0, 1.19, 0], [0.085, 0.07, 0.085])

  // Smooth solid rounded head ellipsoid (zero cheek-to-cheek split, zero rectangular jaw block)
  head.position.set(0, 1.46, 0)
  const rx = 0.26, ry = 0.275, rz = 0.245
  kit.part(head, 'ball', skin, [0, 0, 0], [rx, ry, rz])

  // Ears, sculpted nose, cropped scalp hair tilted back so hairline clears brows & eyes cleanly
  for (const s of [-1, 1]) {
    kit.part(head, 'ball', skin, [s * (rx + 0.005), 0.0, -0.015], [0.048, 0.068, 0.04])
  }
  kit.part(head, 'ball', skin, [0, -0.005, rz + 0.018], [0.044, 0.052, 0.052])
  const hairCap = new THREE.Mesh(kit.own(growHair(rx, ry, rz)), hair)
  hairCap.castShadow = true
  hairCap.receiveShadow = true
  head.add(hairCap)
  if (member.hair && member.glasses) {
    // Anchor co-host back bob volume tucked neatly behind ears/eyeline
    kit.part(head, 'ball', hair, [0, -0.04, -0.145], [rx * 1.06, 0.165, 0.115])
  }

  const eyes: FaceEye[] = [-1, 1].map((s) => toonEye(kit, head, s, [s * 0.095, 0.062, rz * 0.97], 0.058, false, '#446888'))
  if (member.glasses) {
    for (const s of [-1, 1]) {
      const rim = new THREE.Mesh(kit.own(new THREE.TorusGeometry(0.072, 0.011, 6, 16)), metal)
      rim.position.set(s * 0.095, 0.062, rz + 0.038)
      head.add(rim)
    }
    kit.part(head, 'tube', metal, [0, 0.068, rz + 0.04], [0.009, 0.048, 0.009], { rot: [0, 0, Math.PI / 2], shadow: false })
  }

  // Front-only sculpted mouth pocket + rounded lower chin cover (hinged smoothly, never cuts cheeks)
  kit.part(head, 'ball', mouthInside, [0, -0.135, 0.166], [0.082, 0.03, 0.056], { shadow: false })
  kit.part(head, 'ball', kit.gloss('#faf7f0'), [0, -0.114, 0.196], [0.052, 0.01, 0.013], { shadow: false })
  jaw.position.set(0, -0.105, 0.11)
  kit.part(jaw, 'ball', skin, [0, -0.036, 0.056], [0.094, 0.038, 0.066])
  kit.part(jaw, 'ball', kit.mat('#e26c7c', 'leather'), [0, -0.022, 0.06], [0.048, 0.013, 0.045], { shadow: false })

  for (const [g, s] of [[armL, -1], [armR, 1]] as const) {
    g.position.set(s * (santa ? 0.46 : 0.39), 1.03, 0)
    kit.part(g, 'ball', main, [s * -0.04, 0, 0], [0.084, 0.084, 0.084])
    kit.part(g, 'capsule', main, [s * 0.02, -0.22, 0], [0.074, 0.2, 0.074])
    kit.part(g, 'tube', shirt, [s * 0.03, -0.42, 0], [0.064, 0.025, 0.064])
    kit.part(g, 'ball', skin, [s * 0.035, -0.49, 0.015], [0.08, 0.082, 0.08])
  }

  const face = makeFace(kit, { head, eyes, r: 0.058, skin: skinColor, side: 0.27, top: 0.29, cheek: [0.155, -0.04, 0.205], surface: 'felt' })
  blobShadow(kit, group, 0.46, 0.34)
  dress(kit, { head, body, top: 0.29, fit: 0.8, eyes: [0.11, 0.08, 0.34], neck: [0, 1.16, 0], collar: [0.3, 0.24] }, member.wear ?? [])
  const scale = member.scale ?? 1
  group.scale.setScalar(scale)
  return {
    group, body, head, jaw, armL, armR, antennae: [], face, feet, height: 1.8 * scale, aim: 0.68,
    dispose: () => kit.dispose(),
  }
}

// Taller, lankier stop-motion dog: brushed fur coat, hinged floppy ears, leather collar + brass tag, wet nose.
function makeDog(member: CastMember): Puppet {
  const kit = new ToonKit()
  const line = LINE
  const main = kit.mat(member.color, 'fur')
  const accent = kit.mat(member.accent ?? '#f2e2b8', 'fur')
  const brownHex = '#' + new THREE.Color(member.color).lerp(new THREE.Color('#3a1c10'), 0.62).getHexString()
  const brown = kit.mat(brownHex, 'fur')
  const leatherNose = kit.gloss('#1a141e')
  const { group, body, head, jaw, armL, armR } = skeleton()

  kit.part(body, 'egg', main, [0, 0.8, 0], [0.34, 0.42, 0.26], { line })
  kit.part(body, 'egg', accent, [0, 0.78, 0.065], [0.24, 0.33, 0.22])
  const feet = [-1, 1].map((s) => {
    const leg = new THREE.Group()
    leg.position.set(s * 0.16, 0.25, 0)
    body.add(leg)
    kit.part(leg, 'capsule', main, [0, 0.02, 0], [0.1, 0.18, 0.1], { line })
    kit.part(leg, 'ball', accent, [0, -0.16, 0.07], [0.13, 0.088, 0.18], { line })
    for (const tx of [-0.055, 0, 0.055]) {
      kit.part(leg, 'ball', accent, [tx, -0.18, 0.2], [0.044, 0.042, 0.048])
    }
    return leg
  })
  if (!member.wear?.includes('scarf') && !member.wear?.includes('bowtie')) {
    kit.part(body, 'tube', kit.mat('#c92f42', 'leather'), [0, 1.14, 0.01], [0.21, 0.045, 0.19], { line })
    kit.part(body, 'tube', kit.mat('#f4c442', 'metal'), [0, 1.055, 0.205], [0.062, 0.016, 0.062], { rot: [Math.PI / 2, 0, 0], line: 0.012 })
  }

  head.position.set(0, 1.46, 0)
  kit.part(head, 'ball', main, [0, 0, 0], [0.35, 0.31, 0.3], { line })
  // Crown fur tuft
  kit.part(head, 'cone', brown, [0, 0.31, -0.05], [0.07, 0.12, 0.06], { rot: [-0.4, 0, 0.12] })
  const ears = [-1, 1].map((s) => {
    const ear = new THREE.Group()
    ear.position.set(s * 0.3, 0.17, -0.02)
    ear.userData.sway = 0.095
    head.add(ear)
    kit.part(ear, 'capsule', brown, [s * 0.07, -0.18, 0], [0.115, 0.22, 0.072], { rot: [0, 0, s * 0.28], line })
    return ear
  })
  const eyes: FaceEye[] = []
  kit.part(head, 'ball', brown, [0.16, 0.11, 0.185], [0.135, 0.15, 0.085], { rot: [0, 0.4, -0.2] })
  for (const s of [-1, 1]) eyes.push(toonEye(kit, head, s, [s * 0.15, 0.11, 0.25], 0.085, false, '#7a4b24'))
  const at = [0, -0.07, 0.29] as const, size = [0.185, 0.11, 0.205] as const
  kit.part(head, 'ball', accent, at, size, { line: line * 0.8 })
  makeMouth(kit, jaw, { at, size, hinge: [0, -0.15, 0.17], lower: accent })
  kit.part(head, 'ball', leatherNose, [0, -0.015, 0.468], [0.072, 0.052, 0.048])
  kit.part(head, 'ball', kit.flat('#ffffff'), [0.022, 0.008, 0.506], [0.02, 0.013, 0.01], { shadow: false })

  const tail = new THREE.Group()
  tail.position.set(0, 0.55, -0.2)
  body.add(tail)
  for (const [x, y, r] of [[0.1, 0.04, 0.078], [0.2, 0.13, 0.076], [0.27, 0.25, 0.072], [0.3, 0.38, 0.058]]) {
    kit.part(tail, 'ball', r < 0.06 ? accent : main, [x, y, -0.1], [r, r * 1.25, r], { line })
  }

  for (const [g, s] of [[armL, -1], [armR, 1]] as const) {
    g.position.set(s * 0.3, 1.04, 0.02)
    kit.part(g, 'capsule', main, [s * 0.06, -0.2, 0], [0.09, 0.21, 0.09], { rot: [0, 0, s * 0.22], line })
    kit.part(g, 'ball', accent, [s * 0.12, -0.42, 0.02], [0.106, 0.1, 0.106], { line })
  }
  const face = makeFace(kit, { head, eyes, r: 0.085, skin: member.color, side: 0.4, top: 0.3, cheek: [0.24, -0.04, 0.21], surface: 'fur' })
  blobShadow(kit, group, 0.48, 0.38)
  dress(kit, { head, body, top: 0.31, fit: 0.9, eyes: [0.15, 0.11, 0.33], neck: [0, 1.14, 0], collar: [0.24, 0.21] }, member.wear ?? [])
  const scale = member.scale ?? 1
  group.scale.setScalar(scale)
  return { group, body, head, jaw, armL, armR, tail, antennae: ears, face, feet, height: 1.8 * scale, aim: 0.68, dispose: () => kit.dispose() }
}

// Iridescent chitin beetle/bug with gossamer wings, antennae orbs, and stitched cloth gloves.
function makeBug(member: CastMember): Puppet {
  const kit = new ToonKit()
  const line = LINE
  const accentColor = member.accent ?? '#f2e2b8'
  const main = kit.mat(member.color, 'scales')
  main.metalness = 0.2
  main.roughness = 0.36
  const accent = kit.mat(accentColor, 'felt')
  const dark = kit.mat('#2b2036', 'leather')
  const { group, body, head, jaw, armL, armR } = skeleton()

  kit.part(body, 'egg', accent, [0, 0.5, -0.24], [0.28, 0.29, 0.26], { line })
  kit.part(body, 'egg', main, [0, 0.58, 0], [0.34, 0.4, 0.3], { line })
  kit.part(body, 'egg', accent, [0, 0.54, 0.075], [0.22, 0.3, 0.25])
  for (const s of [-1, 1]) for (const [x, y, z, r] of [[0.27, 0.74, 0.13, 0.06], [0.31, 0.5, 0.1, 0.07]]) {
    kit.part(body, 'ball', dark, [s * x, y, z], [r * 0.6, r, r], { rot: [0, s * -0.5, 0] })
  }
  for (const y of [0.34, 0.46]) for (const s of [-1, 1]) {
    kit.part(body, 'capsule', dark, [s * 0.38, y, 0.02], [0.024, 0.12, 0.024], { rot: [0, 0, s * 1.05] })
  }
  const feet = [-1, 1].map((s) => kit.part(body, 'ball', dark, [s * 0.16, 0.08, 0.08], [0.13, 0.08, 0.17], { line }))

  const glassy = kit.own(new THREE.MeshStandardMaterial({
    color: accentColor,
    transparent: true,
    opacity: 0.62,
    emissive: accentColor,
    emissiveIntensity: 0.22,
    roughness: 0.16,
    metalness: 0.12,
  }))
  const wings = [-1, 1].map((s) => {
    const wing = new THREE.Group()
    wing.position.set(s * 0.1, 0.86, -0.2)
    wing.userData.side = s
    body.add(wing)
    kit.part(wing, 'ball', glassy, [s * 0.34, 0.12, 0], [0.33, 0.15, 0.025], { rot: [0, 0, s * 0.45], shadow: false })
    kit.part(wing, 'ball', glassy, [s * 0.28, -0.1, 0], [0.25, 0.11, 0.025], { rot: [0, 0, s * -0.15], shadow: false })
    return wing
  })

  head.position.set(0, 1.15, 0.06)
  kit.part(head, 'ball', main, [0, 0, 0], [0.33, 0.29, 0.28], { line })
  const eyes = [-1, 1].map((s) => toonEye(kit, head, s, [s * 0.145, 0.07, 0.225], 0.13, false, '#44a888'))
  for (const s of [-1, 1]) kit.part(head, 'ball', kit.mat('#f48c9a', 'felt'), [s * 0.22, -0.075, 0.19], [0.048, 0.03, 0.024], { rot: [0, s * 0.72, 0], shadow: false })
  const antennae = [-1, 1].map((s) => {
    const a = new THREE.Group()
    a.position.set(s * 0.1, 0.25, 0.03)
    head.add(a)
    kit.part(a, 'capsule', dark, [s * 0.03, 0.09, 0], [0.018, 0.09, 0.018], { rot: [0, 0, s * -0.3] })
    kit.part(a, 'capsule', dark, [s * 0.1, 0.23, 0], [0.018, 0.075, 0.018], { rot: [0, 0, s * -0.75] })
    kit.part(a, 'ball', kit.glow(accentColor, 0.5), [s * 0.17, 0.29, 0], [0.062, 0.062, 0.062], { line })
    return a
  })
  // Flush sculpted mouth seated inside the beetle head contour (zero protruding lip ring)
  const mouthY = -0.115
  const mouthZ = 0.28 * Math.sqrt(Math.max(0, 1 - (mouthY / 0.29) ** 2))
  jaw.position.set(0, mouthY, mouthZ - 0.13)
  kit.part(head, 'ball', kit.flat('#4a0c1e'), [0, mouthY - 0.022, mouthZ - 0.024], [0.064, 0.022, 0.022], { shadow: false })
  kit.part(head, 'ball', kit.mat('#e8627a', 'leather'), [0, mouthY - 0.028, mouthZ - 0.02], [0.036, 0.01, 0.018], { shadow: false })
  kit.part(jaw, 'ball', main, [0, -0.022, 0.118], [0.088, 0.032, 0.03], { shadow: false })

  for (const [g, s] of [[armL, -1], [armR, 1]] as const) {
    g.position.set(s * 0.3, 0.76, 0.06)
    kit.part(g, 'capsule', dark, [s * 0.06, -0.13, 0], [0.032, 0.14, 0.032], { rot: [0, 0, s * 0.4] })
    kit.part(g, 'ball', kit.mat('#f8f6f0', 'cloth'), [s * 0.13, -0.29, 0.02], [0.082, 0.082, 0.082], { line })
  }
  const face = makeFace(kit, { head, eyes, r: 0.13, skin: member.color, side: 0.35, top: 0.3, cheek: [0.24, -0.09, 0.19], surface: 'scales' })
  blobShadow(kit, group, 0.46, 0.4)
  dress(kit, { head, body, top: 0.29, fit: 0.8, eyes: [0.14, 0.07, 0.3], neck: [0, 0.88, 0.02], collar: [0.27, 0.25] }, member.wear ?? [])
  const scale = member.scale ?? 1
  group.scale.setScalar(scale)
  return { group, body, head, jaw, armL, armR, antennae, wings, face, feet, height: 1.5 * scale, aim: 0.68, dispose: () => kit.dispose() }
}

/** What a puppet is feeling, for how long, and how far it turns its head to look at somebody. */
export interface Feeling { mood: Mood; age: number; toward: number }
export const CALM: Feeling = { mood: 'neutral', age: 9, toward: 0 }

/** The close-up. Aimed low enough to keep mouths above the captions, with headroom for a raincloud. */
export function frameCloseUp(cam: THREE.PerspectiveCamera, p: Puppet) {
  const { x, y, z } = p.group.position
  cam.position.set(x * 0.85 + 0.25, y + p.height * 0.8, z + 2.4)
  cam.lookAt(x, y + p.height * p.aim, z)
}

// Animation offsets. Called every broadcast tick with seconds since the act began.
export function animatePuppet(
  p: Puppet,
  anim: Anim | null,
  t: number,
  speaking: boolean,
  now: number,
  walking = false,
  feel: Feeling = CALM,
  _speechEnv?: number,
) {
  const m = MOODS[feel.mood]
  p.body.position.set(0, 0, 0)
  p.body.rotation.set(0, 0, 0)
  p.head.rotation.set(0, 0, 0)
  p.armL.rotation.set(0, 0, 0)
  p.armR.rotation.set(0, 0, 0)
  p.group.rotation.y = 0

  if (speaking) {
    p.head.rotation.x = Math.sin(now * 9) * 0.05
    p.head.rotation.y = Math.sin(now * 3.1) * 0.12
    p.armR.rotation.z = 0.2 + Math.sin(now * 7) * 0.1
  } else {
    p.body.position.y = Math.abs(Math.sin(now * 1.7)) * 0.01
    p.head.rotation.z = Math.sin(now * 0.9) * 0.03
  }
  if (p.tail) p.tail.rotation.y = Math.sin(now * (speaking ? 14 : 6)) * 0.5
  p.antennae.forEach((a, i) => (a.rotation.z = Math.sin(now * 4 + i * 2) * (a.userData.sway ?? 0.18)))
  if (p.wings) {
    for (const w of p.wings) {
      const fast = speaking || m.bounce
      w.rotation.y = w.userData.side * (0.35 + Math.sin(now * (fast ? 46 : 5)) * (fast ? 0.45 : 0.12))
    }
  }
  p.face.apply(feel.mood, feel.age, now)

  // Body language goes under the walk and the acts, so a furious puppet can still hop.
  const k = Math.min(1, feel.age / 0.14)
  p.head.rotation.x += (m.pitch ?? 0) * k + (m.nod ? Math.sin(now * 1.5) * m.nod : 0)
  p.head.rotation.y += feel.toward
  p.head.rotation.z += (m.roll ?? 0) * k
  p.body.rotation.x = (m.lean ?? 0) * k
  if (m.shake) p.head.rotation.z += Math.sin(now * 19) * m.shake * 0.8
  if (m.bounce) p.body.position.y += Math.abs(Math.sin(now * 7.5)) * m.bounce
  const squash = (m.squash ?? 0) * k
  p.body.scale.set(1 + squash * 0.6, 1 - squash, 1 + squash * 0.6)

  if (walking) {
    const step = now * 6.5
    p.body.position.y += Math.abs(Math.sin(step)) * 0.05
    p.body.rotation.z = Math.sin(step) * 0.045
    p.armL.rotation.x = Math.sin(step) * 0.5
    if (!speaking) p.armR.rotation.x = -Math.sin(step) * 0.5
    p.feet.forEach((f, i) => {
      const rest = (f.userData.rest ??= f.position.clone()) as THREE.Vector3
      const swing = step + i * Math.PI
      f.position.z = rest.z + Math.sin(swing) * 0.13
      f.position.y = rest.y + Math.max(0, Math.cos(swing)) * 0.08
      f.rotation.x = -Math.sin(swing) * 0.2
    })
  } else {
    p.feet.forEach((f) => {
      const rest = f.userData.rest as THREE.Vector3 | undefined
      if (rest) {
        f.position.copy(rest)
        f.rotation.x = 0
      }
    })
  }

  if (!anim) return
  const u = Math.min(1, t / 0.8)
  switch (anim) {
    case 'nod':
      p.head.rotation.x = Math.sin(u * Math.PI * 4) * 0.35
      break
    case 'shrug':
      p.armL.rotation.z = -Math.sin(u * Math.PI) * 0.9
      p.armR.rotation.z = Math.sin(u * Math.PI) * 0.9
      p.body.position.y = Math.sin(u * Math.PI) * 0.04
      break
    case 'bonk':
      p.head.rotation.x = u < 0.35 ? -0.5 * (u / 0.35) : -0.5 + 1.1 * Math.min(1, (u - 0.35) / 0.15) * (1 - Math.max(0, (u - 0.5) * 2))
      p.armR.rotation.x = -2.6 * Math.sin(u * Math.PI)
      break
    case 'hop':
      p.body.position.y = Math.abs(Math.sin(u * Math.PI * 2)) * 0.45
      break
    case 'spin':
      p.group.rotation.y = u * Math.PI * 2
      break
    case 'wiggle':
      p.body.rotation.z = Math.sin(u * Math.PI * 8) * 0.18
      break
    case 'wave':
      p.armR.rotation.x = 0
      p.armR.rotation.z = Math.min(1, u * 5, (1 - u) * 5) * (2.3 + Math.sin(t * 16) * 0.3)
      break
    case 'dance':
      p.body.rotation.z = Math.sin(u * Math.PI * 4) * 0.2
      p.body.position.y = Math.abs(Math.sin(u * Math.PI * 4)) * 0.14
      p.armL.rotation.z = -1.2 + Math.sin(u * Math.PI * 4) * 0.85
      p.armR.rotation.z = 1.2 + Math.sin(u * Math.PI * 4) * 0.85
      break
    case 'clap': {
      const e = Math.min(1, u * 6, (1 - u) * 6)
      const beat = Math.max(0, Math.sin(t * 24))
      p.armL.rotation.x = -1.15 * e
      p.armR.rotation.x = -1.15 * e
      p.armL.rotation.z = (0.15 + beat * 0.5) * e
      p.armR.rotation.z = -(0.15 + beat * 0.5) * e
      break
    }
  }
}

// ---- sets --------------------------------------------------------------------------
function paintedTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat = false) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const tex = new THREE.CanvasTexture(canvas)
  tex.magFilter = THREE.LinearFilter
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.colorSpace = THREE.SRGBColorSpace
  tex.generateMipmaps = true
  if (repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  return tex
}

const SCENES: Record<Exclude<SetName, 'yard' | 'desk'>, (color?: string) => StageSet> = { ...CRITTER_SETS, ...WILD_SETS, ...STORY_SETS }

export function makeSet(name: SetName, color?: string): StageSet {
  if (name !== 'yard' && name !== 'desk') return SCENES[name](color)
  const kit = new ToonKit()
  const group = new THREE.Group()
  const mesh = (geo: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, cast = true) => {
    kit.own(geo)
    const m = new THREE.Mesh(geo, material)
    m.position.set(x, y, z)
    m.castShadow = cast && !(material instanceof THREE.MeshBasicMaterial)
    m.receiveShadow = !(material instanceof THREE.MeshBasicMaterial)
    group.add(m)
    return m
  }

  if (name === 'yard') {
    const grass = paintedTexture(128, 128, (c) => {
      c.fillStyle = '#4c963e'
      c.fillRect(0, 0, 128, 128)
      for (let i = 0; i < 420; i++) {
        const x = (i * 47) % 128
        const y = (i * 89) % 128
        c.fillStyle = i % 3 === 0 ? '#68b64f' : i % 3 === 1 ? '#3b8232' : '#58a644'
        c.fillRect(x, y, 2, 5 + (i % 4))
      }
    }, true)
    grass.repeat.set(12, 12)
    kit.own(grass)
    const gPack = getSurface('ground')
    const floorMat = kit.own(new THREE.MeshStandardMaterial({ map: grass, bumpMap: gPack.bump, bumpScale: 0.03, roughness: 0.9 }))
    mesh(new THREE.PlaneGeometry(40, 40), floorMat, 0, 0, -4, false).rotation.x = -Math.PI / 2

    const sky = paintedTexture(128, 128, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 128)
      g.addColorStop(0, '#3a7ee0')
      g.addColorStop(0.55, '#7cbcf4')
      g.addColorStop(1, '#d6f0ff')
      c.fillStyle = g
      c.fillRect(0, 0, 128, 128)
      c.fillStyle = 'rgba(255,255,255,0.22)'
      for (let i = 0; i < 8; i++) {
        c.beginPath()
        c.ellipse(16 + i * 18, 32 + (i % 3) * 14, 18, 6, 0, 0, Math.PI * 2)
        c.fill()
      }
    })
    kit.own(sky)
    mesh(new THREE.PlaneGeometry(40, 16), kit.own(new THREE.MeshBasicMaterial({ map: sky, fog: false })), 0, 7, -12, false)

    const planks = kit.mat('#f2ead8', 'wood')
    for (let i = -8; i <= 8; i++) {
      const plank = kit.part(group, 'bevelBox', planks, [i * 0.42, 0.65, -2.4], [0.165, 0.65 + (i % 3) * 0.03, 0.04])
      plank.rotation.z = (i % 2) * 0.012
    }
    kit.part(group, 'bevelBox', planks, [0, 0.45, -2.3], [3.6, 0.05, 0.05])
    kit.part(group, 'bevelBox', planks, [0, 1.0, -2.3], [3.6, 0.05, 0.05])

    const sun = kit.part(group, 'ball', kit.glow('#fff08a', 1.1), [3, 3.6, -8], [0.7, 0.7, 0.45], { shadow: false })
    sun.name = 'sun'
    // Lush sculpted yard tree
    const bark = kit.mat('#724524', 'wood')
    const leafA = kit.mat('#348c3e', 'felt')
    const leafB = kit.mat('#4ea848', 'felt')
    const treeG = new THREE.Group()
    treeG.position.set(-5, 0, -4)
    group.add(treeG)
    kit.part(treeG, 'tube', bark, [0, 0.85, 0], [0.22, 0.85, 0.22])
    kit.part(treeG, 'ball', leafA, [0, 2.2, 0], [1.05, 0.92, 0.9])
    kit.part(treeG, 'ball', leafB, [-0.65, 1.95, 0.25], [0.72, 0.66, 0.68])
    kit.part(treeG, 'ball', leafB, [0.62, 2.05, -0.1], [0.74, 0.68, 0.68])

    // Handcrafted doghouse
    kit.part(group, 'bevelBox', kit.mat('#b8382c', 'wood'), [3.4, 0.45, -3.4], [0.52, 0.46, 0.52])
    kit.part(group, 'cone', kit.mat('#72281e', 'wood'), [3.4, 1.22, -3.4], [0.88, 0.34, 0.88], { rot: [0, Math.PI / 4, 0] })
    kit.part(group, 'dome', kit.flat('#14101c'), [3.4, 0.2, -2.87], [0.2, 0.34, 0.04], { shadow: false })
    return {
      group,
      background: '#bfe6ff',
      fog: '#cfeaff',
      tick: (now) => {
        treeG.rotation.z = Math.sin(now * 0.9) * 0.02
      },
      dispose: () => kit.dispose(),
    }
  }

  // desk: rich broadcast newsroom miniature set
  const wall = paintedTexture(256, 128, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 128)
    g.addColorStop(0, '#120c38')
    g.addColorStop(0.6, '#221a64')
    g.addColorStop(1, '#322684')
    c.fillStyle = g
    c.fillRect(0, 0, 256, 128)
    c.fillStyle = 'rgba(130, 120, 240, 0.16)'
    for (let x = 0; x < 256; x += 24) c.fillRect(x, 0, 2, 128)
    // City skyline silhouette with glowing windows
    for (let x = 0; x < 256; x += 18) {
      const h = 32 + ((x * 13) % 44)
      c.fillStyle = '#090620'
      c.fillRect(x, 128 - h, 16, h)
      c.fillStyle = '#ffd264'
      for (let y = 134 - h; y < 122; y += 9) {
        if ((x + y) % 3 !== 0) c.fillRect(x + 3, y, 4, 4)
        if ((x * 2 + y) % 4 !== 0) c.fillRect(x + 9, y, 4, 4)
      }
    }
  })
  kit.own(wall)
  mesh(new THREE.PlaneGeometry(9.6, 4.8), kit.own(new THREE.MeshBasicMaterial({ map: wall })), 0, 2.2, -2.6, false)
  const desk = kit.part(group, 'bevelBox', kit.mat('#5d3e7e', 'wood'), [0, 0.45, 0.62], [2.7, 0.45, 0.4])
  desk.name = 'desk'
  kit.part(group, 'bevelBox', kit.mat('#ddd0f2', 'stone'), [0, 0.93, 0.62], [2.78, 0.04, 0.46])
  kit.part(group, 'bevelBox', kit.mat('#f4c44e', 'metal'), [0, 0.5, 1.03], [0.7, 0.17, 0.025])
  const mango = kit.part(group, 'ball', kit.mat('#ff9224', 'felt'), [0, 3.0, -2.2], [0.44, 0.44, 0.44])
  mango.name = 'sun'
  const floor = mesh(new THREE.PlaneGeometry(14, 12), kit.mat('#2c2548', 'stone'), 0, 0, 1, false)
  floor.rotation.x = -Math.PI / 2
  return { group, background: '#0c0828', fog: '#120e34', ambient: '#b8b4f0', sun: '#ffe8c4', dispose: () => kit.dispose() }
}

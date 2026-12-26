import { fitLid, type FaceEye } from './eyeRig'
import * as THREE from 'three'
import type { Emote } from '../engine/showScript'
import { INK, type ToonKit } from './critterRig'
import type { SurfaceKind } from './puppetMaterials'

// One face kit for every puppet. A mood is a row of numbers, so a new expression is a new row
// and a new animal gets all of them for free. Everything is built once and hidden; the frame
// loop only moves, scales and shows parts.

/** The nine script emotes, plus the faces listeners pull while somebody else is talking. */
export type Mood = Emote | 'startled' | 'deadpan' | 'concerned' | 'amused' | 'curious'

interface MoodSpec {
  /** 0 is open, 0.5 covers the top half of the eye, 1 is shut. */
  lid?: number
  /** Eye size and pupil size. */
  wide?: number
  pupil?: number
  /** Pupils drift sideways, -1 to 1. `shifty` darts back and forth instead. */
  look?: number
  shifty?: boolean
  /** Happy upside-down-U eyes. */
  arc?: boolean
  /** Brow slant: above 0 is angry, below 0 is worried. Left out, no brows. */
  brow?: number
  raise?: number
  /** Only one brow goes up. */
  quirk?: number
  flush?: boolean
  fx?: 'sweat' | 'zzz' | 'cloud' | 'steam'
  /** How far the jaw drops on a loud syllable, where 1 is normal. */
  jaw?: number
  /** Jaw angle while silent. */
  gape?: number
  // Body language
  pitch?: number
  roll?: number
  lean?: number
  squash?: number
  shake?: number
  bounce?: number
  nod?: number
}

export const MOODS: Record<Mood, MoodSpec> = {
  neutral: {},
  smug: { lid: 0.5, look: 0.5, brow: 0.14, quirk: 0.058, roll: 0.13, pitch: -0.08, lean: -0.06 },
  panicked: { wide: 1.36, pupil: 0.52, brow: -0.46, raise: 0.015, fx: 'sweat', jaw: 1.3, shake: 0.015 },
  sleepy: { lid: 0.74, brow: -0.2, fx: 'zzz', jaw: 0.75, pitch: 0.11, nod: 0.13, squash: 0.035 },
  shout: { wide: 1.14, pupil: 0.85, brow: 0.42, jaw: 1.7, lean: 0.14, pitch: -0.09, squash: -0.05 },
  whisper: { shifty: true, lid: 0.22, brow: -0.15, jaw: 0.52, lean: 0.13, pitch: 0.06, squash: 0.05 },
  giddy: { arc: true, brow: -0.1, raise: 0.055, flush: true, jaw: 1.25, bounce: 0.095 },
  gloomy: { lid: 0.38, look: 0, brow: -0.52, fx: 'cloud', jaw: 0.7, pitch: 0.21, squash: 0.075 },
  furious: { lid: 0.28, pupil: 0.8, brow: 0.62, raise: -0.035, flush: true, fx: 'steam', jaw: 1.45, lean: 0.1, shake: 0.008 },
  excited: { wide: 1.24, pupil: 1.18, brow: -0.06, raise: 0.075, flush: true, jaw: 1.45, lean: 0.09, pitch: -0.06, bounce: 0.14 },
  startled: { wide: 1.4, pupil: 0.55, brow: -0.25, raise: 0.035, gape: 0.26, lean: -0.16, squash: -0.06 },
  deadpan: { lid: 0.52, brow: 0 },
  concerned: { brow: -0.45, raise: 0.03, pitch: 0.045 },
  amused: { arc: true, bounce: 0.025 },
  curious: { wide: 1.12, brow: -0.1, raise: 0.052, lean: 0.08, roll: 0.11 },
}

const REACTIONS: Record<Emote, readonly (readonly [Mood, Mood])[]> = {
  neutral: [['neutral', 'neutral']],
  smug: [['neutral', 'deadpan'], ['deadpan', 'deadpan']],
  panicked: [['startled', 'concerned'], ['neutral', 'deadpan']],
  sleepy: [['neutral', 'neutral'], ['neutral', 'deadpan']],
  shout: [['startled', 'deadpan'], ['startled', 'concerned']],
  whisper: [['curious', 'curious'], ['curious', 'deadpan']],
  giddy: [['amused', 'amused'], ['neutral', 'deadpan']],
  gloomy: [['concerned', 'concerned'], ['neutral', 'concerned']],
  furious: [['startled', 'concerned'], ['startled', 'deadpan']],
  excited: [['amused', 'curious'], ['startled', 'amused']],
}

export function reactionTo(emote: Emote, variant: number, age: number): Mood {
  const delay = 0.15 + (variant % 4) * 0.09
  if (age < delay) return 'neutral'
  const options = REACTIONS[emote]
  return options[variant % options.length][age < delay + 1 ? 0 : 1]
}

export interface FacePlan {
  head: THREE.Object3D
  eyes: FaceEye[]
  /** Eye radius in head space. */
  r: number
  /** Skin behind the eyes, for the lids and to pick readable ink. */
  skin: string
  /** Half width and top of the head, in head space. */
  side: number
  top: number
  cheek: readonly [number, number, number]
  /** Optional tactile surface for eyelids so they match the species coat. */
  surface?: SurfaceKind
}

export interface Face {
  apply: (mood: Mood, age: number, now: number) => void
}

const isDark = (hex: string) => {
  const c = new THREE.Color(hex).getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace)
  return c.l < 0.28
}

export function makeFace(kit: ToonKit, plan: FacePlan): Face {
  const { head, r, side, top } = plan
  const browMat = kit.mat(isDark(plan.skin) ? '#f0ece4' : INK, 'felt')
  const lashMat = kit.mat(isDark(plan.skin) ? '#f0ece4' : INK, 'leather')
  const skin = kit.mat(plan.skin, plan.surface ?? 'felt')
  const arch = kit.own(new THREE.TorusGeometry(r * 1.02, 0.022, 6, 12, Math.PI))
  const browW = Math.max(0.068, r * 0.88)

  const eyes = plan.eyes.map((e) => {
    const at = e.group.position
    const pose = fitLid(kit, e, skin, lashMat)
    const blinkLine = kit.part(head, 'capsule', lashMat, [at.x, at.y, at.z + r * 0.44], [r * 0.095, r * 0.93, r * 0.1], { rot: [0, 0, Math.PI / 2], shadow: false })
    const arc = new THREE.Mesh(arch, lashMat)
    arc.position.set(at.x, at.y - r * 0.35, at.z + 0.056)
    arc.rotation.y = at.x * 0.6
    head.add(arc)
    // Slim sculpted bevel brow seated neatly on the brow ridge (never floating above the hairline)
    const brow = kit.part(head, 'bevelBox', browMat, [at.x, at.y, at.z + 0.058], [browW, 0.016, 0.018], { shadow: false })
    const cheek = kit.part(head, 'ball', kit.mat('#f4626e', 'felt'), [e.side * plan.cheek[0], plan.cheek[1], plan.cheek[2]], [0.088, 0.056, 0.025], { rot: [0, e.side * 0.7, 0], shadow: false })
    return { ...e, pose, blinkLine, arc, brow, browY: at.y + r * 1.0 + 0.02, cheek }
  })

  // Comic-strip weather. Hangs off the neck so it stays level.
  const air = new THREE.Group()
  air.position.copy(head.position)
  head.parent!.add(air)
  const layer = () => {
    const g = new THREE.Group()
    air.add(g)
    return g
  }
  const sweat = layer()
  const drop = kit.part(sweat, 'egg', kit.gloss('#6dd4ff'), [side * 0.9, top * 0.6, 0.2], [0.048, 0.082, 0.045], { rot: [0, 0, Math.PI], shadow: false })
  const zzz = layer()
  const zs = [0, 1].map(() => {
    const z = new THREE.Group()
    const zMat = kit.glow('#fff8d6', 0.7)
    for (const y of [-1, 1]) kit.part(z, 'bevelBox', zMat, [0, y * 0.075, 0], [0.075, 0.017, 0.014], { shadow: false })
    kit.part(z, 'bevelBox', zMat, [0, 0, 0], [0.095, 0.017, 0.014], { rot: [0, 0, 0.82], shadow: false })
    zzz.add(z)
    return z
  })
  const cloud = layer()
  const cloudMat = kit.mat('#7b85a8', 'wool')
  for (const [x, y, w] of [[-0.17, 0, 0.145], [0.02, 0.048, 0.175], [0.19, 0, 0.135]]) {
    kit.part(cloud, 'ball', cloudMat, [x, top + 0.11 + y, 0.12], [w, w * 0.72, 0.125], { shadow: false })
  }
  const rain = [0, 1, 2, 3].map((i) => kit.part(cloud, 'capsule', kit.gloss('#72d6ff'), [-0.2 + i * 0.14, top, 0.3], [0.014, 0.036, 0.014], { shadow: false }))
  const steam = layer()
  const steamMat = kit.mat('#f4f2f8', 'wool')
  const puffs = [0, 1, 2, 3].map(() => kit.part(steam, 'ball', steamMat, [0, 0, 0], [0.08, 0.07, 0.07], { shadow: false }))

  const face: Face = {
    apply(mood, age, now) {
      const m = MOODS[mood]
      const k = age < 0.1 ? (age / 0.1) * 1.18 : 1 + 0.18 * Math.max(0, 1 - (age - 0.1) / 0.1)
      const wide = 1 + ((m.wide ?? 1) - 1) * k
      const lidAt = m.lid ?? 0
      const phase = (now * 1.13) % 3.7
      const blink = !m.arc && lidAt < 0.6 ? THREE.MathUtils.smoothstep(0.08 - Math.abs(phase - 0.08), 0, 0.05) : 0
      const look = m.shifty ? Math.sign(Math.sin(now * 2.6)) * 0.9 : (m.look ?? 0)
      for (const e of eyes) {
        e.group.visible = !m.arc && blink < 1
        e.arc.visible = !!m.arc
        e.blinkLine.visible = blink === 1
        e.group.scale.set(wide, wide, 1)
        e.pose({ wide, pupil: m.pupil ?? 1, look, lid: lidAt, blink })
        e.brow.visible = m.brow !== undefined
        const browLift = ((m.raise ?? 0) + (m.quirk && e.side > 0 ? m.quirk : 0)) * 0.48 * k + (wide - 1) * r * 0.55
        e.brow.position.y = e.browY + Math.max(-0.025, Math.min(0.032, browLift))
        e.brow.rotation.z = e.side * ((m.brow ?? 0) - (m.quirk && e.side > 0 ? 0.35 : 0)) * k
        e.cheek.visible = !!m.flush
      }
      sweat.visible = m.fx === 'sweat'
      zzz.visible = m.fx === 'zzz'
      cloud.visible = m.fx === 'cloud'
      steam.visible = m.fx === 'steam'
      if (sweat.visible) drop.position.y = top * 0.75 - ((now * 1.1) % 1) * top * 0.9
      if (zzz.visible) zs.forEach((z, i) => {
        const u = (now * 0.42 + i * 0.5) % 1
        z.position.set(side + 0.06 + u * 0.24 + Math.sin(u * 7) * 0.03, top * 0.1 + u * 0.5, 0.2)
        z.scale.setScalar(0.55 + u * 0.75)
      })
      if (cloud.visible) rain.forEach((d, i) => (d.position.y = top - ((now * 1.6 + i * 0.37) % 1) * 0.34))
      if (steam.visible) puffs.forEach((p, i) => {
        const u = (now * 1.5 + (i >> 1) * 0.5) % 1
        const s = i % 2 ? 1 : -1
        p.position.set(s * (side + 0.04 + u * 0.3), top * 0.35 + u * 0.2, 0.05)
        const size = 0.35 + u * 0.8
        p.scale.set(0.08 * size, 0.07 * size, 0.07 * size)
      })
    },
  }
  face.apply('neutral', 1, 1)
  return face
}

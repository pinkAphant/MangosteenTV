import * as THREE from 'three'
import { SPECIES, type Critter, type Wearable } from '../engine/critters'
import { getSculptShape, getSurface, type SculptShape, type SurfaceKind } from './puppetMaterials'

// Shared tactile miniature geometry/material kit and species surface classification.
export type Vec = readonly [number, number, number]
type Shape = SculptShape
export const INK = '#24182c'
export const LINE = 0.016

export function shadeHex(hex: string, amount: number): string {
  const c = new THREE.Color(hex)
  const target = amount >= 0 ? new THREE.Color('#ffffff') : new THREE.Color('#181020')
  c.lerp(target, Math.min(1, Math.abs(amount)))
  return '#' + c.getHexString()
}

export function speciesSurface(look: Critter): SurfaceKind {
  if (SPECIES[look].face === 'beak') return 'feathers'
  switch (look) {
    case 'mammoth':
    case 'ram':
    case 'bison':
    case 'sheep':
    case 'alpaca':
    case 'yeti':
      return 'wool'
    case 'snowman':
      return 'plaster'
    case 'gingerbread':
    case 'elf':
      return 'felt'
    case 'snake':
    case 'lizard':
    case 'sauropod':
    case 'fish':
    case 'tropicalfish':
    case 'pufferfish':
    case 'lobster':
    case 'shrimp':
    case 'gator':
    case 'turtle':
    case 'dragon':
    case 'dino':
    case 'shark':
    case 'frog':
    case 'toad':
    case 'axolotl':
    case 'crab':
    case 'octopus':
    case 'hippo':
      return 'scales'
    case 'ghost':
      return 'ghost'
    case 'elephant':
    case 'pig':
    case 'seal':
      return 'felt'
    default:
      return 'fur'
  }
}

export function irisColorFor(hex: string): string {
  const hsl = { h: 0, s: 0, l: 0 }
  new THREE.Color(hex).getHSL(hsl)
  // Pick a warm/complementary readable iris hue so puppet eyes gleam with character.
  const h = (hsl.h + 0.52) % 1
  return '#' + new THREE.Color().setHSL(h, 0.58, 0.36).getHexString()
}

export const HOOFED = new Set<Critter>(['goat', 'sheep', 'cow', 'deer', 'donkey', 'moose', 'giraffe', 'pig', 'reindeer'])
export const WEBBED = new Set<Critter>(['frog', 'toad', 'duck', 'penguin', 'axolotl', 'flamingo'])
export const CLAWED = new Set<Critter>(['gator', 'dragon', 'dino', 'bear', 'lion', 'wolf', 'badger', 'sloth', 'yeti'])
export const HATS = new Set<Wearable>(['tophat', 'chefhat', 'partyhat', 'crown', 'santahat'])

export class ToonKit {
  private owned: { dispose: () => void }[] = []
  private colors = new Map<string, THREE.Material>()

  own<T extends { dispose: () => void }>(x: T): T {
    this.owned.push(x)
    return x
  }

  /** Tactile PBR material with procedural micro-grain, bump relief, and physical roughness. */
  mat(color: string, surface: SurfaceKind = 'felt', map?: THREE.Texture): THREE.MeshStandardMaterial {
    const key = `m:${surface}:${color}:${map?.uuid ?? ''}`
    let m = this.colors.get(key) as THREE.MeshStandardMaterial | undefined
    if (!m) {
      const pack = getSurface(surface)
      m = this.own(
        new THREE.MeshStandardMaterial({
          color,
          map: map ?? pack.albedo,
          bumpMap: pack.bump,
          bumpScale: pack.bumpScale,
          roughness: pack.roughness,
          metalness: pack.metalness,
          transparent: surface === 'ghost',
          opacity: surface === 'ghost' ? 0.92 : 1,
        }),
      )
      this.colors.set(key, m)
    }
    return m
  }

  /** Backwards-compatible tactile surface helper used across puppets and all 54+ scenes. */
  toon(color: string, map?: THREE.Texture, surface: SurfaceKind = 'plaster'): THREE.Material {
    return this.mat(color, surface, map)
  }

  /** Warm emissive glowing material for lamps, fire, screens, eyes in the dark, and neon. */
  glow(color: string, intensity = 0.88): THREE.Material {
    const key = `glow:${color}:${intensity}`
    let m = this.colors.get(key)
    if (!m) {
      m = this.own(
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: intensity,
          roughness: 0.32,
          metalness: 0.04,
        }),
      )
      this.colors.set(key, m)
    }
    return m
  }

  /** Glossy enamel/glass finish for eyes, wet noses, gems, and porcelain accents. */
  gloss(color: string): THREE.Material {
    return this.mat(color, 'gloss')
  }

  /** Unlit color, for pupils, catchlights, inner mouths, and signs. */
  flat(color: string): THREE.Material {
    const key = 'flat' + color
    let m = this.colors.get(key)
    if (!m) this.colors.set(key, (m = this.own(new THREE.MeshBasicMaterial({ color }))))
    return m
  }

  part(
    parent: THREE.Object3D,
    shape: Shape,
    material: THREE.Material,
    at: Vec,
    size: Vec,
    opt: { rot?: Vec; line?: number; shadow?: boolean } = {},
  ) {
    const geo = getSculptShape(shape)
    const m = new THREE.Mesh(geo, material)
    m.position.set(...at)
    m.scale.set(...size)
    if (opt.rot) m.rotation.set(...opt.rot)
    const isLit = !(material instanceof THREE.MeshBasicMaterial)
    const cast = opt.shadow ?? (isLit && (size[0] > 0.04 || size[1] > 0.04))
    m.castShadow = cast
    m.receiveShadow = isLit
    parent.add(m)
    // `opt.line` is accepted for callsite compatibility; depth comes from 3-point lighting,
    // tactile bump relief, beveled edges, and directional soft shadows rather than black ink shells.
    void opt.line
    return m
  }

  dispose() {
    this.owned.forEach((o) => o.dispose())
  }
}

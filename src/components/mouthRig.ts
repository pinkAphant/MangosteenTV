import type * as THREE from 'three'
import type { ToonKit } from './critterRig'

type Vec = readonly [number, number, number]

// A mouth built from its upper lip. Offsets and sizes are fractions of that lip, so it closes on any face:
// the dark inside and the tongue ride the jaw, and fit within the lip until the jaw drops.
export function makeMouth(kit: ToonKit, jaw: THREE.Object3D, lip: { at: Vec; size: Vec; hinge: Vec; lower: THREE.Material }) {
  const { at, size, hinge, lower } = lip
  jaw.position.set(...hinge)
  const xyz = (value: (k: number) => number): Vec => [value(0), value(1), value(2)]
  const part = (material: THREE.Material, offset: Vec, scale: Vec, shadow?: boolean) =>
    kit.part(jaw, 'ball', material,
      xyz((k) => at[k] + offset[k] * size[k] - hinge[k]),
      xyz((k) => scale[k] * size[k]), { shadow })
  part(lower, [0, -1, 0.05], [0.72, 0.5, 0.85])
  part(kit.flat('#4a0c1e'), [0, -0.35, 0], [0.66, 0.55, 0.8], false)
  part(kit.mat('#e8627a', 'leather'), [0, -0.42, 0.2], [0.42, 0.22, 0.66], false)
}

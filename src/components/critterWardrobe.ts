import * as THREE from 'three'
import type { Antlers, Wearable } from '../engine/critters'
import { getSoftShadowTexture } from './puppetMaterials'
import { LINE, type ToonKit, type Vec } from './critterKit'

export interface WearAnchor {
  head: THREE.Object3D
  body: THREE.Object3D
  /** Top of the skull, in head space. */
  top: number
  /** Hat size, where 1 fits a critter head. */
  fit: number
  eyes: Vec
  /** Center and radii of the neck, in body space. */
  neck: Vec
  collar: readonly [number, number]
}

// Hats, ties and scarves with handcrafted velvet/knit/metallic finishes.
export function dress(kit: ToonKit, a: WearAnchor, wear: readonly Wearable[]) {
  const line = LINE
  for (const item of wear) {
    const f = a.fit
    const hat = new THREE.Group()
    hat.position.set(0, a.top - 0.03 * f, 0)
    hat.scale.setScalar(f)
    switch (item) {
      case 'tophat': {
        const velvet = kit.mat('#241e38', 'felt')
        const satin = kit.mat('#c92f44', 'cloth')
        const brass = kit.mat('#f0c248', 'metal')
        kit.part(hat, 'tube', velvet, [0, 0.02, 0], [0.31, 0.024, 0.31], { line })
        kit.part(hat, 'tube', velvet, [0, 0.21, 0], [0.195, 0.19, 0.195], { line })
        kit.part(hat, 'tube', satin, [0, 0.085, 0], [0.205, 0.042, 0.205])
        kit.part(hat, 'bevelBox', brass, [0, 0.085, 0.205], [0.042, 0.032, 0.015])
        break
      }
      case 'chefhat': {
        const linen = kit.mat('#f8f6f0', 'cloth')
        kit.part(hat, 'tube', linen, [0, 0.07, 0], [0.205, 0.09, 0.205], { line })
        for (const [x, z, r] of [[-0.13, 0.02, 0.145], [0.13, 0.02, 0.145], [0, 0.11, 0.155], [0, -0.1, 0.15], [0, 0.0, 0.14]] as const) {
          kit.part(hat, 'ball', linen, [x, 0.24 + (x === 0 && z === 0 ? 0.05 : 0), z], [r, r * 0.9, r], { line })
        }
        break
      }
      case 'partyhat': {
        kit.part(hat, 'cone', kit.mat('#e84a8c', 'cloth'), [0, 0.21, 0], [0.165, 0.23, 0.165], { line })
        kit.part(hat, 'tube', kit.mat('#ffd84a', 'metal'), [0, 0.12, 0], [0.138, 0.022, 0.138])
        kit.part(hat, 'tube', kit.mat('#7ce8d8', 'cloth'), [0, 0.01, 0], [0.175, 0.024, 0.175])
        kit.part(hat, 'ball', kit.mat('#ffe364', 'wool'), [0, 0.44, 0], [0.068, 0.068, 0.068], { line })
        break
      }
      case 'crown': {
        const gold = kit.mat('#f6c138', 'metal')
        const velvet = kit.mat('#9b1f3c', 'felt')
        kit.part(hat, 'tube', gold, [0, 0.06, 0], [0.21, 0.065, 0.21], { line })
        kit.part(hat, 'dome', velvet, [0, 0.05, 0], [0.175, 0.14, 0.175])
        const gems = ['#e6324b', '#38c77a', '#3a8ee6', '#e6324b', '#38c77a']
        for (let i = 0; i < 5; i++) {
          const t = (i / 5) * Math.PI * 2 + Math.PI / 2
          kit.part(hat, 'cone', gold, [Math.cos(t) * 0.17, 0.185, Math.sin(t) * 0.17], [0.056, 0.088, 0.056], { line })
          kit.part(hat, 'ball', gold, [Math.cos(t) * 0.17, 0.275, Math.sin(t) * 0.17], [0.026, 0.026, 0.026])
          kit.part(hat, 'ball', kit.gloss(gems[i]), [Math.cos(t) * 0.21, 0.065, Math.sin(t) * 0.21], [0.032, 0.038, 0.02])
        }
        break
      }
      case 'bow': {
        hat.position.x = 0.2 * f
        hat.position.y -= 0.04 * f
        hat.rotation.z = -0.35
        const silk = kit.mat('#ee4474', 'cloth')
        for (const s of [-1, 1]) {
          kit.part(hat, 'egg', silk, [s * 0.1, 0.06, 0.1], [0.095, 0.075, 0.045], { rot: [0, 0, s * Math.PI / 2], line })
        }
        kit.part(hat, 'ball', kit.mat('#ffc4d4', 'cloth'), [0, 0.06, 0.125], [0.048, 0.048, 0.042], { line })
        break
      }
      case 'bowtie': {
        const z = a.neck[2] + a.collar[1]
        const cloth = kit.mat('#d63248', 'cloth')
        for (const s of [-1, 1]) {
          kit.part(a.body, 'cone', cloth, [s * 0.085, a.neck[1] - 0.04, z], [0.072, 0.085, 0.035], { rot: [0, 0, s * Math.PI / 2], line })
        }
        kit.part(a.body, 'ball', kit.mat('#f4c442', 'metal'), [0, a.neck[1] - 0.04, z + 0.025], [0.036, 0.036, 0.032], { line: 0.01 })
        break
      }
      case 'scarf': {
        const knit = kit.mat('#d63646', 'wool')
        const stripe = kit.mat('#f8e4c0', 'wool')
        kit.part(a.body, 'tube', knit, a.neck, [a.collar[0] * 1.04, 0.065, a.collar[1] * 1.04], { line })
        kit.part(a.body, 'tube', stripe, [a.neck[0], a.neck[1] - 0.015, a.neck[2]], [a.collar[0] * 1.06, 0.018, a.collar[1] * 1.06])
        const tx = a.collar[0] * 0.45
        const tz = a.neck[2] + a.collar[1] * 0.94
        kit.part(a.body, 'bevelBox', knit, [tx, a.neck[1] - 0.17, tz], [0.064, 0.15, 0.026], { rot: [0, 0, 0.08], line })
        kit.part(a.body, 'bevelBox', stripe, [tx + 0.008, a.neck[1] - 0.25, tz + 0.004], [0.066, 0.024, 0.028], { rot: [0, 0, 0.08] })
        for (const fx of [-0.04, 0, 0.04]) {
          kit.part(a.body, 'capsule', stripe, [tx + fx + 0.014, a.neck[1] - 0.34, tz], [0.014, 0.032, 0.014])
        }
        break
      }
      case 'santahat': {
        const velvet = kit.mat('#d42a3c', 'felt')
        const fur = kit.mat('#fbf8f2', 'wool')
        kit.part(hat, 'tube', fur, [0, 0.03, 0], [0.235, 0.06, 0.235], { line })
        kit.part(hat, 'cone', velvet, [0, 0.21, -0.03], [0.2, 0.2, 0.2], { rot: [-0.32, 0, 0], line })
        kit.part(hat, 'cone', velvet, [0.1, 0.36, -0.12], [0.085, 0.13, 0.085], { rot: [-0.4, 0, -1.25], line })
        kit.part(hat, 'ball', fur, [0.24, 0.33, -0.16], [0.07, 0.07, 0.07], { line })
        break
      }
      case 'shades': {
        const frame = kit.mat('#262234', 'metal')
        const lens = kit.gloss('#141828')
        for (const s of [-1, 1]) {
          kit.part(a.head, 'bevelBox', frame, [s * a.eyes[0], a.eyes[1], a.eyes[2]], [0.125 * f, 0.082 * f, 0.022], { rot: [0, s * 0.18, s * -0.05] })
          kit.part(a.head, 'bevelBox', lens, [s * a.eyes[0], a.eyes[1], a.eyes[2] + 0.01], [0.108 * f, 0.066 * f, 0.016], { rot: [0, s * 0.18, s * -0.05] })
          kit.part(a.head, 'box', kit.flat('#a2eeff'), [s * a.eyes[0] - 0.036 * f, a.eyes[1] + 0.028 * f, a.eyes[2] + 0.028], [0.028 * f, 0.01, 0.004], { rot: [0, s * 0.18, 0.42] })
        }
        kit.part(a.head, 'tube', frame, [0, a.eyes[1] + 0.028 * f, a.eyes[2] + 0.015], [0.015, a.eyes[0], 0.015], { rot: [0, 0, Math.PI / 2] })
        break
      }
    }
    if (hat.children.length) a.head.add(hat)
  }
}

/** Soft feathered contact occlusion shadow. Stays grounded during a hop. */
export function blobShadow(kit: ToonKit, group: THREE.Object3D, w: number, d: number) {
  const shadow = new THREE.Mesh(
    kit.own(new THREE.PlaneGeometry(2.2, 2.2)),
    kit.own(
      new THREE.MeshBasicMaterial({
        map: getSoftShadowTexture(),
        transparent: true,
        depthWrite: false,
      }),
    ),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.012
  shadow.scale.set(w, d, 1)
  group.add(shadow)
}

// Antler coordinates are fractions of the head radii. Branches share beam
// endpoints, and every segment extends past both joints to bury the seams.
export function addAntlers(kit: ToonKit, head: THREE.Group, [w, h, d]: Vec, spec: Antlers) {
  const wood = kit.mat(spec.color, 'wood')
  const up = new THREE.Vector3(0, 1, 0)
  for (const sign of [-1, 1]) {
    const point = (x: number, y: number, z = 0) => new THREE.Vector3(
      sign * w * (0.29 + spec.spread * x), h * (0.86 + spec.length * y), d * (0.12 + z),
    )
    const segment = (a: THREE.Vector3, b: THREE.Vector3, thickness: number) => {
      const delta = b.clone().sub(a)
      const radius = w * thickness
      const midpoint = a.clone().lerp(b, 0.5)
      const mesh = kit.part(head, 'capsule', wood, midpoint.toArray(), [radius, delta.length() / 2 + radius, radius])
      mesh.quaternion.setFromUnitVectors(up, delta.normalize())
      mesh.name = 'antler'
    }
    const root = point(0, -0.09)
    const fork = point(0.12, 0.38)
    const bend = point(0.56, 0.69, -0.09)
    segment(root, fork, 0.094)
    segment(fork, bend, 0.084)
    segment(bend, point(0.65, 1, -0.15), 0.068)
    if (spec.branches >= 1) segment(fork, point(-0.04, 0.73, 0.1), 0.058)
    if (spec.branches >= 2) segment(bend, point(0.99, 0.89, -0.04), 0.057)
    if (spec.branches >= 3) segment(fork.clone().lerp(bend, 0.5), point(0.32, 0.87, 0.03), 0.05)
  }
}


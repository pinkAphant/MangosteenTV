import * as THREE from 'three'
import type { ToonKit } from './critterRig'

interface EyePose {
  wide: number
  pupil: number
  look: number
  lid: number
  blink: number
}

export interface FaceEye {
  side: number
  group: THREE.Group
  globe: THREE.Group
  pose: (pose: EyePose) => void
}

// A single unit sphere, scaled to an ellipsoid only after composing all the
// layers. Drawing complete latitude bands keeps a moving cap on its surface.
function cap(
  kit: ToonKit,
  parent: THREE.Group,
  material: THREE.Material,
  radius: number,
  columns = 28,
  bands = 32,
  extent = Math.PI,
) {
  const geometry = kit.own(new THREE.SphereGeometry(radius, columns, bands, 0, 2 * Math.PI, 0, extent))
  const mesh = new THREE.Mesh(geometry, material)
  parent.add(mesh)
  function cover(angle: number) {
    const rows = Math.max(1, Math.min(bands, Math.round((angle * bands) / extent)))
    // One triangle per column at each pole, two everywhere else.
    geometry.setDrawRange(
      0,
      columns * 3 * (rows === bands && extent === Math.PI ? 2 * bands - 2 : 2 * rows - 1),
    )
    return (extent * rows) / bands
  }
  return { mesh, cover }
}

export function toonEye(
  kit: ToonKit,
  head: THREE.Object3D,
  side: number,
  at: readonly [number, number, number],
  r: number,
  bead = false,
  irisHex = '#5c4228',
): FaceEye {
  const group = new THREE.Group()
  group.name = 'eye'
  group.position.set(...at)
  head.add(group)
  const globe = new THREE.Group()
  group.add(globe)
  const ink = kit.gloss('#14101c')
  const white = kit.gloss('#fcfaf4')
  const base = kit.part(globe, 'ball', white, [0, 0, 0], [1, 1, 1], { shadow: false })
  const gaze = new THREE.Group()
  globe.add(gaze)
  const iris = bead ? null : cap(kit, gaze, kit.gloss(irisHex), 1.025)
  const pupil = cap(kit, gaze, ink, 1.05)
  pupil.mesh.name = 'pupil'
  pupil.mesh.rotation.x = Math.PI / 2
  if (iris) iris.mesh.rotation.x = Math.PI / 2
  const lights = ['#ffffff', '#d8eeff'].map((color) => cap(kit, gaze, kit.flat(color), 1, 12, 8, 0.25))
  function pose({ wide, pupil: size, look, lid }: EyePose) {
    const button = bead && wide <= 1.2
    globe.scale.set(r, r * (bead ? 1.2 : 1.14), r * (button ? 0.52 : 0.65))
    base.material = button ? ink : white
    pupil.mesh.visible = !button
    gaze.rotation.y = (bead ? 0 : -side * 0.1) + look * 0.34
    gaze.rotation.x = lid * 0.45
    const radius = button ? 0.87 : Math.min(0.78, size * (bead ? 0.64 : 0.45))
    pupil.cover(Math.asin(radius))
    iris?.cover(Math.asin(Math.min(0.84, size * 0.65)))
    for (let i = 0; i < lights.length; i++) {
      const light = lights[i]
      const sign = i ? -1 : 1
      light.cover(radius * (i ? 0.14 : 0.3))
      light.mesh.rotation.set(Math.PI / 2 - sign * radius * 0.42, sign * radius * 0.4, 0, 'YXZ')
      light.mesh.scale.setScalar(button ? 1.035 : 1.085)
    }
  }
  pose({ wide: 1, pupil: 1, look: 0, lid: 0, blink: 0 })
  return { side, group, globe, pose }
}

export function fitLid(kit: ToonKit, eye: FaceEye, skin: THREE.Material, lash: THREE.Material) {
  const globe = eye.globe
  const lid = cap(kit, globe, skin, 1.13)
  const rim = new THREE.Mesh(kit.own(new THREE.TorusGeometry(1, 0.046, 6, 28)), lash)
  lid.mesh.name = 'eyelid'
  rim.rotation.x = Math.PI / 2
  globe.add(rim)
  lid.mesh.visible = rim.visible = false
  return (params: EyePose) => {
    eye.pose(params)
    const closure = params.lid + (1 - params.lid) * params.blink
    lid.mesh.visible = rim.visible = closure > 0.01
    if (!lid.mesh.visible) return
    const angle = lid.cover(Math.acos(1 - 2 * closure))
    rim.position.y = 1.13 * Math.cos(angle)
    rim.scale.setScalar(1.13 * Math.sin(angle))
  }
}

import RAPIER from '@pinkaphant/rapier3d-simd-compat'
import { Vector3 } from 'three'
import { assembly } from '../engine/cadAssembly.ts'

let physics: Promise<void> | undefined

// Only the prop's screen size changes. Scale its solids and their offsets
// together, then record the drop once so pause and rewind are deterministic.
export async function buildProp(source: string) {
  await (physics ??= RAPIER.init())
  const { root, specs, bounds } = assembly(source)
  const center = bounds.getCenter(new Vector3())
  const size = bounds.getSize(new Vector3())
  const scale = 0.64 / Math.max(size.x, size.y, size.z)
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 })
  world.timestep = 1 / 240
  try {
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(0.47, 0.045, 0.47).setTranslation(0, -0.045, 0).setRestitution(0.48),
    )
    const height = (size.y * scale) / 2
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(0, height + 1.25, 0)
        .lockRotations()
        .setCcdEnabled(true),
    )
    for (const part of specs) {
      const shape = part.collider?.shape
      if (!shape) continue
      const mesh = part.nodeName && root.getObjectByName(part.nodeName)
      if (!mesh) throw Error('Missing prop collider node')
      const p = mesh.position.sub(center).multiplyScalar(scale)
      mesh.scale.setScalar(scale)
      const collider =
        shape.type === 'box'
          ? RAPIER.ColliderDesc.cuboid(
              (shape.size[0] * scale) / 2,
              (shape.size[1] * scale) / 2,
              (shape.size[2] * scale) / 2,
            )
          : shape.type === 'sphere'
            ? RAPIER.ColliderDesc.ball(shape.radius * scale)
            : shape.type === 'cylinder'
              ? RAPIER.ColliderDesc.cylinder((shape.height * scale) / 2, shape.radiusTop * scale)
              : null
      if (!collider) throw Error('Unsupported studio solid')
      world.createCollider(collider.setTranslation(p.x, p.y, p.z).setRestitution(0.48).setDensity(500), body)
    }
    const heights = Array.from({ length: 181 }, () => {
      const y = body.translation().y
      for (let i = 0; i < 4; i++) world.step()
      return y
    })
    return { model: root, heights, delay: 0 }
  } finally {
    world.free()
  }
}

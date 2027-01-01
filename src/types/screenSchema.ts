import * as THREE from 'three'
import { exportKhrGlb, type KhrExportNodeSpec } from '@khr3/core'
import { bakeGateAssetGlb } from '@pinkaphant/kolmo/gate'
import type { ScreenPlacement } from '../engine/displayCadCompiler'
export type { ScreenPlacement }

export interface RenderScreenExtras {
  schema: 'MANGOSTEEN_render_screen'
  version: '1.0'
  renderer: '@react-three/uikit'
  center: [number, number, number]
  quaternion: [number, number, number, number]
  size: [number, number]
  normalOffset: number
  implicitShape: {
    type: 'box'
    size: [number, number, number]
  }
}

// Front rim of the recessed glass in Trisotron_32Inch_tv.glb (in metres).
export const DEFAULT_TRISOTRON_SCREEN: ScreenPlacement = {
  center: [0.013699, 0.439335, 0.374755],
  quaternion: [0, 0, 0, 1],
  sizeX: 0.7182,
  sizeY: 0.54599,
  normalOffset: 0.0005,
}

export function buildRenderScreenExtras(p: ScreenPlacement): RenderScreenExtras {
  return {
    schema: 'MANGOSTEEN_render_screen',
    version: '1.0',
    renderer: '@react-three/uikit',
    center: p.center,
    quaternion: p.quaternion,
    size: [Number(p.sizeX.toFixed(5)), Number(p.sizeY.toFixed(5))],
    normalOffset: p.normalOffset,
    implicitShape: {
      type: 'box',
      size: [Number(p.sizeX.toFixed(5)), Number(p.sizeY.toFixed(5)), 0.002],
    },
  }
}

function parseExtrasObject(raw: unknown): ScreenPlacement | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Partial<RenderScreenExtras>
  if (
    Array.isArray(r.center) &&
    r.center.length === 3 &&
    Array.isArray(r.quaternion) &&
    r.quaternion.length === 4 &&
    Array.isArray(r.size) &&
    r.size.length === 2
  ) {
    return {
      center: [Number(r.center[0]), Number(r.center[1]), Number(r.center[2])],
      quaternion: [
        Number(r.quaternion[0]),
        Number(r.quaternion[1]),
        Number(r.quaternion[2]),
        Number(r.quaternion[3]),
      ],
      sizeX: Number(r.size[0]),
      sizeY: Number(r.size[1]),
      normalOffset: typeof r.normalOffset === 'number' ? r.normalOffset : 0.0005,
    }
  }
  return null
}

export function readScreenFromGLTF(root: THREE.Object3D): ScreenPlacement | null {
  const direct = parseExtrasObject(root.userData?.render_screen)
  if (direct) return direct

  let found: ScreenPlacement | null = null
  root.traverse((node) => {
    if (found) return
    const parsed = parseExtrasObject(node.userData?.render_screen)
    if (parsed) {
      found = parsed
    }
  })
  return found
}

/**
 * Normalizes an uploaded `.glb` through `@pinkaphant/kolmo/gate` (`[1, 1, 1]` SI scale, `minY = 0`).
 */
export async function normalizeUploadedDisplayGlb(
  bytes: ArrayBuffer,
  targetSpanM = 0.89,
  rotDeg: [number, number, number] = [0, 0, 0],
): Promise<{ scene: THREE.Object3D; embeddedScreen: ScreenPlacement | null }> {
  const baked = await bakeGateAssetGlb(bytes, {
    kind: 'prop',
    rotDeg,
    sizeAxis: 'span',
    targetMeters: targetSpanM,
  })
  const embeddedScreen = readScreenFromGLTF(baked.bundle.scene)
  return { scene: baked.bundle.scene, embeddedScreen }
}

export async function buildAnnotatedKhrDisplayGlbBytes(
  sourceScene: THREE.Object3D,
  placement: ScreenPlacement | null,
): Promise<ArrayBuffer> {
  const clone = sourceScene.clone(true)
  clone.name = (clone.name || 'Display_Body').replace(/[^a-zA-Z0-9_.-]/g, '_')

  const prevSocket = clone.getObjectByName('Socket_Screen')
  if (prevSocket?.parent) prevSocket.parent.remove(prevSocket)

  const box = new THREE.Box3()
  const nodeBox = new THREE.Box3()
  clone.updateWorldMatrix(true, true)
  clone.traverse((node) => {
    if (node instanceof THREE.Mesh && node.name !== 'PowerCord') {
      box.union(nodeBox.setFromObject(node))
    }
  })
  if (box.isEmpty()) box.setFromObject(clone)
  const size = box.isEmpty() ? new THREE.Vector3(0.89, 0.68, 0.58) : box.getSize(new THREE.Vector3())
  const center = box.isEmpty() ? new THREE.Vector3(0, 0.34, 0) : box.getCenter(new THREE.Vector3())
  const sx = Math.max(0.05, Number(size.x.toFixed(3)))
  const sy = Math.max(0.05, Number(size.y.toFixed(3)))
  const sz = Math.max(0.05, Number(size.z.toFixed(3)))
  const cx = Number(center.x.toFixed(3))
  const cy = Number(center.y.toFixed(3))
  const cz = Number(center.z.toFixed(3))
  const comY = Number(((box.isEmpty() ? 0 : box.min.y) + sy * 0.45).toFixed(3))
  const massKg = Math.max(2, Math.round(sx * sy * sz * 180))

  const colNode = new THREE.Object3D()
  colNode.name = `${clone.name}_BoxCol`
  colNode.position.set(cx, cy, cz)
  clone.add(colNode)

  const specs: KhrExportNodeSpec[] = [
    {
      nodeName: clone.name,
      motion: {
        mass: massKg,
        centerOfMass: [cx, comY, cz],
        inertiaDiagonal: [
          massKg * (sy * sy + sz * sz) / 12,
          massKg * (sx * sx + sz * sz) / 12,
          massKg * (sx * sx + sy * sy) / 12,
        ],
        inertiaOrientation: [0, 0, 0, 1],
      },
    },
    {
      nodeName: colNode.name,
      collider: {
        shape: { type: 'box', size: [sx, sy, sz] },
        friction: 0.7,
        restitution: 0.08,
      },
    },
  ]

  if (placement) {
    const extras = buildRenderScreenExtras(placement)
    const socket = new THREE.Object3D()
    socket.name = 'Socket_Screen'
    socket.position.set(...placement.center)
    socket.quaternion.set(...placement.quaternion)
    socket.userData = {
      socketId: 'screen',
      render_screen: extras,
    }
    clone.add(socket)
    specs.push({
      nodeName: 'Socket_Screen',
      extras: socket.userData,
    })
  }

  return await exportKhrGlb(clone, specs)
}

/**
 * Exports a `KHR_physics_rigid_bodies` + `KHR_implicit_shapes` + `Socket_Screen` (`extras.render_screen`)
 * binary `.glb` using `@khr3/core`'s `exportKhrGlb`.
 */
export async function exportAnnotatedKhrDisplayGlb(
  sourceScene: THREE.Object3D,
  placement: ScreenPlacement | null,
  filename = 'Display_KHR.glb',
): Promise<void> {
  const arrayBuffer = await buildAnnotatedKhrDisplayGlbBytes(sourceScene, placement)
  const blob = new Blob([arrayBuffer], { type: 'model/gltf-binary' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

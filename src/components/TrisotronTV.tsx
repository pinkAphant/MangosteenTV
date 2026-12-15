import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useThree, type ThreeEvent } from '@react-three/fiber'
import { Bvh, useGLTF } from '@react-three/drei'
import { sweepPipe } from '@pinkaphant/kolmo/cad'
import type { Signal } from '@preact/signals-core'
import { TrisotronScreen } from './TrisotronScreen'
import {
  SnapAuthoringGizmo,
  computeTriangleSnap,
  initDragFromSnap,
  type DragState,
  type SnapState,
} from './SnapAuthoringGizmo'
import type { ActiveSourceId, ToolMode } from './StudioBar'
import {
  compileDisplayCadRig,
  type DisplayArchetypeId,
  type ScreenPlacement,
} from '../engine/displayCadCompiler'
import { DEFAULT_TRISOTRON_SCREEN, readScreenFromGLTF } from '../types/screenSchema'

export function TrisotronTV({
  activeSource,
  uploadedScene,
  toolMode,
  shiftHeld,
  showWireframe,
  screenPlacement,
  screenSelected,
  channelIndex,
  worldSeed,
  statusSignal,
  onActiveSceneReady,
  onSelectScreen,
  onCommitScreen,
  onFinishDrawScreen,
}: {
  activeSource: ActiveSourceId
  uploadedScene: THREE.Object3D | null
  toolMode: ToolMode
  shiftHeld: boolean
  showWireframe: boolean
  screenPlacement: ScreenPlacement | null
  screenSelected: boolean
  channelIndex: number
  worldSeed?: number
  statusSignal: Signal<string>
  onActiveSceneReady: (scene: THREE.Object3D, autoScreen: ScreenPlacement | null) => void
  onSelectScreen: (selected: boolean) => void
  onCommitScreen: (placement: ScreenPlacement) => void
  onFinishDrawScreen: (placement: ScreenPlacement) => void
}) {
  const { camera, size } = useThree()
  const trisotronGltf = useGLTF('/Trisotron_32Inch_tv.glb')

  // Prepare default Trisotron GLB (untouched original albedo texture, true flat shading, nearest-neighbor texels)
  const trisotronScene = useMemo(() => {
    const cloned = trisotronGltf.scene.clone(true)
    cloned.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return
      obj.castShadow = true
      obj.receiveShadow = true
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
      for (const m of mats) {
        const mat = m as THREE.MeshStandardMaterial
        if (!mat) continue
        mat.flatShading = true
        mat.normalMap = null
        if (mat.map) {
          mat.map.magFilter = THREE.NearestFilter
          mat.map.minFilter = THREE.NearestMipmapLinearFilter
          mat.map.anisotropy = 8
          mat.map.needsUpdate = true
        }
        mat.needsUpdate = true
      }
    })

    // Attach swept power cord via @pinkaphant/kolmo/cad sweepPipe
    const cordMat = new THREE.MeshStandardMaterial({
      name: 'Mat_PowerCord',
      color: 0x1e222b,
      roughness: 0.7,
      metalness: 0.05,
      flatShading: true,
    })
    const cord = sweepPipe(
      'PowerCord',
      [
        [0.24, 0.12, -0.34],
        [0.27, 0.08, -0.48],
        [0.32, 0.015, -0.62],
        [0.18, 0.009, -0.82],
        [-0.08, 0.009, -0.96],
      ],
      0.009,
      cordMat,
      { tubularSegments: 28, radialSegments: 8, flatShading: true },
    )
    cord.raycast = () => {}
    cloned.add(cord)
    return cloned
  }, [trisotronGltf.scene])

  // Build active display root (Trisotron GLB, uploaded GLB, or procedural @pinkaphant/kolmo/cad rig)
  const activeDisplay = useMemo(() => {
    if (activeSource === 'glb:trisotron') {
      return {
        scene: trisotronScene,
        defaultScreen: readScreenFromGLTF(trisotronScene) ?? DEFAULT_TRISOTRON_SCREEN,
      }
    }
    if (activeSource === 'glb:uploaded' && uploadedScene) {
      return {
        scene: uploadedScene,
        defaultScreen: readScreenFromGLTF(uploadedScene),
      }
    }
    const archId: DisplayArchetypeId =
      activeSource === 'glb:uploaded' ? 'trisotron-32' : activeSource
    const compiled = compileDisplayCadRig(archId)
    return {
      scene: compiled.root,
      defaultScreen: compiled.screen,
    }
  }, [activeSource, trisotronScene, uploadedScene])

  useEffect(() => {
    onActiveSceneReady(activeDisplay.scene, activeDisplay.defaultScreen)
  }, [activeDisplay, onActiveSceneReady])

  // Optional triangle wireframe overlay so every triangle edge and vertex corner is legible
  const wireMeshes = useMemo(() => {
    const out: { key: string; geometry: THREE.BufferGeometry; matrix: THREE.Matrix4 }[] = []
    activeDisplay.scene.updateMatrixWorld(true)
    activeDisplay.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.geometry && obj.name !== 'PowerCord') {
        out.push({
          key: obj.uuid,
          geometry: obj.geometry,
          matrix: obj.matrixWorld.clone(),
        })
      }
    })
    return out
  }, [activeDisplay.scene])

  const snapRef = useRef<SnapState>({
    visible: false,
    isCorner: false,
    point: new THREE.Vector3(),
    normal: new THREE.Vector3(0, 0, 1),
    triA: new THREE.Vector3(),
    triB: new THREE.Vector3(),
    triC: new THREE.Vector3(),
    edgeA: new THREE.Vector3(),
    edgeB: new THREE.Vector3(),
  })

  const dragRef = useRef<DragState>({
    active: false,
    origin: new THREE.Vector3(),
    uAxis: new THREE.Vector3(1, 0, 0),
    vAxis: new THREE.Vector3(0, 1, 0),
    normal: new THREE.Vector3(0, 0, 1),
    plane: new THREE.Plane(),
    uLen: 0,
    vLen: 0,
    endSnappedCorner: false,
  })

  const drawArmed = toolMode === 'draw' || shiftHeld

  useEffect(() => {
    if (!drawArmed && !dragRef.current.active) {
      snapRef.current.visible = false
    }
  }, [drawArmed])

  // Only show BVH triangle-edge / corner snap gizmo when actively drawing (Draw Screen or Shift+Drag).
  // In Watch Mode, hovering the TV chassis does not flash misleading authoring highlights.
  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    const drag = dragRef.current
    if (!drawArmed && !drag.active) {
      snapRef.current.visible = false
      return
    }

    const ok = computeTriangleSnap(e, camera, size.width, size.height, snapRef.current)
    if (!ok) return

    const snap = snapRef.current

    if (drag.active) {
      e.stopPropagation()
      const dx = snap.point.x - drag.origin.x
      const dy = snap.point.y - drag.origin.y
      const dz = snap.point.z - drag.origin.z
      drag.uLen = dx * drag.uAxis.x + dy * drag.uAxis.y + dz * drag.uAxis.z
      drag.vLen = dx * drag.vAxis.x + dy * drag.vAxis.y + dz * drag.vAxis.z
      drag.endSnappedCorner = snap.isCorner
      statusSignal.value = `Screen: ${Math.abs(drag.uLen).toFixed(3)}m x ${Math.abs(drag.vLen).toFixed(3)}m${snap.isCorner ? ' [Vertex Snap]' : ''}`
    } else {
      statusSignal.value = snap.isCorner
        ? 'Vertex corner snapped - drag to place screen'
        : 'Triangle edge hover - drag to place screen'
    }
  }

  const handlePointerOut = () => {
    snapRef.current.visible = false
  }

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (e.button !== 0) return
    if (toolMode !== 'draw' && !e.shiftKey) return
    e.stopPropagation()

    const ok = computeTriangleSnap(e, camera, size.width, size.height, snapRef.current)
    if (!ok) return

    initDragFromSnap(snapRef.current, dragRef.current)
  }

  return (
    <group scale={[1, 1, 1]}>
      <Bvh key={activeDisplay.scene.uuid} firstHitOnly>
        <primitive
          object={activeDisplay.scene}
          onPointerMove={drawArmed ? handlePointerMove : undefined}
          onPointerOut={drawArmed ? handlePointerOut : undefined}
          onPointerDown={drawArmed ? handlePointerDown : undefined}
        />
      </Bvh>

      {(showWireframe || toolMode === 'draw') &&
        wireMeshes.map((item) => (
          <mesh
            key={item.key}
            geometry={item.geometry}
            matrixAutoUpdate={false}
            matrix={item.matrix}
            raycast={() => null}
          >
            <meshBasicMaterial
              color="#334155"
              wireframe
              transparent
              opacity={showWireframe ? 0.32 : 0.14}
            />
          </mesh>
        ))}

      {screenPlacement && (
        <TrisotronScreen
          placement={screenPlacement}
          channelIndex={channelIndex}
          worldSeed={worldSeed}
          showCorners
          selected={screenSelected}
          drawArmed={drawArmed}
          onSelectScreen={onSelectScreen}
          onAdjustPlacement={onCommitScreen}
        />
      )}

      {/* BVH Triangle Edge & Corner Snap Indicator (only active while drawing / Shift held) */}
      <SnapAuthoringGizmo
        active={drawArmed}
        snapRef={snapRef}
        dragRef={dragRef}
        hudStatus={statusSignal}
        onCommitScreen={onFinishDrawScreen}
      />
    </group>
  )
}

useGLTF.preload('/Trisotron_32Inch_tv.glb')

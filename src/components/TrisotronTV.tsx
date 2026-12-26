import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useThree, type ThreeEvent } from '@react-three/fiber'
import { Bvh, Line, useCursor } from '@react-three/drei'
import { loadTvModel } from '../engine/bootLoad'
import { sweepPipe } from '@pinkaphant/kolmo/cad'
import type { Signal } from '@preact/signals-core'
import type { View } from './WatchScene'
import { fitScreen } from '../engine/screenFit'
import { TrisotronScreen } from './TrisotronScreen'
import { CABLE_CHANNELS, consoleCradleActive } from '../engine/interdimensionalCable'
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

const fullPicture: ScreenPlacement = {
  center: [0, 0, 0],
  quaternion: [0, 0, 0, 1],
  sizeX: 1,
  sizeY: 0.75,
  normalOffset: 0,
}

export function TrisotronTV({
  view,
  onZoom,
  activeSource,
  uploadedScene,
  toolMode,
  shiftHeld,
  showWireframe,
  screenPlacement,
  channelIndex,
  statusSignal,
  onActiveSceneReady,
  onFitScreen,
  onFitMiss,
  onCommitScreen,
  onFinishDrawScreen,
}: {
  view: View
  onZoom: () => void
  activeSource: ActiveSourceId
  uploadedScene: THREE.Object3D | null
  toolMode: ToolMode
  shiftHeld: boolean
  showWireframe: boolean
  screenPlacement: ScreenPlacement | null
  channelIndex: number
  statusSignal: Signal<string>
  onActiveSceneReady: (scene: THREE.Object3D, autoScreen: ScreenPlacement | null) => void
  onFitScreen: (placement: ScreenPlacement) => void
  onFitMiss: () => void
  onCommitScreen: (placement: ScreenPlacement) => void
  onFinishDrawScreen: (placement: ScreenPlacement) => void
}) {
  const get = useThree((state) => state.get)
  const gl = useThree((state) => state.gl)
  const [tvScene, setTvScene] = useState<THREE.Group | null>(null)
  useEffect(() => {
    let live = true
    void loadTvModel().then((scene) => {
      if (live) setTvScene(scene)
    }).catch(() => {})
    return () => {
      live = false
    }
  }, [])

  // Prepare default Trisotron GLB (untouched original albedo texture, true flat shading, nearest-neighbor texels)
  const trisotronScene = useMemo(() => {
    if (!tvScene) return null
    const cloned = tvScene.clone(true)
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
    return {
      root: cloned,
      dispose: () => {
        cord.geometry.dispose()
        cordMat.dispose()
      },
    }
  }, [tvScene])

  useEffect(() => {
    return () => trisotronScene?.dispose()
  }, [trisotronScene])

  // Build active display root (Trisotron GLB, uploaded GLB, or procedural @pinkaphant/kolmo/cad rig)
  const activeDisplay = useMemo(() => {
    if (activeSource === 'glb:trisotron') {
      if (!trisotronScene) return null
      return {
        scene: trisotronScene.root,
        defaultScreen: readScreenFromGLTF(trisotronScene.root) ?? DEFAULT_TRISOTRON_SCREEN,
        dispose: undefined,
      }
    }
    if (activeSource === 'glb:uploaded' && uploadedScene) {
      return {
        scene: uploadedScene,
        defaultScreen: readScreenFromGLTF(uploadedScene),
        dispose: undefined,
      }
    }
    const archId: DisplayArchetypeId =
      activeSource === 'glb:uploaded' ? 'trisotron-32' : activeSource
    const compiled = compileDisplayCadRig(archId)
    return {
      scene: compiled.root,
      defaultScreen: compiled.screen,
      dispose: compiled.dispose,
    }
  }, [activeSource, trisotronScene, uploadedScene])

  useEffect(() => {
    return () => activeDisplay?.dispose?.()
  }, [activeDisplay])

  useEffect(() => {
    if (!activeDisplay) return
    onActiveSceneReady(activeDisplay.scene, activeDisplay.defaultScreen)
  }, [activeDisplay, onActiveSceneReady])

  // Optional triangle wireframe overlay so every triangle edge and vertex corner is legible
  const wireMeshes = useMemo(() => {
    const out: { key: string; geometry: THREE.BufferGeometry; matrix: THREE.Matrix4 }[] = []
    if (!activeDisplay) return out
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
  }, [activeDisplay])

  const snapRef = useRef<SnapState>({
    visible: false,
    isCorner: false,
    isEdge: false,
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

  const drawArmed = toolMode === 'draw' || (toolMode === 'orbit' && shiftHeld)
  const [cradleActive, setCradleActive] = useState(() => consoleCradleActive.value)
  useEffect(() => consoleCradleActive.subscribe(setCradleActive), [])
  const playHarp = view !== 'studio' && CABLE_CHANNELS[channelIndex].id === 0 && cradleActive
  const picking = toolMode === 'pick'
  const [hovered, setHovered] = useState(false)
  useCursor(hovered && toolMode !== 'adjust' && !drawArmed, 'pointer')
  const preview = useRef<THREE.Group>(null)
  const localPoint = useMemo(() => new THREE.Vector3(), [])
  const rotation = useMemo(() => new THREE.Quaternion(), [])
  const cache = useMemo(
    () => new WeakMap<THREE.Object3D, Map<number, ScreenPlacement | null>>(),
    [activeDisplay],
  )

  // Only the display model participates. The video plane is deliberately
  // transparent to raycasts, so a new pick can correct an old placement.
  function candidate(hit: ThreeEvent<MouseEvent>) {
    const { object, faceIndex } = hit
    if (faceIndex == null) return null
    let regions = cache.get(object)
    if (!regions) {
      regions = new Map()
      cache.set(object, regions)
    }
    // A two-sided material can be viewed from the opposite side after orbiting.
    const cached = regions.get(faceIndex)
    if (cached) {
      const normal = localPoint.set(0, 0, 1).applyQuaternion(rotation.set(...cached.quaternion))
      if (normal.dot(hit.ray.direction) > 0) regions.delete(faceIndex)
    }
    if (!regions.has(faceIndex)) {
      const fit = fitScreen(hit, hit.ray.direction, regions)
      regions.set(faceIndex, fit)
    }
    return regions.get(faceIndex) ?? null
  }

  function overGlass(point: THREE.Vector3, p: ScreenPlacement | null) {
    if (!p) return false
    localPoint
      .set(...p.center)
      .sub(point)
      .applyQuaternion(rotation.set(...p.quaternion).invert())
    return (
      Math.abs(localPoint.x) <= p.sizeX / 2 + 0.002 &&
      Math.abs(localPoint.y) <= p.sizeY / 2 + 0.002 &&
      Math.abs(localPoint.z) < 0.025
    )
  }
  function accepts(point: THREE.Vector3) {
    return (
      picking ||
      drawArmed ||
      !screenPlacement ||
      overGlass(point, screenPlacement) ||
      overGlass(point, activeDisplay?.defaultScreen ?? null)
    )
  }
  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    // A rejected front face must also block picks on geometry behind it.
    e.stopPropagation()
    if (playHarp || e.button !== 0 || e.delta > 4 || !accepts(e.point)) return
    hover(false)
    if (view === 'watch') return onZoom()
    const next = candidate(e)
    if (next) onFitScreen(next)
    else if (picking || drawArmed) onFitMiss()
    else if (screenPlacement) onCommitScreen(screenPlacement)
  }

  useEffect(() => {
    if (!hovered || toolMode !== 'orbit' || drawArmed) return
    const canvas = gl.domElement
    canvas.title = view === 'watch' ? 'Enlarge picture' : 'Click to fit the screen · Drag to rotate'
    return () => {
      canvas.removeAttribute('title')
    }
  }, [drawArmed, gl, hovered, toolMode, view])

  const hoverRef = useRef(false)
  function hover(next: boolean) {
    if (next === hoverRef.current) return
    hoverRef.current = next
    setHovered(next)
  }

  // Only show BVH triangle-edge / corner snap gizmo when actively drawing (Draw Screen or Shift+Drag).
  // In Watch Mode, hovering the TV chassis does not flash misleading authoring highlights.
  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    const drag = dragRef.current
    if (!drawArmed && !drag.active) {
      const show = !playHarp && !e.buttons && accepts(e.point)
      if (picking && preview.current) {
        const fit = show && candidate(e)
        preview.current.visible = !!fit
        if (fit) {
          preview.current.position.set(...fit.center)
          preview.current.quaternion.set(...fit.quaternion)
          preview.current.translateZ(fit.normalOffset + 0.001)
          preview.current.scale.set(fit.sizeX, fit.sizeY, 1)
        }
        hover(!!fit)
      } else hover(show)
      return
    }

    const { camera, size } = get()
    const ok = computeTriangleSnap(e, camera, size.width, size.height, snapRef.current)
    if (!ok) return

    const snap = snapRef.current

    if (drag.active) {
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
        : snap.isEdge
          ? 'Edge snapped - drag to place screen'
          : 'Drag to place screen'
    }
  }

  const handlePointerOut = () => {
    if (preview.current) preview.current.visible = false
    hover(false)
    snapRef.current.visible = false
  }

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (e.button !== 0) return
    if (toolMode !== 'draw' && !e.shiftKey) return
    e.stopPropagation()

    const { camera, size } = get()
    const ok = computeTriangleSnap(e, camera, size.width, size.height, snapRef.current)
    if (!ok) return

    initDragFromSnap(snapRef.current, dragRef.current)
  }

  if (!activeDisplay) return null

  return (
    <group scale={[1, 1, 1]}>
      <Bvh key={activeDisplay.scene.uuid} visible={view !== 'picture'} firstHitOnly indirect>
        <primitive
          object={activeDisplay.scene}
          onClick={toolMode === 'adjust' || view === 'picture' ? undefined : handleClick}
          onPointerMove={
            toolMode === 'adjust' || view === 'picture' ? undefined : handlePointerMove
          }
          onPointerOut={toolMode === 'adjust' || view === 'picture' ? undefined : handlePointerOut}
          onPointerDown={drawArmed ? handlePointerDown : undefined}
        />
      </Bvh>

      {picking && (
        <group ref={preview} visible={false}>
          <mesh renderOrder={990} raycast={() => null}>
            <planeGeometry />
            <meshBasicMaterial
              color="#38bdf8"
              transparent
              opacity={0.38}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <Line
            points={[
              [-0.5, -0.5, 0],
              [0.5, -0.5, 0],
              [0.5, 0.5, 0],
              [-0.5, 0.5, 0],
              [-0.5, -0.5, 0],
            ]}
            lineWidth={2}
            color="#e0f7ff"
            toneMapped={false}
            depthWrite={false}
            raycast={() => null}
          />
        </group>
      )}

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
          placement={view === 'picture' ? fullPicture : screenPlacement}
          channelIndex={channelIndex}
          playHarp={playHarp}
          selected={toolMode === 'adjust'}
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


import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { Canvas } from '@react-three/fiber'
import { GizmoHelper, GizmoViewport, Grid, OrbitControls } from '@react-three/drei'
import { signal } from '@preact/signals-core'
import { TrisotronTV } from './components/TrisotronTV'
import { StudioBar, type ActiveSourceId, type ToolMode } from './components/StudioBar'
import type { ScreenPlacement } from './engine/displayCadCompiler'
import {
  DEFAULT_TRISOTRON_SCREEN,
  exportAnnotatedKhrDisplayGlb,
  normalizeUploadedDisplayGlb,
} from './types/screenSchema'

export function App() {
  const [activeSource, setActiveSource] = useState<ActiveSourceId>('glb:trisotron')
  const [uploadedScene, setUploadedScene] = useState<THREE.Object3D | null>(null)
  const [uploadedName, setUploadedName] = useState<string | null>(null)
  const [toolMode, setToolMode] = useState<ToolMode>('orbit')
  const [showWireframe, setShowWireframe] = useState(false)
  const [screenPlacement, setScreenPlacement] = useState<ScreenPlacement | null>(
    DEFAULT_TRISOTRON_SCREEN,
  )
  const [orbitTarget, setOrbitTarget] = useState<[number, number, number]>([0, 0.38, 0])
  const [shiftHeld, setShiftHeld] = useState(false)

  const activeSceneRef = useRef<THREE.Object3D | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const statusSignal = useMemo(
    () => signal('Hover triangles to preview snap | Shift+Drag or Draw Screen to place'),
    [],
  )

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Shift') setShiftHeld(true)
    }
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Shift') setShiftHeld(false)
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [])

  const handleActiveSceneReady = useCallback(
    (scene: THREE.Object3D, autoScreen: ScreenPlacement | null) => {
      activeSceneRef.current = scene
      setScreenPlacement(autoScreen)

      const box = new THREE.Box3().setFromObject(scene)
      if (!box.isEmpty()) {
        const c = box.getCenter(new THREE.Vector3())
        setOrbitTarget([c.x, c.y, c.z])
      }
    },
    [],
  )

  const ingestGlbFile = useCallback(
    async (file: File) => {
      statusSignal.value = `Gate normalizing ${file.name}...`
      try {
        const bytes = await file.arrayBuffer()
        const { scene, embeddedScreen } = await normalizeUploadedDisplayGlb(bytes, 0.89)
        const shortName = file.name.replace(/\.(glb|gltf)$/i, '').slice(0, 18)
        setUploadedScene(scene)
        setUploadedName(shortName)
        setActiveSource('glb:uploaded')
        if (!embeddedScreen) {
          setToolMode('draw')
          statusSignal.value = `Loaded ${shortName} (SI minY=0) - drag screen across triangles`
        } else {
          setToolMode('orbit')
          statusSignal.value = `Loaded ${shortName} with Socket_Screen`
        }
      } catch (err) {
        statusSignal.value = `Import error: ${err instanceof Error ? err.message : String(err)}`
      }
    },
    [statusSignal],
  )

  const handleExport = useCallback(async () => {
    if (!activeSceneRef.current) return
    const stem =
      activeSource === 'glb:uploaded' && uploadedName
        ? uploadedName
        : activeSource.replace(/^glb:/, '')
    const filename = `${stem}_khr_display.glb`
    statusSignal.value = `Exporting ${filename}...`
    try {
      await exportAnnotatedKhrDisplayGlb(activeSceneRef.current, screenPlacement, filename)
      statusSignal.value = `Exported ${filename} (KHR physics + Socket_Screen)`
    } catch (err) {
      statusSignal.value = `Export failed: ${err instanceof Error ? err.message : String(err)}`
    }
  }, [activeSource, screenPlacement, statusSignal, uploadedName])

  useEffect(() => {
    const onDragOver = (e: DragEvent) => e.preventDefault()
    const onDrop = (e: DragEvent) => {
      e.preventDefault()
      const file = e.dataTransfer?.files?.[0]
      if (file && /\.(glb|gltf)$/i.test(file.name)) {
        void ingestGlbFile(file)
      }
    }
    window.addEventListener('dragover', onDragOver)
    window.addEventListener('drop', onDrop)
    return () => {
      window.removeEventListener('dragover', onDragOver)
      window.removeEventListener('drop', onDrop)
    }
  }, [ingestGlbFile])

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".glb,.gltf"
        style={{ display: 'none' }}
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) void ingestGlbFile(file)
          e.target.value = ''
        }}
      />

      <Canvas
        shadows
        dpr={[1, 2]}
        style={{ touchAction: 'none' }}
        gl={{ localClippingEnabled: true }}
        camera={{ position: [0.68, 0.66, 1.84], fov: 38, near: 0.04, far: 80 }}
      >
        {/* Bright, crisp Dreamcast++ / Kolmo clear-air daylight backdrop (zero dark void, zero fog) */}
        <color attach="background" args={['#dbeafe']} />

        <hemisphereLight args={['#ffffff', '#94a3b8', 1.25]} />
        <directionalLight
          position={[4.5, 7.5, 5.5]}
          intensity={1.9}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0002}
        />
        <directionalLight position={[-4.0, 3.0, -4.0]} color="#e0f2fe" intensity={0.85} />

        <Suspense fallback={null}>
          <TrisotronTV
            activeSource={activeSource}
            uploadedScene={uploadedScene}
            toolMode={toolMode}
            showWireframe={showWireframe}
            screenPlacement={screenPlacement}
            statusSignal={statusSignal}
            onActiveSceneReady={handleActiveSceneReady}
            onCommitScreen={(next) => {
              setScreenPlacement(next)
            }}
          />
        </Suspense>

        {/* Clean light-stone studio floor + metric SI grid so black cords & dark bezels pop cleanly */}
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, -0.0005, 0]}
          receiveShadow
          raycast={() => null}
        >
          <planeGeometry args={[24, 24]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.88} metalness={0.02} />
        </mesh>

        <Grid
          args={[16, 16]}
          position={[0, 0.0005, 0]}
          cellSize={0.25}
          cellThickness={0.6}
          cellColor="#cbd5e1"
          sectionSize={1.0}
          sectionThickness={1.1}
          sectionColor="#94a3b8"
          fadeDistance={14}
        />

        <StudioBar
          activeSource={activeSource}
          uploadedName={uploadedName}
          toolMode={toolMode}
          showWireframe={showWireframe}
          statusSignal={statusSignal}
          onSelectSource={setActiveSource}
          onSetToolMode={setToolMode}
          onToggleWireframe={() => setShowWireframe((v) => !v)}
          onImportClick={() => fileInputRef.current?.click()}
          onExportClick={handleExport}
        />

        <OrbitControls
          makeDefault
          target={orbitTarget}
          enableDamping
          dampingFactor={0.08}
          enableRotate={toolMode === 'orbit' && !shiftHeld}
          enablePan={toolMode === 'orbit' && !shiftHeld}
          enableZoom
          maxPolarAngle={Math.PI * 0.495}
        />

        <GizmoHelper alignment="bottom-right" margin={[56, 56]}>
          <GizmoViewport axisColors={['#ef4444', '#22c55e', '#3b82f6']} labelColor="#0f172a" />
        </GizmoHelper>
      </Canvas>
    </>
  )
}

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { Canvas } from '@react-three/fiber'
import { GizmoHelper, GizmoViewport, Grid, OrbitControls } from '@react-three/drei'
import { signal } from '@preact/signals-core'
import { TrisotronTV } from './components/TrisotronTV'
import { TabletopRemote } from './components/TabletopRemote'
import { MangosteenConsole } from './components/MangosteenConsole'
import { TealaOperator, type OperatorModelId } from './components/TealaOperator'
import { StudioBar, type ActiveSourceId, type ToolMode } from './components/StudioBar'
import type { ScreenPlacement } from './engine/displayCadCompiler'
import {
  CABLE_CHANNELS,
  cycleConsoleCartridge,
  getActiveCartridgeTitle,
  rebootMangosteenConsole,
  setArcadeInput,
} from './engine/interdimensionalCable'
import { cableAudio } from './engine/cableAudio'
import { browseOriginals, currentSpecial, dinerKey } from './engine/ant47Diner'
import { ant47Runtime } from './engine/ant47Model'
import { handleStudioKey, sendPlateToStudio } from './engine/ant47Studio'
import type { TactilePokeRequest } from './engine/vrmFingerIk'
import {
  DEFAULT_TRISOTRON_SCREEN,
  exportAnnotatedKhrDisplayGlb,
  normalizeUploadedDisplayGlb,
} from './types/screenSchema'

export function App({ worldSeed = 0 }: { worldSeed?: number }) {
  const [activeSource, setActiveSource] = useState<ActiveSourceId>('glb:trisotron')
  const [uploadedScene, setUploadedScene] = useState<THREE.Object3D | null>(null)
  const [uploadedName, setUploadedName] = useState<string | null>(null)
  const [toolMode, setToolMode] = useState<ToolMode>('orbit')
  const [showWireframe, setShowWireframe] = useState(false)
  const [channelIndex, setChannelIndex] = useState(() => {
    const channel = new URLSearchParams(window.location.search).get('channel')
    return Math.max(0, CABLE_CHANNELS.findIndex(ch => String(ch.id) === channel))
  })
  const [audioEnabled, setAudioEnabled] = useState(false)
  const [speechMode, setSpeechMode] = useState(() => cableAudio.voiceMode())
  const [operatorId, setOperatorId] = useState<OperatorModelId>('off')
  const [pokeRequest, setPokeRequest] = useState<TactilePokeRequest | null>(null)
  const [screenPlacement, setScreenPlacement] = useState<ScreenPlacement | null>(
    DEFAULT_TRISOTRON_SCREEN,
  )
  const [screenSelected, setScreenSelected] = useState(false)
  const [orbitTarget, setOrbitTarget] = useState<[number, number, number]>([0, 0.38, 0])
  const [shiftHeld, setShiftHeld] = useState(false)

  const activeSceneRef = useRef<THREE.Object3D | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const pokeSeqRef = useRef(0)

  useEffect(() => {
    if (audioEnabled && CABLE_CHANNELS[channelIndex]?.id === 9) {
      const stopHum = cableAudio.startCarefakerHum()
      return () => { stopHum?.(); cableAudio.stopWard() }
    }
  }, [channelIndex, audioEnabled])

  const enqueuePoke = useCallback(
    (req: Omit<TactilePokeRequest, 'seq'>) => {
      if (operatorId === 'off') {
        req.onMidPress?.()
        return
      }
      pokeSeqRef.current += 1
      setPokeRequest({
        seq: pokeSeqRef.current,
        ...req,
      })
    },
    [operatorId],
  )

  const statusSignal = useMemo(
    () =>
      signal(
        'Click cyan remote or [ / ] to surf channels | M to unmute CRT speaker | Shift+Drag to snap screen',
      ),
    [],
  )

  const selectChannel = useCallback(
    (nextIdx: number) => {
      const wrapped =
        ((nextIdx % CABLE_CHANNELS.length) + CABLE_CHANNELS.length) % CABLE_CHANNELS.length
      const ch = CABLE_CHANNELS[wrapped]
      setChannelIndex(wrapped)
      if (!cableAudio.isEnabled()) {
        cableAudio.setEnabled(true, ch.id === 113)
        setAudioEnabled(true)
      } else if (ch.id !== 113) {
        cableAudio.playChannelClick()
      }
      if (ch.id === 0) {
        rebootMangosteenConsole()
      } else if (ch.id === 41 || ch.id === 43) {
        ant47Runtime.ensureLoaded()
      }
      statusSignal.value =
        ch.id === 0
          ? `MANGOSTEEN-128 [${getActiveCartridgeTitle()}] -> A/D + Space to play | C to swap cart | R to cold-boot`
          : ch.id === 41
            ? 'ANT-47 EATS TV | Arrows tune | Space eat again | Enter talk | Esc original menu'
            : ch.id === 43
              ? 'ANT-47 | Type a prompt | Left/right change mode | Enter random | Esc demo | / sound'
              : `Tuned ${ch.code}: ${ch.title} (${ch.fps} FPS broadcast / 120 FPS room)`
    },
    [statusSignal],
  )

  const handleBootConsole = useCallback(() => {
    setChannelIndex(0)
    if (!cableAudio.isEnabled()) {
      cableAudio.setEnabled(true)
      setAudioEnabled(true)
    }
    rebootMangosteenConsole()
    statusSignal.value = `MANGOSTEEN-128 Cold-Boot [${getActiveCartridgeTitle()}] -> A/D + Space | C: next cart`
  }, [statusSignal])

  const handleCycleCartridge = useCallback(() => {
    setChannelIndex(0)
    if (!cableAudio.isEnabled()) {
      cableAudio.setEnabled(true)
      setAudioEnabled(true)
    } else {
      cableAudio.playButtonTactile(true)
    }
    const nextTitle = cycleConsoleCartridge()
    statusSignal.value = `Loaded Cartridge: ${nextTitle} (A/D + Space to play | R to cold-boot)`
  }, [statusSignal])

  const handleCycleOperator = useCallback(() => {
    setOperatorId((prev) => {
      const next: OperatorModelId =
        prev === 'tris4kq' ? 'teala' : prev === 'teala' ? 'off' : 'tris4kq'
      statusSignal.value =
        next === 'tris4kq'
          ? 'Operator: Tris 4kQ (55-bone VRM finger IK active)'
          : next === 'teala'
            ? 'Operator: Teala VRM (55-bone finger IK active)'
            : 'Operator: Hidden (instant button dispatch)'
      return next
    })
  }, [statusSignal])

  const handlePrevChannel = useCallback(() => {
    selectChannel(channelIndex - 1)
  }, [channelIndex, selectChannel])

  const handleNextChannel = useCallback(() => {
    selectChannel(channelIndex + 1)
  }, [channelIndex, selectChannel])

  const handleToggleAudio = useCallback(() => {
    const on = cableAudio.toggleEnabled()
    setAudioEnabled(on)
    statusSignal.value = on ? 'CRT Speaker Audio: ON' : 'CRT Speaker Audio: MUTED'
  }, [statusSignal])

  const handleToggleVoiceMode = useCallback(() => {
    if (!cableAudio.isEnabled()) {
      cableAudio.setEnabled(true)
      setAudioEnabled(true)
    }
    const tts = cableAudio.toggleVoiceMode(CABLE_CHANNELS[channelIndex]?.id === 9)
    setSpeechMode(tts)
    statusSignal.value = tts === 'parlando' ? 'CH 09 · Parlando-5M · Local'
      : tts === 'browser' ? 'Voice Engine: Browser Speech Synthesis'
      : 'Voice Engine: Crunchy 2-Formant CRT Chatter'
  }, [statusSignal, channelIndex])

  useEffect(() => {
    const failed = () => {
      if (cableAudio.voiceMode() !== 'parlando') return
      setSpeechMode(cableAudio.toggleVoiceMode(true))
      statusSignal.value = 'Parlando unavailable · CRT voice active · see console'
    }
    window.addEventListener('ward-voice-error', failed)
    return () => window.removeEventListener('ward-voice-error', failed)
  }, [statusSignal])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Shift') setShiftHeld(true)
      const isAnt47 = CABLE_CHANNELS[channelIndex]?.id === 41
      const isPromptStudio = CABLE_CHANNELS[channelIndex]?.id === 43
      if ((isPromptStudio || isAnt47) && (e.metaKey || e.ctrlKey || e.altKey)) return
      if (isAnt47 && dinerKey(e.key)) {
        e.preventDefault()
        if (!e.repeat) cableAudio.playButtonTactile()
        return
      }
      if (isAnt47 && e.key === 'Enter') {
        e.preventDefault()
        if (e.repeat) return
        const plate = currentSpecial() ?? ant47Runtime.getActiveBreakfast()
        if (plate) {
          sendPlateToStudio(plate)
          selectChannel(CABLE_CHANNELS.findIndex((ch) => ch.id === 43))
        }
        return
      }
      if (isPromptStudio && e.key === '/') {
        e.preventDefault()
        if (!e.repeat) handleToggleAudio()
        return
      }
      if (isPromptStudio && ((e.key === 'Enter' && e.repeat) || handleStudioKey(e.key))) {
        e.preventDefault()
        return
      }
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
        if (isAnt47) {
          browseOriginals()
          const entry = ant47Runtime.stepBreakfast(-1)
          if (entry) {
            cableAudio.playButtonTactile(false)
            statusSignal.value = `ant-47 #${entry.index + 1}/47 [${entry.key.toUpperCase()}]: ${entry.name}`
          }
        } else {
          setArcadeInput('left', true)
        }
      } else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') {
        if (isAnt47) {
          browseOriginals()
          const entry = ant47Runtime.stepBreakfast(1)
          if (entry) {
            cableAudio.playButtonTactile(true)
            statusSignal.value = `ant-47 #${entry.index + 1}/47 [${entry.key.toUpperCase()}]: ${entry.name}`
          }
        } else {
          setArcadeInput('right', true)
        }
      } else if (e.code === 'Space') {
        e.preventDefault()
        if (!cableAudio.isEnabled()) {
          cableAudio.setEnabled(true)
          setAudioEnabled(true)
        }
        if (isAnt47) {
          ant47Runtime.clearPin()
          statusSignal.value = 'ant-47: Auto-morphing through all 47 Genuine Fake Fruit Breakfasts!'
        } else {
          setArcadeInput('fire', true)
        }
      } else if (e.key === 'r' || e.key === 'R') {
        handleBootConsole()
      } else if (e.key === 'c' || e.key === 'C') {
        handleCycleCartridge()
      } else if (e.key === ']' || e.key === 'ArrowUp') {
        e.preventDefault()
        handleNextChannel()
      } else if (e.key === '[' || e.key === 'ArrowDown') {
        e.preventDefault()
        handlePrevChannel()
      } else if (e.key === 'm' || e.key === 'M') {
        handleToggleAudio()
      } else if (e.key === 'v' || e.key === 'V') {
        handleToggleVoiceMode()
      } else if (isAnt47 && e.key.length === 1) {
        const entry = ant47Runtime.selectByKey(e.key)
        if (entry) {
          browseOriginals()
          cableAudio.playButtonTactile(true)
          statusSignal.value = `ant-47 [${entry.key.toUpperCase()}] #${entry.index + 1}/47: ${entry.name}`
        }
      }
    }
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Shift') setShiftHeld(false)
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
        setArcadeInput('left', false)
      } else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') {
        setArcadeInput('right', false)
      }
    }
    const onBlur = () => {
      setShiftHeld(false)
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [
    channelIndex,
    selectChannel,
    handleBootConsole,
    handleCycleCartridge,
    handleNextChannel,
    handlePrevChannel,
    handleToggleAudio,
    handleToggleVoiceMode,
    statusSignal,
  ])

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
        onPointerMissed={(e) => {
          if (e.button === 0) setScreenSelected(false)
        }}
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
            shiftHeld={shiftHeld}
            showWireframe={showWireframe}
            screenPlacement={screenPlacement}
            screenSelected={screenSelected}
            channelIndex={channelIndex}
            worldSeed={worldSeed}
            statusSignal={statusSignal}
            onActiveSceneReady={handleActiveSceneReady}
            onSelectScreen={setScreenSelected}
            onCommitScreen={(next) => {
              setScreenPlacement(next)
            }}
            onFinishDrawScreen={(next) => {
              setScreenPlacement(next)
              setToolMode('orbit')
              setShiftHeld(false)
              setScreenSelected(true)
              statusSignal.value =
                'Screen selected: drag handles or press Arrow keys (1px) / Shift+Arrows (size) / Esc (done)'
            }}
          />
          <TabletopRemote
            onPrevChannel={handlePrevChannel}
            onNextChannel={handleNextChannel}
            onToggleAudio={handleToggleAudio}
            onPokeButton={enqueuePoke}
          />
          <MangosteenConsole
            onBootConsole={handleBootConsole}
            onCycleCartridge={handleCycleCartridge}
            onPokeButton={enqueuePoke}
          />
          <TealaOperator operatorId={operatorId} pokeRequest={pokeRequest} />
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
          channelIndex={channelIndex}
          audioEnabled={audioEnabled}
          speechMode={speechMode}
          operatorId={operatorId}
          screenSelected={screenSelected}
          statusSignal={statusSignal}
          onSelectSource={(src) => {
            setScreenSelected(false)
            setActiveSource(src)
          }}
          onSetToolMode={(mode) => {
            setToolMode(mode)
            if (mode === 'draw') setScreenSelected(false)
          }}
          onToggleSelectScreen={() => {
            setToolMode('orbit')
            setScreenSelected((v) => !v)
          }}
          onToggleWireframe={() => setShowWireframe((v) => !v)}
          onSelectChannel={selectChannel}
          onPrevChannel={handlePrevChannel}
          onNextChannel={handleNextChannel}
          onCycleCartridge={handleCycleCartridge}
          onCycleOperator={handleCycleOperator}
          onToggleAudio={handleToggleAudio}
          onToggleVoiceMode={handleToggleVoiceMode}
          onImportClick={() => fileInputRef.current?.click()}
          onExportClick={handleExport}
        />

        <OrbitControls
          makeDefault
          target={orbitTarget}
          enabled={toolMode === 'orbit' && !shiftHeld}
          enableDamping
          dampingFactor={0.08}
          enableRotate
          enablePan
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

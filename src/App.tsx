import { playback } from './engine/showBus'
import { FILMS } from './engine/films'
import { library } from './engine/series'
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { Canvas } from '@react-three/fiber'
import { GizmoHelper, GizmoViewport, Grid, OrbitControls } from '@react-three/drei'
import { signal } from '@preact/signals-core'
import { Tuner } from './components/Tuner'
import { LoadingScreen } from './components/LoadingScreen'
import { markSceneReady } from './engine/bootLoad'
import { FrameDisplay, SideProps, Skyline, type View } from './components/WatchScene'
import { TrisotronTV } from './components/TrisotronTV'
import { TabletopRemote } from './components/TabletopRemote'
import { MangosteenConsole } from './components/MangosteenConsole'
import { ScreenTools, useScreenEditor } from './components/ScreenEditor'
import { StudioBar, type ActiveSourceId } from './components/StudioBar'
import type { ScreenPlacement } from './engine/displayCadCompiler'
import {
  CABLE_CHANNELS,
  consoleButton,
  consoleCradleActive,
  consoleStatus,
  cycleConsoleCartridge,
  rebootMangosteenConsole,
  setArcadeInput,
} from './engine/interdimensionalCable'
import { cableAudio } from './engine/cableAudio'
import type { TactilePokeRequest } from './engine/vrmFingerIk'
import { exportAnnotatedKhrDisplayGlb, normalizeUploadedDisplayGlb } from './types/screenSchema'

const _box = new THREE.Box3()
const _nodeBox = new THREE.Box3()
const _center = new THREE.Vector3()

export function App() {
  const [activeSource, setActiveSource] = useState<ActiveSourceId>('glb:trisotron')
  const [uploadedScene, setUploadedScene] = useState<THREE.Object3D | null>(null)
  const [uploadedName, setUploadedName] = useState<string | null>(null)
  const editor = useScreenEditor()
  const { mode: toolMode, placement: screenPlacement, reset: resetScreen } = editor
  const [showWireframe, setShowWireframe] = useState(false)
  const [channelIndex, setChannelIndex] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    const channel = params.get('channel')
    const slug = params.get('show')
    const picked = library.find(e => e.slug === slug)
    if (picked && channel !== '35') {
      const series = CABLE_CHANNELS.findIndex(ch => ch.title === picked.json.title)
      if (series >= 0) return series
    }
    if (!channel && FILMS.some(film => film.slug === slug)) return CABLE_CHANNELS.findIndex(ch => ch.kind === 'film')
    const match =
      channel && /^\d+$/.test(channel)
        ? CABLE_CHANNELS.findIndex((ch) => ch.id === Number(channel))
        : -1
    return match < 0 ? CABLE_CHANNELS.findIndex((ch) => ch.id === 45) : match
  })
  const [audioEnabled, setAudioEnabled] = useState(false)
  const [view, setView] = useState<View>(() => {
    const wanted = new URLSearchParams(window.location.search).get('view')
    return wanted === 'picture' || wanted === 'studio' ? wanted : 'watch'
  })
  const [bounds, setBounds] = useState(
    () => new THREE.Box3(new THREE.Vector3(-0.5, 0, -0.38), new THREE.Vector3(0.5, 0.83, 0.38)),
  )
  const orbitTarget = useMemo(() => bounds.getCenter(_center).toArray(), [bounds])
  const studio = view === 'studio'
  const picture = view === 'picture'
  const [shiftHeld, setShiftHeld] = useState(false)

  const activeSceneRef = useRef<THREE.Object3D | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const enqueuePoke = useCallback(
    (req: Omit<TactilePokeRequest, 'seq'>) => {
      req.onMidPress?.()
    },
    [],
  )

  const statusSignal = useMemo(
    () => signal('Click the glass to fit the screen, or Shift+drag to draw.'),
    [],
  )

  useEffect(() => {
    if (toolMode === 'orbit' && screenPlacement) {
      statusSignal.value =
        'Click the glass to fit it. Use Screen to adjust.'
    }
  }, [toolMode, screenPlacement, statusSignal])

  // The last TV channel. The GAME and VCR inputs leave it alone, so TV always comes back to it.
  const [station, setStation] = useState(() => {
    if (channelIndex !== 0 && CABLE_CHANNELS[channelIndex].kind !== 'film') return channelIndex
    const saved = Number(new URLSearchParams(location.search).get('station'))
    const index = CABLE_CHANNELS.findIndex(ch => ch.id === saved)
    return index > 0 && !CABLE_CHANNELS[index].kind ? index : CABLE_CHANNELS.findIndex(ch => ch.id === 45)
  })
  const game = channelIndex === 0
  const channel = CABLE_CHANNELS[channelIndex]
  useEffect(() => {
    const url = new URL(window.location.href)
    const picked = library.find(e => e.slug === url.searchParams.get('show'))
    if (picked ? picked.json.title !== channel.title : channel.kind !== 'film') url.searchParams.delete('show')
    url.searchParams.set('channel', String(channel.id))
    if (game || channel.kind === 'film') url.searchParams.set('station', String(CABLE_CHANNELS[station].id))
    else url.searchParams.delete('station')
    window.history.replaceState(window.history.state, '', url)
  }, [channel, game, station])

  const selectChannel = useCallback(
    (nextIdx: number) => {
      const wrapped = (nextIdx + CABLE_CHANNELS.length) % CABLE_CHANNELS.length
      const ch = CABLE_CHANNELS[wrapped]
      const url = new URL(window.location.href)
      if (url.searchParams.has('emoji') && url.searchParams.get('channel') !== String(ch.id)) {
        url.searchParams.delete('emoji')
        window.history.replaceState(window.history.state, '', url)
      }
      if (wrapped !== 0 && ch.kind !== 'film') setStation(wrapped)
      setChannelIndex(wrapped)
      if (ch.id === 0) {
        cableAudio.stopBroadcast()
        rebootMangosteenConsole()
      }
      statusSignal.value =
        ch.id === 0
          ? `RambutanOS | Arrows select | Enter plays | Esc returns`
          : `${ch.code} | ${ch.title.replaceAll('•', '-')} | ${ch.fps} FPS`
    },
    [statusSignal],
  )

  const switchRF = useCallback(() => {
    if (game) selectChannel(station)
    else {
      cableAudio.stopBroadcast()
      setChannelIndex(0)
    }
  }, [game, station, selectChannel])
  const selectInput = useCallback((input: 'game' | 'tv' | 'vcr') => {
    if (input === 'game') {
      if (!game) switchRF()
    } else selectChannel(input === 'tv' ? station : CABLE_CHANNELS.findIndex((ch) => ch.kind === 'film'))
  }, [game, station, selectChannel, switchRF])
  const handleBootConsole = useCallback(() => selectChannel(0), [selectChannel])

  const handleCycleCartridge = useCallback(() => {
    if (channel.id !== 0) switchRF()
    cableAudio.playButtonTactile(true)
    const nextTitle = cycleConsoleCartridge()
    statusSignal.value = `Loaded Cartridge: ${nextTitle} (Enter to play | R to cold-boot)`
  }, [channel, switchRF, statusSignal])

  const handlePrevChannel = useCallback(() => {
    if (game) return consoleButton('down')
    selectChannel(channelIndex === 1 ? CABLE_CHANNELS.length - 1 : channelIndex - 1)
  }, [channelIndex, game, selectChannel])

  const handleNextChannel = useCallback(() => {
    if (game) return consoleButton('up')
    selectChannel(channelIndex === CABLE_CHANNELS.length - 1 ? 1 : channelIndex + 1)
  }, [channelIndex, game, selectChannel])

  const handleToggleAudio = useCallback(() => {
    const on = cableAudio.setEnabled(!cableAudio.isEnabled())
    setAudioEnabled(on)
    statusSignal.value = on ? 'CRT Speaker Audio: ON' : 'CRT Speaker Audio: MUTED'
  }, [statusSignal])

  // Browsers only start Web Audio after a user gesture. Use the first click or tap anywhere
  // as that consent, so the viewer never has to find the speaker button. If that first click
  // is on the speaker button itself, let the button handle it, or it would turn sound on and
  // straight back off. Later mutes stay muted.
  const consentRef = useRef(() => {})
  consentRef.current = () => {
    if (!cableAudio.isEnabled()) {
      const on = cableAudio.setEnabled(true)
      setAudioEnabled(on)
      statusSignal.value = 'CRT Speaker Audio: ON'
    }
  }
  useEffect(() => {
    const first = (e: PointerEvent) => {
      // Mouse input activates on pointerdown. Touch and pen only activate on pointerup.
      if (e.type === 'pointerdown' && e.pointerType !== 'mouse') return
      if (e.button !== 0 && e.type === 'pointerdown') return
      cableAudio.gestureSeen = true
      window.removeEventListener('pointerdown', first, true)
      window.removeEventListener('pointerup', first, true)
      if (e.target instanceof Element && e.target.closest('.audio-key')) return
      consentRef.current()
    }
    window.addEventListener('pointerdown', first, true)
    window.addEventListener('pointerup', first, true)
    return () => {
      window.removeEventListener('pointerdown', first, true)
      window.removeEventListener('pointerup', first, true)
    }
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (toolMode !== 'orbit' || e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return
      if (e.target instanceof HTMLInputElement || document.querySelector('dialog[open]')) return
      if (e.target instanceof HTMLButtonElement && (e.key === 'Enter' || e.key === ' ')) return
      if (e.key === 'Shift' && studio) setShiftHeld(true)
      if (game) {
        const key = e.key.toLowerCase()
        const directions = { arrowup: 'up', arrowdown: 'down', arrowleft: 'left', arrowright: 'right',
          a: 'left', d: 'right', '[': 'down', ']': 'up', ' ': 'fire', enter: 'fire' } as const
        if (key === 'escape') {
          e.preventDefault()
          if (!e.repeat) {
            if (consoleStatus().phase === 'playing') consoleButton('menu')
            else switchRF()
          }
          return
        }
        if (Object.hasOwn(directions, key)) {
          e.preventDefault()
          const action = directions[key as keyof typeof directions]
          if (e.repeat) return
          if (consoleCradleActive.value && action !== 'up' && action !== 'down') return
          if (consoleStatus().phase === 'playing' && action !== 'up' && action !== 'down')
            setArcadeInput(action, true)
          else consoleButton(action)
          return
        }
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        if (!e.repeat && !game) playback.skip?.(e.key === 'ArrowLeft' ? -1 : 1)
      } else if (e.key === 'r' || e.key === 'R') {
        if (!e.repeat) handleBootConsole()
      } else if (e.key === 'c' || e.key === 'C') {
        if (!e.repeat) handleCycleCartridge()
      } else if (e.key === ']' || e.key === 'ArrowUp') {
        e.preventDefault()
        handleNextChannel()
      } else if (e.key === '[' || e.key === 'ArrowDown') {
        e.preventDefault()
        handlePrevChannel()
      } else if (e.key === 'm' || e.key === 'M') {
        if (!e.repeat) handleToggleAudio()
      }
    }
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Shift') setShiftHeld(false)
      if (e.code === 'Space' || e.key === 'Enter') setArcadeInput('fire', false)
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
        setArcadeInput('left', false)
      } else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') {
        setArcadeInput('right', false)
      }
    }
    const onBlur = () => {
      setShiftHeld(false)
      setArcadeInput('left', false)
      setArcadeInput('right', false)
      setArcadeInput('fire', false)
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      onBlur()
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [
    studio,
    game,
    switchRF,
    toolMode,
    channel,
    selectChannel,
    handleBootConsole,
    handleCycleCartridge,
    handleNextChannel,
    handlePrevChannel,
    handleToggleAudio,
    statusSignal,
  ])

  useEffect(() => {
    return () => {
      if (!uploadedScene) return
      uploadedScene.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return
        obj.geometry?.dispose()
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
        for (const mat of mats) {
          if (!mat) continue
          for (const value of Object.values(mat)) {
            if (value instanceof THREE.Texture) value.dispose()
          }
          mat.dispose()
        }
      })
    }
  }, [uploadedScene])

  const handleActiveSceneReady = useCallback(
    (scene: THREE.Object3D, autoScreen: ScreenPlacement | null) => {
      activeSceneRef.current = scene
      resetScreen(autoScreen)
      setShiftHeld(false)

      // A long power cord can move the orbit pivot behind the cabinet and
      // leave part of the glass outside a narrow viewport.
      _box.makeEmpty()
      scene.updateWorldMatrix(true, true)
      scene.traverse((node) => {
        if (node instanceof THREE.Mesh && node.name !== 'PowerCord') {
          _box.union(_nodeBox.setFromObject(node))
        }
      })
      if (!_box.isEmpty()) setBounds(_box.clone())
      markSceneReady()
    },
    [resetScreen],
  )

  const ingestGlbFile = useCallback(
    async (file: File) => {
      statusSignal.value = `Gate normalizing ${file.name}...`
      try {
        const bytes = await file.arrayBuffer()
        const { scene, embeddedScreen } = await normalizeUploadedDisplayGlb(bytes, 0.89)
        const shortName = file.name.replace(/\.(glb|gltf)$/i, '').slice(0, 18)
        setView('studio')
        setUploadedScene(scene)
        setUploadedName(shortName)
        setActiveSource('glb:uploaded')
        if (!embeddedScreen) {
          statusSignal.value = `Loaded ${shortName} - click the glass to fit the screen`
        } else {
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
      <LoadingScreen />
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

      {view === 'watch' && <Skyline />}
      <Canvas
        shadows={{ type: THREE.PCFShadowMap }}
        dpr={[1, 2]}
        style={{ touchAction: 'none', minHeight: 0, flex: 1 }}
        gl={{ localClippingEnabled: true }}
        camera={{ position: [0.42, 0.66, 2.08], fov: 38, near: 0.04, far: 80 }}
      >
        <FrameDisplay view={view} box={bounds} />
        {view !== 'watch' && <color attach="background" args={[studio ? '#dbeafe' : '#080610']} />}
        <hemisphereLight
          args={studio ? ['#ffffff', '#94a3b8', 1.25] : ['#ffe4fb', '#aa88ff', 1.25]}
        />
        <directionalLight
          color={studio ? '#ffffff' : '#ffdfbc'}
          position={[4.5, 7.5, 5.5]}
          intensity={studio ? 1.9 : 2.1}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-1.8}
          shadow-camera-right={1.8}
          shadow-camera-top={1.8}
          shadow-camera-bottom={-1.8}
          shadow-bias={-0.0002}
        />
        <directionalLight
          position={[-4, 3, -4]}
          color={studio ? '#e0f2fe' : '#ff8cba'}
          intensity={studio ? 0.85 : 3}
        />

        <Suspense fallback={null}>
          <TrisotronTV
            activeSource={activeSource}
            uploadedScene={uploadedScene}
            toolMode={toolMode}
            shiftHeld={shiftHeld}
            view={view}
            onZoom={() => setView('picture')}
            showWireframe={studio && showWireframe}
            screenPlacement={screenPlacement}
            channelIndex={channelIndex}
            statusSignal={statusSignal}
            onActiveSceneReady={handleActiveSceneReady}
            onCommitScreen={editor.change}
            onFitScreen={(next) => {
              setShiftHeld(false)
              editor.change(next, next)
            }}
            onFitMiss={() =>
              editor.setError('No flat rectangle here. Try the glass or choose Draw.')
            }
            onFinishDrawScreen={(next) => {
              setShiftHeld(false)
              editor.change(next)
            }}
          />
        </Suspense>
        <Suspense fallback={null}>
          <SideProps view={view}>
            <group position={[0.2, 0, 0.12]}>
              <TabletopRemote
                onPrevChannel={handlePrevChannel}
                onNextChannel={handleNextChannel}
                onToggleAudio={handleToggleAudio}
                onPokeButton={enqueuePoke}
              />
            </group>
            <group position={[-0.14, 0, 0.08]}>
              <MangosteenConsole
                game={game}
                onSwitchRF={switchRF}
                onBootConsole={handleBootConsole}
                onCycleCartridge={handleCycleCartridge}
                onPokeButton={enqueuePoke}
              />
            </group>
          </SideProps>
        </Suspense>

        {!picture && (
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, -0.0005, studio ? 0 : 10.96]}
            receiveShadow
            raycast={() => null}
          >
            <planeGeometry args={[24, 24]} />
            <meshStandardMaterial
              color={studio ? '#e2e8f0' : '#554075'}
              roughness={0.88}
              metalness={0.02}
            />
          </mesh>
        )}

        {studio && (
          <>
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
              hidden={toolMode !== 'orbit'}
              activeSource={activeSource}
              uploadedName={uploadedName}
              showWireframe={showWireframe}
              channelIndex={channelIndex}
              statusSignal={statusSignal}
              onSelectSource={setActiveSource}
              onSetToolMode={(mode) => {
                setShiftHeld(false)
                editor.start(mode === 'adjust' && !screenPlacement ? 'pick' : mode)
              }}
              onToggleWireframe={() => setShowWireframe((v) => !v)}
              onWatch={() => setView('watch')}
              onCycleCartridge={handleCycleCartridge}
              onImportClick={() => fileInputRef.current?.click()}
              onExportClick={handleExport}
            />

            <OrbitControls
              makeDefault
              target={orbitTarget}
              enabled={(toolMode === 'orbit' || toolMode === 'pick') && !shiftHeld}
              enableDamping
              dampingFactor={0.08}
              enableRotate
              enablePan
              enableZoom
              maxPolarAngle={Math.PI * 0.495}
            />

            {toolMode === 'orbit' && (
              <GizmoHelper alignment="bottom-right" margin={[56, 148]}>
                <GizmoViewport
                  axisColors={['#ef4444', '#22c55e', '#3b82f6']}
                  labelColor="#0f172a"
                />
              </GizmoHelper>
            )}
          </>
        )}
      </Canvas>
      {toolMode === 'orbit' && (
        <Tuner
          view={view}
          onView={setView}
          channelIndex={channelIndex}
          onInput={selectInput}
          onPrev={handlePrevChannel}
          onNext={handleNextChannel}
          onSelect={selectChannel}
          audioEnabled={audioEnabled}
          onToggleAudio={handleToggleAudio}
        />
      )}
      <ScreenTools editor={editor} />
    </>
  )
}

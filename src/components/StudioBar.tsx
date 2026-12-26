import { useEffect, useState } from 'react'
import { Fullscreen, Container, Text } from '@react-three/uikit'
import type { ReadonlySignal, Signal } from '@preact/signals-core'
import { useThree, type ThreeEvent } from '@react-three/fiber'
import { DISPLAY_ARCHETYPES, type DisplayArchetypeId } from '../engine/displayCadCompiler'
import { isPrimaryPointer, lockOrbitUntilPointerUp } from '../engine/orbitLock'

export type ToolMode = 'orbit' | 'pick' | 'draw' | 'adjust'
export type ActiveSourceId = 'glb:trisotron' | 'glb:uploaded' | DisplayArchetypeId

function BarButton({
  label,
  width,
  active = false,
  primary = false,
  accent = false,
  onClick,
}: {
  label: string | ReadonlySignal<string>
  width?: number
  active?: boolean
  primary?: boolean
  accent?: boolean
  onClick: () => void
}) {
  const controls = useThree((state) => state.controls)
  const bg = active ? '#0284c7' : accent ? '#be123c' : primary ? '#0f766e' : '#f1f5f9'
  const hoverBg = active ? '#0369a1' : accent ? '#9f1239' : primary ? '#115e59' : '#e2e8f0'
  const border = active ? '#0284c7' : accent ? '#be123c' : primary ? '#0f766e' : '#cbd5e1'
  const fg = active || primary || accent ? '#ffffff' : '#1e293b'

  return (
    <Container
      width={width}
      height={36}
      flexShrink={0}
      paddingX={width != null ? 0 : 8}
      borderRadius={5}
      alignItems="center"
      justifyContent="center"
      backgroundColor={bg}
      borderWidth={1}
      borderColor={border}
      hover={{ backgroundColor: hoverBg }}
      cursor="pointer"
      onPointerDown={(e: ThreeEvent<PointerEvent>) => {
        if (!isPrimaryPointer(e)) return
        e.stopPropagation()
        lockOrbitUntilPointerUp(controls, e)
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (!isPrimaryPointer(e)) return
        e.stopPropagation()
        onClick()
      }}
    >
      <Text fontSize={12} fontWeight="bold" color={fg}>
        {label}
      </Text>
    </Container>
  )
}

export function StudioBar({
  hidden,
  activeSource,
  uploadedName,
  showWireframe,
  channelIndex,
  statusSignal,
  onSelectSource,
  onSetToolMode,
  onToggleWireframe,
  onWatch,
  onCycleCartridge,
  onImportClick,
  onExportClick,
}: {
  hidden: boolean
  activeSource: ActiveSourceId
  uploadedName: string | null
  showWireframe: boolean
  channelIndex: number
  statusSignal: Signal<string>
  onSelectSource: (src: ActiveSourceId) => void
  onSetToolMode: (m: ToolMode) => void
  onToggleWireframe: () => void
  onWatch: () => void
  onCycleCartridge: () => void
  onImportClick: () => void
  onExportClick: () => void
}) {
  const controls = useThree((state) => state.controls)
  const rowWidth = useThree((state) => Math.max(160, state.size.width - 46))
  type Panel = 'model' | 'presets' | 'show'
  const [panel, setPanel] = useState<Panel | null>(null)
  const modelOpen = panel === 'model' || panel === 'presets'
  const showOpen = panel === 'show'
  useEffect(() => {
    if (!panel || hidden) return
    const dismiss = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) setPanel(null)
    }
    window.addEventListener('keydown', dismiss)
    return () => window.removeEventListener('keydown', dismiss)
  }, [panel, hidden])
  const selectModel = (source: ActiveSourceId) => {
    setPanel(null)
    if (source !== activeSource) onSelectSource(source)
  }

  const row = {
    flexDirection: 'row', flexWrap: 'wrap', maxWidth: rowWidth, alignItems: 'center', gap: 5,
  } as const

  if (hidden) return null
  return (
    <Fullscreen
      pointerEvents="none"
      flexDirection="column"
      justifyContent="space-between"
      alignItems="flex-start"
      padding={14}
    >
      <Container
        pointerEvents="auto"
        flexDirection="column"
        alignItems="flex-start"
        gap={6}
        padding={8}
        borderRadius={8}
        backgroundColor="#f8fafced"
        borderWidth={1}
        borderColor="#cbd5e1"
        onPointerDown={(e: ThreeEvent<PointerEvent>) => {
          if (!isPrimaryPointer(e)) return
          e.stopPropagation()
          lockOrbitUntilPointerUp(controls, e)
        }}
      >
        <Container {...row}>
          <BarButton label="Back to TV" accent onClick={onWatch} />
          <BarButton label="Model" active={modelOpen} onClick={() => setPanel(modelOpen ? null : 'model')} />
          <BarButton
            label="Screen"
            onClick={() => {
              setPanel(null)
              onSetToolMode('adjust')
            }}
          />
          <BarButton label="Show" active={showOpen} onClick={() => setPanel(showOpen ? null : 'show')} />
        </Container>
        {panel === 'model' && (
          <Container {...row}>
            <BarButton label="Choose TV" primary onClick={() => setPanel('presets')} />
            <BarButton label="Import GLB" onClick={onImportClick} />
            <BarButton label="Export KHR GLB" onClick={onExportClick} />
            <BarButton label="Wireframe" active={showWireframe} onClick={onToggleWireframe} />
          </Container>
        )}
        {panel === 'presets' && (
          <Container {...row}>
            <BarButton
              label='32" TV GLB'
              active={activeSource === 'glb:trisotron'}
              onClick={() => selectModel('glb:trisotron')}
            />
            {DISPLAY_ARCHETYPES.map((arch) => (
              <BarButton
                key={arch.id}
                label={arch.label}
                active={activeSource === arch.id}
                onClick={() => selectModel(arch.id)}
              />
            ))}
            {uploadedName && (
              <BarButton
                label={uploadedName}
                active={activeSource === 'glb:uploaded'}
                onClick={() => selectModel('glb:uploaded')}
              />
            )}
          </Container>
        )}
        {panel === 'show' && (
          <Container {...row}>
            <BarButton label="Cartridge" active={channelIndex === 0} onClick={onCycleCartridge} />
          </Container>
        )}
        <Text maxWidth={rowWidth} fontSize={12} color="#475569">
          {statusSignal}
        </Text>
      </Container>
    </Fullscreen>
  )
}

import { useState } from 'react'
import { Fullscreen, Container, Text } from '@react-three/uikit'
import type { Signal } from '@preact/signals-core'
import { useThree, type ThreeEvent } from '@react-three/fiber'
import { DISPLAY_ARCHETYPES, type DisplayArchetypeId } from '../engine/displayCadCompiler'
import { CABLE_CHANNELS } from '../engine/interdimensionalCable'
import { lockOrbitUntilPointerUp } from '../engine/orbitLock'
import type { OperatorModelId } from './TealaOperator'

export type ToolMode = 'orbit' | 'draw'
export type ActiveSourceId = 'glb:trisotron' | 'glb:uploaded' | DisplayArchetypeId

function BarButton({
  label,
  active = false,
  primary = false,
  accent = false,
  onClick,
}: {
  label: string
  active?: boolean
  primary?: boolean
  accent?: boolean
  onClick: () => void
}) {
  const { controls } = useThree()
  const bg = active ? '#0284c7' : accent ? '#be123c' : primary ? '#0f766e' : '#f1f5f9'
  const hoverBg = active ? '#0369a1' : accent ? '#9f1239' : primary ? '#115e59' : '#e2e8f0'
  const border = active ? '#0284c7' : accent ? '#be123c' : primary ? '#0f766e' : '#cbd5e1'
  const fg = active || primary || accent ? '#ffffff' : '#1e293b'

  return (
    <Container
      height={28}
      paddingX={10}
      borderRadius={5}
      alignItems="center"
      justifyContent="center"
      backgroundColor={bg}
      borderWidth={1}
      borderColor={border}
      hover={{ backgroundColor: hoverBg }}
      cursor="pointer"
      onPointerDown={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation()
        lockOrbitUntilPointerUp(controls)
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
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
  activeSource,
  uploadedName,
  toolMode,
  showWireframe,
  channelIndex,
  audioEnabled,
  speechMode,
  operatorId,
  screenSelected,
  statusSignal,
  onSelectSource,
  onSetToolMode,
  onToggleSelectScreen,
  onToggleWireframe,
  onSelectChannel,
  onPrevChannel,
  onNextChannel,
  onCycleCartridge,
  onCycleOperator,
  onToggleAudio,
  onToggleVoiceMode,
  onImportClick,
  onExportClick,
}: {
  activeSource: ActiveSourceId
  uploadedName: string | null
  toolMode: ToolMode
  showWireframe: boolean
  channelIndex: number
  audioEnabled: boolean
  speechMode: boolean
  operatorId: OperatorModelId
  screenSelected: boolean
  statusSignal: Signal<string>
  onSelectSource: (src: ActiveSourceId) => void
  onSetToolMode: (m: ToolMode) => void
  onToggleSelectScreen: () => void
  onToggleWireframe: () => void
  onSelectChannel: (idx: number) => void
  onPrevChannel: () => void
  onNextChannel: () => void
  onCycleCartridge: () => void
  onCycleOperator: () => void
  onToggleAudio: () => void
  onToggleVoiceMode: () => void
  onImportClick: () => void
  onExportClick: () => void
}) {
  const { controls } = useThree()
  const [studioOpen, setStudioOpen] = useState(false)

  const shortLabels: Record<number, string> = {
    0: 'AV Console',
    4: '04 News',
    6: '06 Chase',
    8: '08 Crown',
    9: '09 Clod',
    10: '10 Strike',
    14: '14 Puppets',
    24: '24 Pendulum',
    32: '32 UHF',
    41: '41 Ant-47',
    47: '47 Shop',
    66: '66 Ward 3AM',
    77: '77 Balatro',
    99: '99 Video1',
  }

  const operatorLabel =
    operatorId === 'tris4kq'
      ? 'Op: Tris 4kQ'
      : operatorId === 'teala'
        ? 'Op: Teala'
        : 'Op: Off'

  const activeChannel = CABLE_CHANNELS[channelIndex] ?? CABLE_CHANNELS[0]
  const activeChannelLabel = shortLabels[activeChannel.id] ?? activeChannel.code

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
          e.stopPropagation()
          lockOrbitUntilPointerUp(controls)
        }}
      >
        {/* Minimal Watch-Mode Strip */}
        <Container flexDirection="row" alignItems="center" gap={6}>
          <BarButton label="<" onClick={onPrevChannel} />
          <Text fontSize={12} fontWeight="bold" color="#0f172a" paddingX={4}>
            {activeChannelLabel}
          </Text>
          <BarButton label=">" onClick={onNextChannel} />
          <BarButton
            label={audioEnabled ? 'Sound On' : 'Muted'}
            active={audioEnabled}
            onClick={onToggleAudio}
          />
          <BarButton
            label="Studio"
            active={studioOpen}
            onClick={() => setStudioOpen((v) => !v)}
          />
        </Container>

        {studioOpen && (
          <>
        {/* Row 1: Display Archetypes (GLB + @pinkaphant/kolmo/cad starters) */}
        <Container flexDirection="row" alignItems="center" gap={5}>
          <BarButton
            label="Trisotron GLB"
            active={activeSource === 'glb:trisotron'}
            onClick={() => onSelectSource('glb:trisotron')}
          />
          {DISPLAY_ARCHETYPES.map((arch) => (
            <BarButton
              key={arch.id}
              label={arch.label}
              active={activeSource === arch.id}
              onClick={() => onSelectSource(arch.id)}
            />
          ))}
          {uploadedName && (
            <BarButton
              label={uploadedName}
              active={activeSource === 'glb:uploaded'}
              onClick={() => onSelectSource('glb:uploaded')}
            />
          )}
        </Container>

        {/* Row 2: CAD Viewport & KHR Gate Actions (strict ASCII — zero missing MSDF glyphs) */}
        <Container flexDirection="row" alignItems="center" gap={5}>
          <BarButton
            label={screenSelected ? 'Adjusting Screen' : 'Adjust Screen'}
            active={screenSelected}
            onClick={onToggleSelectScreen}
          />
          <BarButton
            label={toolMode === 'draw' ? 'Drawing Screen...' : 'Draw New Screen'}
            active={toolMode === 'draw'}
            onClick={() => onSetToolMode(toolMode === 'draw' ? 'orbit' : 'draw')}
          />
          <BarButton
            label={showWireframe ? 'Wireframe: ON' : 'Wireframe'}
            active={showWireframe}
            onClick={onToggleWireframe}
          />
          <BarButton label="Import GLB" primary onClick={onImportClick} />
          <BarButton label="Export KHR GLB" onClick={onExportClick} />
          <BarButton
            label={operatorLabel}
            active={operatorId !== 'off'}
            onClick={onCycleOperator}
          />
          <Container paddingLeft={6} alignItems="center" justifyContent="center">
            <Text fontSize={11} color="#475569">
              {statusSignal}
            </Text>
          </Container>
        </Container>

        {/* Row 3: Interdimensional Cable Tuner (24/12/30 FPS Broadcast inside 120 FPS Studio) */}
        <Container flexDirection="row" alignItems="center" gap={5}>
          <BarButton label="CH-" onClick={onPrevChannel} />
          <BarButton label="CH+" onClick={onNextChannel} />
          {CABLE_CHANNELS.map((ch, idx) => (
            <BarButton
              key={ch.id}
              label={shortLabels[ch.id] ?? ch.code}
              active={channelIndex === idx}
              onClick={() => onSelectChannel(idx)}
            />
          ))}
          <BarButton label="Cart [C]" primary={channelIndex === 0} onClick={onCycleCartridge} />
          <BarButton
            label={audioEnabled ? 'Audio: ON [M]' : 'Audio: MUTED [M]'}
            accent={!audioEnabled}
            primary={audioEnabled}
            onClick={onToggleAudio}
          />
          <BarButton
            label={speechMode ? 'Voice: TTS [V]' : 'Voice: Synth [V]'}
            onClick={onToggleVoiceMode}
          />
        </Container>
        </>
        )}
      </Container>
    </Fullscreen>
  )
}

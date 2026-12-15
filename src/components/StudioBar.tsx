import { useEffect, useState } from 'react'
import { Fullscreen, Container, Text } from '@react-three/uikit'
import { ChevronLeft, ChevronRight } from '@react-three/uikit-lucide'
import type { Signal } from '@preact/signals-core'
import { useThree, type ThreeEvent } from '@react-three/fiber'
import { DISPLAY_ARCHETYPES, type DisplayArchetypeId } from '../engine/displayCadCompiler'
import { afterHours, tune } from '../engine/afterHours'
import { CABLE_CHANNELS } from '../engine/interdimensionalCable'
import { isPrimaryPointer, lockOrbitUntilPointerUp } from '../engine/orbitLock'
import type { OperatorModelId } from './TealaOperator'

export type ToolMode = 'orbit' | 'draw'
export type ActiveSourceId = 'glb:trisotron' | 'glb:uploaded' | DisplayArchetypeId

function BarButton({
  label,
  width,
  active = false,
  primary = false,
  accent = false,
  onClick,
}: {
  label: string
  width?: number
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
  const isChevron = label === '<' || label === '>'

  return (
    <Container
      width={width ?? (isChevron ? 28 : undefined)}
      height={28}
      flexShrink={0}
      paddingX={width != null || isChevron ? 0 : 10}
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
      {label === '<' ? (
        <ChevronLeft width={7} height={12} flexShrink={0} color={fg} />
      ) : label === '>' ? (
        <ChevronRight width={7} height={12} flexShrink={0} color={fg} />
      ) : (
        <Text fontSize={12} fontWeight="bold" color={fg}>
          {label}
        </Text>
      )}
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
  speechMode: import('../engine/cableAudio').VoiceMode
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

  const pageSize = 5
  const [page, setPage] = useState(0)
  const [tuningOpen, setTuningOpen] = useState(false)
  const [, refreshTuning] = useState(0)
  useEffect(() => setPage(Math.floor(channelIndex / pageSize)), [channelIndex, studioOpen])
  const pages = Math.ceil(CABLE_CHANNELS.length / pageSize)
  const start = page * pageSize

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
    42: '42 FoodYum',
    43: '43 ANT-47 Lab',
    47: '47 Shop',
    66: '66 Ward 3AM',
    77: '77 Balatro',
    99: '99 Video1',
  }

  const operatorLabel =
    operatorId === 'tris4kq' ? 'Op: Tris 4kQ' : operatorId === 'teala' ? 'Op: Teala' : 'Op: Off'

  const activeChannel = CABLE_CHANNELS[channelIndex] ?? CABLE_CHANNELS[0]
  const activeChannelLabel =
    shortLabels[activeChannel.id] ?? activeChannel.label ?? activeChannel.code
  const tuning = afterHours[activeChannel.id - 100]
  const adjustTuning = (control: 'speed' | 'chaos' | 'palette', change: number) => {
    tune(activeChannel.id, control, change)
    refreshTuning((revision) => revision + 1)
  }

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
        {/* Minimal Watch-Mode Strip — fixed slot widths so zero buttons shift on click */}
        <Container flexDirection="row" alignItems="center" gap={6}>
          <BarButton label="<" onClick={onPrevChannel} />
          <Container width={96} flexShrink={0} alignItems="center" justifyContent="center">
            <Text fontSize={12} fontWeight="bold" color="#0f172a">
              {activeChannelLabel}
            </Text>
          </Container>
          <BarButton label=">" onClick={onNextChannel} />
          <BarButton
            label={audioEnabled ? 'Sound On' : 'Muted'}
            width={84}
            active={audioEnabled}
            onClick={onToggleAudio}
          />
          <BarButton
            label="Studio"
            width={68}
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

            {/* Row 2: CAD Viewport & KHR Gate Actions (fixed toggle widths — zero horizontal shift) */}
            <Container flexDirection="row" alignItems="center" gap={5}>
              <BarButton
                label={screenSelected ? 'Adjusting Screen' : 'Adjust Screen'}
                width={126}
                active={screenSelected}
                onClick={onToggleSelectScreen}
              />
              <BarButton
                label={toolMode === 'draw' ? 'Drawing Screen...' : 'Draw New Screen'}
                width={132}
                active={toolMode === 'draw'}
                onClick={() => onSetToolMode(toolMode === 'draw' ? 'orbit' : 'draw')}
              />
              <BarButton
                label={showWireframe ? 'Wireframe: ON' : 'Wireframe'}
                width={114}
                active={showWireframe}
                onClick={onToggleWireframe}
              />
              <BarButton label="Import GLB" primary onClick={onImportClick} />
              <BarButton label="Export KHR GLB" onClick={onExportClick} />
              <BarButton
                label={operatorLabel}
                width={102}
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
            <Container flexDirection="row" alignItems="center" gap={4}>
              <BarButton label="<" onClick={() => setPage((page + pages - 1) % pages)} />
              <Text fontSize={12} color="#0f172a">
                {page + 1}/{pages}
              </Text>
              <BarButton label=">" onClick={() => setPage((page + 1) % pages)} />
              {CABLE_CHANNELS.slice(start, start + pageSize).map((ch, idx) => (
                <BarButton
                  key={ch.id}
                  width={78}
                  label={shortLabels[ch.id] ?? ch.label ?? ch.code}
                  active={channelIndex === start + idx}
                  onClick={() => onSelectChannel(start + idx)}
                />
              ))}
              <BarButton
                label="Cart"
                width={54}
                primary={channelIndex === 0}
                onClick={onCycleCartridge}
              />
              <BarButton
                label={speechMode === 'browser' ? 'TTS'
                  : speechMode === 'parlando' && activeChannel.id === 9 ? 'P5M' : 'Voice'}
                width={62}
                onClick={onToggleVoiceMode}
              />
              {tuning && (
                <BarButton
                  label={tuningOpen ? 'Hide Tune' : 'Tune'}
                  width={66}
                  active={tuningOpen}
                  onClick={() => setTuningOpen((open) => !open)}
                />
              )}
            </Container>
            {tuning && tuningOpen && (
              <Container flexDirection="row" alignItems="center" gap={5}>
                <BarButton label="SPD-" onClick={() => adjustTuning('speed', -1)} />
                <Text fontSize={11} color="#334155">
                  {tuning.speed.toFixed(1)}x
                </Text>
                <BarButton label="SPD+" onClick={() => adjustTuning('speed', 1)} />
                <BarButton label="CHA-" onClick={() => adjustTuning('chaos', -1)} />
                <Text fontSize={11} color="#334155">
                  {tuning.chaos.toFixed(2)}
                </Text>
                <BarButton label="CHA+" onClick={() => adjustTuning('chaos', 1)} />
                <BarButton
                  label={tuning.bits === 3 ? 'RGB333' : 'RGB555'}
                  onClick={() => adjustTuning('palette', 1)}
                />
              </Container>
            )}
          </>
        )}
      </Container>
    </Fullscreen>
  )
}

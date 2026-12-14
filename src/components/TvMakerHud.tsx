import { Fullscreen, Container, Text } from '@react-three/uikit'
import type { Signal } from '@preact/signals-core'
import type { ThreeEvent } from '@react-three/fiber'
import type { BackdropPreset } from './StudioEnvironment'

export type AuthoringMode = 'orbit' | 'place'

function PillButton({
  label,
  active = false,
  accent = false,
  onClick,
}: {
  label: string
  active?: boolean
  accent?: boolean
  onClick: () => void
}) {
  const bg = active ? '#2563eb' : accent ? '#0f766e' : '#f1f5f9'
  const hoverBg = active ? '#1d4ed8' : accent ? '#0d9488' : '#e2e8f0'
  const border = active ? '#1e40af' : accent ? '#115e59' : '#cbd5e1'
  const textColor = active || accent ? '#ffffff' : '#1e293b'

  return (
    <Container
      paddingX={11}
      paddingY={6}
      borderRadius={6}
      backgroundColor={bg}
      borderWidth={1}
      borderColor={border}
      hover={{ backgroundColor: hoverBg }}
      cursor="pointer"
      onPointerDown={(e: ThreeEvent<PointerEvent>) => e.stopPropagation()}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation()
        onClick()
      }}
    >
      <Text fontSize={12} fontWeight="bold" color={textColor}>
        {label}
      </Text>
    </Container>
  )
}

const PRESET_LABELS: Record<BackdropPreset, string> = {
  daylight: 'Studio Daylight',
  dreamcast: 'Dreamcast Sky',
  terracotta: 'Warm Terracotta',
}

export function TvMakerHud({
  mode,
  modelName,
  backdrop,
  flatShading,
  showTriEdges,
  showCorners,
  maskChromaGreen,
  hudStatus,
  onSetMode,
  onCycleBackdrop,
  onUploadClick,
  onExportClick,
  onResetDefault,
  onToggleFlatShading,
  onToggleTriEdges,
  onToggleCorners,
  onToggleMaskChroma,
}: {
  mode: AuthoringMode
  modelName: string
  backdrop: BackdropPreset
  flatShading: boolean
  showTriEdges: boolean
  showCorners: boolean
  maskChromaGreen: boolean
  hudStatus: Signal<string>
  onSetMode: (m: AuthoringMode) => void
  onCycleBackdrop: () => void
  onUploadClick: () => void
  onExportClick: () => void
  onResetDefault: () => void
  onToggleFlatShading: () => void
  onToggleTriEdges: () => void
  onToggleCorners: () => void
  onToggleMaskChroma: () => void
}) {
  return (
    <Fullscreen
      pointerEvents="none"
      flexDirection="column"
      justifyContent="space-between"
      alignItems="flex-start"
      padding={16}
    >
      {/* Crisp frosted daylight UIKit toolbar (zero dark-slop background) */}
      <Container
        pointerEvents="auto"
        flexDirection="column"
        gap={8}
        padding={12}
        borderRadius={10}
        backgroundColor="#ffffffeb"
        borderWidth={1}
        borderColor="#cbd5e1"
        onPointerDown={(e: ThreeEvent<PointerEvent>) => e.stopPropagation()}
        onPointerMove={(e: ThreeEvent<PointerEvent>) => e.stopPropagation()}
      >
        <Container flexDirection="row" alignItems="center" justifyContent="space-between" gap={16}>
          <Text fontSize={14} fontWeight="bold" color="#0f172a">
            {`TV Maker Studio · ${modelName}`}
          </Text>
          <Text fontSize={12} fontWeight="bold" color="#0369a1">
            {hudStatus}
          </Text>
        </Container>

        {/* Primary Authoring & GLB Actions */}
        <Container flexDirection="row" flexWrap="wrap" gap={6}>
          <PillButton
            label="Orbit View"
            active={mode === 'orbit'}
            onClick={() => onSetMode('orbit')}
          />
          <PillButton
            label="Click-Clack Screen"
            active={mode === 'place'}
            onClick={() => onSetMode(mode === 'place' ? 'orbit' : 'place')}
          />
          <PillButton label="Upload .GLB" accent onClick={onUploadClick} />
          <PillButton label="Export .GLB (extras)" onClick={onExportClick} />
          <PillButton label="Reset Trisotron" onClick={onResetDefault} />
        </Container>

        {/* Visual & Shader Controls */}
        <Container flexDirection="row" flexWrap="wrap" gap={6}>
          <PillButton
            label={`Room: ${PRESET_LABELS[backdrop]}`}
            onClick={onCycleBackdrop}
          />
          <PillButton
            label={`Flat Shade: ${flatShading ? 'ON' : 'OFF'}`}
            active={flatShading}
            onClick={onToggleFlatShading}
          />
          <PillButton
            label={`Tri Wireframe: ${showTriEdges ? 'ON' : 'OFF'}`}
            active={showTriEdges}
            onClick={onToggleTriEdges}
          />
          <PillButton
            label={`Screen Corners: ${showCorners ? 'ON' : 'OFF'}`}
            active={showCorners}
            onClick={onToggleCorners}
          />
          <PillButton
            label={`Mask #00FF00: ${maskChromaGreen ? 'ON' : 'OFF'}`}
            active={maskChromaGreen}
            onClick={onToggleMaskChroma}
          />
        </Container>
      </Container>
    </Fullscreen>
  )
}

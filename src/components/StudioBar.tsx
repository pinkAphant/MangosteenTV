import { Fullscreen, Container, Text } from '@react-three/uikit'
import type { Signal } from '@preact/signals-core'
import type { ThreeEvent } from '@react-three/fiber'
import { DISPLAY_ARCHETYPES, type DisplayArchetypeId } from '../engine/displayCadCompiler'

export type ToolMode = 'orbit' | 'draw'
export type ActiveSourceId = 'glb:trisotron' | 'glb:uploaded' | DisplayArchetypeId

function BarButton({
  label,
  active = false,
  primary = false,
  onClick,
}: {
  label: string
  active?: boolean
  primary?: boolean
  onClick: () => void
}) {
  const bg = active ? '#0284c7' : primary ? '#0f766e' : '#f1f5f9'
  const hoverBg = active ? '#0369a1' : primary ? '#115e59' : '#e2e8f0'
  const border = active ? '#0284c7' : primary ? '#0f766e' : '#cbd5e1'
  const fg = active || primary ? '#ffffff' : '#1e293b'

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
      onPointerDown={(e: ThreeEvent<PointerEvent>) => e.stopPropagation()}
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
  statusSignal,
  onSelectSource,
  onSetToolMode,
  onToggleWireframe,
  onImportClick,
  onExportClick,
}: {
  activeSource: ActiveSourceId
  uploadedName: string | null
  toolMode: ToolMode
  showWireframe: boolean
  statusSignal: Signal<string>
  onSelectSource: (src: ActiveSourceId) => void
  onSetToolMode: (m: ToolMode) => void
  onToggleWireframe: () => void
  onImportClick: () => void
  onExportClick: () => void
}) {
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
        padding={10}
        borderRadius={8}
        backgroundColor="#ffffffeb"
        borderWidth={1}
        borderColor="#cbd5e1"
        onPointerDown={(e: ThreeEvent<PointerEvent>) => e.stopPropagation()}
        onPointerMove={(e: ThreeEvent<PointerEvent>) => e.stopPropagation()}
      >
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
            label="Orbit"
            active={toolMode === 'orbit'}
            onClick={() => onSetToolMode('orbit')}
          />
          <BarButton
            label="Draw Screen"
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
          <Container paddingLeft={6} alignItems="center" justifyContent="center">
            <Text fontSize={11} color="#475569">
              {statusSignal}
            </Text>
          </Container>
        </Container>
      </Container>
    </Fullscreen>
  )
}

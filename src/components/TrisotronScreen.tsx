import { SharedGlass } from './SharedGlass'
import { glass } from '../engine/sharedGlass'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { ScreenHandles } from './ScreenEditor'
import { Container, Text } from '@react-three/uikit'
import { signal } from '@preact/signals-core'
import type { ScreenPlacement } from '../engine/displayCadCompiler'
import {
  CABLE_CHANNELS,
  renderCableBroadcastFrame,
  type CableChannelSpec,
} from '../engine/interdimensionalCable'
import { leaveAntStudio } from '../engine/ant47Studio'
import { cableAudio } from '../engine/cableAudio'
import { BowlingStrikeChannel } from './BowlingStrikeChannel'
import { PuppetChannel } from './PuppetChannel'
import { RainHarp } from '../engine/cradle/harp'
import { CradleGlass } from './CradleGlass'

function CornerMarker({
  top,
  bottom,
  left,
  right,
}: {
  top?: number
  bottom?: number
  left?: number
  right?: number
}) {
  const isTop = top !== undefined
  const isLeft = left !== undefined
  return (
    <Container
      positionType="absolute"
      positionTop={top}
      positionBottom={bottom}
      positionLeft={left}
      positionRight={right}
      width={18}
      height={18}
      borderTopWidth={isTop ? 3 : 0}
      borderBottomWidth={!isTop ? 3 : 0}
      borderLeftWidth={isLeft ? 3 : 0}
      borderRightWidth={!isLeft ? 3 : 0}
      borderColor="#7ef9a9"
    />
  )
}

function CalibrationScreen({
  placement,
  showCorners,
}: {
  placement: ScreenPlacement
  showCorners: boolean
}) {
  // 8 fixed-width per-digit signals (HH:MM:SS:FF) updated at 60Hz in useFrame with 0px jitter
  const digits = useMemo(() => Array.from({ length: 8 }, () => signal('0')), [])
  const sim = useRef({ elapsed: 0 })

  useFrame((_, delta) => {
    const s = sim.current
    s.elapsed += Math.min(delta, 0.1)

    const totalSec = Math.floor(s.elapsed)
    const hrs = Math.floor(totalSec / 3600)
    const mins = Math.floor((totalSec % 3600) / 60)
    const secs = totalSec % 60
    const frames = Math.floor((s.elapsed % 1) * 60)

    const str =
      String(hrs).padStart(2, '0') +
      String(mins).padStart(2, '0') +
      String(secs).padStart(2, '0') +
      String(frames).padStart(2, '0')

    for (let i = 0; i < 8; i++) {
      if (digits[i].value !== str[i]) {
        digits[i].value = str[i]
      }
    }
  })

  const pixelSize = placement.sizeX / 640
  const dimLabel = `${placement.sizeX.toFixed(3)}m x ${placement.sizeY.toFixed(3)}m`

  return (
    <Container
      sizeX={placement.sizeX}
      sizeY={placement.sizeY}
      pixelSize={pixelSize}
      backgroundColor="#0c2461"
      padding={26}
      flexDirection="column"
      justifyContent="space-between"
    >
      {showCorners && (
        <>
          <CornerMarker top={10} left={10} />
          <CornerMarker top={10} right={10} />
          <CornerMarker bottom={10} left={10} />
          <CornerMarker bottom={10} right={10} />
        </>
      )}

      <Container
        width="100%"
        flexDirection="row"
        justifyContent="space-between"
        alignItems="center"
      >
        <Text fontSize={26} fontWeight="bold" color="#4cd137">
          VIDEO 1
        </Text>

        <Container flexDirection="row" alignItems="center">
          {[0, 1, -1, 2, 3, -1, 4, 5, -1, 6, 7].map((idx, key) =>
            idx === -1 ? (
              <Container key={key} width={8} justifyContent="center" alignItems="center">
                <Text fontSize={20} fontWeight="bold" color="#e5ecf6">
                  :
                </Text>
              </Container>
            ) : (
              <Container key={key} width={15} justifyContent="center" alignItems="center">
                <Text fontSize={20} fontWeight="bold" color="#e5ecf6">
                  {digits[idx]}
                </Text>
              </Container>
            ),
          )}
        </Container>
      </Container>

      <Container
        width="100%"
        flexDirection="column"
        alignItems="center"
        justifyContent="center"
        gap={8}
      >
        <Text fontSize={34} fontWeight="bold" color="#ffffff">
          MangosteenTV
        </Text>
        <Text fontSize={17} color="#b8c9e8">
          Ch 99 - Socket Calibration
        </Text>
      </Container>

      <Container width="100%" flexDirection="row" justifyContent="space-between">
        <Text fontSize={13} color="#8ea7d1">
          Socket_Screen
        </Text>
        <Text fontSize={13} color="#8ea7d1">
          {dimLabel}
        </Text>
      </Container>
    </Container>
  )
}

function BroadcastCanvasScreen({
  placement,
  channel,
  playHarp,
}: {
  placement: ScreenPlacement
  channel: CableChannelSpec
  playHarp: boolean
}) {
  const harp = useMemo(() => channel.id === 44
    ? new RainHarp(new URLSearchParams(window.location.search).get('strings'),
        (hz, x, strength) => cableAudio.playHarp(hz, x, strength))
    : null, [channel.id])
  const { canvas, ctx, texture } = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = channel.width ?? 320
    c.height = c.width * 0.75
    const context = c.getContext('2d')!
    context.imageSmoothingEnabled = false

    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.magFilter = THREE.NearestFilter
    tex.minFilter = THREE.NearestFilter
    tex.generateMipmaps = false
    return { canvas: c, ctx: context, texture: tex }
  }, [channel.width])
  useLayoutEffect(() => () => {
    if (glass.frame?.canvas === canvas) glass.frame = null
  }, [canvas, channel.id])
  const levels = useMemo(() => new THREE.Uniform(0), [])
  useLayoutEffect(() => {
    if (!channel.tuning) {
      levels.value = 0
      return
    }
    return channel.tuning.levels.subscribe((value) => {
      levels.value = value
    })
  }, [channel.tuning, levels])

  useEffect(() => {
    return () => {
      texture.dispose()
    }
  }, [texture])

  const clockRef = useRef({
    accum: 1, // force immediate paint on mount
    broadcastTime: 0,
    staticTimer: 0.12,
    osdTimer: 2.4,
    lastChannelId: channel.id,
  })

  useLayoutEffect(() => {
    const c = clockRef.current
    if (c.lastChannelId !== channel.id) {
      c.lastChannelId = channel.id
      if (channel.tuning) c.broadcastTime = 0
      c.staticTimer = 0.12
      c.osdTimer = 2.4
      c.accum = 1 // paint first static frame immediately
    }
  }, [channel.id])

  // Outer game renders at 120 FPS; inner CRT buffer steps strictly on 1 / channel.fps (24, 30, 15, or 12 FPS!)
  useFrame((_, dt) => {
    const clamped = Math.min(dt, 0.1)
    const c = clockRef.current
    const step = 1 / channel.fps

    // A speed change affects future frames, preserving the current beat.
    c.broadcastTime += clamped * (channel.tuning?.speed.value ?? 1)
    c.staticTimer = Math.max(0, c.staticTimer - clamped)
    c.osdTimer = Math.max(0, c.osdTimer - clamped)
    c.accum += clamped
    harp?.advance(clamped)

    if (c.accum < step) return
    c.accum %= step

    renderCableBroadcastFrame(
      ctx,
      canvas.width,
      canvas.height,
      channel,
      c.broadcastTime,
      c.staticTimer,
      c.osdTimer,
      harp,
    )
    glass.frame = { channel: channel.id, canvas, harp }
    texture.needsUpdate = true
  })

  return (
    <>
      <mesh raycast={() => null}>
        <planeGeometry args={[placement.sizeX, placement.sizeY]} />
        <meshBasicMaterial
          map={texture}
          toneMapped={false}
          customProgramCacheKey={() => 'cable-palette'}
          onBeforeCompile={(shader) => {
            shader.uniforms.cableLevels = levels
            shader.fragmentShader = 'uniform float cableLevels;\n' + shader.fragmentShader.replace(
              '#include <colorspace_fragment>',
              `#include <colorspace_fragment>
              if (cableLevels > 0.0) {
                gl_FragColor.rgb = floor(gl_FragColor.rgb * cableLevels + 0.5) / cableLevels;
              }`,
            )
          }}
        />
      </mesh>
      {playHarp && harp && <CradleGlass harp={harp} placement={placement} />}
    </>
  )
}

export function TrisotronScreen({
  placement,
  channelIndex,
  playHarp,
  selected,
  onAdjustPlacement,
}: {
  placement: ScreenPlacement
  channelIndex: number
  playHarp: boolean
  selected: boolean
  onAdjustPlacement: (next: ScreenPlacement) => void
}) {
  const channel = CABLE_CHANNELS[channelIndex] ?? CABLE_CHANNELS[0]
  const picture = useRef<THREE.Group>(null)

  // R3F can render a last frame of the previous show after the remote was
  // pressed. Switch the audio when the new picture actually takes over.
  useLayoutEffect(() => {
    if (channel.id !== 0 && channel.id !== 113) cableAudio.playChannelClick()
    return () => {
      if (channel.id === 43) leaveAntStudio()
      cableAudio.stopBroadcast()
    }
  }, [channel.id])

  return (
    <>
      <group ref={picture} position={placement.center} quaternion={placement.quaternion}>
        <group position={[0, 0, placement.normalOffset]}>
          {/* Two broadcast pixels of dark backing cover texture bleed around the
              rim without stretching the picture or changing the exported area. */}
          <mesh position={[0, 0, -0.00015]} raycast={() => null}>
            <planeGeometry args={[placement.sizeX * (324 / 320), placement.sizeY * (244 / 240)]} />
            <meshBasicMaterial color="#101319" toneMapped={false} />
          </mesh>
          <SharedGlass channel={channel.id} width={placement.sizeX} height={placement.sizeY} />
          {channel.isCalibration ? (
            <CalibrationScreen placement={placement} showCorners />
          ) : channel.isPuppet3d ? (
            <PuppetChannel placement={placement} channel={channel} />
          ) : channel.isFbo3d ? (
            <BowlingStrikeChannel placement={placement} channel={channel} />
          ) : (
            <BroadcastCanvasScreen placement={placement} channel={channel} playHarp={playHarp} />
          )}
        </group>
      </group>
      {selected && (
        <ScreenHandles
          key={placement.quaternion.join(',')}
          picture={picture}
          placement={placement}
          onChange={onAdjustPlacement}
        />
      )}
    </>
  )
}

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { ScreenHandles } from './ScreenEditor'
import type { ScreenPlacement } from '../engine/displayCadCompiler'
import {
  CABLE_CHANNELS,
  renderCableBroadcastFrame,
  type CableChannelSpec,
} from '../engine/interdimensionalCable'
import { cableAudio } from '../engine/cableAudio'
import { PuppetChannel } from './PuppetChannel'
import { RainHarp } from '../engine/cradle/harp'
import { CradleGlass } from './CradleGlass'

function BroadcastCanvasScreen({
  placement,
  channel,
  playHarp,
}: {
  placement: ScreenPlacement
  channel: CableChannelSpec
  playHarp: boolean
}) {
  const harp = useMemo(() => channel.id === 0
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
  useEffect(() => {
    return () => {
      texture.dispose()
    }
  }, [texture])

  const clockRef = useRef({
    accum: 1, // force immediate paint on mount
    broadcastTime: 0,
  })

  useFrame((_, dt) => {
    const clamped = Math.min(dt, 0.1)
    const c = clockRef.current
    const step = 1 / channel.fps

    c.broadcastTime += clamped
    c.accum += clamped
    if (playHarp) harp?.advance(clamped)

    if (c.accum < step) return
    c.accum %= step

    renderCableBroadcastFrame(ctx, canvas.width, canvas.height, c.broadcastTime, harp)
    texture.needsUpdate = true
  })

  return (
    <>
      <mesh raycast={() => null}>
        <planeGeometry args={[placement.sizeX, placement.sizeY]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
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
    if (channel.id !== 0) cableAudio.playChannelClick()
    return () => {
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
          {channel.isPuppet3d ? (
            <PuppetChannel key={channel.id} placement={placement} channel={channel} />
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

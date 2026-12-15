import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useCursor } from '@react-three/drei'
import { Container, Text } from '@react-three/uikit'
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from '@react-three/uikit-lucide'

type UikitPointerEvent = THREE.Object3DEventMap['pointerdown']
type UikitMouseEvent = THREE.Object3DEventMap['click']
import { signal } from '@preact/signals-core'
import type { ScreenPlacement } from '../engine/displayCadCompiler'
import {
  CABLE_CHANNELS,
  renderCableBroadcastFrame,
  type CableChannelSpec,
} from '../engine/interdimensionalCable'
import { isPrimaryPointer, lockOrbitUntilPointerUp } from '../engine/orbitLock'
import { cableAudio } from '../engine/cableAudio'
import { paletteBits, tuningRevision } from '../engine/afterHours'
import { BowlingStrikeChannel } from './BowlingStrikeChannel'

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
  worldSeed,
}: {
  placement: ScreenPlacement
  channel: CableChannelSpec
  worldSeed: number
}) {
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
  const material = useRef<THREE.MeshBasicMaterial>(null)
  const paletteVersion = useRef(tuningRevision())

  useEffect(() => {
    return () => {
      texture.dispose()
    }
  }, [texture])

  useEffect(() => {
    if (!channel.bits) return
    if (cableAudio.isSpeechMode()) window.speechSynthesis?.cancel()
    return () => {
      cableAudio.stopScore()
      if (cableAudio.isSpeechMode()) window.speechSynthesis?.cancel()
    }
  }, [channel.id, channel.bits])

  const clockRef = useRef({
    accum: 1, // force immediate paint on mount
    broadcastTime: 0,
    staticTimer: 0.12,
    osdTimer: 2.4,
    lastChannelId: channel.id,
  })

  useEffect(() => {
    const c = clockRef.current
    if (c.lastChannelId !== channel.id) {
      c.lastChannelId = channel.id
      if (channel.bits) c.broadcastTime = 0
      c.staticTimer = 0.12
      c.osdTimer = 2.4
      c.accum = 1 // paint first static frame immediately
    }
  }, [channel.id])

  // Outer game renders at 120 FPS; inner CRT buffer steps strictly on 1 / channel.fps (24, 30, 15, or 12 FPS!)
  useFrame(({ clock }, dt) => {
    const nextPaletteVersion = tuningRevision()
    if (nextPaletteVersion !== paletteVersion.current) {
      paletteVersion.current = nextPaletteVersion
      if (channel.bits && material.current) material.current.needsUpdate = true
    }
    const clamped = Math.min(dt, 0.1)
    const c = clockRef.current
    const step = 1 / channel.fps

    c.broadcastTime += clamped
    c.staticTimer = Math.max(0, c.staticTimer - clamped)
    c.osdTimer = Math.max(0, c.osdTimer - clamped)
    c.accum += clamped

    if (c.accum < step) return
    c.accum %= step

    renderCableBroadcastFrame(
      ctx,
      canvas.width,
      canvas.height,
      channel,
      // Scheduled stations stay in phase across TV remounts within one R3F world.
      channel.scheduled ? clock.elapsedTime : c.broadcastTime,
      c.staticTimer,
      c.osdTimer,
      worldSeed,
    )
    texture.needsUpdate = true
  })

  return (
    <mesh raycast={() => null}>
      <planeGeometry args={[placement.sizeX, placement.sizeY]} />
      <meshBasicMaterial
        ref={material}
        key={channel.bits ?? 0}
        map={texture}
        toneMapped={false}
        customProgramCacheKey={() => 'cable-' + paletteBits(channel.id)}
        onBeforeCompile={(shader) => {
          if (!channel.bits) return
          const levels = (2 ** paletteBits(channel.id) - 1).toFixed(1)
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <colorspace_fragment>',
            `#include <colorspace_fragment>
            gl_FragColor.rgb = floor(gl_FragColor.rgb * ${levels} + 0.5) / ${levels};`,
          )
        }}
      />
    </mesh>
  )
}

type AxisSign = -1 | 0 | 1

function StepPill({
  label,
  accent = false,
  primary = false,
  onStep,
}: {
  label: string
  accent?: boolean
  primary?: boolean
  onStep: () => void
}) {
  const { controls } = useThree()
  const bg = primary ? '#0284c7' : accent ? '#be123c' : '#1e293b'
  const hoverBg = primary ? '#0369a1' : accent ? '#9f1239' : '#334155'
  const fg = '#ffffff'

  const isIcon = label === '<' || label === '>' || label === '^' || label === 'v'
  const fixedWidth = isIcon ? 16 : label === 'Done' ? 32 : 20

  return (
    <Container
      width={fixedWidth}
      height={16}
      flexShrink={0}
      borderRadius={3}
      alignItems="center"
      justifyContent="center"
      backgroundColor={bg}
      borderWidth={1}
      borderColor={primary ? '#38bdf8' : '#ff2a6d'}
      hover={{ backgroundColor: hoverBg }}
      cursor="pointer"
      depthTest={false}
      renderOrder={998}
      onPointerDown={(e: UikitPointerEvent) => {
        if (!isPrimaryPointer(e)) return
        e.stopPropagation?.()
        lockOrbitUntilPointerUp(controls, e)
      }}
      onClick={(e: UikitMouseEvent) => {
        if (!isPrimaryPointer(e)) return
        e.stopPropagation?.()
        onStep()
      }}
    >
      {label === '<' ? (
        <ChevronLeft width={5} height={8.5} flexShrink={0} color={fg} />
      ) : label === '>' ? (
        <ChevronRight width={5} height={8.5} flexShrink={0} color={fg} />
      ) : label === '^' ? (
        <ChevronUp width={8.5} height={5} flexShrink={0} color={fg} />
      ) : label === 'v' ? (
        <ChevronDown width={8.5} height={5} flexShrink={0} color={fg} />
      ) : (
        <Text fontSize={8.5} fontWeight="bold" color={fg}>
          {label}
        </Text>
      )}
    </Container>
  )
}

/**
 * Direct-manipulation @react-three/uikit + @preact/signals-core screen gizmo:
 * - Strict ASCII labels only (zero missing MSDF tofu glyphs)
 * - 1-click 1px per-edge steppers (^ / v on Top & Bottom edges, < / > on Left & Right edges)
 *   plus 1-click whole-screen 1px nudge (< ^ v >) and Z- / Z+ depth steppers -> click, click, Done
 * - Drag handles on corners (and interior move drag) remain available for coarse sizing
 */
function ScreenPixelAdjuster({
  placement,
  quaternion,
  onAdjustPlacement,
  onDone,
}: {
  placement: ScreenPlacement
  quaternion: THREE.Quaternion
  onAdjustPlacement: (next: ScreenPlacement) => void
  onDone: () => void
}) {
  const { camera, gl, controls } = useThree()

  const placementRef = useRef(placement)
  placementRef.current = placement

  const quatRef = useRef(quaternion)
  quatRef.current = quaternion

  // Strict ASCII only so @react-three/uikit default Inter MSDF never renders missing-glyph boxes
  const readoutSig = useMemo(() => signal(''), [])
  const pxMeters = placement.sizeX / 320
  readoutSig.value = `${(placement.sizeX * 1000).toFixed(1)} x ${(placement.sizeY * 1000).toFixed(1)}mm | 1px=${(pxMeters * 1000).toFixed(2)}mm`

  const activeDrag = useRef<{
    sx: AxisSign
    sy: AxisSign
    plane: THREE.Plane
    startHit: THREE.Vector3
    startPlacement: ScreenPlacement
    right: THREE.Vector3
    up: THREE.Vector3
  } | null>(null)

  const beginDrag = (sx: AxisSign, sy: AxisSign, e: UikitPointerEvent) => {
    if (!isPrimaryPointer(e)) return
    e.stopPropagation?.()
    lockOrbitUntilPointerUp(controls, e)

    const cur = placementRef.current
    const q = quatRef.current
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(q).normalize()
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q).normalize()
    const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(q).normalize()
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(normal, e.point)

    activeDrag.current = {
      sx,
      sy,
      plane,
      startHit: e.point.clone(),
      startPlacement: cur,
      right,
      up,
    }
  }

  // Click-to-step a single edge by 1 CRT pixel while keeping the opposite edge pinned
  const stepSingleEdgePx = (sx: -1 | 0 | 1, sy: -1 | 0 | 1, dirX: number, dirY: number) => {
    const cur = placementRef.current
    const q = quatRef.current
    const stepM = cur.sizeX / 320
    const dx = dirX * stepM
    const dy = dirY * stepM

    const nextSizeX = sx !== 0 ? Math.max(0.03, cur.sizeX + sx * dx) : cur.sizeX
    const nextSizeY = sy !== 0 ? Math.max(0.03, cur.sizeY + sy * dy) : cur.sizeY

    const shiftX = sx !== 0 ? sx * ((nextSizeX - cur.sizeX) * 0.5) : 0
    const shiftY = sy !== 0 ? sy * ((nextSizeY - cur.sizeY) * 0.5) : 0

    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(q).normalize()
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q).normalize()
    const nextCenter = new THREE.Vector3(...cur.center)
      .addScaledVector(right, shiftX)
      .addScaledVector(up, shiftY)

    onAdjustPlacement({
      ...cur,
      center: [nextCenter.x, nextCenter.y, nextCenter.z],
      sizeX: nextSizeX,
      sizeY: nextSizeY,
    })
  }

  // Click-to-nudge the entire screen quad by 1 CRT pixel
  const nudgeWholeScreenPx = (ix: number, iy: number) => {
    const cur = placementRef.current
    const q = quatRef.current
    const stepM = cur.sizeX / 320
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(q).normalize()
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(q).normalize()
    const nextCenter = new THREE.Vector3(...cur.center)
      .addScaledVector(right, ix * stepM)
      .addScaledVector(up, iy * stepM)
    onAdjustPlacement({
      ...cur,
      center: [nextCenter.x, nextCenter.y, nextCenter.z],
    })
  }

  const stepDepth = (deltaM: number) => {
    const cur = placementRef.current
    onAdjustPlacement({
      ...cur,
      normalOffset: Math.max(-0.02, cur.normalOffset + deltaM),
    })
  }

  // Global pointermove / pointerup plane solver for coarse drag resize & move
  useEffect(() => {
    const raycaster = new THREE.Raycaster()
    const ndc = new THREE.Vector2()
    const hit = new THREE.Vector3()

    const onMove = (ev: PointerEvent) => {
      const d = activeDrag.current
      if (!d) return

      const rect = gl.domElement.getBoundingClientRect()
      ndc.set(
        ((ev.clientX - rect.left) / rect.width) * 2 - 1,
        -((ev.clientY - rect.top) / rect.height) * 2 + 1,
      )
      raycaster.setFromCamera(ndc, camera)
      if (!raycaster.ray.intersectPlane(d.plane, hit)) return

      const delta = hit.sub(d.startHit)
      let dx = delta.dot(d.right)
      let dy = delta.dot(d.up)
      const pxStep = d.startPlacement.sizeX / 320

      if (ev.altKey) {
        dx = Math.round(dx / pxStep) * pxStep
        dy = Math.round(dy / pxStep) * pxStep
      }

      if (d.sx === 0 && d.sy === 0) {
        const nextCenter = new THREE.Vector3(...d.startPlacement.center)
          .addScaledVector(d.right, dx)
          .addScaledVector(d.up, dy)
        onAdjustPlacement({
          ...d.startPlacement,
          center: [nextCenter.x, nextCenter.y, nextCenter.z],
        })
        return
      }

      const nextSizeX =
        d.sx !== 0 ? Math.max(0.03, d.startPlacement.sizeX + dx * d.sx) : d.startPlacement.sizeX
      const nextSizeY =
        d.sy !== 0 ? Math.max(0.03, d.startPlacement.sizeY + dy * d.sy) : d.startPlacement.sizeY

      const shiftX = d.sx !== 0 ? (nextSizeX - d.startPlacement.sizeX) * 0.5 * d.sx : 0
      const shiftY = d.sy !== 0 ? (nextSizeY - d.startPlacement.sizeY) * 0.5 * d.sy : 0

      const nextCenter = new THREE.Vector3(...d.startPlacement.center)
        .addScaledVector(d.right, shiftX)
        .addScaledVector(d.up, shiftY)

      onAdjustPlacement({
        ...d.startPlacement,
        center: [nextCenter.x, nextCenter.y, nextCenter.z],
        sizeX: nextSizeX,
        sizeY: nextSizeY,
      })
    }

    const onUp = () => {
      activeDrag.current = null
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [camera, gl.domElement, onAdjustPlacement])

  // Keyboard 1px nudge remains active in parallel with click steppers
  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' || ev.key === 'Enter') {
        ev.preventDefault()
        ev.stopImmediatePropagation()
        onDone()
        return
      }

      const isArrow =
        ev.key === 'ArrowLeft' ||
        ev.key === 'ArrowRight' ||
        ev.key === 'ArrowUp' ||
        ev.key === 'ArrowDown'
      if (!isArrow && ev.key !== '=' && ev.key !== '+' && ev.key !== '-') return

      ev.preventDefault()
      ev.stopImmediatePropagation()

      const cur = placementRef.current
      if (ev.key === '=' || ev.key === '+' || ev.key === '-') {
        stepDepth(ev.key === '-' ? -0.0005 : 0.0005)
        return
      }

      const scale = ev.altKey ? 0.25 : 1
      const ix = (ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0) * scale
      const iy = (ev.key === 'ArrowUp' ? 1 : ev.key === 'ArrowDown' ? -1 : 0) * scale

      if (ev.shiftKey) {
        const stepM = cur.sizeX / 320
        onAdjustPlacement({
          ...cur,
          sizeX: Math.max(0.03, cur.sizeX + ix * stepM),
          sizeY: Math.max(0.03, cur.sizeY + iy * stepM),
        })
      } else {
        nudgeWholeScreenPx(ix, iy)
      }
    }

    window.addEventListener('keydown', onKeyDown, true)
    return () => {
      window.removeEventListener('keydown', onKeyDown, true)
    }
  }, [onAdjustPlacement, onDone])

  return (
    <group position={[0, 0, 0.0012]}>
      <Container
        sizeX={placement.sizeX}
        sizeY={placement.sizeY}
        pixelSize={pxMeters}
        borderWidth={1.5}
        borderColor="#ff2a6d"
        cursor="move"
        depthTest={false}
        renderOrder={990}
        onPointerDown={(e: UikitPointerEvent) => beginDrag(0, 0, e)}
      >
        {/* Top bar: fixed-position controls anchored left (zero shift on readout updates) + fixed-width readout */}
        <Container
          positionType="absolute"
          positionTop={-24}
          positionLeft={0}
          width={320}
          height={20}
          paddingX={5}
          gap={3}
          borderRadius={4}
          flexDirection="row"
          alignItems="center"
          justifyContent="space-between"
          backgroundColor="#0f172af2"
          borderWidth={1}
          borderColor="#ff2a6d"
          depthTest={false}
          renderOrder={995}
          onPointerDown={(e: UikitPointerEvent) => {
            if (!isPrimaryPointer(e)) return
            e.stopPropagation?.()
            lockOrbitUntilPointerUp(controls, e)
          }}
        >
          <Container flexDirection="row" alignItems="center" gap={3} flexShrink={0}>
            <StepPill label="<" onStep={() => nudgeWholeScreenPx(-1, 0)} />
            <StepPill label="^" onStep={() => nudgeWholeScreenPx(0, 1)} />
            <StepPill label="v" onStep={() => nudgeWholeScreenPx(0, -1)} />
            <StepPill label=">" onStep={() => nudgeWholeScreenPx(1, 0)} />
            <StepPill label="Z-" onStep={() => stepDepth(-0.0005)} />
            <StepPill label="Z+" onStep={() => stepDepth(0.0005)} />
            <StepPill label="Done" primary onStep={onDone} />
          </Container>
          <Container width={142} flexShrink={0} alignItems="center" justifyContent="flex-end">
            <Text fontSize={7.5} fontWeight="bold" color="#e2e8f0">
              {readoutSig}
            </Text>
          </Container>
        </Container>

        {/* Top-Edge 1px Click Steppers (^ moves top edge 1px up, v moves top edge 1px down) */}
        <Container
          positionType="absolute"
          positionTop={4}
          positionLeft={24}
          positionRight={24}
          height={18}
          flexDirection="row"
          justifyContent="center"
          alignItems="center"
          gap={3}
          pointerEvents="none"
        >
          <Container pointerEvents="auto" flexDirection="row" gap={3}>
            <StepPill label="^" onStep={() => stepSingleEdgePx(0, 1, 0, 1)} />
            <StepPill label="v" onStep={() => stepSingleEdgePx(0, 1, 0, -1)} />
          </Container>
        </Container>

        {/* Bottom-Edge 1px Click Steppers (^ moves bottom edge 1px up, v moves bottom edge 1px down) */}
        <Container
          positionType="absolute"
          positionBottom={4}
          positionLeft={24}
          positionRight={24}
          height={18}
          flexDirection="row"
          justifyContent="center"
          alignItems="center"
          gap={3}
          pointerEvents="none"
        >
          <Container pointerEvents="auto" flexDirection="row" gap={3}>
            <StepPill label="^" onStep={() => stepSingleEdgePx(0, -1, 0, 1)} />
            <StepPill label="v" onStep={() => stepSingleEdgePx(0, -1, 0, -1)} />
          </Container>
        </Container>

        {/* Left-Edge 1px Click Steppers (< moves left edge 1px left, > moves left edge 1px right) */}
        <Container
          positionType="absolute"
          positionLeft={4}
          positionTop={24}
          positionBottom={24}
          width={38}
          flexDirection="row"
          justifyContent="flex-start"
          alignItems="center"
          pointerEvents="none"
        >
          <Container pointerEvents="auto" flexDirection="row" gap={3}>
            <StepPill label="<" onStep={() => stepSingleEdgePx(-1, 0, -1, 0)} />
            <StepPill label=">" onStep={() => stepSingleEdgePx(-1, 0, 1, 0)} />
          </Container>
        </Container>

        {/* Right-Edge 1px Click Steppers (< moves right edge 1px left, > moves right edge 1px right) */}
        <Container
          positionType="absolute"
          positionRight={4}
          positionTop={24}
          positionBottom={24}
          width={38}
          flexDirection="row"
          justifyContent="flex-end"
          alignItems="center"
          pointerEvents="none"
        >
          <Container pointerEvents="auto" flexDirection="row" gap={3}>
            <StepPill label="<" onStep={() => stepSingleEdgePx(1, 0, -1, 0)} />
            <StepPill label=">" onStep={() => stepSingleEdgePx(1, 0, 1, 0)} />
          </Container>
        </Container>

        {/* 4 Corner Coarse Drag Handles */}
        <Container
          positionType="absolute"
          positionTop={-5}
          positionLeft={-5}
          width={10}
          height={10}
          borderRadius={2}
          backgroundColor="#ff2a6d"
          borderWidth={1.5}
          borderColor="#0f172a"
          hover={{ backgroundColor: '#ffffff' }}
          cursor="nwse-resize"
          depthTest={false}
          renderOrder={996}
          onPointerDown={(e: UikitPointerEvent) => beginDrag(-1, 1, e)}
        />
        <Container
          positionType="absolute"
          positionTop={-5}
          positionRight={-5}
          width={10}
          height={10}
          borderRadius={2}
          backgroundColor="#ff2a6d"
          borderWidth={1.5}
          borderColor="#0f172a"
          hover={{ backgroundColor: '#ffffff' }}
          cursor="nesw-resize"
          depthTest={false}
          renderOrder={996}
          onPointerDown={(e: UikitPointerEvent) => beginDrag(1, 1, e)}
        />
        <Container
          positionType="absolute"
          positionBottom={-5}
          positionLeft={-5}
          width={10}
          height={10}
          borderRadius={2}
          backgroundColor="#ff2a6d"
          borderWidth={1.5}
          borderColor="#0f172a"
          hover={{ backgroundColor: '#ffffff' }}
          cursor="nesw-resize"
          depthTest={false}
          renderOrder={996}
          onPointerDown={(e: UikitPointerEvent) => beginDrag(-1, -1, e)}
        />
        <Container
          positionType="absolute"
          positionBottom={-5}
          positionRight={-5}
          width={10}
          height={10}
          borderRadius={2}
          backgroundColor="#ff2a6d"
          borderWidth={1.5}
          borderColor="#0f172a"
          hover={{ backgroundColor: '#ffffff' }}
          cursor="nwse-resize"
          depthTest={false}
          renderOrder={996}
          onPointerDown={(e: UikitPointerEvent) => beginDrag(1, -1, e)}
        />
      </Container>
    </group>
  )
}

export function TrisotronScreen({
  placement,
  channelIndex = 0,
  worldSeed = 0,
  showCorners = true,
  selected = false,
  drawArmed = false,
  onSelectScreen,
  onAdjustPlacement,
}: {
  placement: ScreenPlacement
  channelIndex?: number
  worldSeed?: number
  showCorners?: boolean
  selected?: boolean
  drawArmed?: boolean
  onSelectScreen?: (selected: boolean) => void
  onAdjustPlacement?: (next: ScreenPlacement) => void
}) {
  const channel = CABLE_CHANNELS[channelIndex] ?? CABLE_CHANNELS[0]
  const [hovered, setHovered] = useState(false)
  useCursor(hovered && !selected && !drawArmed, 'pointer', 'auto')

  const downPosRef = useRef<{ x: number; y: number } | null>(null)

  const { position, quaternion } = useMemo(() => {
    const q = new THREE.Quaternion(...placement.quaternion)
    const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(q)
    const pos = new THREE.Vector3(...placement.center).addScaledVector(
      normal,
      placement.normalOffset,
    )
    return {
      position: [pos.x, pos.y, pos.z] as [number, number, number],
      quaternion: q,
    }
  }, [placement])

  return (
    <group position={position} quaternion={quaternion}>
      {channel.isCalibration ? (
        <CalibrationScreen placement={placement} showCorners={showCorners} />
      ) : channel.isFbo3d ? (
        <BowlingStrikeChannel placement={placement} channel={channel} />
      ) : (
        <BroadcastCanvasScreen placement={placement} channel={channel} worldSeed={worldSeed} />
      )}

      {/* Click-to-select hit target in Watch Mode (allows orbit drag if moved >5px, selects on clean click) */}
      {!selected && !drawArmed && onSelectScreen && (
        <mesh
          position={[0, 0, 0.0008]}
          onPointerOver={(e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation()
            setHovered(true)
          }}
          onPointerOut={() => setHovered(false)}
          onPointerDown={(e: ThreeEvent<PointerEvent>) => {
            if (!isPrimaryPointer(e)) return
            downPosRef.current = {
              x: e.nativeEvent.clientX,
              y: e.nativeEvent.clientY,
            }
          }}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            if (!isPrimaryPointer(e)) return
            const d = downPosRef.current
            if (d && Math.hypot(e.nativeEvent.clientX - d.x, e.nativeEvent.clientY - d.y) > 5) {
              return
            }
            e.stopPropagation()
            setHovered(false)
            onSelectScreen(true)
          }}
        >
          <planeGeometry args={[placement.sizeX, placement.sizeY]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}

      {/* Direct-manipulation @react-three/uikit + @preact/signals-core pixel adjuster when selected */}
      {selected && onAdjustPlacement && (
        <ScreenPixelAdjuster
          placement={placement}
          quaternion={quaternion}
          onAdjustPlacement={onAdjustPlacement}
          onDone={() => onSelectScreen?.(false)}
        />
      )}
    </group>
  )
}

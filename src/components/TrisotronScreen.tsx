import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Container, Text } from '@react-three/uikit'
import { signal } from '@preact/signals-core'
import type { ScreenPlacement } from '../engine/displayCadCompiler'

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

export function TrisotronScreen({
  placement,
  showCorners = true,
}: {
  placement: ScreenPlacement
  showCorners?: boolean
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

  const { position, quaternion, pixelSize } = useMemo(() => {
    const q = new THREE.Quaternion(...placement.quaternion)
    const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(q)
    const pos = new THREE.Vector3(...placement.center).addScaledVector(
      normal,
      placement.normalOffset,
    )
    return {
      position: [pos.x, pos.y, pos.z] as [number, number, number],
      quaternion: q,
      pixelSize: placement.sizeX / 640,
    }
  }, [placement])

  // Strict ASCII text inside uikit MSDF Inter so zero missing-glyph boxes ever appear
  const dimLabel = `${placement.sizeX.toFixed(3)}m x ${placement.sizeY.toFixed(3)}m`

  return (
    <group position={position} quaternion={quaternion}>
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
            Ch 03 - 480p Text Channel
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
    </group>
  )
}

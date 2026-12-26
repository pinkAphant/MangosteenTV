// Low-poly [1, 1, 1] SI cyan tabletop TV remote seated on y = 0.000m
// Right of the TV: floating button caps plunge 1.5 mm into continuous top deck,
// trigger 55-bone character finger-poke IK, and depress -3.5 mm with zero-alloc spring return.

import { useRef, useState } from 'react'
import * as THREE from 'three'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useCursor } from '@react-three/drei'
import { cableAudio } from '../engine/cableAudio'
import { isPrimaryPointer, lockOrbitUntilPointerUp } from '../engine/orbitLock'
import type { TactilePokeRequest } from '../engine/vrmFingerIk'

const _worldPos = new THREE.Vector3()

export function TabletopRemote({
  onPrevChannel,
  onNextChannel,
  onToggleAudio,
  onPokeButton,
}: {
  onPrevChannel: () => void
  onNextChannel: () => void
  onToggleAudio: () => void
  onPokeButton?: (req: Omit<TactilePokeRequest, 'seq'>) => void
}) {
  const controls = useThree((state) => state.controls)
  const [hovered, setHovered] = useState(false)
  useCursor(hovered, 'pointer', 'auto')

  const chUpRef = useRef<THREE.Mesh>(null)
  const chDnRef = useRef<THREE.Mesh>(null)
  const muteRef = useRef<THREE.Mesh>(null)
  const pressAnim = useRef({ up: 0, dn: 0, mute: 0 })

  useFrame((_, dt) => {
    const decay = Math.exp(-Math.min(dt, 0.1) * 18)
    const p = pressAnim.current
    p.up *= decay
    p.dn *= decay
    p.mute *= decay
    if (chUpRef.current) chUpRef.current.position.y = 0.025 - p.up * 0.0038
    if (chDnRef.current) chDnRef.current.position.y = 0.025 - p.dn * 0.0038
    if (muteRef.current) muteRef.current.position.y = 0.025 - p.mute * 0.0038
  })

  const fireWithIk = (mesh: THREE.Mesh | null, action: () => void) => {
    if (!mesh || !onPokeButton) {
      action()
      return
    }
    mesh.getWorldPosition(_worldPos)
    onPokeButton({
      worldPos: [_worldPos.x, _worldPos.y + 0.004, _worldPos.z],
      worldNormal: [0, 1, 0],
      onMidPress: action,
    })
  }

  return (
    <group position={[0.46, 0, 0.28]} rotation={[0, -0.32, 0]} scale={[1, 1, 1]}>
      {/* Cyan candybar remote shell seated cleanly at minY = 0.000m (0.072m x 0.024m x 0.185m) */}
      <mesh position={[0, 0.012, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.072, 0.024, 0.185]} />
        <meshStandardMaterial color="#06b6d4" roughness={0.42} metalness={0.05} flatShading />
      </mesh>

      {/* Infrared front jewel */}
      <mesh position={[0, 0.013, -0.093]}>
        <boxGeometry args={[0.026, 0.01, 0.004]} />
        <meshStandardMaterial color="#7f1d1d" roughness={0.2} />
      </mesh>

      {/* CH+ Button (front-top green tactile chiclet) */}
      <mesh
        ref={chUpRef}
        position={[0, 0.025, -0.048]}
        castShadow
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation()
          setHovered(true)
        }}
        onPointerOut={() => setHovered(false)}
        onPointerDown={(e: ThreeEvent<PointerEvent>) => {
          if (!isPrimaryPointer(e)) return
          e.stopPropagation()
          lockOrbitUntilPointerUp(controls, e)
        }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (!isPrimaryPointer(e)) return
          e.stopPropagation()
          fireWithIk(chUpRef.current, () => {
            pressAnim.current.up = 1
            cableAudio.playButtonTactile(true)
            onNextChannel()
          })
        }}
      >
        <boxGeometry args={[0.046, 0.008, 0.034]} />
        <meshStandardMaterial color="#22c55e" roughness={0.35} flatShading />
      </mesh>

      {/* CH- Button (middle yellow tactile chiclet) */}
      <mesh
        ref={chDnRef}
        position={[0, 0.025, -0.004]}
        castShadow
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation()
          setHovered(true)
        }}
        onPointerOut={() => setHovered(false)}
        onPointerDown={(e: ThreeEvent<PointerEvent>) => {
          if (!isPrimaryPointer(e)) return
          e.stopPropagation()
          lockOrbitUntilPointerUp(controls, e)
        }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (!isPrimaryPointer(e)) return
          e.stopPropagation()
          fireWithIk(chDnRef.current, () => {
            pressAnim.current.dn = 1
            cableAudio.playButtonTactile(true)
            onPrevChannel()
          })
        }}
      >
        <boxGeometry args={[0.046, 0.008, 0.034]} />
        <meshStandardMaterial color="#eab308" roughness={0.35} flatShading />
      </mesh>

      {/* AUDIO / MUTE Button (crimson tactile chiclet) */}
      <mesh
        ref={muteRef}
        position={[0, 0.025, 0.044]}
        castShadow
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation()
          setHovered(true)
        }}
        onPointerOut={() => setHovered(false)}
        onPointerDown={(e: ThreeEvent<PointerEvent>) => {
          if (!isPrimaryPointer(e)) return
          e.stopPropagation()
          lockOrbitUntilPointerUp(controls, e)
        }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (!isPrimaryPointer(e)) return
          e.stopPropagation()
          fireWithIk(muteRef.current, () => {
            pressAnim.current.mute = 1
            onToggleAudio()
          })
        }}
      >
        <boxGeometry args={[0.046, 0.008, 0.032]} />
        <meshStandardMaterial color="#f43f5e" roughness={0.35} flatShading />
      </mesh>
    </group>
  )
}

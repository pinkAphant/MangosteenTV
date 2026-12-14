import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { createPortal, useFrame } from '@react-three/fiber'
import { Container, Text } from '@react-three/uikit'
import { signal } from '@preact/signals-core'
import type { ScreenPlacement } from '../engine/displayCadCompiler'
import type { CableChannelSpec } from '../engine/interdimensionalCable'
import { cableAudio } from '../engine/cableAudio'

const FBO_W = 640
const FBO_H = 480
const ROUND_SEC = 5.5
const IMPACT_T = 2.15

// Standard 10-pin triangle in lane coordinates (Z = -5.6 to -6.5)
const PIN_LAYOUT: readonly [number, number][] = [
  [0, -5.45],
  [-0.19, -5.78],
  [0.19, -5.78],
  [-0.38, -6.11],
  [0, -6.11],
  [0.38, -6.11],
  [-0.57, -6.44],
  [-0.19, -6.44],
  [0.19, -6.44],
  [0.57, -6.44],
]

type BallArchetype = 'mangosteen' | 'crt' | 'star' | 'chrome-orb'

interface RoundSpec {
  ball: BallArchetype
  label: string
  outcome: 'STRIKE!!' | 'TURKEY!!' | '7-10 SPLIT!!' | 'GUTTER!!'
  bannerColor: string
  gutterSign: number
}

const ROUNDS: readonly RoundSpec[] = [
  {
    ball: 'mangosteen',
    label: 'BALL: CHROME MANGOSTEEN',
    outcome: 'STRIKE!!',
    bannerColor: '#ffe600',
    gutterSign: 0,
  },
  {
    ball: 'crt',
    label: 'BALL: TRISOTRON 32-INCH',
    outcome: 'TURKEY!!',
    bannerColor: '#00f5d4',
    gutterSign: 0,
  },
  {
    ball: 'star',
    label: 'BALL: Y2K POLYGON STAR',
    outcome: '7-10 SPLIT!!',
    bannerColor: '#ff7b00',
    gutterSign: 0,
  },
  {
    ball: 'chrome-orb',
    label: 'BALL: CURSED 8-BALL',
    outcome: 'GUTTER!!',
    bannerColor: '#ff2e63',
    gutterSign: 1,
  },
]

interface PinPhysics {
  vx: number
  vy: number
  vz: number
  rx: number
  ry: number
  rz: number
  hitDelay: number
}

function BowlingPinMesh({
  groupRef,
  x,
  z,
}: {
  groupRef: (el: THREE.Group | null) => void
  x: number
  z: number
}) {
  return (
    <group ref={groupRef} position={[x, 0, z]}>
      {/* Base */}
      <mesh position={[0, 0.08, 0]}>
        <cylinderGeometry args={[0.055, 0.042, 0.16, 10]} />
        <meshStandardMaterial color="#f5f7fa" roughness={0.25} metalness={0.1} flatShading />
      </mesh>
      {/* Belly */}
      <mesh position={[0, 0.19, 0]}>
        <cylinderGeometry args={[0.036, 0.055, 0.08, 10]} />
        <meshStandardMaterial color="#f5f7fa" roughness={0.25} metalness={0.1} flatShading />
      </mesh>
      {/* Red neck stripe */}
      <mesh position={[0, 0.245, 0]}>
        <cylinderGeometry args={[0.031, 0.036, 0.035, 10]} />
        <meshStandardMaterial color="#ff1e42" roughness={0.3} flatShading />
      </mesh>
      {/* Head */}
      <mesh position={[0, 0.305, 0]}>
        <sphereGeometry args={[0.036, 10, 8]} />
        <meshStandardMaterial color="#f5f7fa" roughness={0.25} metalness={0.1} flatShading />
      </mesh>
    </group>
  )
}

function ProjectileMesh({
  groupRef,
}: {
  groupRef: React.RefObject<THREE.Group | null>
}) {
  // Render all 4 low-poly props inside the projectile group and toggle visibility in useFrame
  return (
    <group ref={groupRef} position={[0, 0.24, 2.2]}>
      <group name="prop-mangosteen">
        <mesh>
          <icosahedronGeometry args={[0.24, 1]} />
          <meshStandardMaterial
            color="#5a189a"
            roughness={0.18}
            metalness={0.65}
            flatShading
          />
        </mesh>
        <mesh position={[0, 0.22, 0]}>
          <coneGeometry args={[0.14, 0.1, 4]} />
          <meshStandardMaterial color="#38b000" roughness={0.35} flatShading />
        </mesh>
      </group>

      <group name="prop-crt" visible={false}>
        <mesh>
          <boxGeometry args={[0.42, 0.34, 0.34]} />
          <meshStandardMaterial color="#2b2d42" roughness={0.35} metalness={0.4} flatShading />
        </mesh>
        <mesh position={[0, 0, 0.175]}>
          <planeGeometry args={[0.32, 0.24]} />
          <meshBasicMaterial color="#00f5d4" />
        </mesh>
      </group>

      <group name="prop-star" visible={false}>
        <mesh rotation={[Math.PI / 4, 0, Math.PI / 4]}>
          <octahedronGeometry args={[0.27, 0]} />
          <meshStandardMaterial
            color="#ffbe0b"
            emissive="#ff6d00"
            emissiveIntensity={0.35}
            roughness={0.15}
            metalness={0.85}
            flatShading
          />
        </mesh>
      </group>

      <group name="prop-chrome-orb" visible={false}>
        <mesh>
          <sphereGeometry args={[0.22, 14, 10]} />
          <meshStandardMaterial color="#0f172a" roughness={0.12} metalness={0.92} flatShading />
        </mesh>
        <mesh position={[0, 0.1, 0.19]}>
          <circleGeometry args={[0.075, 12]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      </group>
    </group>
  )
}

export function BowlingStrikeChannel({
  placement,
  channel,
}: {
  placement: ScreenPlacement
  channel: CableChannelSpec
}) {
  const fbo = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(FBO_W, FBO_H, {
      magFilter: THREE.NearestFilter,
      minFilter: THREE.NearestFilter,
      generateMipmaps: false,
      depthBuffer: true,
    })
    rt.texture.colorSpace = THREE.SRGBColorSpace
    return rt
  }, [])

  const virtualScene = useMemo(() => {
    const s = new THREE.Scene()
    s.background = new THREE.Color('#09031c')
    s.fog = new THREE.Fog('#09031c', 7, 18)
    return s
  }, [])

  const virtualCam = useMemo(() => {
    const cam = new THREE.PerspectiveCamera(50, FBO_W / FBO_H, 0.05, 40)
    cam.position.set(0.6, 0.85, 3.6)
    cam.lookAt(0, 0.25, -4.5)
    return cam
  }, [])

  useEffect(() => {
    return () => {
      fbo.dispose()
    }
  }, [fbo])

  const projectileRef = useRef<THREE.Group | null>(null)
  const pinRefs = useRef<(THREE.Group | null)[]>(Array(10).fill(null))
  const neonStripRef = useRef<THREE.MeshStandardMaterial | null>(null)

  const roundSig = useMemo(() => signal(ROUNDS[0].label), [])
  const bannerTextSig = useMemo(() => signal(''), [])
  const bannerColorSig = useMemo(() => signal('#ffe600'), [])
  const bannerVisibleSig = useMemo(() => signal(0), [])
  const speakerSig = useMemo(() => signal('MUTED'), [])

  const sim = useRef({
    accum: 1, // force immediate paint on mount
    elapsed: 0,
    lastRoundIdx: -1,
    impactFired: false,
    pinVel: Array.from({ length: 10 }, (): PinPhysics => ({
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      hitDelay: 0,
    })),
  })

  useFrame((state, dt) => {
    const clamped = Math.min(dt, 0.1)
    const s = sim.current
    const step = 1 / channel.fps

    s.elapsed += clamped
    s.accum += clamped
    if (s.accum < step) return
    s.accum %= step

    const roundIdx = Math.floor(s.elapsed / ROUND_SEC) % ROUNDS.length
    const t = s.elapsed % ROUND_SEC
    const spec = ROUNDS[roundIdx]

    // Reset round
    if (s.lastRoundIdx !== roundIdx) {
      s.lastRoundIdx = roundIdx
      s.impactFired = false
      roundSig.value = spec.label
      bannerTextSig.value = ''
      bannerVisibleSig.value = 0

      for (let i = 0; i < 10; i++) {
        const pin = pinRefs.current[i]
        if (pin) {
          pin.position.set(PIN_LAYOUT[i][0], 0, PIN_LAYOUT[i][1])
          pin.rotation.set(0, 0, 0)
        }
        const v = s.pinVel[i]
        // 7-10 split leaves corner pins (indices 6 and 9) standing
        const isSplitCorner = spec.outcome === '7-10 SPLIT!!' && (i === 6 || i === 9)
        const angle = (i - 4.5) * 0.38 + (roundIdx % 2 === 0 ? 0.18 : -0.18)
        const speed = spec.gutterSign !== 0 || isSplitCorner ? 0 : 2.8 + (i % 3) * 1.15
        v.vx = Math.sin(angle) * speed * 1.35
        v.vy = spec.gutterSign !== 0 || isSplitCorner ? 0 : 2.1 + (i % 4) * 0.65
        v.vz = -Math.cos(angle) * speed * 0.9 - 1.2
        v.rx = (i % 2 === 0 ? 1 : -1) * (4.5 + (i % 3) * 2.1)
        v.ry = (i % 3 === 0 ? 1 : -1) * 5.2
        v.rz = (i % 2 === 1 ? 1 : -1) * 3.8
        v.hitDelay = Math.floor(i / 3) * 0.045
      }
    }

    // Update projectile visibility and trajectory
    const proj = projectileRef.current
    if (proj) {
      const children = proj.children
      for (let i = 0; i < children.length; i++) {
        const child = children[i]
        child.visible =
          (child.name === 'prop-mangosteen' && spec.ball === 'mangosteen') ||
          (child.name === 'prop-crt' && spec.ball === 'crt') ||
          (child.name === 'prop-star' && spec.ball === 'star') ||
          (child.name === 'prop-chrome-orb' && spec.ball === 'chrome-orb')
      }

      const normT = Math.min(1.4, t / IMPACT_T)
      const zPos = 2.4 - normT * 8.1
      const xPos =
        spec.gutterSign !== 0
          ? THREE.MathUtils.smoothstep(normT, 0.15, 0.7) * 0.92 * spec.gutterSign
          : Math.sin(normT * Math.PI) * 0.12
      const yPos = spec.gutterSign !== 0 && normT > 0.5 ? 0.17 : 0.24
      proj.position.set(xPos, yPos, zPos)
      proj.rotation.x -= step * 11
      proj.rotation.y += step * (spec.ball === 'star' ? 5.5 : 1.4)
    }

    // Impact trigger
    if (t >= IMPACT_T && !s.impactFired) {
      s.impactFired = true
      bannerTextSig.value = spec.outcome
      bannerColorSig.value = spec.bannerColor
      bannerVisibleSig.value = 1

      if (cableAudio.isEnabled()) {
        if (spec.gutterSign !== 0) {
          cableAudio.playPendulumCrack()
        } else {
          cableAudio.playRpgCritBonk()
        }
      }
    }

    // Simulate knocked pins after impact
    if (t >= IMPACT_T) {
      const postT = t - IMPACT_T
      for (let i = 0; i < 10; i++) {
        const v = s.pinVel[i]
        if (v.vx === 0 && v.vy === 0 && v.vz === 0) continue
        const localT = Math.max(0, postT - v.hitDelay)
        if (localT <= 0) continue
        const pin = pinRefs.current[i]
        if (!pin) continue

        const px = PIN_LAYOUT[i][0] + v.vx * localT
        const py = Math.max(0, v.vy * localT - 4.9 * localT * localT)
        const pz = PIN_LAYOUT[i][1] + v.vz * localT
        pin.position.set(px, py, pz)
        pin.rotation.set(v.rx * localT, v.ry * localT, v.rz * localT)
      }
    }

    // Y2K LightWave camera choreography
    if (t < IMPACT_T) {
      const p = t / IMPACT_T
      virtualCam.position.set(
        Math.sin(p * Math.PI) * 0.85,
        0.72 - p * 0.28,
        3.5 - p * 5.4,
      )
      virtualCam.lookAt(0, 0.24, -5.6)
    } else {
      const post = (t - IMPACT_T) / (ROUND_SEC - IMPACT_T)
      const angle = post * Math.PI * 0.9
      virtualCam.position.set(
        Math.sin(angle) * 2.1,
        0.55 + post * 1.15,
        -4.2 + Math.cos(angle) * 1.8,
      )
      virtualCam.lookAt(0, 0.3, -5.8)
    }

    // Pulse neon lane rails
    if (neonStripRef.current) {
      const hue = ((s.elapsed * 0.22) % 1 + 1) % 1
      neonStripRef.current.emissive.setHSL(hue, 1, 0.5)
    }

    speakerSig.value = cableAudio.isEnabled() ? 'SPK ON' : 'MUTED'

    // Render virtual 3D scene into 320x240 NearestFilter FBO
    const prevTarget = state.gl.getRenderTarget()
    state.gl.setRenderTarget(fbo)
    state.gl.clear()
    state.gl.render(virtualScene, virtualCam)
    state.gl.setRenderTarget(prevTarget)
  })

  const pixelSize = placement.sizeX / FBO_W

  return (
    <group>
      {/* Offscreen 3D Y2K Bowling Alley Scene rendered into 320x240 FBO */}
      {createPortal(
        <>
          <ambientLight intensity={0.75} color="#b8c4ff" />
          <directionalLight position={[3, 6, 4]} intensity={2.2} color="#ffffff" />
          <pointLight position={[-1.6, 1.4, -3.5]} intensity={6} distance={9} color="#ff00aa" />
          <pointLight position={[1.6, 1.4, -5.5]} intensity={6} distance={9} color="#00f5d4" />

          {/* Bowling Lane */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -2.5]}>
            <planeGeometry args={[1.55, 11.5]} />
            <meshStandardMaterial
              color="#d49b54"
              roughness={0.14}
              metalness={0.28}
              flatShading
            />
          </mesh>

          {/* Left & Right Gutters */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.95, -0.02, -2.5]}>
            <planeGeometry args={[0.35, 11.5]} />
            <meshStandardMaterial color="#161b33" roughness={0.6} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.95, -0.02, -2.5]}>
            <planeGeometry args={[0.35, 11.5]} />
            <meshStandardMaterial color="#161b33" roughness={0.6} />
          </mesh>

          {/* Neon Side Rails */}
          <mesh position={[-1.14, 0.06, -2.5]}>
            <boxGeometry args={[0.06, 0.12, 11.5]} />
            <meshStandardMaterial ref={neonStripRef} color="#111" emissive="#00f5d4" emissiveIntensity={1.6} />
          </mesh>
          <mesh position={[1.14, 0.06, -2.5]}>
            <boxGeometry args={[0.06, 0.12, 11.5]} />
            <meshStandardMaterial color="#111" emissive="#ff2e93" emissiveIntensity={1.6} />
          </mesh>

          {/* Cosmic Y2K Pinsetter Arch */}
          <mesh position={[0, 0.85, -7.1]}>
            <boxGeometry args={[2.4, 1.7, 0.35]} />
            <meshStandardMaterial color="#1b1448" roughness={0.35} metalness={0.5} flatShading />
          </mesh>
          <mesh position={[0, 1.35, -6.9]}>
            <boxGeometry args={[2.1, 0.25, 0.08]} />
            <meshBasicMaterial color="#ff00aa" />
          </mesh>

          {/* 10 Bowling Pins */}
          {PIN_LAYOUT.map(([x, z], i) => (
            <BowlingPinMesh
              key={i}
              x={x}
              z={z}
              groupRef={(el) => {
                pinRefs.current[i] = el
              }}
            />
          ))}

          {/* Projectile */}
          <ProjectileMesh groupRef={projectileRef} />
        </>,
        virtualScene,
      )}

      {/* CRT Display Plane */}
      <mesh raycast={() => null}>
        <planeGeometry args={[placement.sizeX, placement.sizeY]} />
        <meshBasicMaterial map={fbo.texture} toneMapped={false} />
      </mesh>

      {/* @react-three/uikit Y2K Broadcast OSD Overlay */}
      <group position={[0, 0, 0.0004]}>
        <Container
          sizeX={placement.sizeX}
          sizeY={placement.sizeY}
          pixelSize={pixelSize}
          padding={10}
          flexDirection="column"
          justifyContent="space-between"
        >
          {/* Top Bar */}
          <Container width="100%" flexDirection="row" justifyContent="space-between" alignItems="center">
            <Container backgroundColor="#09031cbb" paddingX={6} paddingY={3} borderRadius={3}>
              <Text fontSize={9} fontWeight="bold" color="#00f5d4">
                640x480p Y2K-CGI 24FPS
              </Text>
            </Container>
            <Container backgroundColor="#09031ccc" paddingX={7} paddingY={3} borderRadius={3}>
              <Text fontSize={11} fontWeight="bold" color="#5cf28d">
                CH 10 STRIKE-O-RAMA
              </Text>
            </Container>
          </Container>

          {/* Center Impact Banner */}
          <Container
            width="100%"
            justifyContent="center"
            alignItems="center"
            opacity={bannerVisibleSig}
          >
            <Container
              backgroundColor="#120428dd"
              borderWidth={2}
              borderColor={bannerColorSig}
              paddingX={12}
              paddingY={5}
              borderRadius={4}
            >
              <Text fontSize={22} fontWeight="bold" color={bannerColorSig}>
                {bannerTextSig}
              </Text>
            </Container>
          </Container>

          {/* Bottom Telemetry */}
          <Container width="100%" flexDirection="row" justifyContent="space-between" alignItems="center">
            <Container backgroundColor="#09031cbb" paddingX={6} paddingY={3} borderRadius={3}>
              <Text fontSize={8} fontWeight="bold" color="#ffe600">
                {roundSig}
              </Text>
            </Container>
            <Container backgroundColor="#09031cbb" paddingX={6} paddingY={3} borderRadius={3}>
              <Text fontSize={8} fontWeight="bold" color="#b8c9e8">
                {speakerSig}
              </Text>
            </Container>
          </Container>
        </Container>
      </group>
    </group>
  )
}

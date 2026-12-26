// Low-poly [1, 1, 1] SI "MANGOSTEEN-128" Game Console seated at minY = 0.000m
// Left of the TV:
// - Clamshell GD-ROM disc lid that pops open 38 deg to reveal a spinning rainbow GD-ROM disc
// - Tactile POWER/BOOT, GAME CART SELECT, and OPEN/EJECT buttons with -3mm spring travel
// - @pinkaphant/kolmo/cad sweepPipe Yellow (Video) / White (L) / Red (R) RCA AV cables plugged into the TV!

import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Text, useCursor, useTexture } from '@react-three/drei'
import { sweepPipe } from '@pinkaphant/kolmo/cad'
import { cableAudio } from '../engine/cableAudio'
import { isPrimaryPointer, lockOrbitUntilPointerUp } from '../engine/orbitLock'
import type { TactilePokeRequest } from '../engine/vrmFingerIk'

const _worldPos = new THREE.Vector3()

export function MangosteenConsole({
  game, onSwitchRF,
  onBootConsole,
  onCycleCartridge,
  onPokeButton,
}: {
  game: boolean
  onSwitchRF: () => void
  onBootConsole: () => void
  onCycleCartridge: () => void
  onPokeButton?: (req: Omit<TactilePokeRequest, 'seq'>) => void
}) {
  const controls = useThree((state) => state.controls)
  const [hovered, setHovered] = useState(false)
  const [lidOpen, setLidOpen] = useState(false)
  useCursor(hovered, 'pointer', 'auto')

  // Pixelated low-res disc jewel-case cover art (`/ant-holonomy-bumper.png`)
  const jewelTexture = useTexture('/ant-holonomy-bumper.png', (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace
    tex.magFilter = THREE.NearestFilter
    tex.minFilter = THREE.NearestFilter
    tex.generateMipmaps = false
    tex.needsUpdate = true
  })

  const lidGroupRef = useRef<THREE.Group>(null)
  const discMeshRef = useRef<THREE.Mesh>(null)
  const pwrBtnRef = useRef<THREE.Mesh>(null)
  const cartBtnRef = useRef<THREE.Mesh>(null)
  const ejectBtnRef = useRef<THREE.Mesh>(null)

  const animRef = useRef({
    lidAngle: 0,
    pwr: 0,
    cart: 0,
    eject: 0,
  })

  // Swept Yellow / White / Red RCA AV composite cables connecting Console -> Trisotron TV!
  const avCablesGroup = useMemo(() => {
    const g = new THREE.Group()
    g.name = 'Console_RCA_Cables'
    const specs: { name: string; color: number; dx: number }[] = [
      { name: 'RCA_Video_Yellow', color: 0xfacc15, dx: -0.018 },
      { name: 'RCA_AudioL_White', color: 0xf8fafc, dx: 0.0 },
      { name: 'RCA_AudioR_Red', color: 0xef4444, dx: 0.018 },
    ]
    for (const s of specs) {
      const mat = new THREE.MeshStandardMaterial({
        name: `Mat_${s.name}`,
        color: s.color,
        roughness: 0.55,
        flatShading: true,
      })
      const pipe = sweepPipe(
        s.name,
        [
          [-0.48 + s.dx, 0.036, 0.11],
          [-0.44 + s.dx, 0.01, -0.04],
          [-0.31 + s.dx * 0.6, 0.006, -0.18],
          [-0.18 + s.dx * 0.5, 0.05, -0.24],
          [-0.12 + s.dx * 0.4, 0.14, -0.22],
        ],
        0.0045,
        mat,
        { tubularSegments: 22, radialSegments: 6, flatShading: true },
      )
      pipe.raycast = () => {}
      g.add(pipe)
    }
    return g
  }, [])

  useEffect(() => {
    return () => {
      avCablesGroup.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return
        obj.geometry.dispose()
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose())
        else obj.material.dispose()
      })
    }
  }, [avCablesGroup])

  useFrame((_, dt) => {
    const clamped = Math.min(dt, 0.1)
    const a = animRef.current
    const decay = Math.exp(-clamped * 18)
    a.pwr *= decay
    a.cart *= decay
    a.eject *= decay

    const targetLid = lidOpen ? -0.66 : 0
    a.lidAngle = THREE.MathUtils.lerp(a.lidAngle, targetLid, 1 - Math.exp(-clamped * 12))

    if (lidGroupRef.current) lidGroupRef.current.rotation.x = a.lidAngle
    if (discMeshRef.current) discMeshRef.current.rotation.y += clamped * (lidOpen ? 1.8 : 14.0)
    if (pwrBtnRef.current) pwrBtnRef.current.position.y = 0.068 - a.pwr * 0.004
    if (cartBtnRef.current) cartBtnRef.current.position.y = 0.068 - a.cart * 0.004
    if (ejectBtnRef.current) ejectBtnRef.current.position.y = 0.068 - a.eject * 0.004
  })

  const triggerPoke = (mesh: THREE.Mesh | null, action: () => void) => {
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
    <group scale={[1, 1, 1]}>
      <primitive object={avCablesGroup} />
      <group name="RF Adapter" position={[-0.51, 0.032, 0.405]} rotation={[-0.45, 0.22, 0]}
        onPointerOver={e => { e.stopPropagation(); setHovered(true) }}
        onPointerOut={() => setHovered(false)}
        onPointerDown={e => { e.stopPropagation(); lockOrbitUntilPointerUp(controls, e) }}
        onClick={e => {
          e.stopPropagation()
          if (!isPrimaryPointer(e)) return
          cableAudio.playButtonTactile(true)
          onSwitchRF()
        }}>
        <mesh castShadow>
          <boxGeometry args={[0.18, 0.067, 0.046]} />
          <meshStandardMaterial color="#262239" />
        </mesh>
        <Text position={[0, .016, .024]} fontSize={.014} color="#fff4cc">TV    RF    GAME</Text>
        <mesh position={[0, -.011, .024]}>
          <boxGeometry args={[.145, .021, .005]} />
          <meshStandardMaterial color="#0c091a" />
        </mesh>
        <mesh position={[game ? .048 : -.048, -.011, .031]}>
          <boxGeometry args={[.05, .024, .015]} />
          <meshStandardMaterial color={game ? '#5ffacf' : '#ffcb55'} />
        </mesh>
      </group>

      {/* Console chassis positioned left-front of the Trisotron TV, seated cleanly at minY = 0.000m */}
      <group position={[-0.52, 0, 0.24]} rotation={[0, 0.28, 0]} scale={[1, 1, 1]}>
        {/* Lower purple mangosteen base tub (0.25m x 0.036m x 0.24m) */}
        <mesh position={[0, 0.018, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.25, 0.036, 0.24]} />
          <meshStandardMaterial color="#4c1d95" roughness={0.45} metalness={0.08} flatShading />
        </mesh>

        {/* Upper pearl-white deck (0.244m x 0.028m x 0.234m -> top deck at y = 0.064m) */}
        <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.244, 0.028, 0.234]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.38} metalness={0.04} flatShading />
        </mesh>

        {/* 4 Front Controller Ports (Ports A / B / C / D) */}
        {[-0.082, -0.028, 0.028, 0.082].map((px, idx) => (
          <mesh key={idx} position={[px, 0.042, 0.118]}>
            <boxGeometry args={[0.034, 0.014, 0.004]} />
            <meshStandardMaterial color="#334155" roughness={0.5} />
          </mesh>
        ))}

        {/* Glowing 3:47 Heart/Triangle Power LED jewel */}
        <mesh position={[0, 0.065, 0.098]}>
          <boxGeometry args={[0.022, 0.004, 0.014]} />
          <meshStandardMaterial
            color="#fb7185"
            emissive="#f43f5e"
            emissiveIntensity={1.6}
            roughness={0.2}
          />
        </mesh>

        {/* Spinning GD-ROM Disc Tray Well + Rainbow Foil Disc */}
        <mesh position={[0, 0.0645, -0.008]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.074, 16]} />
          <meshStandardMaterial color="#1e1b4b" roughness={0.6} />
        </mesh>
        <mesh ref={discMeshRef} position={[0, 0.066, -0.008]}>
          <cylinderGeometry args={[0.062, 0.062, 0.002, 16]} />
          <meshStandardMaterial color="#38bdf8" metalness={0.85} roughness={0.18} flatShading />
        </mesh>

        {/* Hinged Clamshell GD-ROM Lid (pivots at rear hinge z = -0.086m) */}
        <group ref={lidGroupRef} position={[0, 0.065, -0.086]}>
          <mesh position={[0, 0.005, 0.078]} castShadow>
            <cylinderGeometry args={[0.078, 0.082, 0.01, 16]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.35} flatShading />
          </mesh>
          {/* Mangosteen calyx green crown jewel on lid */}
          <mesh position={[0, 0.011, 0.078]}>
            <cylinderGeometry args={[0.018, 0.022, 0.003, 6]} />
            <meshStandardMaterial color="#22c55e" roughness={0.3} flatShading />
          </mesh>
        </group>

        {/* Left Button: POWER / COLD-BOOT BIOS (Crimson) */}
        <mesh
          ref={pwrBtnRef}
          position={[-0.092, 0.068, 0.076]}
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
            triggerPoke(pwrBtnRef.current, () => {
              animRef.current.pwr = 1
              cableAudio.playButtonTactile(true)
              onBootConsole()
            })
          }}
        >
          <cylinderGeometry args={[0.017, 0.018, 0.01, 12]} />
          <meshStandardMaterial color="#e11d48" roughness={0.32} flatShading />
        </mesh>

        {/* Center-Left Button: CYCLE GAME CARTRIDGE (Cyan — Bonk Blaster / Jam Express / Night Shift RPG!) */}
        <mesh
          ref={cartBtnRef}
          position={[-0.092, 0.068, 0.028]}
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
            triggerPoke(cartBtnRef.current, () => {
              animRef.current.cart = 1
              cableAudio.playButtonTactile(true)
              onCycleCartridge()
            })
          }}
        >
          <boxGeometry args={[0.032, 0.01, 0.028]} />
          <meshStandardMaterial color="#0ea5e9" roughness={0.32} flatShading />
        </mesh>

        {/* Right Button: OPEN / EJECT CLAMSHELL LID (Amber) */}
        <mesh
          ref={ejectBtnRef}
          position={[0.092, 0.068, 0.076]}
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
            triggerPoke(ejectBtnRef.current, () => {
              animRef.current.eject = 1
              cableAudio.playButtonTactile(false)
              setLidOpen((v) => !v)
            })
          }}
        >
          <boxGeometry args={[0.032, 0.01, 0.028]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.32} flatShading />
        </mesh>
      </group>

      {/* Low-Res Pixelated disc Jewel Case seated at minY = 0.000m beside the console! */}
      <group position={[-0.75, 0, 0.16]} rotation={[0, 0.42, 0]} scale={[1, 1, 1]}>
        {/* Dark indigo spine / tray base (0.142m x 0.098m x 0.012m upright on display stand) */}
        <mesh position={[0, 0.006, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.15, 0.012, 0.06]} />
          <meshStandardMaterial color="#1e1b4b" roughness={0.5} flatShading />
        </mesh>
        {/* Tilted acrylic GD-ROM case frame (4:3 low-res Ant2 Strange Time & Fruits cover art) */}
        <group position={[0, 0.072, 0]} rotation={[-0.22, 0, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.144, 0.124, 0.01]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.25} metalness={0.1} flatShading />
          </mesh>
          {/* Left orange spine strip */}
          <mesh position={[-0.063, 0, 0.0056]}>
            <planeGeometry args={[0.014, 0.116]} />
            <meshBasicMaterial color="#ff6b35" />
          </mesh>
          {/* Nearest-neighbor pixelated Ant2 Cybernetic Ant + Mangosteen + Rambutan cover art */}
          <mesh position={[0.007, 0, 0.0056]}>
            <planeGeometry args={[0.122, 0.092]} />
            <meshBasicMaterial map={jewelTexture} toneMapped={false} />
          </mesh>
        </group>
      </group>
    </group>
  )
}

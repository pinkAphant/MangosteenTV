import { useMemo } from 'react'
import * as THREE from 'three'

export type BackdropPreset = 'daylight' | 'dreamcast' | 'terracotta'

const PALETTES: Record<
  BackdropPreset,
  {
    sky: string
    wallUpper: string
    wallWainscot: string
    trim: string
    tileA: [number, number, number]
    tileB: [number, number, number]
    hemiSky: string
    hemiGround: string
  }
> = {
  daylight: {
    sky: '#dceaf7',
    wallUpper: '#f5f0e6',
    wallWainscot: '#d6e2ec',
    trim: '#b8c7d6',
    tileA: [242, 237, 226],
    tileB: [219, 213, 199],
    hemiSky: '#ffffff',
    hemiGround: '#d8cfc0',
  },
  dreamcast: {
    sky: '#c7e3ff',
    wallUpper: '#eef6ff',
    wallWainscot: '#bdd7f5',
    trim: '#8fb5e3',
    tileA: [238, 245, 255],
    tileB: [204, 222, 245],
    hemiSky: '#ffffff',
    hemiGround: '#b8cee8',
  },
  terracotta: {
    sky: '#f5e6d3',
    wallUpper: '#fbf3e8',
    wallWainscot: '#e6ccb5',
    trim: '#c9a98d',
    tileA: [246, 236, 222],
    tileB: [224, 204, 182],
    hemiSky: '#fff9f0',
    hemiGround: '#d4b89c',
  },
}

/**
 * Crisp Dreamcast++ / HD-emulator sunlit atelier backdrop (zero fog, zero black void).
 * Uses nearest-neighbor texel-snapped checker tiles, faceted wainscot studio wall,
 * and a 3D faceted ivory duplex wall outlet where the Trisotron's black AC cord plugs in.
 */
export function StudioEnvironment({
  preset,
  showWallOutlet,
}: {
  preset: BackdropPreset
  showWallOutlet: boolean
}) {
  const pal = PALETTES[preset]

  const floorTex = useMemo(() => {
    const data = new Uint8Array([
      ...pal.tileA, 255,
      ...pal.tileB, 255,
      ...pal.tileB, 255,
      ...pal.tileA, 255,
    ])
    const tex = new THREE.DataTexture(data, 2, 2, THREE.RGBAFormat)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(14, 14)
    tex.magFilter = THREE.NearestFilter
    tex.minFilter = THREE.NearestFilter
    tex.needsUpdate = true
    return tex
  }, [pal])

  return (
    <group>
      <color attach="background" args={[pal.sky]} />

      {/* Crisp, high-clarity daylight lighting so dark charcoal & black cords read cleanly */}
      <hemisphereLight args={[pal.hemiSky, pal.hemiGround, 1.35]} />
      <directionalLight
        position={[2.6, 3.8, 3.2]}
        intensity={1.85}
        color="#fffdf8"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0003}
      />
      <directionalLight position={[-2.4, 2.0, -1.2]} intensity={0.75} color="#d8ecff" />

      {/* Texel-snapped crisp checker studio floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow
        raycast={() => null}
      >
        <planeGeometry args={[8, 8]} />
        <meshStandardMaterial map={floorTex} roughness={0.85} metalness={0.02} />
      </mesh>

      {/* Rear sunlit studio wall & faceted wainscot rail at z = -1.04 */}
      <group position={[0, 0, -1.04]}>
        {/* Upper warm plaster wall */}
        <mesh position={[0, 1.65, 0]} receiveShadow raycast={() => null}>
          <boxGeometry args={[8, 2.1, 0.06]} />
          <meshStandardMaterial color={pal.wallUpper} roughness={0.9} flatShading />
        </mesh>

        {/* Lower wainscot panel */}
        <mesh position={[0, 0.3, 0.005]} receiveShadow raycast={() => null}>
          <boxGeometry args={[8, 0.6, 0.06]} />
          <meshStandardMaterial color={pal.wallWainscot} roughness={0.85} flatShading />
        </mesh>

        {/* Chair rail & baseboard trim */}
        <mesh position={[0, 0.61, 0.02]} castShadow receiveShadow raycast={() => null}>
          <boxGeometry args={[8, 0.035, 0.04]} />
          <meshStandardMaterial color={pal.trim} roughness={0.75} flatShading />
        </mesh>
        <mesh position={[0, 0.045, 0.02]} castShadow receiveShadow raycast={() => null}>
          <boxGeometry args={[8, 0.09, 0.035]} />
          <meshStandardMaterial color={pal.trim} roughness={0.75} flatShading />
        </mesh>

        {/* Faceted 2001 ivory duplex wall outlet + plugged-in black AC head */}
        {showWallOutlet && (
          <group position={[-0.08, 0.22, 0.042]}>
            {/* Ivory faceplate */}
            <mesh castShadow receiveShadow raycast={() => null}>
              <boxGeometry args={[0.076, 0.118, 0.012]} />
              <meshStandardMaterial color="#f2eadc" roughness={0.6} flatShading />
            </mesh>
            {/* Upper open socket face */}
            <mesh position={[0, 0.026, 0.007]} raycast={() => null}>
              <boxGeometry args={[0.036, 0.03, 0.004]} />
              <meshStandardMaterial color="#d8ceb8" roughness={0.7} flatShading />
            </mesh>
            {/* Molded black rubberized 2-prong plug head seated in lower socket */}
            <mesh position={[0, -0.024, 0.018]} castShadow raycast={() => null}>
              <boxGeometry args={[0.034, 0.038, 0.028]} />
              <meshStandardMaterial color="#1c1f24" roughness={0.55} flatShading />
            </mesh>
          </group>
        )}
      </group>
    </group>
  )
}

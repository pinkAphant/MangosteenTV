import * as THREE from 'three'
import {
  boxPart,
  extrudeProfile,
  finalizeGeometry,
  loftSections,
  makePlaneBasis3D,
  makeSocket,
  sweepPipe,
  type PlaneBasis3D,
  type Vec2,
  type Vec3,
} from '@pinkaphant/kolmo/cad'

export type DisplayArchetypeId =
  | 'trisotron-32'
  | 'pvm-14-cube'
  | 'console-27-wood'
  | 'arcade-19-tilt'

export interface ScreenPlacement {
  center: [number, number, number]
  quaternion: [number, number, number, number]
  sizeX: number
  sizeY: number
  normalOffset: number
}

export interface CompiledDisplayRig {
  readonly id: DisplayArchetypeId
  readonly label: string
  readonly root: THREE.Group
  readonly screen: ScreenPlacement
  readonly sizeM: [number, number, number]
  readonly massKg: number
  readonly dispose: () => void
}

export const DISPLAY_ARCHETYPES: readonly {
  readonly id: DisplayArchetypeId
  readonly label: string
}[] = [
  { id: 'trisotron-32', label: 'CAD 32" CRT' },
  { id: 'pvm-14-cube', label: 'CAD 14" PVM' },
  { id: 'console-27-wood', label: 'CAD Console' },
  { id: 'arcade-19-tilt', label: 'CAD Tilt 19"' },
]

/**
 * Attaches exact 1px fwidth(_cadBary) crease ink borders + 1px screen-space RGB555
 * 4x4 Bayer ordered dithering onto opaque CAD materials (consuming `_cadBary` / `_cadEdge`
 * emitted by `@pinkaphant/kolmo/cad` `finalizeGeometry`).
 */
function createRgb555CadMaterial(
  name: string,
  color: number,
  opts: {
    roughness?: number
    metalness?: number
    emissive?: number
    noInk?: boolean
  } = {},
): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    name,
    color,
    roughness: opts.roughness ?? 0.52,
    metalness: opts.metalness ?? 0.1,
    emissive: opts.emissive !== undefined ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: opts.emissive !== undefined ? 0.85 : 0,
    flatShading: true,
  })

  if (opts.noInk) return mat

  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec3 _cadBary;
attribute vec3 _cadEdge;
varying vec3 vCadBary;
varying vec3 vCadEdge;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vCadBary = _cadBary;
vCadEdge = _cadEdge;`,
      )

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vCadBary;
varying vec3 vCadEdge;
float cadBayer4x4( vec2 fc ) {
  ivec2 p = ivec2( mod( floor( fc ), 4.0 ) );
  int idx = p.y * 4 + p.x;
  float r = 0.0;
  if ( idx == 0 ) r = 0.0;
  else if ( idx == 1 ) r = 8.0;
  else if ( idx == 2 ) r = 2.0;
  else if ( idx == 3 ) r = 10.0;
  else if ( idx == 4 ) r = 12.0;
  else if ( idx == 5 ) r = 4.0;
  else if ( idx == 6 ) r = 14.0;
  else if ( idx == 7 ) r = 6.0;
  else if ( idx == 8 ) r = 3.0;
  else if ( idx == 9 ) r = 11.0;
  else if ( idx == 10 ) r = 1.0;
  else if ( idx == 11 ) r = 9.0;
  else if ( idx == 12 ) r = 15.0;
  else if ( idx == 13 ) r = 7.0;
  else if ( idx == 14 ) r = 13.0;
  else r = 5.0;
  return ( r + 0.5 ) / 16.0 - 0.5;
}`,
      )
      .replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>
{
  float bayer = cadBayer4x4( gl_FragCoord.xy );
  vec3 q555 = floor( clamp( gl_FragColor.rgb, 0.0, 1.0 ) * 31.0 + bayer * 0.72 + 0.5 ) / 31.0;
  gl_FragColor.rgb = mix( gl_FragColor.rgb, clamp( q555, 0.0, 1.0 ), 0.65 );

  float hasBary = step( 0.001, vCadBary.x + vCadBary.y + vCadBary.z );
  vec3 dBary = max( fwidth( vCadBary ), vec3( 1e-5 ) );
  vec3 pxDist = vCadBary / dBary;
  vec3 edgeLine = ( 1.0 - smoothstep( 0.35, 1.25, pxDist ) ) * step( 0.5, vCadEdge ) * hasBary;
  float edgeInk = max( edgeLine.x, max( edgeLine.y, edgeLine.z ) );
  float baseLuma = dot( gl_FragColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) );
  vec3 inkColor = baseLuma < 0.07 ? vec3( 0.22, 0.28, 0.36 ) : gl_FragColor.rgb * 0.24;
  gl_FragColor.rgb = mix( gl_FragColor.rgb, inkColor, edgeInk * 0.82 );
}`,
      )
  }
  mat.customProgramCacheKey = () => 'mangosteen-cad-rgb555-v1'
  return mat
}

function buildSlopedInnerBezelAndGlass(
  outerW: number,
  outerH: number,
  innerW: number,
  innerH: number,
  recessDepth: number,
  plane: PlaneBasis3D,
  bezelMat: THREE.Material,
  glassMat: THREE.Material,
): { bezelMesh: THREE.Mesh; glassMesh: THREE.Mesh; screen: ScreenPlacement } {
  const ox = outerW * 0.5
  const oy = outerH * 0.5
  const ix = innerW * 0.5
  const iy = innerH * 0.5

  const toWorld = (u: number, v: number, w: number): Vec3 => [
    plane.origin[0] + plane.uAxis[0] * u + plane.vAxis[0] * v + plane.normal[0] * w,
    plane.origin[1] + plane.uAxis[1] * u + plane.vAxis[1] * v + plane.normal[1] * w,
    plane.origin[2] + plane.uAxis[2] * u + plane.vAxis[2] * v + plane.normal[2] * w,
  ]

  const O0 = toWorld(-ox, -oy, 0)
  const O1 = toWorld(ox, -oy, 0)
  const O2 = toWorld(ox, oy, 0)
  const O3 = toWorld(-ox, oy, 0)

  const I0 = toWorld(-ix, -iy, -recessDepth)
  const I1 = toWorld(ix, -iy, -recessDepth)
  const I2 = toWorld(ix, iy, -recessDepth)
  const I3 = toWorld(-ix, iy, -recessDepth)

  const quads: [Vec3, Vec3, Vec3, Vec3][] = [
    [O0, O1, I1, I0],
    [O1, O2, I2, I1],
    [O2, O3, I3, I2],
    [O3, O0, I0, I3],
  ]

  const bPos: number[] = []
  for (const [a, b, c, d] of quads) {
    bPos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2])
    bPos.push(a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2])
  }
  const bezelRaw = new THREE.BufferGeometry()
  bezelRaw.setAttribute('position', new THREE.Float32BufferAttribute(bPos, 3))
  const bezelMesh = new THREE.Mesh(
    finalizeGeometry(bezelRaw, { flatShading: true, forceBoxUVs: true }),
    bezelMat,
  )
  bezelMesh.name = 'InnerBezel'
  bezelMesh.castShadow = true
  bezelMesh.receiveShadow = true

  const gPos = new Float32Array([
    I0[0], I0[1], I0[2], I1[0], I1[1], I1[2], I2[0], I2[1], I2[2],
    I0[0], I0[1], I0[2], I2[0], I2[1], I2[2], I3[0], I3[1], I3[2],
  ])
  const glassRaw = new THREE.BufferGeometry()
  glassRaw.setAttribute('position', new THREE.BufferAttribute(gPos, 3))
  const glassMesh = new THREE.Mesh(
    finalizeGeometry(glassRaw, { flatShading: true, forceBoxUVs: true }),
    glassMat,
  )
  glassMesh.name = 'ScreenGlass'
  glassMesh.receiveShadow = true

  const center = toWorld(0, 0, -recessDepth)
  const basisMat = new THREE.Matrix4().set(
    plane.uAxis[0], plane.vAxis[0], plane.normal[0], 0,
    plane.uAxis[1], plane.vAxis[1], plane.normal[1], 0,
    plane.uAxis[2], plane.vAxis[2], plane.normal[2], 0,
    0, 0, 0, 1,
  )
  const quat = new THREE.Quaternion().setFromRotationMatrix(basisMat)

  return {
    bezelMesh,
    glassMesh,
    screen: {
      center: [center[0], center[1], center[2]],
      quaternion: [quat.x, quat.y, quat.z, quat.w],
      sizeX: innerW,
      sizeY: innerH,
      normalOffset: 0.0006,
    },
  }
}

export function compileDisplayCadRig(archetype: DisplayArchetypeId): CompiledDisplayRig {
  const root = new THREE.Group()
  root.name = `Display_${archetype}`

  const matSilver = createRgb555CadMaterial('Mat_SilverFascia', 0xd4dbe4, {
    roughness: 0.42,
    metalness: 0.2,
  })
  const matCharcoal = createRgb555CadMaterial('Mat_CharcoalBezel', 0x282d36, {
    roughness: 0.68,
    metalness: 0.08,
  })
  const matSlateRear = createRgb555CadMaterial('Mat_SlateRear', 0x3d4656, {
    roughness: 0.72,
    metalness: 0.06,
  })
  const matGrille = createRgb555CadMaterial('Mat_SpeakerGrille', 0x525c6e, {
    roughness: 0.6,
    metalness: 0.16,
  })
  const matWood = createRgb555CadMaterial('Mat_CabinetWood', 0x854d27, {
    roughness: 0.58,
    metalness: 0.04,
  })
  const matGlass = createRgb555CadMaterial('Mat_CrtGlass', 0x0b1018, {
    roughness: 0.18,
    metalness: 0.12,
  })
  const matCord = createRgb555CadMaterial('Mat_PowerCord', 0x1e222b, {
    roughness: 0.72,
    metalness: 0.04,
  })
  const matAmber = createRgb555CadMaterial('Mat_StandbyLed', 0xf59e0b, {
    emissive: 0xf59e0b,
    noInk: true,
  })
  const matRcaY = createRgb555CadMaterial('Mat_RcaYellow', 0xeab308, { noInk: true })
  const matRcaW = createRgb555CadMaterial('Mat_RcaWhite', 0xf1f5f9, { noInk: true })
  const matRcaR = createRgb555CadMaterial('Mat_RcaRed', 0xef4444, { noInk: true })

  let screen: ScreenPlacement
  let sizeM: [number, number, number]
  let massKg: number

  if (archetype === 'trisotron-32') {
    const w = 0.89
    const h = 0.68
    const zFront = 0.26
    const screenCenterY = 0.375
    const outerApW = 0.69
    const outerApH = 0.525
    const innerW = 0.648
    const innerH = 0.486

    root.add(boxPart('PlinthBase', [0.76, 0.044, 0.42], [0, 0.022, 0.01], matCharcoal))

    const hw = w * 0.5
    const outer: Vec2[] = [
      [-hw, 0.044],
      [hw, 0.044],
      [hw, h],
      [-hw, h],
    ]
    const hole: Vec2[] = [
      [-outerApW * 0.5, screenCenterY - outerApH * 0.5],
      [outerApW * 0.5, screenCenterY - outerApH * 0.5],
      [outerApW * 0.5, screenCenterY + outerApH * 0.5],
      [-outerApW * 0.5, screenCenterY + outerApH * 0.5],
    ]
    root.add(
      extrudeProfile(
        'FrontFascia',
        outer,
        [hole],
        makePlaneBasis3D([0, 0, zFront], [1, 0, 0], [0, 1, 0]),
        0.085,
        matSilver,
        { offsetMode: 'inward', cornerRadiusM: 0.014, cornerSegs: 1 },
      ),
      boxPart('SpeakerWingL', [0.064, 0.5, 0.008], [-0.395, screenCenterY, zFront + 0.002], matGrille),
      boxPart('SpeakerWingR', [0.064, 0.5, 0.008], [0.395, screenCenterY, zFront + 0.002], matGrille),
      boxPart('FrontAvRecess', [0.13, 0.026, 0.01], [0.16, 0.078, zFront + 0.001], matCharcoal),
      boxPart('RcaVideoY', [0.012, 0.012, 0.014], [0.125, 0.078, zFront + 0.004], matRcaY),
      boxPart('RcaAudioL', [0.012, 0.012, 0.014], [0.155, 0.078, zFront + 0.004], matRcaW),
      boxPart('RcaAudioR', [0.012, 0.012, 0.014], [0.185, 0.078, zFront + 0.004], matRcaR),
      boxPart('PowerSwitch', [0.028, 0.014, 0.01], [-0.24, 0.078, zFront + 0.003], matCharcoal),
      boxPart('StandbyLed', [0.007, 0.007, 0.008], [-0.2, 0.078, zFront + 0.003], matAmber),
    )

    const apPlane = makePlaneBasis3D([0, screenCenterY, zFront], [1, 0, 0], [0, 1, 0])
    const built = buildSlopedInnerBezelAndGlass(
      outerApW,
      outerApH,
      innerW,
      innerH,
      0.02,
      apPlane,
      matCharcoal,
      matGlass,
    )
    root.add(built.bezelMesh, built.glassMesh)
    screen = built.screen

    root.add(
      loftSections(
        'RearTier1',
        { z: -0.06, yBot: 0.07, yTop: 0.63, halfWBot: 0.35, halfWTop: 0.34 },
        { z: zFront - 0.085, yBot: 0.044, yTop: 0.675, halfWBot: 0.435, halfWTop: 0.435 },
        matSlateRear,
      ),
      loftSections(
        'RearTier2',
        { z: -0.22, yBot: 0.17, yTop: 0.55, halfWBot: 0.22, halfWTop: 0.21 },
        { z: -0.06, yBot: 0.07, yTop: 0.63, halfWBot: 0.35, halfWTop: 0.34 },
        matSlateRear,
      ),
      loftSections(
        'CathodeNeck',
        { z: -0.32, yBot: 0.25, yTop: 0.47, halfWBot: 0.12, halfWTop: 0.12 },
        { z: -0.22, yBot: 0.22, yTop: 0.5, halfWBot: 0.15, halfWTop: 0.15 },
        matCharcoal,
      ),
      sweepPipe(
        'PowerCord',
        [
          [0.16, 0.14, -0.18],
          [0.21, 0.08, -0.34],
          [0.24, 0.012, -0.52],
          [0.06, 0.009, -0.74],
        ],
        0.0085,
        matCord,
      ),
    )
    sizeM = [0.89, 0.68, 0.58]
    massKg = 72
  } else if (archetype === 'pvm-14-cube') {
    const zFront = 0.2
    const screenCenterY = 0.205
    root.add(
      boxPart('RubberFeetL', [0.05, 0.018, 0.34], [-0.13, 0.009, 0], matCord),
      boxPart('RubberFeetR', [0.05, 0.018, 0.34], [0.13, 0.009, 0], matCord),
      boxPart('PvmCabinet', [0.34, 0.33, 0.38], [0, 0.183, -0.01], matSlateRear),
    )

    const outer: Vec2[] = [
      [-0.18, 0.018],
      [0.18, 0.018],
      [0.18, 0.355],
      [-0.18, 0.355],
    ]
    const hole: Vec2[] = [
      [-0.145, 0.095],
      [0.145, 0.095],
      [0.145, 0.315],
      [-0.145, 0.315],
    ]
    root.add(
      extrudeProfile(
        'PvmFascia',
        outer,
        [hole],
        makePlaneBasis3D([0, 0, zFront], [1, 0, 0], [0, 1, 0]),
        0.024,
        matCharcoal,
        { offsetMode: 'inward', cornerRadiusM: 0.006, cornerSegs: 1 },
      ),
      sweepPipe(
        'RackHandleL',
        [
          [-0.165, 0.06, zFront],
          [-0.165, 0.06, zFront + 0.038],
          [-0.165, 0.31, zFront + 0.038],
          [-0.165, 0.31, zFront],
        ],
        0.006,
        matSilver,
      ),
      sweepPipe(
        'RackHandleR',
        [
          [0.165, 0.06, zFront],
          [0.165, 0.06, zFront + 0.038],
          [0.165, 0.31, zFront + 0.038],
          [0.165, 0.31, zFront],
        ],
        0.006,
        matSilver,
      ),
      boxPart('TallyStrip', [0.26, 0.022, 0.008], [0, 0.054, zFront + 0.002], matGrille),
      boxPart('StandbyLed', [0.008, 0.008, 0.008], [0.12, 0.054, zFront + 0.005], matAmber),
      sweepPipe(
        'PowerCord',
        [
          [0.09, 0.08, -0.2],
          [0.12, 0.03, -0.34],
          [0.02, 0.008, -0.52],
        ],
        0.0075,
        matCord,
      ),
    )

    const apPlane = makePlaneBasis3D([0, screenCenterY, zFront], [1, 0, 0], [0, 1, 0])
    const built = buildSlopedInnerBezelAndGlass(
      0.29,
      0.22,
      0.268,
      0.201,
      0.015,
      apPlane,
      matCharcoal,
      matGlass,
    )
    root.add(built.bezelMesh, built.glassMesh)
    screen = built.screen
    sizeM = [0.36, 0.36, 0.42]
    massKg = 17
  } else if (archetype === 'console-27-wood') {
    const zFront = 0.22
    root.add(
      boxPart('ConsolePlinth', [0.74, 0.055, 0.42], [0, 0.0275, 0], matCharcoal),
      boxPart('WoodShell', [0.78, 0.59, 0.32], [0, 0.35, 0.04], matWood),
    )

    const outer: Vec2[] = [
      [-0.37, 0.075],
      [0.37, 0.075],
      [0.37, 0.625],
      [-0.37, 0.625],
    ]
    const hole: Vec2[] = [
      [-0.33, 0.13],
      [0.21, 0.13],
      [0.21, 0.58],
      [-0.33, 0.58],
    ]
    root.add(
      extrudeProfile(
        'ConsoleFace',
        outer,
        [hole],
        makePlaneBasis3D([0, 0, zFront], [1, 0, 0], [0, 1, 0]),
        0.024,
        matCharcoal,
        { offsetMode: 'inward' },
      ),
      boxPart('TunerPanel', [0.1, 0.44, 0.01], [0.285, 0.355, zFront + 0.003], matGrille),
      boxPart('VhfDial', [0.042, 0.042, 0.018], [0.285, 0.49, zFront + 0.01], matSilver),
      boxPart('UhfDial', [0.042, 0.042, 0.018], [0.285, 0.41, zFront + 0.01], matSilver),
      loftSections(
        'TubeBack',
        { z: -0.24, yBot: 0.2, yTop: 0.52, halfWBot: 0.2, halfWTop: 0.2 },
        { z: -0.12, yBot: 0.11, yTop: 0.6, halfWBot: 0.33, halfWTop: 0.33 },
        matCharcoal,
      ),
      sweepPipe(
        'PowerCord',
        [
          [-0.14, 0.12, -0.14],
          [-0.18, 0.02, -0.32],
          [-0.05, 0.008, -0.54],
        ],
        0.008,
        matCord,
      ),
    )

    const apPlane = makePlaneBasis3D([-0.06, 0.355, zFront], [1, 0, 0], [0, 1, 0])
    const built = buildSlopedInnerBezelAndGlass(
      0.54,
      0.45,
      0.5,
      0.375,
      0.018,
      apPlane,
      matCharcoal,
      matGlass,
    )
    root.add(built.bezelMesh, built.glassMesh)
    screen = built.screen
    sizeM = [0.78, 0.65, 0.48]
    massKg = 48
  } else {
    const tiltRad = THREE.MathUtils.degToRad(18)
    const vDir: Vec3 = [0, Math.cos(tiltRad), -Math.sin(tiltRad)]

    root.add(
      boxPart('KioskPedestal', [0.46, 0.08, 0.38], [0, 0.04, 0], matCharcoal),
      // Keep the rear housing behind the top edge of the inclined glass.
      loftSections(
        'KioskRear',
        { z: -0.22, yBot: 0.1, yTop: 0.38, halfWBot: 0.18, halfWTop: 0.16 },
        { z: 0.087, yBot: 0.08, yTop: 0.46, halfWBot: 0.25, halfWTop: 0.24 },
        matSlateRear,
      ),
    )

    const facePlane = makePlaneBasis3D([0, 0.285, 0.16], [1, 0, 0], vDir)
    const outer: Vec2[] = [
      [-0.25, -0.2],
      [0.25, -0.2],
      [0.25, 0.2],
      [-0.25, 0.2],
    ]
    const hole: Vec2[] = [
      [-0.205, -0.155],
      [0.205, -0.155],
      [0.205, 0.155],
      [-0.205, 0.155],
    ]
    root.add(
      extrudeProfile('TiltedBezel', outer, [hole], facePlane, 0.045, matSilver, {
        offsetMode: 'inward',
        cornerRadiusM: 0.012,
        cornerSegs: 1,
      }),
      sweepPipe(
        'PowerCord',
        [
          [0, 0.09, -0.2],
          [0.06, 0.02, -0.36],
          [0.14, 0.008, -0.52],
        ],
        0.008,
        matCord,
      ),
    )

    const built = buildSlopedInnerBezelAndGlass(
      0.41,
      0.31,
      0.384,
      0.288,
      0.016,
      facePlane,
      matCharcoal,
      matGlass,
    )
    root.add(built.bezelMesh, built.glassMesh)
    screen = built.screen
    sizeM = [0.5, 0.5, 0.44]
    massKg = 24
  }

  const socket = makeSocket('Socket_Screen', screen.center)
  socket.quaternion.set(...screen.quaternion)
  socket.userData = {
    socketId: 'screen',
    render_screen: {
      schema: 'MANGOSTEEN_render_screen',
      version: '1.0',
      renderer: '@react-three/uikit',
      center: screen.center,
      quaternion: screen.quaternion,
      size: [screen.sizeX, screen.sizeY],
      normalOffset: screen.normalOffset,
    },
  }
  root.add(socket)

  const label = DISPLAY_ARCHETYPES.find((a) => a.id === archetype)?.label ?? archetype
  const dispose = () => {
    const materials = new Set<THREE.Material>()
    root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return
      obj.geometry.dispose()
      if (Array.isArray(obj.material)) obj.material.forEach((m) => materials.add(m))
      else if (obj.material) materials.add(obj.material)
    })
    for (const mat of materials) mat.dispose()
  }
  return { id: archetype, label, root, screen, sizeM, massKg, dispose }
}

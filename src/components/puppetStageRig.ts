import * as THREE from 'three'
import type { StageSet } from './critterSets'
import { createHud, H, W, type HudView } from './puppetHud'
import { createPost, POST_LOOK, type Post, type PostParams } from './puppetPost'

const AMBIENT = '#c9c3ff'
const SUN = '#fff2d2'

const _amb = new THREE.Color()
const _sun = new THREE.Color()
const _white = new THREE.Color('#ffffff')
const _warm = new THREE.Color('#ffd4a8')

export interface Rig {
  pixels?: ReturnType<typeof createPixelLayer>
  fbo: THREE.WebGLRenderTarget
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  hud: HudView
  post: Post
  postParams: PostParams
  envTarget: THREE.WebGLRenderTarget
  hemi: THREE.HemisphereLight
  sun: THREE.DirectionalLight
  rim: THREE.DirectionalLight
  fill: THREE.PointLight
  applySet: (set: Pick<StageSet, 'background' | 'fog' | 'ambient' | 'sun'>) => void
  dispose: () => void
}

export function createPixelLayer() {
  const canvas = document.createElement('canvas')
  canvas.width = 360
  canvas.height = 270
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  const texture = new THREE.CanvasTexture(canvas)
  texture.magFilter = texture.minFilter = THREE.NearestFilter
  texture.generateMipmaps = false
  texture.colorSpace = THREE.SRGBColorSpace
  return { ctx, texture, atlasReady: false }
}

function createStudioSoftboxCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 64
  const ctx = canvas.getContext('2d')!
  const g = ctx.createLinearGradient(0, 0, 0, 64)
  g.addColorStop(0, '#c8d6ff')
  g.addColorStop(0.45, '#fff3dc')
  g.addColorStop(0.55, '#685870')
  g.addColorStop(1, '#261e30')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 64)
  for (const [x, y, r, color] of [
    [92, 18, 22, 'rgba(255,248,225,0.95)'],
    [28, 22, 18, 'rgba(180,218,255,0.75)'],
  ] as const) {
    const lobe = ctx.createRadialGradient(x, y, 2, x, y, r)
    lobe.addColorStop(0, color)
    lobe.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'))
    ctx.fillStyle = lobe
    ctx.fillRect(0, 0, 128, 64)
  }
  return canvas
}

export function buildStudioEnv(gl: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(gl)
  pmrem.compileEquirectangularShader()
  const tex = new THREE.CanvasTexture(createStudioSoftboxCanvas())
  tex.mapping = THREE.EquirectangularReflectionMapping
  tex.colorSpace = THREE.SRGBColorSpace
  const rt = pmrem.fromEquirectangular(tex)
  tex.dispose()
  pmrem.dispose()
  return rt
}

export function createRig(gl: THREE.WebGLRenderer): Rig {
  const prevShadowEnabled = gl.shadowMap.enabled
  const prevShadowType = gl.shadowMap.type
  gl.shadowMap.enabled = true
  gl.shadowMap.type = THREE.PCFSoftShadowMap

  const fbo = new THREE.WebGLRenderTarget(W, H, {
    magFilter: THREE.LinearFilter,
    minFilter: THREE.LinearFilter,
    generateMipmaps: false,
    depthBuffer: true,
    type: THREE.HalfFloatType,
    samples: 4,
  })
  fbo.texture.colorSpace = THREE.LinearSRGBColorSpace

  const scene = new THREE.Scene()
  const background = new THREE.Color('#0c0828')
  const fog = new THREE.Fog('#120e34', 9.5, 27)
  scene.background = background
  scene.fog = fog

  const envTarget = buildStudioEnv(gl)
  scene.environment = envTarget.texture
  scene.environmentIntensity = 0.45

  const hemi = new THREE.HemisphereLight(AMBIENT, '#4a3c58', 0.72)
  const sun = new THREE.DirectionalLight(SUN, 1.65)
  sun.position.set(3.2, 6.2, 4.4)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { near: 1, far: 22, left: -6.5, right: 6.5, top: 5.5, bottom: -2.2 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -0.0008
  sun.shadow.normalBias = 0.025

  const rim = new THREE.DirectionalLight('#b8d6ff', 0.65)
  rim.position.set(-4.2, 4.4, -4.6)

  const fill = new THREE.PointLight('#ffdfbe', 0.45, 14, 2)
  fill.position.set(-2.6, 2.2, 3.6)

  scene.add(hemi, sun, rim, fill)

  const camera = new THREE.PerspectiveCamera(45, W / H, 0.1, 60)
  camera.position.set(0, 1.4, 5)
  const hud = createHud()
  const post = createPost(W, H)
  const postParams: PostParams = { focus: 5, ...POST_LOOK, hazeColor: new THREE.Color() }

  const rig: Rig = {
    fbo, scene, camera, hud, post, postParams, envTarget, hemi, sun, rim, fill,
    applySet(set) {
      background.set(set.background)
      fog.color.set(set.fog)
      scene.background = background
      scene.fog = fog
      postParams.hazeColor.set(set.fog)
      _amb.set(set.ambient ?? AMBIENT)
      _sun.set(set.sun ?? SUN)
      hemi.color.copy(_amb)
      hemi.groundColor.copy(_amb).multiplyScalar(0.38)
      sun.color.copy(_sun)
      rim.color.copy(_amb).lerp(_white, 0.35)
      fill.color.copy(_sun).lerp(_warm, 0.4)
    },
    dispose() {
      scene.background = scene.fog = scene.environment = null
      sun.shadow.dispose()
      envTarget.dispose()
      fbo.dispose()
      post.dispose()
      rig.pixels?.texture.dispose()
      rig.pixels = undefined
      hud.dispose()
      gl.shadowMap.enabled = prevShadowEnabled
      gl.shadowMap.type = prevShadowType
    },
  }
  return rig
}

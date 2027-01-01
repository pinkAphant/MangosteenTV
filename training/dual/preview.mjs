import * as THREE from 'three'
import { measurements } from '../../src/engine/propDocument.ts'
import { connectivity } from './connectivity.mjs'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { assembly, compileCAD } from '../../src/engine/cadAssembly.ts'
import { validateKhrGlb } from '@khr3/core/glb'
import { loadKhrGlb, disposeKhrBundle } from '@khr3/core/bundle'

export async function preview(text, stage) {
  const data = await compileCAD(text)
  const check = validateKhrGlb(data)
  if (!check.valid) throw Error(check.issues.join(', '))
  const bundle = await loadKhrGlb(data)
  const { size, names, bounds, root } = assembly(text)
  for (const mesh of root.children) {
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
  const colliders = bundle.bodies[0]?.colliders?.length
  if (colliders !== names.length) {
    disposeKhrBundle(bundle)
    throw Error('Missing collider')
  }
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#17142a')
  const model = bundle.scene
  const center = bounds.getCenter(new THREE.Vector3())
  model.position.sub(center)
  const scale = bounds.getSize(new THREE.Vector3()).length()
  const camera = new THREE.PerspectiveCamera(38, 1, scale / 100, scale * 30)
  camera.position.set(0.9, 0.59, 1.55).multiplyScalar(scale)
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  stage.replaceChildren(renderer.domElement)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.minDistance = scale * 0.5
  controls.maxDistance = scale * 5
  controls.enablePan = false
  const grid = new THREE.GridHelper(scale * 4, 40, 0x8875a9, 0x383154)
  grid.position.y = bounds.min.y - center.y - 0.0001
  const key = new THREE.DirectionalLight(0xfff1de, 2.5)
  key.position.set(3, 5, 4)
  const rim = new THREE.DirectionalLight(0xc4daff, 2)
  rim.position.set(-5, 1, -3)
  scene.add(model, grid, key, rim, new THREE.HemisphereLight(0xfff9ff, 0x9585c1, 1.65))
  const draw = () => renderer.render(scene, camera)
  const observer = new ResizeObserver(() => {
    const aspect = stage.clientWidth / stage.clientHeight
    camera.aspect = aspect
    camera.fov = (2 * Math.atan(Math.tan((19 * Math.PI) / 180) / Math.min(1, aspect)) * 180) / Math.PI
    camera.updateProjectionMatrix()
    renderer.setSize(stage.clientWidth, stage.clientHeight, false)
    draw()
  })
  observer.observe(stage)
  controls.addEventListener('change', draw)
  controls.update()
  draw()
  const components = connectivity(measurements(text))
  const warnings = []
  if (components.length > 1)
    warnings.push('Disconnected parts · ' + components.map((group) => group.join(', ')).join('  /  '))
  if (Math.abs(bounds.min.y) > 0.00001)
    warnings.push('Lowest surface is ' + (bounds.min.y * 1000).toFixed(1) + ' mm from the floor.')
  return {
    data,
    warnings,
    stats: size.join(' × ') + ' mm  ·  ' + colliders + ' colliders  ·  Drag to orbit',
    dispose() {
      observer.disconnect()
      controls.dispose()
      grid.dispose()
      disposeKhrBundle(bundle)
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}

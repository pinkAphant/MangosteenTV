import * as THREE from 'three'

// Glass stars on two twisted strands of wool. The chase is driven by the
// film's own clock, so jumping past the catch restores the lit garland.
export function makeLongLine(parent: THREE.Group) {
  const root = new THREE.Group()
  parent.add(root)
  function position(t: number, phase = 0, radius = 0) {
    const a = t * 145 + phase
    return new THREE.Vector3((t - .5) * 7, 2.67 + .48 * (t * 2 - 1) ** 2 + radius * Math.sin(a), -.62 + radius * Math.cos(a))
  }
  const materials: THREE.Material[] = []
  const geometries: THREE.BufferGeometry[] = []
  function put(shape: THREE.BufferGeometry, mat: THREE.Material, at: THREE.Vector3) {
    const mesh = new THREE.Mesh(shape, mat)
    mesh.position.copy(at)
    root.add(mesh)
    materials.push(mat)
    geometries.push(shape)
    return mesh
  }
  for (const [i, color] of ['#ac1b38', '#ffe9b6'].entries()) {
    const path = new THREE.CatmullRomCurve3(Array.from({length: 350}, (_, j) => position(j/349, i*Math.PI, .014)))
    put(new THREE.TubeGeometry(path, 340, .018, 5, false), new THREE.MeshStandardMaterial({color}), new THREE.Vector3())
  }
  const shape = new THREE.Shape()
  for (let j = 0; j < 10; j++) {
    const a = j*Math.PI/5, r = j%2 ? .063 : .146
    const x = r*Math.sin(a), y = r*Math.cos(a)
    if (!j) shape.moveTo(x,y)
    else shape.lineTo(x,y)
  }
  shape.closePath()
  const glass = new THREE.ExtrudeGeometry(shape, {depth: .042, bevelSegments: 1, bevelSize: .009, bevelThickness: .014})
  const brass = new THREE.MeshStandardMaterial({color: '#e3943f', metalness: .48, roughness: .33})
  const cap = new THREE.CylinderGeometry(.034, .045, .115, 8)
  const stars = Array.from({length: 13}, (_, i) => {
    const p = position((i+1)/14)
    p.y -= .055
    put(cap, brass, p)
    p.y -= .15
    const color = ['#ffb447','#49fff6','#ff545d','#fff399'][i%4]
    const mat = new THREE.MeshStandardMaterial({color:'#526078', emissive: color, roughness:.2, metalness:.25})
    return {mesh: put(glass, mat, p), mat}
  })
  return {
    update(time: number, sinceLight: number) {
      stars.forEach(({mesh, mat}, i) => {
        const phase = time*2.4+i*.82
        mesh.rotation.y = Math.sin(phase)*.38
        mesh.rotation.z = Math.sin(phase*.7)*.12
        const age = sinceLight - (12-i)*.093
        mat.emissiveIntensity = age < 0 ? .025 : 1.65 + Math.sin(phase)*.42 + 4*Math.exp(-age*5)
        mesh.scale.setScalar(age < 0 ? 1 : 1+.5*Math.exp(-age*4))
      })
    },
    dispose() {
      for (const item of new Set([...materials, ...geometries])) item.dispose()
      root.removeFromParent()
    }
  }
}

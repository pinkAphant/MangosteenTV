import * as THREE from 'three'
import type { ScreenPlacement } from './displayCadCompiler'

type Hit = Pick<THREE.Intersection, 'object' | 'faceIndex'>
type Edge = { a: number; b: number; faces: number[] }

// Gate imports are normalized to metres. Keep the fit above the surface without
// bridging recesses or bevels. Vertex copies at UV and normal seams share an edge.
const PLANE_TOLERANCE = 0.00015
const WELD = 0.00001

/** Fit just the connected, rectangular patch under an R3F hit on a static mesh. */
export function fitScreen(
  hit: Hit,
  viewRay: THREE.Vector3,
  cache?: Map<number, ScreenPlacement | null>,
): ScreenPlacement | null {
  const { object: mesh, faceIndex: seed } = hit
  if (
    !(mesh instanceof THREE.Mesh) ||
    seed == null ||
    mesh instanceof THREE.SkinnedMesh ||
    mesh instanceof THREE.InstancedMesh
  ) {
    return null
  }
  const geometry: THREE.BufferGeometry = mesh.geometry
  const { index, boundsTree } = geometry
  const positions = geometry.getAttribute('position')
  const vertex = (i: number) =>
    new THREE.Vector3()
      .fromBufferAttribute(positions, index ? index.getX(i) : i)
      .applyMatrix4(mesh.matrixWorld)
  const start = 3 * seed
  const plane = new THREE.Plane().setFromCoplanarPoints(
    vertex(start),
    vertex(start + 1),
    vertex(start + 2),
  )
  if (plane.normal.lengthSq() < 0.99) return null
  if (plane.normal.dot(viewRay) > 0) plane.negate()

  // BVH boxes and triangles are mesh-local. Transform the two limits of the
  // world-space slab once, including nonuniform scale, instead of every box.
  const inverse = mesh.matrixWorld.clone().invert()
  const lower = plane.clone()
  const upper = plane.clone()
  lower.constant += PLANE_TOLERANCE
  upper.constant -= PLANE_TOLERANCE
  lower.applyMatrix4(inverse)
  upper.applyMatrix4(inverse)
  const local = plane.clone().applyMatrix4(inverse)
  const epsilon = Math.abs(lower.constant - upper.constant) / 2
  const group = geometry.groups.find((g) => start >= g.start && start < g.start + g.count)

  const vertices: THREE.Vector3[] = []
  const ids = new Map<string, number>()
  const edges = new Map<string, Edge>()
  const faces = new Map<number, { sides: Edge[]; area: number }>()
  const surface = new THREE.Triangle()
  const world = new THREE.Vector3()
  function weld(point: THREE.Vector3) {
    world.copy(point).applyMatrix4(mesh.matrixWorld)
    const key = [world.x, world.y, world.z].map((v) => Math.round(v / WELD)).join(',')
    let id = ids.get(key)
    if (id === undefined) {
      id = vertices.push(world.clone()) - 1
      ids.set(key, id)
    }
    return id
  }
  function edge(a: number, b: number, face: number) {
    const key = a < b ? a + ':' + b : b + ':' + a
    let e = edges.get(key)
    if (!e) {
      e = { a, b, faces: [] }
      edges.set(key, e)
    }
    e.faces.push(face)
    return e
  }
  function collect(triangle: THREE.Triangle, face: number) {
    if (group && (face * 3 < group.start || face * 3 >= group.start + group.count)) return
    if (
      Math.abs(local.distanceToPoint(triangle.a)) > epsilon ||
      Math.abs(local.distanceToPoint(triangle.b)) > epsilon ||
      Math.abs(local.distanceToPoint(triangle.c)) > epsilon
    )
      return
    const a = weld(triangle.a),
      b = weld(triangle.b),
      c = weld(triangle.c)
    if (a === b || b === c || a === c) return
    faces.set(face, {
      sides: [edge(a, b, face), edge(b, c, face), edge(c, a, face)],
      area: surface.set(vertices[a], vertices[b], vertices[c]).getArea(),
    })
  }

  if (boundsTree) {
    const box = new THREE.Box3()
    boundsTree.shapecast({
      intersectsBounds: (bounds) => box.copy(bounds).expandByScalar(epsilon).intersectsPlane(local),
      intersectsTriangle: collect,
    })
  } else {
    // Also support shared geometries or custom raycasts without a Drei boundsTree.
    const triangle = new THREE.Triangle()
    const count = index?.count ?? positions.count
    for (let i = 0; i < count; i += 3) {
      triangle.setFromAttributeAndIndices(
        positions,
        index ? index.getX(i) : i,
        index ? index.getX(i + 1) : i + 1,
        index ? index.getX(i + 2) : i + 2,
      )
      collect(triangle, i / 3)
    }
  }
  if (!faces.has(seed)) return null

  // Flood across shared edges only. Separate panels on the same plane and
  // triangles touching at just one corner must never extend the screen.
  const connected = new Set([seed])
  const patch = new Set<THREE.Vector3>()
  let area = 0
  let longest = 0
  const direction = new THREE.Vector3()
  for (const face of connected) {
    const { sides, area: faceArea } = faces.get(face)!
    area += faceArea
    for (const side of sides) {
      const a = vertices[side.a],
        b = vertices[side.b]
      patch.add(a)
      patch.add(b)
      for (const other of side.faces) connected.add(other)
      if (side.faces.length === 1 && a.distanceToSquared(b) > longest) {
        longest = a.distanceToSquared(b)
        direction.subVectors(b, a)
      }
    }
  }
  if (!longest || connected.size < 2) return null

  // The long perimeter edge supplies roll. Keep the picture upright, including
  // on the inclined arcade cabinet, regardless of which triangle was hit.
  const normal = plane.normal
  const x = direction.projectOnPlane(normal).normalize()
  const y = new THREE.Vector3().crossVectors(normal, x)
  const upright =
    Math.abs(normal.y) > 0.98 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0)
  if (Math.abs(x.dot(upright)) > Math.abs(y.dot(upright))) {
    y.copy(x)
    x.crossVectors(y, normal)
  }
  if (y.dot(upright) < 0) {
    x.negate()
    y.negate()
  }

  const bounds = new THREE.Box2()
  const uv = new THREE.Vector2()
  let front = -Infinity
  for (const p of patch) {
    bounds.expandByPoint(uv.set(p.dot(x), p.dot(y)))
    front = Math.max(front, p.dot(normal))
  }
  const { x: sizeX, y: sizeY } = bounds.getSize(uv)
  const coverage = area / (sizeX * sizeY)
  if (
    Math.min(sizeX, sizeY) < 0.015 ||
    Math.max(sizeX / sizeY, sizeY / sizeX) > 5 ||
    !(coverage >= 0.94 && coverage < 1.01)
  )
    return null

  // Some meshes have a short straight recess between the textured panel
  // and the opening. At oblique angles the walls would show through. Only
  // advance to a rim if all four corners agree at the same shallow depth.
  if (boundsTree) {
    const tolerance = Math.min(sizeX, sizeY) * 0.01
    const limit = tolerance * 5
    const rings = new Map<number, { corners: number; depth: number; rect: THREE.Box2 }>()
    function inspect(point: THREE.Vector3) {
      world.copy(point).applyMatrix4(mesh.matrixWorld)
      const z = world.dot(normal)
      if (z <= front + PLANE_TOLERANCE || z > front + limit) return
      uv.set(world.dot(x), world.dot(y))
      const left = Math.abs(uv.x - bounds.min.x) < tolerance
      const bottom = Math.abs(uv.y - bounds.min.y) < tolerance
      if (!left && Math.abs(uv.x - bounds.max.x) >= tolerance) return
      if (!bottom && Math.abs(uv.y - bounds.max.y) >= tolerance) return
      const key = Math.round(z / PLANE_TOLERANCE)
      let ring = rings.get(key)
      if (!ring) {
        ring = { corners: 0, depth: z, rect: new THREE.Box2() }
        rings.set(key, ring)
      }
      ring.rect.expandByPoint(uv)
      ring.corners |= 1 << (Number(left) + 2 * Number(bottom))
    }
    const region = new THREE.Box3()
      .setFromPoints([...patch])
      .expandByScalar(limit)
      .applyMatrix4(inverse)
    boundsTree.shapecast({
      intersectsBounds: (box) => box.intersectsBox(region),
      intersectsTriangle: (t) => {
        inspect(t.a)
        inspect(t.b)
        inspect(t.c)
      },
    })
    for (const ring of rings.values()) {
      if (ring.corners !== 15 || ring.depth <= front) continue
      bounds.copy(ring.rect)
      front = ring.depth
    }
  }

  bounds.getCenter(uv)
  const center = x
    .clone()
    .multiplyScalar(uv.x)
    .addScaledVector(y, uv.y)
    .addScaledVector(normal, front)
  const q = new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(x, y, normal),
  )
  const result: ScreenPlacement = {
    center: center.toArray(),
    quaternion: q.toArray(),
    sizeX: bounds.max.x - bounds.min.x,
    sizeY: bounds.max.y - bounds.min.y,
    normalOffset: 0.0005,
  }
  if (cache) for (const face of connected) cache.set(face, result)
  return result
}

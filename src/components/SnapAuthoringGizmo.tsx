import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import type { Signal } from '@preact/signals-core'
import type { ScreenPlacement } from '../types/screenSchema'

// Limit magnetic snapping to a few CSS pixels regardless of zoom.
const CORNER_SNAP_PX = 6
const EDGE_SNAP_PX = 4

export interface SnapState {
  visible: boolean
  isCorner: boolean
  isEdge: boolean
  point: THREE.Vector3
  normal: THREE.Vector3
  triA: THREE.Vector3
  triB: THREE.Vector3
  triC: THREE.Vector3
  edgeA: THREE.Vector3
  edgeB: THREE.Vector3
}

export interface DragState {
  active: boolean
  origin: THREE.Vector3
  uAxis: THREE.Vector3
  vAxis: THREE.Vector3
  normal: THREE.Vector3
  plane: THREE.Plane
  uLen: number
  vLen: number
  endSnappedCorner: boolean
}

// Reusable scratch math objects (zero per-frame / per-event heap garbage)
const _vA = new THREE.Vector3()
const _vB = new THREE.Vector3()
const _vC = new THREE.Vector3()
const _e1 = new THREE.Vector3()
const _e2 = new THREE.Vector3()
const _norm = new THREE.Vector3()
const _camDir = new THREE.Vector3()
const _proj = new THREE.Vector3()
const _line = new THREE.Line3()
const _closest = new THREE.Vector3()
const _bestEdgePt = new THREE.Vector3()
const _delta = new THREE.Vector3()
const _planeHit = new THREE.Vector3()
const _worldUp = new THREE.Vector3(0, 1, 0)
const _center = new THREE.Vector3()
const _basisMat = new THREE.Matrix4()
const _quat = new THREE.Quaternion()

export function computeTriangleSnap(
  e: ThreeEvent<PointerEvent>,
  camera: THREE.Camera,
  viewportW: number,
  viewportH: number,
  out: SnapState,
): boolean {
  const mesh = e.object as THREE.Mesh
  const face = e.face
  const posAttr = mesh.geometry?.attributes?.position
  if (!face || !posAttr) return false

  _vA.fromBufferAttribute(posAttr, face.a).applyMatrix4(mesh.matrixWorld)
  _vB.fromBufferAttribute(posAttr, face.b).applyMatrix4(mesh.matrixWorld)
  _vC.fromBufferAttribute(posAttr, face.c).applyMatrix4(mesh.matrixWorld)

  // Geometric world-space face normal facing toward camera
  _e1.subVectors(_vB, _vA)
  _e2.subVectors(_vC, _vA)
  _norm.crossVectors(_e1, _e2).normalize()
  _camDir.subVectors(camera.position, e.point)
  if (_norm.dot(_camDir) < 0) {
    _norm.negate()
  }

  out.triA.copy(_vA)
  out.triB.copy(_vB)
  out.triC.copy(_vC)
  out.normal.copy(_norm)

  const cursorPxX = (e.pointer.x * 0.5 + 0.5) * viewportW
  const cursorPxY = (-e.pointer.y * 0.5 + 0.5) * viewportH

  // 1. Check screen-space pixel distance to each of the 3 triangle corners
  const corners = [_vA, _vB, _vC]
  let bestCornerDistPx = Infinity
  let bestCornerIdx = -1

  for (let i = 0; i < 3; i++) {
    _proj.copy(corners[i]).project(camera)
    const vx = (_proj.x * 0.5 + 0.5) * viewportW
    const vy = (-_proj.y * 0.5 + 0.5) * viewportH
    const d = Math.hypot(cursorPxX - vx, cursorPxY - vy)
    if (d < bestCornerDistPx) {
      bestCornerDistPx = d
      bestCornerIdx = i
    }
  }

  // 2. Find closest point along the 3 triangle edges (edge hover dot)
  const edgePairs: [THREE.Vector3, THREE.Vector3][] = [
    [_vA, _vB],
    [_vB, _vC],
    [_vC, _vA],
  ]
  let bestEdgeDistSq = Infinity
  for (let i = 0; i < 3; i++) {
    _line.set(edgePairs[i][0], edgePairs[i][1])
    _line.closestPointToPoint(e.point, true, _closest)
    const dSq = _closest.distanceToSquared(e.point)
    if (dSq < bestEdgeDistSq) {
      bestEdgeDistSq = dSq
      _bestEdgePt.copy(_closest)
      out.edgeA.copy(edgePairs[i][0])
      out.edgeB.copy(edgePairs[i][1])
    }
  }

  _proj.copy(_bestEdgePt).project(camera)
  const edgePx = Math.hypot(
    (_proj.x - e.pointer.x) * viewportW / 2,
    (_proj.y - e.pointer.y) * viewportH / 2,
  )
  out.visible = true
  out.isEdge = edgePx <= EDGE_SNAP_PX
  if (bestCornerDistPx <= CORNER_SNAP_PX && bestCornerIdx >= 0) {
    out.isCorner = true
    out.point.copy(corners[bestCornerIdx])
  } else {
    out.isCorner = false
    out.point.copy(out.isEdge ? _bestEdgePt : e.point)
  }

  return true
}

export function SnapAuthoringGizmo({
  active,
  snapRef,
  dragRef,
  hudStatus,
  onCommitScreen,
}: {
  active: boolean
  snapRef: React.RefObject<SnapState>
  dragRef: React.RefObject<DragState>
  hudStatus: Signal<string>
  onCommitScreen: (placement: ScreenPlacement) => void
}) {
  const camera = useThree((state) => state.camera)
  const raycaster = useThree((state) => state.raycaster)
  const pointer = useThree((state) => state.pointer)

  const markerGroupRef = useRef<THREE.Group>(null)
  const hoverRingGroupRef = useRef<THREE.Group>(null)
  const snapDiamondGroupRef = useRef<THREE.Group>(null)
  const centerDotMatRef = useRef<THREE.MeshBasicMaterial>(null)

  const dragFillRef = useRef<THREE.Mesh>(null)

  // Pre-allocated mutable Float32Arrays for zero-alloc line updates in useFrame
  const triGeo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3))
    return g
  }, [])

  const edgeGeo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3))
    return g
  }, [])

  const dragBorderGeo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(15), 3))
    return g
  }, [])

  const dragFillGeo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(12)
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setIndex([0, 1, 2, 0, 2, 3])
    return g
  }, [])

  const triOutlineMat = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: '#475569',
        depthTest: false,
        transparent: true,
        opacity: 0.55,
      }),
    [],
  )

  const triOutlineLine = useMemo(() => {
    const l = new THREE.Line(triGeo, triOutlineMat)
    l.renderOrder = 995
    l.visible = false
    return l
  }, [triGeo, triOutlineMat])

  const activeEdgeMat = useMemo(
    () => new THREE.LineBasicMaterial({ color: '#0f172a', depthTest: false }),
    [],
  )

  const activeEdgeLine = useMemo(() => {
    const l = new THREE.Line(edgeGeo, activeEdgeMat)
    l.renderOrder = 996
    l.visible = false
    return l
  }, [edgeGeo, activeEdgeMat])

  const dragBorderMat = useMemo(
    () => new THREE.LineBasicMaterial({ color: '#06b6d4', depthTest: false }),
    [],
  )

  const dragBorderLine = useMemo(() => {
    const l = new THREE.Line(dragBorderGeo, dragBorderMat)
    l.renderOrder = 998
    l.visible = false
    return l
  }, [dragBorderGeo, dragBorderMat])

  useEffect(() => {
    return () => {
      triGeo.dispose()
      edgeGeo.dispose()
      dragBorderGeo.dispose()
      dragFillGeo.dispose()
      triOutlineMat.dispose()
      activeEdgeMat.dispose()
      dragBorderMat.dispose()
    }
  }, [activeEdgeMat, dragBorderGeo, dragBorderMat, dragFillGeo, edgeGeo, triGeo, triOutlineMat])

  // Global window pointerup listener so releasing outside the mesh always commits cleanly
  useEffect(() => {
    const cancel = () => {
      dragRef.current.active = false
      snapRef.current.visible = false
    }
    if (!active) {
      cancel()
      return
    }

    const handleWindowPointerMove = () => {
      const drag = dragRef.current
      if (!drag || !drag.active) return
      // Fallback plane intersection if cursor leaves the TV mesh mid-drag
      raycaster.setFromCamera(pointer, camera)
      if (raycaster.ray.intersectPlane(drag.plane, _planeHit)) {
        // Only apply fallback when mesh pointerMove didn't just snap to a corner
        if (!snapRef.current?.visible) {
          _delta.subVectors(_planeHit, drag.origin)
          drag.uLen = _delta.dot(drag.uAxis)
          drag.vLen = _delta.dot(drag.vAxis)
          drag.endSnappedCorner = false
        }
      }
    }

    const handleWindowPointerUp = () => {
      const drag = dragRef.current
      if (!drag || !drag.active) return
      drag.active = false

      const absU = Math.abs(drag.uLen)
      const absV = Math.abs(drag.vLen)
      if (absU < 0.015 || absV < 0.015) {
        hudStatus.value = 'Drag across screen quad (>1.5cm)'
        return
      }

      const center = _center
        .copy(drag.origin)
        .addScaledVector(drag.uAxis, drag.uLen * 0.5)
        .addScaledVector(drag.vAxis, drag.vLen * 0.5)

      _basisMat.makeBasis(drag.uAxis, drag.vAxis, drag.normal)
      _quat.setFromRotationMatrix(_basisMat)

      onCommitScreen({
        center: [center.x, center.y, center.z],
        quaternion: [_quat.x, _quat.y, _quat.z, _quat.w],
        sizeX: absU,
        sizeY: absV,
        normalOffset: 0.0005,
      })

      hudStatus.value = `Placed screen: ${absU.toFixed(3)}m x ${absV.toFixed(3)}m`
    }

    window.addEventListener('pointermove', handleWindowPointerMove)
    window.addEventListener('pointerup', handleWindowPointerUp)
    window.addEventListener('pointercancel', cancel)
    window.addEventListener('blur', cancel)
    return () => {
      window.removeEventListener('pointermove', handleWindowPointerMove)
      window.removeEventListener('pointerup', handleWindowPointerUp)
      window.removeEventListener('pointercancel', cancel)
      window.removeEventListener('blur', cancel)
    }
  }, [active, camera, dragRef, hudStatus, onCommitScreen, pointer, raycaster, snapRef])

  useFrame(({ clock }) => {
    const snap = snapRef.current
    const drag = dragRef.current
    const marker = markerGroupRef.current
    const hoverRing = hoverRingGroupRef.current
    const snapDiamond = snapDiamondGroupRef.current
    const dotMat = centerDotMatRef.current

    if (!active || !snap || !marker || !hoverRing || !snapDiamond || !dotMat) {
      if (marker) marker.visible = false
      triOutlineLine.visible = false
      activeEdgeLine.visible = false
      dragBorderLine.visible = false
      if (dragFillRef.current) dragFillRef.current.visible = false
      return
    }

    // 1. Update hover/snap reticle marker
    if (snap.visible) {
      marker.visible = true
      marker.position.copy(snap.point)
      marker.quaternion.copy(camera.quaternion)

      // Constant screen-space visual scale regardless of camera distance
      const dist = camera.position.distanceTo(snap.point)
      const baseScale = dist * 0.85

      if (snap.isCorner) {
        // Snapped to triangle vertex corner: warm gold center dot + pulsing cyan diamond & crosshair
        hoverRing.visible = false
        snapDiamond.visible = true
        dotMat.color.setHex(0xffd60a)
        const pulse = 1 + Math.sin(clock.elapsedTime * 10) * 0.1
        marker.scale.setScalar(baseScale * pulse)
      } else {
        // Hovering along triangle edge: cute solid grey center dot + solid grey outer circle
        hoverRing.visible = true
        snapDiamond.visible = false
        dotMat.color.setHex(0x64748b)
        marker.scale.setScalar(baseScale)
      }

      // Update hovered triangle outline + active edge highlight
      triOutlineLine.visible = true
      activeEdgeLine.visible = snap.isEdge

      const tArr = triGeo.attributes.position.array as Float32Array
      const offX = snap.normal.x * 0.0004
      const offY = snap.normal.y * 0.0004
      const offZ = snap.normal.z * 0.0004

      tArr[0] = snap.triA.x + offX; tArr[1] = snap.triA.y + offY; tArr[2] = snap.triA.z + offZ
      tArr[3] = snap.triB.x + offX; tArr[4] = snap.triB.y + offY; tArr[5] = snap.triB.z + offZ
      tArr[6] = snap.triC.x + offX; tArr[7] = snap.triC.y + offY; tArr[8] = snap.triC.z + offZ
      tArr[9] = snap.triA.x + offX; tArr[10] = snap.triA.y + offY; tArr[11] = snap.triA.z + offZ
      triGeo.attributes.position.needsUpdate = true

      const eArr = edgeGeo.attributes.position.array as Float32Array
      eArr[0] = snap.edgeA.x + offX; eArr[1] = snap.edgeA.y + offY; eArr[2] = snap.edgeA.z + offZ
      eArr[3] = snap.edgeB.x + offX; eArr[4] = snap.edgeB.y + offY; eArr[5] = snap.edgeB.z + offZ
      edgeGeo.attributes.position.needsUpdate = true
    } else {
      marker.visible = false
      triOutlineLine.visible = false
      activeEdgeLine.visible = false
    }

    // 2. Update live dragged screen rectangle preview
    if (drag && drag.active && dragFillRef.current) {
      dragBorderLine.visible = true
      dragFillRef.current.visible = true

      const lift = 0.0008
      const ox = drag.origin.x + drag.normal.x * lift
      const oy = drag.origin.y + drag.normal.y * lift
      const oz = drag.origin.z + drag.normal.z * lift

      const ux = drag.uAxis.x * drag.uLen
      const uy = drag.uAxis.y * drag.uLen
      const uz = drag.uAxis.z * drag.uLen

      const vx = drag.vAxis.x * drag.vLen
      const vy = drag.vAxis.y * drag.vLen
      const vz = drag.vAxis.z * drag.vLen

      // 4 corners: C00, C10, C11, C01
      const c0x = ox, c0y = oy, c0z = oz
      const c1x = ox + ux, c1y = oy + uy, c1z = oz + uz
      const c2x = ox + ux + vx, c2y = oy + uy + vy, c2z = oz + uz + vz
      const c3x = ox + vx, c3y = oy + vy, c3z = oz + vz

      const bArr = dragBorderGeo.attributes.position.array as Float32Array
      bArr[0] = c0x; bArr[1] = c0y; bArr[2] = c0z
      bArr[3] = c1x; bArr[4] = c1y; bArr[5] = c1z
      bArr[6] = c2x; bArr[7] = c2y; bArr[8] = c2z
      bArr[9] = c3x; bArr[10] = c3y; bArr[11] = c3z
      bArr[12] = c0x; bArr[13] = c0y; bArr[14] = c0z
      dragBorderGeo.attributes.position.needsUpdate = true

      const fArr = dragFillGeo.attributes.position.array as Float32Array
      fArr[0] = c0x; fArr[1] = c0y; fArr[2] = c0z
      fArr[3] = c1x; fArr[4] = c1y; fArr[5] = c1z
      fArr[6] = c2x; fArr[7] = c2y; fArr[8] = c2z
      fArr[9] = c3x; fArr[10] = c3y; fArr[11] = c3z
      dragFillGeo.attributes.position.needsUpdate = true

      dragBorderMat.color.setHex(drag.endSnappedCorner ? 0xf59e0b : 0x06b6d4)
    } else {
      dragBorderLine.visible = false
      if (dragFillRef.current) dragFillRef.current.visible = false
    }
  })

  return (
    <group>
      {/* Hovered triangle wireframe & active edge */}
      <primitive object={triOutlineLine} />
      <primitive object={activeEdgeLine} />

      {/* Live Dragged Screen Square Preview */}
      <mesh ref={dragFillRef} geometry={dragFillGeo} renderOrder={997}>
        <meshBasicMaterial
          color="#06b6d4"
          transparent
          opacity={0.22}
          side={THREE.DoubleSide}
          depthTest={false}
          depthWrite={false}
        />
      </mesh>
      <primitive object={dragBorderLine} />

      {/* Cute Hover Dot + Outer Ring / Vertex-Snap Diamond Indicator */}
      <group ref={markerGroupRef} renderOrder={999}>
        {/* Solid center dot (grey on edge hover, gold when snapped to vertex corner) */}
        <mesh renderOrder={1000}>
          <circleGeometry args={[0.0052, 24]} />
          <meshBasicMaterial
            ref={centerDotMatRef}
            color="#bcc4d0"
            depthTest={false}
            depthWrite={false}
          />
        </mesh>

        {/* Edge Hover State: Solid grey circle drawn around the dot */}
        <group ref={hoverRingGroupRef}>
          <mesh renderOrder={1000}>
            <ringGeometry args={[0.0115, 0.0145, 32]} />
            <meshBasicMaterial
              color="#64748b"
              side={THREE.DoubleSide}
              depthTest={false}
              depthWrite={false}
            />
          </mesh>
        </group>

        {/* Vertex Corner Snap State: 45-degree cyan diamond + 4 crosshair lock ticks */}
        <group ref={snapDiamondGroupRef} visible={false}>
          <mesh renderOrder={1000}>
            <ringGeometry args={[0.013, 0.0165, 4]} />
            <meshBasicMaterial
              color="#00f5d4"
              side={THREE.DoubleSide}
              depthTest={false}
              depthWrite={false}
            />
          </mesh>
          {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((rot, idx) => (
            <mesh
              key={idx}
              position={[Math.cos(rot) * 0.021, Math.sin(rot) * 0.021, 0]}
              rotation={[0, 0, rot]}
              renderOrder={1000}
            >
              <planeGeometry args={[0.007, 0.0022]} />
              <meshBasicMaterial color="#ffd60a" depthTest={false} depthWrite={false} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  )
}

export function initDragFromSnap(snap: SnapState, drag: DragState): void {
  drag.active = true
  drag.origin.copy(snap.point)
  drag.normal.copy(snap.normal)
  drag.plane.setFromNormalAndCoplanarPoint(snap.normal, snap.point)

  // Construct horizontal uAxis & upward vAxis on the triangle's plane
  if (Math.abs(snap.normal.dot(_worldUp)) > 0.98) {
    drag.uAxis.set(1, 0, 0)
  } else {
    drag.uAxis.crossVectors(_worldUp, snap.normal).normalize()
  }
  drag.vAxis.crossVectors(snap.normal, drag.uAxis).normalize()
  drag.uLen = 0
  drag.vLen = 0
  drag.endSnappedCorner = snap.isCorner
}

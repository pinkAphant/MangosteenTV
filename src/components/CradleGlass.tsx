import { useEffect, useMemo, useRef } from 'react'
import { type ThreeEvent, useThree } from '@react-three/fiber'
import { Plane, Vector3 } from 'three'
import { point, type RainHarp } from '../engine/cradle/harp'
import type { ScreenPlacement } from '../engine/displayCadCompiler'

type Touch = ThreeEvent<PointerEvent>

export function saveHarp(harp: RainHarp) {
  const url = new URL(window.location.href)
  url.searchParams.set('strings', harp.encode())
  window.history.replaceState(window.history.state, '', url)
}

export function CradleGlass({ harp, placement }: { harp: RainHarp; placement: ScreenPlacement }) {
  const canvas = useThree((state) => state.gl.domElement)
  const finger = useRef<number | null>(null)
  const planeRef = useRef<Plane | null>(null)
  const hitRef = useRef<Vector3 | null>(null)
  planeRef.current ??= new Plane()
  hitRef.current ??= new Vector3()

  // Captured R3F events retain the initial UV outside the glass. Intersect
  // the original plane again to keep dragging to the edge of the picture.
  function locate(e: Touch) {
    const plane = planeRef.current!
    const hit = hitRef.current!
    const mesh = e.eventObject
    mesh.getWorldDirection(plane.normal)
    plane.constant = -plane.normal.dot(mesh.getWorldPosition(hit))
    if (e.ray.intersectPlane(plane, hit)) {
      mesh.worldToLocal(hit)
      return point((0.5 + hit.x / placement.sizeX) * 320, (0.5 - hit.y / placement.sizeY) * 240)
    }
    return point(320 * e.uv!.x, 240 * (1 - e.uv!.y))
  }

  useEffect(() => {
    function cancel() {
      harp.cancel()
      finger.current = null
    }
    function undo(e: KeyboardEvent) {
      if (e.key !== 'Backspace' && e.key.toLowerCase() !== 'z') return
      if (e.altKey || e.shiftKey || e.isComposing || e.repeat || document.querySelector('dialog[open]'))
        return
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (harp.undo()) {
        e.preventDefault()
        saveHarp(harp)
      }
    }
    window.addEventListener('blur', cancel)
    window.addEventListener('keydown', undo)
    canvas.addEventListener('pointercancel', cancel)
    return () => {
      cancel()
      window.removeEventListener('blur', cancel)
      window.removeEventListener('keydown', undo)
      canvas.removeEventListener('pointercancel', cancel)
    }
  }, [canvas, harp])

  return (
    <mesh
      onPointerDown={(e) => {
        e.stopPropagation()
        if (e.button !== 0 || finger.current !== null) return
        if (e.uv && e.uv.y < 21 / 240) {
          if (e.uv.x > 0.7) {
            if (!harp.canUndo) harp.pet()
            else if (harp.undo()) saveHarp(harp)
          }
          return
        }
        const target = e.target as Element
        finger.current = e.pointerId
        target.setPointerCapture(e.pointerId)
        harp.begin(locate(e))
      }}
      onPointerMove={(e) => {
        e.stopPropagation()
        if (finger.current === e.pointerId) harp.move(locate(e))
      }}
      onPointerUp={(e) => {
        e.stopPropagation()
        if (finger.current !== e.pointerId) return
        const target = e.target as Element
        finger.current = null
        target.releasePointerCapture(e.pointerId)
        if (harp.end(locate(e))) saveHarp(harp)
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <planeGeometry args={[placement.sizeX, placement.sizeY]} />
      <meshBasicMaterial visible={false} />
    </mesh>
  )
}

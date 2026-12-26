import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { Html } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { ScreenPlacement } from '../engine/displayCadCompiler'
import type { ToolMode } from './StudioBar'
import './screenEditor.css'

type Screen = ScreenPlacement
type Edge = -1 | 0 | 1
const handles = [
  [-1, 1, 'Top left'],
  [0, 1, 'Top'],
  [1, 1, 'Top right'],
  [-1, 0, 'Left'],
  [1, 0, 'Right'],
  [-1, -1, 'Bottom left'],
  [0, -1, 'Bottom'],
  [1, -1, 'Bottom right'],
] as const

const _adjustDelta = new THREE.Vector3()
const _adjustQuat = new THREE.Quaternion()
const _adjustOrigin = new THREE.Vector3()

function adjust(p: Screen, sx: Edge, sy: Edge, dx: number, dy: number): Screen {
  const sizeX = Math.max(0.015, p.sizeX + sx * dx)
  const sizeY = Math.max(0.015, p.sizeY + sy * dy)
  const move = !sx && !sy
  const center = _adjustDelta
    .set(
      move ? dx : (sx * (sizeX - p.sizeX)) / 2,
      move ? dy : (sy * (sizeY - p.sizeY)) / 2,
      0,
    )
    .applyQuaternion(_adjustQuat.set(...p.quaternion))
    .add(_adjustOrigin.set(...p.center))
  return { ...p, sizeX, sizeY, center: [center.x, center.y, center.z] }
}

type Entry = { placement: Screen | null; fit: Screen | null }
export function useScreenEditor() {
  const [mode, setMode] = useState<ToolMode>('orbit')
  const [current, setCurrent] = useState<Entry>({ placement: null, fit: null })
  const [history, setHistory] = useState<Entry[]>([])
  const [error, setError] = useState('')
  const initial = useRef(current)
  const { placement, fit } = current

  function start(next: ToolMode) {
    if (mode === 'orbit') initial.current = current
    setError('')
    setMode(next)
  }
  function change(next: Screen, autoFit = fit) {
    start('adjust')
    if (next !== placement) setHistory((prev) => [...prev.slice(-49), current])
    setCurrent({ placement: next, fit: autoFit })
  }
  function close(cancel = false) {
    if (cancel) setCurrent(initial.current)
    setMode('orbit')
    setHistory([])
    setError('')
  }
  function undo() {
    const previous = history.at(-1)
    if (!previous) return
    setHistory((prev) => prev.slice(0, -1))
    setCurrent(previous)
    start(previous.placement ? 'adjust' : 'pick')
  }
  const reset = useCallback((p: Screen | null) => {
    initial.current = { placement: p, fit: p }
    setCurrent(initial.current)
    setHistory([])
    setMode(p ? 'orbit' : 'pick')
    setError('')
  }, [])
  function nudge(action: 'move' | 'resize', dx: number, dy: number) {
    if (!placement) return
    const step = placement.sizeX / 320
    change(action === 'move' ? adjust(placement, 0, 0, dx * step, dy * step) : {
      ...placement,
      sizeX: Math.max(0.015, placement.sizeX + dx * step),
      sizeY: Math.max(0.015, placement.sizeY + dy * step),
    })
  }
  function depth(step: number) {
    if (placement)
      change({
        ...placement,
        normalOffset: Math.max(-0.02, placement.normalOffset + step * 0.0005),
      })
  }
  useEffect(() => {
    if (mode === 'orbit') return
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') close(true)
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') undo()
      else if (e.ctrlKey || e.metaKey || e.target instanceof HTMLInputElement) return
      else if (mode !== 'adjust' || !placement) return
      else if (
        e.key === 'Enter' &&
        (!(e.target instanceof HTMLButtonElement) || e.target.dataset.edge)
      )
        close()
      else if (['-', '=', '+'].includes(e.key)) depth(e.key === '-' ? -1 : 1)
      else if (['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'].includes(e.key)) {
        const step = (placement.sizeX / 320) * (e.altKey ? 0.25 : 1)
        const dx = e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0
        const dy = e.key === 'ArrowUp' ? step : e.key === 'ArrowDown' ? -step : 0
        const handle = e.target instanceof HTMLElement ? e.target.dataset.edge : undefined
        if (handle) {
          const [sx, sy] = handles[Number(handle)]
          change(adjust(placement, sx, sy, dx, dy))
        } else {
          const scale = placement.sizeX / 320
          nudge(e.shiftKey ? 'resize' : 'move', dx / scale, dy / scale)
        }
      } else return
      e.preventDefault()
      e.stopImmediatePropagation()
    }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  })
  return {
    mode,
    placement,
    fit,
    error,
    setError,
    start,
    close,
    change,
    reset,
    undo,
    canUndo: history.length > 0,
    depth,
    nudge,
  }
}

export function ScreenTools({ editor }: { editor: ReturnType<typeof useScreenEditor> }) {
  const { mode, placement, fit, start, change, close } = editor
  const [precise, setPrecise] = useState(false)
  const editing = mode === 'adjust' && placement
  if (mode === 'orbit') return null
  return (
    <section className="screen-tools" aria-label="Screen area">
      <div className="screen-actions">
        <div className="screen-title" role="status">
          <strong>
            {editing
              ? placement === fit
                ? 'Screen fitted'
                : 'Screen area'
              : mode === 'pick'
                ? 'Pick screen'
                : 'Draw screen'}
          </strong>
          {editing && (
            <span>
              {(placement.sizeX * 1000).toFixed(1)} × {(placement.sizeY * 1000).toFixed(1)} mm
            </span>
          )}
        </div>
        <div className="screen-buttons">
          {editing && fit && (
            <button disabled={placement === fit} onClick={() => change(fit)}>
              Auto-fit
            </button>
          )}
          {mode !== 'pick' && <button onClick={() => start('pick')}>Pick surface</button>}
          {mode !== 'draw' && <button onClick={() => start('draw')}>Draw</button>}
          {editing && (
            <button aria-expanded={precise} onClick={() => setPrecise(!precise)}>
              Fine tune
            </button>
          )}
          {editor.canUndo && <button onClick={editor.undo}>Undo</button>}
          <button className="finish" onClick={() => close(!editing)}>
            {editing ? 'Done' : 'Cancel'}
          </button>
        </div>
      </div>
      {editing && precise ? (
        <div className="screen-precision">
          <span>Depth</span>
          <button aria-label="Decrease depth" onClick={() => editor.depth(-1)}>
            −
          </button>
          <output>{(placement.normalOffset * 1000).toFixed(1)} mm</output>
          <button aria-label="Increase depth" onClick={() => editor.depth(1)}>
            +
          </button>
          <p>Arrows move 1 px. Shift resizes. Alt moves ¼ px.</p>
        </div>
      ) : (
        <p role="status">
          {editor.error ||
            (editing
              ? 'Drag the picture to move it or pull any edge to resize. Esc cancels.'
              : mode === 'pick'
                ? 'Click the glass to fit the whole screen. Drag to rotate the TV.'
                : 'Drag from one corner of the screen to the opposite corner.')}
        </p>
      )}
    </section>
  )
}

// Use a temporary head-on camera while editing. The previous orbit is restored
// on exit. Keep the zoom fixed for an entire drag, even when the image grows.
export function ScreenHandles({
  placement,
  onChange,
  picture,
}: {
  placement: Screen
  onChange: (next: Screen) => void
  picture: React.RefObject<THREE.Group | null>
}) {
  const { width, height } = useThree((s) => s.size)
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const [reference] = useState(placement)
  const focalLength =
    height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.getEffectiveFOV() / 2)))
  const zoom = Math.min(
    (width * 0.76) / reference.sizeX,
    (height * 0.74) / reference.sizeY,
    focalLength / (camera.near * 1.5),
  )
  // Keep R3F's original camera identity: uikit's Fullscreen portal and the
  // raycaster both depend on it when the Studio controls return.
  useLayoutEffect(() => {
    const originalPosition = camera.position.clone()
    const originalRotation = camera.quaternion.clone()
    const distance = focalLength / zoom
    camera.quaternion.set(...reference.quaternion)
    camera.position.set(...reference.center)
    camera.translateZ(distance + placement.normalOffset)
    camera.updateMatrixWorld()
    return () => {
      camera.position.copy(originalPosition)
      camera.quaternion.copy(originalRotation)
      camera.updateMatrixWorld()
    }
  }, [camera, focalLength, placement.normalOffset, reference, zoom])
  const frame = useRef<THREE.Group>(null)
  const drag = useRef<{
    id: number
    x: number
    y: number
    sx: Edge
    sy: Edge
    next: Screen
  } | null>(null)

  useLayoutEffect(() => {
    const group = picture.current
    return () => {
      // Escape or a model switch can unmount an edit during pointer capture.
      if (!drag.current || !group) return
      drag.current = null
      group.scale.set(1, 1, 1)
      group.position.set(...placement.center)
    }
  }, [picture, placement])

  function begin(e: ReactPointerEvent<HTMLElement>, sx: Edge, sy: Edge) {
    if (!e.isPrimary || e.button !== 0 || drag.current) return
    e.stopPropagation()
    e.currentTarget.focus({ preventScroll: true })
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, sx, sy, next: placement }
  }
  function move(e: ReactPointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d || e.pointerId !== d.id || !picture.current) return
    const px = placement.sizeX / 320
    const distance = (v: number) => (e.altKey ? Math.round(v / zoom / px) * px : v / zoom)
    const next = adjust(placement, d.sx, d.sy, distance(e.clientX - d.x), distance(d.y - e.clientY))
    d.next = next
    // Preview in place, without reconciling the scene or pushing undo states on every pointermove.
    picture.current.position.set(...next.center)
    frame.current?.position.set(...next.center)
    picture.current.scale.set(next.sizeX / placement.sizeX, next.sizeY / placement.sizeY, 1)
    e.currentTarget.style.width = next.sizeX * zoom + 'px'
    e.currentTarget.style.height = next.sizeY * zoom + 'px'
  }
  function end(e: ReactPointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    drag.current = null
    picture.current?.scale.set(1, 1, 1)
    picture.current?.position.set(...placement.center)
    frame.current?.position.set(...placement.center)
    e.currentTarget.style.width = placement.sizeX * zoom + 'px'
    e.currentTarget.style.height = placement.sizeY * zoom + 'px'
    if (e.type === 'pointerup' && d.next !== placement) onChange(d.next)
  }

  return (
    <group ref={frame} position={placement.center}>
      <Html center zIndexRange={[4, 3]} eps={0.01}>
        <div
          className="screen-frame"
          tabIndex={0}
          role="group"
          aria-label="Move screen with arrow keys"
          style={{ width: placement.sizeX * zoom, height: placement.sizeY * zoom }}
          onPointerDown={(e) => begin(e, 0, 0)}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          onLostPointerCapture={end}
        >
          {handles.map(([sx, sy, name], i) => (
            <button
              key={name}
              aria-label={name + ' resize handle'}
              data-edge={i}
              onPointerDown={(e) => begin(e, sx, sy)}
              style={{
                left: (sx + 1) * 50 + '%',
                top: (1 - sy) * 50 + '%',
                cursor: !sx
                  ? 'ns-resize'
                  : !sy
                    ? 'ew-resize'
                    : sx === sy
                      ? 'nesw-resize'
                      : 'nwse-resize',
              }}
            />
          ))}
        </div>
      </Html>
    </group>
  )
}

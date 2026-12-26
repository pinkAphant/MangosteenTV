import { useLayoutEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'

export type View = 'watch' | 'picture' | 'studio'

const _center = new THREE.Vector3()
const _size = new THREE.Vector3()
const _offset = new THREE.Vector3()

// Use the front of the cabinet to frame the shot. The far end of the power cord
// is deliberately excluded from the bounds by the display loader.
export function FrameDisplay({ view, box }: { view: View; box: THREE.Box3 }) {
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)
  // Opening the screen editor borrows viewport height and manages its own camera.
  const width = size.width
  const height = view === 'studio' ? window.innerHeight : size.height
  useLayoutEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return
    const halfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    if (view === 'picture') {
      const span = Math.max(0.75, height / width)
      camera.position.set(0, 0, span / (2 * halfFov))
      camera.lookAt(0, 0, 0)
      return
    }
    const center = box.getCenter(_center)
    const boxSize = box.getSize(_size)
    const studio = view === 'studio'
    const logoFitsBesideSet = width - (height - 170) * (boxSize.x / boxSize.y) > 600
    const top = Math.min(height * 0.14, logoFitsBesideSet ? 44 : 78)
    const bottom = Math.min(height * 0.24, 80 + height * 0.03)
    const span = Math.max(
      (boxSize.y * height) / (studio ? height * 0.63 : height - top - bottom),
      (boxSize.x * height) / (width * (studio ? 0.8 : 0.94)),
    )
    const distance = span / (2 * halfFov)
    if (studio) {
      camera.position.set(
        center.x + distance * 0.22,
        center.y + distance * 0.18,
        box.max.z + distance,
      )
      camera.lookAt(center)
    } else {
      center.z = box.max.z
      center.y -= ((bottom - top) * span) / (2 * height)
      camera.position.copy(center).add(_offset.set(0, distance * 0.07, distance))
      camera.lookAt(center)
    }
  }, [view, camera, box, width, height])
  return null
}

export function SideProps({ view, children }: { view: View; children: React.ReactNode }) {
  const room = useThree(({ size }) => size.width > size.height * 1.15)
  if (view === 'picture' || (view === 'watch' && !room)) return null
  return <group>{children}</group>
}

// A low-resolution backdrop drawn once per resize. Its horizon sits behind
// the real 3D table and the windows keep the same lights as the viewport moves.
export function Skyline() {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const canvas = ref.current!
    const draw = () => {
      if (!canvas.clientHeight || !canvas.clientWidth) return
      const h = (canvas.height = 270)
      const w = (canvas.width = Math.round((h * canvas.clientWidth) / canvas.clientHeight))
      const c = canvas.getContext('2d')!
      let seed = 347
      const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
      const sky = c.createLinearGradient(0, 0, 0, 191)
      sky.addColorStop(0, '#392b76')
      sky.addColorStop(0.35, '#8151ac')
      sky.addColorStop(0.68, '#ed82a1')
      sky.addColorStop(0.91, '#ffb175')
      sky.addColorStop(1, '#ffcf88')
      c.fillStyle = sky
      c.fillRect(0, 0, w, h)
      for (let i = 0; i < w / 4; i++) {
        const x = Math.floor(random() * w),
          y = Math.floor(random() * 128)
        c.fillStyle = i % 5 ? '#fce2ff99' : '#fff4b8'
        c.fillRect(x, y, 1, 1)
        if (i % 10 === 0) {
          c.fillRect(x, y - 2, 1, 5)
          c.fillRect(x - 1, y, 3, 1)
        }
      }
      const moon = Math.round(w * 0.885)
      for (let y = -12; y <= 12; y++) {
        const r = Math.round(Math.sqrt(150 - y * y))
        c.fillStyle = '#fff2bb'
        c.fillRect(moon - r, (w < 180 ? 48 : 64) + y, r * 2, 1)
      }
      for (let i = 0; i < w / 32; i++) {
        const x = Math.floor(random() * w),
          y = Math.floor(74 + random() * 80)
        c.fillStyle = '#ffbfd84d'
        c.fillRect(x - 20, y, 42, 2)
        c.fillRect(x - 6, y - 2, 20, 2)
        c.fillRect(x - 3, y - 4, 11, 2)
        c.fillStyle = '#ffd59685'
        c.fillRect(x - 26, y + 2, 54, 1)
      }
      for (const [layer, color] of ['#ad598a', '#643f81', '#302653'].entries()) {
        for (let x = -5; x < w;) {
          const width = Math.floor(8 + random() * 19)
          const y = Math.floor(135 + random() * 29 + layer * 14)
          c.fillStyle = color
          c.fillRect(x, y, width, h - y)
          c.fillRect(x + 2, y - 3, 6, 3)
          if (random() < 0.24) {
            c.fillRect(x + 5, y - 14, 1, 12)
            c.fillStyle = '#ff577e'
            c.fillRect(x + 5, y - 15, 1, 1)
          }
          for (let v = y + 3; v < 207; v += 5) {
            for (let u = x + 2; u < x + width - 2; u += 4) {
              if (random() > 0.32) continue
              c.fillStyle = random() > 0.6 ? '#ffcc83' : '#ffc0c47a'
              c.fillRect(u, v, 2, 2)
            }
          }
          x += width + 1
        }
      }
    }
    const observer = new ResizeObserver(draw)
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [])
  return <canvas className="skyline" aria-hidden ref={ref} />
}

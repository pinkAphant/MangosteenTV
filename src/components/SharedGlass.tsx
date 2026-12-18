import { useLayoutEffect, useRef } from 'react'
import { addAfterEffect, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { glass, mark, session, updateSession } from '../engine/sharedGlass'

function Ring({ who }: { who: 'you' | 'agent' }) {
  const ring = useRef<THREE.Group>(null)
  useFrame(() => {
    const p = glass.marks.get(who)
    const g = ring.current!
    g.visible = !!p && p.channel === glass.channel && performance.now() < p.until
    if (!p || !g.visible) return
    g.position.set(p.x / 320 - .5, .5 - p.y / 240, .0004)
    const r = 10 + 1.5 * Math.sin((p.until - performance.now()) / 130)
    g.scale.set(r / 320, r / 240, 1)
  })
  return (
    <group ref={ring} visible={false}>
      <mesh raycast={() => null}>
        <ringGeometry args={[.66, 1.14, 40]} />
        <meshBasicMaterial color="#25103c" />
      </mesh>
      <mesh position-z={.0001} raycast={() => null}>
        <ringGeometry args={[.78, 1, 40]} />
        <meshBasicMaterial color={who === 'you' ? '#ffda51' : '#5cfff3'} toneMapped={false} />
      </mesh>
    </group>
  )
}

export function SharedGlass({ channel, width, height }: { channel: number; width: number; height: number }) {
  const surface = useRef<THREE.Mesh>(null)
  const { gl, camera } = useThree()
  useLayoutEffect(() => {
    glass.channel = channel
    const canvas = gl.domElement
    // Read after the next render, while the browser still owns a valid
    // drawing buffer. No continuous capture or preserveDrawingBuffer.
    const capture = () => new Promise((resolve, reject) => {
      const timeout = window.setTimeout(() => {
        remove()
        reject(Error('No rendered scene. Bring the TV tab into view.'))
      }, 3000)
      const remove = addAfterEffect(() => {
        remove()
        clearTimeout(timeout)
        if (glass.capture !== capture || !surface.current) {
          reject(Error('Scene changed. Read again.'))
          return
        }
        try {
          const image = document.createElement('canvas')
          const scale = Math.min(1, 800 / Math.max(canvas.width, canvas.height))
          image.width = Math.round(canvas.width * scale)
          image.height = Math.round(canvas.height * scale)
          const ctx = image.getContext('2d')!
          ctx.fillStyle = '#24163f'
          ctx.fillRect(0, 0, image.width, image.height)
          ctx.drawImage(canvas, 0, 0, image.width, image.height)
          function project(x: number, y: number) {
            const p = surface.current!.localToWorld(new THREE.Vector3(x, y, 0)).project(camera)
            return [Math.round((1 + p.x) * image.width / 2), Math.round((1 - p.y) * image.height / 2)]
          }
          resolve({
            channel, jpeg: image.toDataURL('image/jpeg', .86),
            corners: { topLeft: project(-.5, .5), topRight: project(.5, .5),
              bottomLeft: project(-.5, -.5), bottomRight: project(.5, -.5) },
          })
        } catch (error) {
          reject(error)
        }
      })
    })
    glass.capture = capture
    let skipClick = false
    function point(e: MouseEvent) {
      if (e.type === 'click' && skipClick) {
        skipClick = false
        e.stopImmediatePropagation()
        return
      }
      if (e.type !== 'pointerdown') return
      skipClick = false
      if ((!e.altKey && !session.pointing) || e.button !== 0) return
      const b = canvas.getBoundingClientRect()
      const ray = new THREE.Raycaster()
      ray.setFromCamera(new THREE.Vector2(
        2 * (e.clientX - b.left) / b.width - 1, 1 - 2 * (e.clientY - b.top) / b.height,
      ), camera)
      const uv = ray.intersectObject(surface.current!, false)[0]?.uv
      if (!uv) return
      e.stopImmediatePropagation()
      skipClick = true
      mark('you', Math.min(319, Math.floor(uv.x * 320)), Math.min(239, Math.floor((1 - uv.y) * 240)))
      updateSession({ pointing: false })
    }
    canvas.addEventListener('pointerdown', point, true)
    canvas.addEventListener('click', point, true)
    return () => {
      canvas.removeEventListener('pointerdown', point, true)
      canvas.removeEventListener('click', point, true)
      updateSession({ pointing: false })
      glass.capture = null
      glass.channel = -1
      glass.marks.clear()
    }
  }, [channel, gl, camera])
  return (
    <group scale={[width, height, 1]}>
      <mesh ref={surface} visible={false}><planeGeometry /></mesh>
      <Ring who="you" />
      <Ring who="agent" />
    </group>
  )
}

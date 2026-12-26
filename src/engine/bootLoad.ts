import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

export const TV_MODEL_URL = '/Trisotron_32Inch_tv.glb'
const TV_MODEL_BYTES = 12_000_000

export type BootSnapshot = {
  phase: string
  loaded: number
  total: number
  modelReady: boolean
  sceneReady: boolean
  error: string
}

type Listener = () => void

const listeners = new Set<Listener>()

let snapshot: BootSnapshot = {
  phase: 'Tuning in',
  loaded: 0,
  total: TV_MODEL_BYTES,
  modelReady: false,
  sceneReady: false,
  error: '',
}

let modelPromise: Promise<THREE.Group> | null = null

function emit(next: Partial<BootSnapshot>) {
  snapshot = { ...snapshot, ...next }
  for (const listener of listeners) listener()
  paintHtmlBoot()
}

function paintHtmlBoot() {
  const boot = document.getElementById('boot')
  if (!boot) return
  const bar = document.getElementById('boot-bar')
  const status = document.getElementById('boot-status')
  const bytes = document.getElementById('boot-bytes')
  const pct = snapshot.total > 0 ? Math.min(1, snapshot.loaded / snapshot.total) : 0
  if (bar) bar.style.width = `${Math.round(pct * 100)}%`
  if (status) status.textContent = snapshot.error || snapshot.phase
  if (bytes) {
    bytes.textContent = snapshot.error
      ? 'Refresh the page to try again.'
      : `${(snapshot.loaded / 1_000_000).toFixed(1)} MB / ${(snapshot.total / 1_000_000).toFixed(1)} MB`
  }
  boot.dataset.progress = String(Math.round(pct * 100))
  if (snapshot.sceneReady) {
    boot.classList.add('is-done')
    window.setTimeout(() => boot.remove(), 280)
  }
}

export function getBootSnapshot() {
  return snapshot
}

export function subscribeBoot(listener: Listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function markSceneReady() {
  if (snapshot.sceneReady) return
  emit({ sceneReady: true, phase: 'On air', loaded: snapshot.total })
}

async function fetchModel(url: string) {
  emit({ phase: 'Downloading the television', loaded: 0, total: TV_MODEL_BYTES, error: '' })
  const res = await fetch(url)
  if (!res.ok) throw new Error('The television file did not arrive. Refresh to try again.')
  const total = Number(res.headers.get('content-length')) || TV_MODEL_BYTES
  emit({ total })
  if (!res.body) {
    const buf = await res.arrayBuffer()
    emit({ loaded: buf.byteLength, total: buf.byteLength })
    return buf
  }
  const reader = res.body.getReader()
  const chunks: Uint8Array[] = []
  let loaded = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    loaded += value.byteLength
    emit({ loaded, total: Math.max(total, loaded) })
  }
  const out = new Uint8Array(loaded)
  let offset = 0
  for (const chunk of chunks) {
    out.set(chunk, offset)
    offset += chunk.byteLength
  }
  return out.buffer
}

function parseModel(buffer: ArrayBuffer) {
  return new Promise<THREE.Group>((resolve, reject) => {
    new GLTFLoader().parse(buffer, '', (gltf) => resolve(gltf.scene), reject)
  })
}

export function loadTvModel() {
  if (!modelPromise) {
    modelPromise = (async () => {
      try {
        const buffer = await fetchModel(TV_MODEL_URL)
        emit({ phase: 'Warming up the glass', loaded: snapshot.total })
        const scene = await parseModel(buffer)
        emit({ modelReady: true, phase: 'Putting the set on the table' })
        return scene
      } catch (error) {
        const message = error instanceof Error ? error.message : 'The television did not load. Refresh to try again.'
        emit({ error: message, phase: message })
        modelPromise = null
        throw error
      }
    })()
  }
  return modelPromise
}

export function startBootLoad() {
  paintHtmlBoot()
  void loadTvModel()
}

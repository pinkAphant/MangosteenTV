import * as THREE from 'three'
import { drawLab, lab } from '../engine/voiceLab'

// Everything on the puppet channels is drawn into one exact 640x480 (4:3) buffer, text
// included, then pushed through a CRT shader on the glass. No vector text on top.
export const W = 640
export const H = 480
export const SAFE_X = 64 // 10% title-safe margin, because the CRT bends the edges
export const SAFE_Y = 48

export type HudState = {
  title?: { text: string; sub?: string }
  caption: string
  speaker: string
  chyron: string
  muted: boolean
  askSound: boolean
  hint: boolean
  loading: boolean
  writer: string
  lab?: boolean
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const next = line ? line + ' ' + word : word
    if (line && ctx.measureText(next).width > width) {
      lines.push(line)
      line = word
    } else line = next
  }
  if (line) lines.push(line)
  return lines.slice(0, 3)
}

export function drawHud(ctx: CanvasRenderingContext2D, hud: HudState, channelCode: string, clock: number) {
  ctx.clearRect(0, 0, W, H)
  if (hud.lab) {
    drawLab(ctx, hud.caption)
    return
  }
  ctx.textBaseline = 'top'
  const text = (
    s: string, x: number, y: number, size: number, color: string,
    align: CanvasTextAlign = 'left', shadow = true,
  ) => {
    ctx.font = `bold ${size}px "Courier New", monospace`
    ctx.textAlign = align
    if (shadow) {
      ctx.fillStyle = '#000'
      ctx.fillText(s, x + 2, y + 2)
    }
    ctx.fillStyle = color
    ctx.fillText(s, x, y)
  }
  if (hud.title) {
    ctx.fillStyle = '#0b0828'
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#ff9a2e'
    ctx.fillRect(SAFE_X, H / 2 - 66, W - SAFE_X * 2, 4)
    ctx.fillRect(SAFE_X, H / 2 + 46, W - SAFE_X * 2, 4)
    text(hud.title.text, W / 2, H / 2 - 52, 40, '#fff07a', 'center')
    if (hud.title.sub) text(hud.title.sub, W / 2, H / 2 + 10, 20, '#7ef9a9', 'center')
    text(channelCode, SAFE_X, SAFE_Y - 8, 20, '#7ef9a9')
    return
  }
  text(channelCode, SAFE_X, SAFE_Y - 8, 20, '#7ef9a9')
  if (hud.muted) text(hud.askSound ? 'CLICK FOR SOUND' : 'SOUND OFF', W - SAFE_X, SAFE_Y - 8, 16, '#ffda51', 'right')
  if (hud.loading) text('WARMING UP VOICE...', W - SAFE_X, SAFE_Y + 14, 14, '#9ad7ff', 'right')
  if (hud.writer) text(hud.writer, SAFE_X, SAFE_Y + 14, 14, '#9ad7ff')
  if (hud.hint) text('TAP THE GLASS: NEW VOICE', W / 2, SAFE_Y + 36, 16, '#ffda51', 'center')
  if (!hud.caption) return
  ctx.font = 'bold 22px "Courier New", monospace'
  const lines = wrap(ctx, hud.caption, W - SAFE_X * 2 - 16)
  const boxH = lines.length * 26 + 14
  const bottom = H - SAFE_Y
  ctx.fillStyle = 'rgba(8,4,24,.82)'
  ctx.fillRect(SAFE_X, bottom - boxH, W - SAFE_X * 2, boxH)
  lines.forEach((l, i) => text(l, SAFE_X + 8, bottom - boxH + 7 + i * 26, 22, '#ffffff'))
  const tagY = bottom - boxH - 34
  ctx.fillStyle = '#ffb347'
  ctx.fillRect(SAFE_X, tagY, W - SAFE_X * 2, 34)
  // Dark text with no drop shadow, big enough to survive the CRT blur.
  text(hud.speaker, SAFE_X + 8, tagY + 5, 24, '#1b0b2e', 'left', false)
  void clock
}


const sameTitle = (a: HudState['title'], b: HudState['title']) => a?.text === b?.text && a?.sub === b?.sub

// The HUD repaints only when a visible field changed. Each field is compared once per tick,
// and `version` is a plain counter, so the loop allocates nothing (no JSON.stringify).
export interface HudView {
  state: HudState
  version: number
  drawn: number
  labSeen: number
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  texture: THREE.CanvasTexture
  scene: THREE.Scene
  camera: THREE.OrthographicCamera
  dispose: () => void
}

export function patchHud(h: HudView, p: Partial<HudState>) {
  const s = h.state as Record<string, unknown>
  for (const k of Object.keys(p) as (keyof HudState)[]) {
    const next = p[k]
    if (k === 'title' ? sameTitle(h.state.title, next as HudState['title']) : s[k] === next) continue
    s[k] = next
    h.version++
  }
  if (h.state.lab && lab.version !== h.labSeen) {
    h.labSeen = lab.version
    h.version++
  }
}

export function createHud(): HudView {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const texture = new THREE.CanvasTexture(canvas)
  texture.magFilter = texture.minFilter = THREE.NearestFilter
  texture.generateMipmaps = false
  texture.colorSpace = THREE.SRGBColorSpace
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(0, W, H, 0, -1, 1)
  const geometry = new THREE.PlaneGeometry(W, H)
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthTest: false, toneMapped: false })
  const quad = new THREE.Mesh(geometry, material)
  quad.position.set(W / 2, H / 2, 0)
  scene.add(quad)
  return {
    state: { caption: '', speaker: '', chyron: '', muted: true, askSound: true, hint: true, loading: false, writer: '' },
    version: 1, drawn: 0, labSeen: -1,
    canvas, ctx: canvas.getContext('2d')!, texture, scene, camera,
    dispose: () => { geometry.dispose(); material.dispose(); texture.dispose() },
  }
}

export function paintHud(h: HudView, channelCode: string, clock: number) {
  if (h.drawn === h.version) return false
  h.drawn = h.version
  drawHud(h.ctx, h.state, channelCode, clock)
  h.texture.needsUpdate = true
  return true
}

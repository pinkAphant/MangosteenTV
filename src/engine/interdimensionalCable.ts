import { signal } from '@preact/signals-core'
import { RAMBUTAN_BOOT_DURATION_SEC, renderRambutanBoot } from './rambutanBoot'
import { series } from './series'
import type { RainHarp } from './cradle/harp'
import { renderCradle } from './cradle/art'
import { cableAudio } from './cableAudio'

export interface CableChannelSpec {
  id: number
  code: string
  title: string
  fps: number
  width?: number
  label?: string
  isPuppet3d?: boolean
  /** Which guide tab lists it. Anything unmarked is a show. */
  kind?: 'film'
}

export type ConsoleCartridgeId = 'bonk-blaster' | 'long-blind' | 'ward-3am-rpg' | 'cats-cradle'

export const CONSOLE_CARTRIDGES: readonly {
  id: ConsoleCartridgeId
  title: string
}[] = [
  { id: 'bonk-blaster', title: '3:47 BONK BLASTER' },
  { id: 'long-blind', title: 'THE JAM EXPRESS' },
  { id: 'ward-3am-rpg', title: 'NIGHT SHIFT RPG' },
  { id: 'cats-cradle', title: "CAT'S CRADLE FM" },
]

export const consoleCradleActive = signal(false)

export const CABLE_CHANNELS: readonly CableChannelSpec[] = [
  { id: 0, code: 'RF GAME', title: 'RambutanOS', fps: 60 },
  { id: 35, code: 'CH 35', title: 'MANGOSTEEN MATINEE', fps: 24, isPuppet3d: true, kind: 'film' },
  ...series.map(({ title, id }) => ({ id, code: `CH ${id}`, title, fps: 24, isPuppet3d: true })),
]

// Balance long lines at a word boundary while keeping every word inside the width limit.
function drawCaption(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  leading: number,
  columns = 52,
) {
  const width = columns * 5
  if (text.length <= columns) {
    ctx.fillText(text, x, y, width)
    return
  }
  const middle = Math.floor(text.length / 2)
  const before = text.lastIndexOf(' ', middle)
  const after = text.indexOf(' ', middle)
  const split = before < 0 || (after >= 0 && after - middle < middle - before) ? after : before
  if (split < 0) {
    ctx.fillText(text, x, y, width)
    return
  }
  ctx.fillText(text.slice(0, split), x, y, width)
  ctx.fillText(text.slice(split + 1), x, y + leading, width)
}

function drawPostCap(ctx: CanvasRenderingContext2D, y: number) {
  ctx.fillStyle = '#1e40af'
  ctx.fillRect(-18, y - 11, 36, 11)
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(-22, y - 2, 42, 3)
  ctx.fillStyle = '#fde68a'
  ctx.fillRect(-6, y - 10, 12, 7)
  ctx.fillStyle = '#92400e'
  for (let i = 0; i < 3; i++) {
    ctx.fillRect(-6 + i * 2, y - 10 + i, 2, 1)
    ctx.fillRect(4 - i * 2, y - 10 + i, 2, 1)
  }
}

interface ArcadeBolt {
  active: boolean
  x: number
  y: number
}

interface ArcadeTarget {
  active: boolean
  x: number
  y: number
  vx: number
  kind: 'clipboard' | 'sponge' | 'sippy'
}

const arcadeState = {
  phase: 'boot' as 'boot' | 'menu' | 'playing',
  cartIndex: 0,
  bootStartSec: -1,
  bootChimePlayed: false,
  playerX: 160,
  moveLeft: false,
  moveRight: false,
  boosting: false,
  score: 0,
  wave: 1,
  lastStepSec: 0,
  highwayZ: 0,
  rpgCursor: 0,
  rpgBossHp: 9999,
  rpgFlashSec: 0,
  rpgLastAttack: 'THE NIGHT CLERK WANTS EXACT CHANGE.',
  lastBallastSec: 0,
  bolts: Array.from({ length: 8 }, (): ArcadeBolt => ({ active: false, x: 0, y: 0 })),
  targets: Array.from({ length: 7 }, (_, i): ArcadeTarget => ({
    active: true,
    x: 42 + i * 38,
    y: 44 + (i % 2) * 24,
    vx: 44,
    kind: i % 3 === 0 ? 'clipboard' : i % 3 === 1 ? 'sponge' : 'sippy',
  })),
}

function syncCradleFlag(): void {
  consoleCradleActive.value =
    arcadeState.phase === 'playing' &&
    CONSOLE_CARTRIDGES[arcadeState.cartIndex].id === 'cats-cradle'
}

export function cycleConsoleCartridge(direction = 1): string {
  arcadeState.phase = 'menu'
  arcadeState.cartIndex =
    (arcadeState.cartIndex + direction + CONSOLE_CARTRIDGES.length) % CONSOLE_CARTRIDGES.length
  arcadeState.rpgBossHp = 9999
  arcadeState.rpgFlashSec = 0
  syncCradleFlag()
  return CONSOLE_CARTRIDGES[arcadeState.cartIndex].title
}

export function rebootMangosteenConsole(): void {
  arcadeState.phase = 'boot'
  arcadeState.bootStartSec = -1
  arcadeState.bootChimePlayed = false
  resetGame()
  syncCradleFlag()
}

function resetGame(): void {
  arcadeState.rpgCursor = 0
  arcadeState.rpgFlashSec = 0
  arcadeState.score = 0
  arcadeState.wave = 1
  arcadeState.playerX = 160
  arcadeState.highwayZ = 0
  arcadeState.rpgBossHp = 9999
  for (let i = 0; i < arcadeState.bolts.length; i++) arcadeState.bolts[i].active = false
  respawnArcadeWave(1)
}

function respawnArcadeWave(wave: number): void {
  const speed = 42 + Math.min(85, wave * 12)
  for (let i = 0; i < arcadeState.targets.length; i++) {
    const tgt = arcadeState.targets[i]
    tgt.active = true
    tgt.x = 38 + i * 40
    tgt.y = 40 + (i % 2) * 26
    tgt.vx = wave % 2 === 0 ? -speed : speed
    tgt.kind = i % 3 === 0 ? 'clipboard' : i % 3 === 1 ? 'sponge' : 'sippy'
  }
}

const RPG_MOVES = [
  { label: 'BREAD HOOK', msg: 'A BAGEL SWINGS IN FROM THE RAFTERS!' },
  { label: 'STAMP IT', msg: 'THE STAMP IS STUCK TO THE BOSS!' },
  { label: 'JAM FLOOD', msg: 'THE MAIL CART IS STUCK IN JAM!' },
  { label: 'EXPRESS', msg: 'THE PIGEON DELIVERS A LEFT HOOK!' },
] as const

export function consoleStatus() {
  const { phase, score, wave, playerX, rpgCursor, rpgBossHp } = arcadeState
  return {
    phase,
    cartridge: CONSOLE_CARTRIDGES[arcadeState.cartIndex].title,
    score,
    wave,
    playerX,
    rpgCursor,
    rpgBossHp,
  }
}

const held = new Set<string>()
const pulses = new Map<string, number>()

// Releasing a button pulse must never release a held keyboard key.
function pulseButton(key: 'left' | 'right' | 'fire'): void {
  window.clearTimeout(pulses.get(key))
  press(key, true)
  pulses.set(
    key,
    window.setTimeout(() => {
      pulses.delete(key)
      if (!held.has(key)) press(key, false)
    }, 180),
  )
}

export function setArcadeInput(key: 'left' | 'right' | 'fire', down: boolean): void {
  if (down) held.add(key)
  else held.delete(key)
  if (down || !pulses.has(key)) press(key, down)
}

function press(key: 'left' | 'right' | 'fire', down: boolean): void {
  const cartId = CONSOLE_CARTRIDGES[arcadeState.cartIndex].id
  if (key === 'left') {
    arcadeState.moveLeft = down
    if (down && cartId === 'ward-3am-rpg') {
      arcadeState.rpgCursor = (arcadeState.rpgCursor + RPG_MOVES.length - 1) % RPG_MOVES.length
      cableAudio.playButtonTactile(false)
    }
  } else if (key === 'right') {
    arcadeState.moveRight = down
    if (down && cartId === 'ward-3am-rpg') {
      arcadeState.rpgCursor = (arcadeState.rpgCursor + 1) % RPG_MOVES.length
      cableAudio.playButtonTactile(true)
    }
  } else {
    arcadeState.boosting = down
    if (!down) return
    if (cartId === 'ward-3am-rpg') {
      arcadeState.rpgLastAttack = RPG_MOVES[arcadeState.rpgCursor].msg
      arcadeState.rpgFlashSec = 0.45
      arcadeState.rpgBossHp = arcadeState.rpgBossHp <= 2500 ? 9999 : arcadeState.rpgBossHp - 3333
      arcadeState.score += 9999
      cableAudio.playRpgCritBonk()
      return
    }
    for (let i = 0; i < arcadeState.bolts.length; i++) {
      const b = arcadeState.bolts[i]
      if (!b.active) {
        b.active = true
        b.x = arcadeState.playerX
        b.y = 196
        cableAudio.playArcadeLaser()
        break
      }
    }
  }
}

export function consoleButton(action: 'up' | 'down' | 'left' | 'right' | 'fire' | 'menu'): void {
  if (action === 'menu' || arcadeState.phase === 'boot') {
    cableAudio.stopBroadcast()
    arcadeState.phase = 'menu'
    syncCradleFlag()
    if (action === 'menu' || action === 'fire') return
  }
  if (arcadeState.phase === 'playing') {
    if (action === 'up' || action === 'down') {
      arcadeState.phase = 'menu'
      syncCradleFlag()
    } else if (CONSOLE_CARTRIDGES[arcadeState.cartIndex].id === 'cats-cradle') {
      return
    } else {
      pulseButton(action)
      return
    }
  }
  if (action === 'fire') {
    resetGame()
    arcadeState.phase = 'playing'
  } else {
    cycleConsoleCartridge(action === 'up' || action === 'left' ? -1 : 1)
  }
  syncCradleFlag()
  cableAudio.playButtonTactile(true)
}

function renderDeck(ctx: CanvasRenderingContext2D): void {
  ctx.save()
  ctx.fillStyle = '#170e30'
  ctx.fillRect(0, 0, 320, 240)
  ctx.textAlign = 'left'
  ctx.font = 'bold 19px monospace'
  ctx.fillStyle = '#ffde77'
  ctx.fillText('RambutanOS', 21, 35)
  ctx.font = 'bold 10px monospace'
  ctx.fillStyle = '#89ffdc'
  ctx.fillText('RF 03  /  GAME', 216, 33)
  CONSOLE_CARTRIDGES.forEach(({ title }, index) => {
    const y = 48 + index * 37
    const selected = arcadeState.cartIndex === index
    ctx.fillStyle = selected ? '#ffdc71' : '#342550'
    ctx.fillRect(20, y, 280, 31)
    ctx.fillStyle = selected ? '#221335' : '#fff3dc'
    ctx.font = 'bold 12px monospace'
    ctx.fillText(`${selected ? '> ' : '  '}0${index + 1}   ${title}`, 28, y + 20)
  })
  ctx.font = 'bold 11px monospace'
  ctx.fillStyle = '#9df5e2'
  ctx.fillText('ARROWS  SELECT     ENTER / SPACE  PLAY', 26, 207)
  ctx.fillStyle = '#c6aedf'
  ctx.fillText('ESC  BACK TO TV', 26, 225)
  ctx.restore()
}

function renderMangosteenConsoleAndArcade(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  harp: RainHarp | null,
): void {
  if (arcadeState.phase === 'boot') {
    if (arcadeState.bootStartSec < 0 || t < arcadeState.bootStartSec) arcadeState.bootStartSec = t
    const elapsed = t - arcadeState.bootStartSec
    if (!arcadeState.bootChimePlayed && elapsed < 0.2 && cableAudio.isEnabled()) {
      arcadeState.bootChimePlayed = true
      cableAudio.playConsoleColdBoot()
    }
    if (elapsed < RAMBUTAN_BOOT_DURATION_SEC) {
      ctx.save()
      renderRambutanBoot(ctx, w, h, elapsed, {
        kind: 'console',
        title: 'GAME DECK',
        subtitle: 'MANGOSTEEN-128',
        code: 'RF 03',
        accent: '#89ffdc',
      })
      ctx.restore()
      return
    }
    arcadeState.phase = 'menu'
    syncCradleFlag()
  }
  if (arcadeState.phase === 'menu') return renderDeck(ctx)
  const dt = Math.min(0.05, Math.max(0.001, t - arcadeState.lastStepSec))
  arcadeState.lastStepSec = t
  const activeCart = CONSOLE_CARTRIDGES[arcadeState.cartIndex].id

  if (activeCart === 'cats-cradle') {
    if (harp) renderCradle(ctx, harp)
    return
  }
  if (activeCart === 'long-blind') {
    renderJamExpress(ctx, w, h, t, dt)
    return
  }
  if (activeCart === 'ward-3am-rpg') {
    renderNightShiftRpg(ctx, w, h, t, dt)
    return
  }

  if (arcadeState.moveLeft) arcadeState.playerX = Math.max(24, arcadeState.playerX - 175 * dt)
  if (arcadeState.moveRight) arcadeState.playerX = Math.min(w - 24, arcadeState.playerX + 175 * dt)

  let hitEdge = false
  let anyAlive = false
  for (let i = 0; i < arcadeState.targets.length; i++) {
    const tgt = arcadeState.targets[i]
    if (!tgt.active) continue
    anyAlive = true
    tgt.x += tgt.vx * dt
    if (tgt.x < 22 || tgt.x > w - 22) hitEdge = true
  }
  if (hitEdge) {
    for (let i = 0; i < arcadeState.targets.length; i++) {
      const tgt = arcadeState.targets[i]
      tgt.vx = -tgt.vx
      tgt.y = Math.min(156, tgt.y + 8)
    }
  }
  if (!anyAlive) {
    arcadeState.wave++
    respawnArcadeWave(arcadeState.wave)
  }

  for (let i = 0; i < arcadeState.bolts.length; i++) {
    const b = arcadeState.bolts[i]
    if (!b.active) continue
    b.y -= 280 * dt
    if (b.y < 14) {
      b.active = false
      continue
    }
    for (let j = 0; j < arcadeState.targets.length; j++) {
      const tgt = arcadeState.targets[j]
      if (!tgt.active) continue
      if (Math.abs(b.x - tgt.x) < 16 && Math.abs(b.y - tgt.y) < 14) {
        tgt.active = false
        b.active = false
        arcadeState.score += 100
        cableAudio.playArcadeBonk()
        break
      }
    }
  }

  ctx.fillStyle = '#090d1e'
  ctx.fillRect(0, 0, w, h)

  ctx.strokeStyle = '#1e3a8a'
  ctx.lineWidth = 1
  for (let gx = -80; gx <= w + 80; gx += 32) {
    ctx.beginPath()
    ctx.moveTo(160 + (gx - 160) * 0.25, 168)
    ctx.lineTo(gx, h)
    ctx.stroke()
  }

  ctx.fillStyle = '#0f172a'
  ctx.fillRect(0, 0, w, 20)
  ctx.fillStyle = '#4ade80'
  ctx.font = 'bold 10px monospace'
  ctx.fillText(`1UP ${String(arcadeState.score).padStart(6, '0')}`, 10, 14)
  ctx.fillStyle = '#f472b6'
  ctx.fillText(`WAVE ${arcadeState.wave}`, 136, 14)
  ctx.fillStyle = '#38bdf8'
  ctx.fillText('A/D+SPC | C:CART R:BOOT', 176, 14)

  for (let i = 0; i < arcadeState.targets.length; i++) {
    const tgt = arcadeState.targets[i]
    if (!tgt.active) continue
    const tx = Math.round(tgt.x)
    const ty = Math.round(tgt.y)
    if (tgt.kind === 'clipboard') {
      ctx.fillStyle = '#a3e635'
      ctx.fillRect(tx - 10, ty - 11, 20, 22)
      ctx.fillStyle = '#365314'
      ctx.fillRect(tx - 5, ty - 13, 10, 4)
      ctx.fillStyle = '#0f172a'
      ctx.font = 'bold 7px monospace'
      ctx.fillText('PO', tx - 5, ty + 3)
    } else if (tgt.kind === 'sponge') {
      ctx.fillStyle = '#fde047'
      ctx.fillRect(tx - 13, ty - 8, 26, 16)
      ctx.fillStyle = '#ca8a04'
      ctx.fillRect(tx - 8, ty - 4, 4, 4)
      ctx.fillRect(tx + 3, ty + 1, 4, 4)
    } else {
      ctx.fillStyle = '#a855f7'
      ctx.fillRect(tx - 8, ty - 9, 16, 18)
      ctx.fillStyle = '#e9d5ff'
      ctx.fillRect(tx - 10, ty - 11, 20, 4)
    }
  }

  ctx.fillStyle = '#facc15'
  for (let i = 0; i < arcadeState.bolts.length; i++) {
    const b = arcadeState.bolts[i]
    if (!b.active) continue
    ctx.fillRect(Math.round(b.x) - 2, Math.round(b.y) - 8, 4, 12)
  }

  const px = Math.round(arcadeState.playerX)
  ctx.fillStyle = '#e11d48'
  ctx.beginPath()
  ctx.moveTo(px, 190)
  ctx.lineTo(px - 16, 212)
  ctx.lineTo(px + 16, 212)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#38bdf8'
  ctx.fillRect(px - 4, 198, 8, 8)
}

const JAM_STOPS = [
  { name: 'APRICOT', open: true, color: '#f59e0b' },
  { name: 'BLUEBERRY', open: true, color: '#38bdf8' },
  { name: 'RHUBARB', open: true, color: '#fb7185' },
  { name: 'GOOSEBERRY', open: true, color: '#22c55e' },
  { name: 'PINEAPPLE', open: true, color: '#facc15' },
  { name: 'PLUM', open: false, color: '#a855f7' },
  { name: 'TOAST', open: false, color: '#38bdf8' },
  { name: 'MARMALADE', open: false, color: '#eab308' },
] as const

function renderJamExpress(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  dt: number,
): void {
  const speedMps = arcadeState.boosting ? 95 : 52
  arcadeState.highwayZ += speedMps * dt
  if (arcadeState.moveLeft) arcadeState.playerX = Math.max(88, arcadeState.playerX - 135 * dt)
  if (arcadeState.moveRight) arcadeState.playerX = Math.min(w - 88, arcadeState.playerX + 135 * dt)

  ctx.fillStyle = '#1e1b4b'
  ctx.fillRect(0, 0, w, 96)
  ctx.fillStyle = '#312e81'
  ctx.fillRect(0, 62, w, 34)

  ctx.fillStyle = '#fb923c'
  ctx.beginPath()
  ctx.arc(160, 88, 22, Math.PI, 0)
  ctx.fill()

  ctx.fillStyle = '#78350f'
  ctx.fillRect(0, 96, w, h - 96)

  ctx.fillStyle = '#334155'
  ctx.beginPath()
  ctx.moveTo(146, 96)
  ctx.lineTo(174, 96)
  ctx.lineTo(278, h)
  ctx.lineTo(42, h)
  ctx.closePath()
  ctx.fill()

  ctx.strokeStyle = '#f8fafc'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(147, 96)
  ctx.lineTo(48, h)
  ctx.moveTo(173, 96)
  ctx.lineTo(272, h)
  ctx.stroke()

  ctx.fillStyle = '#facc15'
  for (let i = 0; i < 7; i++) {
    const u = (i / 7 + arcadeState.highwayZ * 0.025) % 1
    const p = u * u
    const y = 96 + p * (h - 96)
    const dh = Math.max(2, p * 18)
    const dw = Math.max(1, p * 4)
    ctx.fillRect(160 - dw * 0.5, y, dw, dh)
  }

  const baseSlot = Math.floor(arcadeState.highwayZ / 32)
  for (let k = 4; k >= 0; k--) {
    const slot = baseSlot + k
    const slotZ = (slot + 1) * 32 - arcadeState.highwayZ
    if (slotZ <= 1 || slotZ > 160) continue
    const persp = Math.min(1.15, 22 / slotZ)
    const screenY = 96 + persp * 105
    const roadLeftX = 160 - (14 + persp * 112)
    const bbW = Math.max(16, 62 * persp)
    const bbH = Math.max(11, 38 * persp)
    const bbX = roadLeftX - bbW - 4 * persp
    const bbY = screenY - bbH - 12 * persp
    const stand = JAM_STOPS[slot % JAM_STOPS.length]

    if (stand.open) {
      ctx.fillStyle = 'rgba(245, 158, 11, 0.35)'
      ctx.fillRect(bbX + bbW * 0.38, 18, Math.max(2, bbW * 0.24), screenY - 18)
    }

    ctx.fillStyle = '#64748b'
    ctx.fillRect(bbX + bbW * 0.2, bbY + bbH, Math.max(1, 2 * persp), 12 * persp)
    ctx.fillRect(bbX + bbW * 0.75, bbY + bbH, Math.max(1, 2 * persp), 12 * persp)

    ctx.fillStyle = '#09090b'
    ctx.fillRect(bbX, bbY, bbW, bbH)
    ctx.strokeStyle = stand.open ? '#facc15' : stand.color
    ctx.lineWidth = Math.max(1, 2 * persp)
    ctx.strokeRect(bbX, bbY, bbW, bbH)

    if (persp > 0.36) {
      ctx.fillStyle = '#ffffff'
      ctx.font = `bold ${Math.max(6, Math.round(8 * persp))}px monospace`
      ctx.fillText(`#${slot + 1}`, bbX + 3, bbY + Math.max(7, 10 * persp))
      ctx.fillStyle = stand.color
      ctx.fillText(stand.name, bbX + 3, bbY + Math.max(14, 21 * persp))
      if (stand.open && persp > 0.55) {
        ctx.fillStyle = '#fde047'
        ctx.fillText('OPEN LATE', bbX + 3, bbY + Math.max(21, 32 * persp))
      }
    }
  }

  const cx = Math.round(arcadeState.playerX)
  const cy = 198
  ctx.fillStyle = '#09090b'
  ctx.fillRect(cx - 26, cy - 4, 8, 15)
  ctx.fillRect(cx + 18, cy - 4, 8, 15)
  ctx.fillStyle = '#e11d48'
  ctx.fillRect(cx - 22, cy - 10, 44, 18)
  ctx.fillStyle = '#38bdf8'
  ctx.fillRect(cx - 14, cy - 16, 28, 7)
  ctx.fillStyle = '#fef08a'
  ctx.fillRect(cx - 19, cy - 6, 7, 4)
  ctx.fillRect(cx + 12, cy - 6, 7, 4)
  if (arcadeState.boosting) {
    const flame = 8 + Math.floor((Math.sin(t * 45) * 0.5 + 0.5) * 10)
    ctx.fillStyle = '#38bdf8'
    ctx.fillRect(cx - 11, cy + 8, 6, flame)
    ctx.fillRect(cx + 5, cy + 8, 6, flame)
  }

  ctx.fillStyle = '#020617'
  ctx.fillRect(0, 0, w, 20)
  ctx.fillStyle = '#4ade80'
  ctx.font = 'bold 9px monospace'
  ctx.fillText(`JAM EXPRESS   EXIT ${baseSlot + 1}`, 6, 13)
  ctx.fillStyle = '#fde047'
  ctx.fillText(`${Math.round(speedMps * 2.237)} MPH`, 180, 13)

  ctx.fillStyle = 'rgba(2, 6, 23, 0.82)'
  ctx.fillRect(0, h - 15, w, 15)
  ctx.fillStyle = '#a5f3fc'
  ctx.font = 'bold 8px monospace'
  ctx.fillText('JAM EXPRESS // A/D:LANE  SPACE:ROCKET  C:NEXT CART', 10, h - 5)
}

function renderNightShiftRpg(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  dt: number,
): void {
  arcadeState.rpgFlashSec = Math.max(0, arcadeState.rpgFlashSec - dt)

  if (t - arcadeState.lastBallastSec > 1.4) {
    arcadeState.lastBallastSec = t
    cableAudio.playWardFridgeBallast(1.35)
  }

  const flashHit = arcadeState.rpgFlashSec > 0
  ctx.fillStyle = flashHit ? '#701a75' : '#262912'
  ctx.fillRect(0, 0, w, 132)

  ctx.fillStyle = '#eab308'
  ctx.fillRect(16, 12, 64, 5)
  ctx.fillRect(w - 80, 12, 64, 5)

  ctx.fillStyle = '#14330b'
  ctx.fillRect(0, 132, w, h - 132)
  ctx.fillStyle = '#3f6212'
  for (let y = 132; y < 182; y += 6) {
    const shift = ((y / 6) | 0) % 2 === 0 ? 0 : 6
    for (let x = shift; x < w; x += 12) ctx.fillRect(x, y, 6, 3)
  }

  const bossShake = flashHit ? Math.sin(t * 70) * 7 : Math.sin(t * 2.4) * 2
  ctx.save()
  ctx.translate(166 + bossShake, 88)
  ctx.fillStyle = flashHit ? '#f43f5e' : '#9f7a72'
  ctx.beginPath()
  ctx.moveTo(-66, 56)
  ctx.lineTo(-54, -36)
  ctx.lineTo(0, -56)
  ctx.lineTo(56, -34)
  ctx.lineTo(68, 56)
  ctx.closePath()
  ctx.fill()

  drawPostCap(ctx, -57)
  ctx.fillStyle = '#d6b4ab'
  ctx.fillRect(-20, -57, 40, 26)
  ctx.fillStyle = '#450a0a'
  ctx.fillRect(-13, -40, 26, 6)

  for (const b of [
    { x: -44, y: -24, t1: 'AIR', t2: 'MAIL' },
    { x: 12, y: -24, t1: 'THIS END', t2: 'UP' },
    { x: -38, y: 8, t1: 'FRAGILE', t2: 'CRUST' },
    { x: 14, y: 8, t1: 'POSTAGE', t2: 'DUE' },
  ]) {
    ctx.fillStyle = '#d6d3d1'
    ctx.fillRect(b.x, b.y, 34, 26)
    ctx.strokeStyle = '#57534e'
    ctx.strokeRect(b.x, b.y, 34, 26)
    ctx.fillStyle = '#0f172a'
    ctx.font = 'bold 6px monospace'
    ctx.fillText(b.t1, b.x + 2, b.y + 10)
    ctx.fillText(b.t2, b.x + 2, b.y + 19)
  }

  ctx.fillStyle = '#f472b6'
  ctx.fillRect(-78, 12, 34, 26)
  ctx.fillStyle = '#09090b'
  ctx.fillRect(-75, 15, 28, 16)
  ctx.fillStyle = '#f8fafc'
  ctx.font = '5px monospace'
  ctx.fillText('Parcel', -73, 22)
  ctx.fillText('missing', -74, 28)

  ctx.fillStyle = '#ec4899'
  ctx.fillRect(46, 10, 28, 6)
  ctx.fillStyle = '#f1f5f9'
  ctx.fillRect(48, 16, 24, 26)
  ctx.fillStyle = '#0f172a'
  ctx.font = 'bold 6px monospace'
  ctx.fillText('DECAF', 50, 28)
  ctx.fillText(':)', 56, 36)
  ctx.restore()

  if (flashHit) {
    ctx.fillStyle = '#fde047'
    ctx.font = 'bold 16px monospace'
    ctx.fillText('9,999 CRITICAL!!', 92, 46)
  }

  ctx.fillStyle = '#ef4444'
  ctx.font = 'bold 7px monospace'
  ctx.fillText('NIGHT WINDOW OPEN', 104, 11)

  ctx.fillStyle = '#070b24'
  ctx.fillRect(6, 172, 112, 62)
  ctx.strokeStyle = '#94a3b8'
  ctx.lineWidth = 2
  ctx.strokeRect(6, 172, 112, 62)

  ctx.font = 'bold 8px monospace'
  for (let i = 0; i < RPG_MOVES.length; i++) {
    const sel = arcadeState.rpgCursor === i
    ctx.fillStyle = sel ? '#fde047' : '#e2e8f0'
    ctx.fillText(`${sel ? '>' : ' '} ${RPG_MOVES[i].label}`, 11, 185 + i * 12)
  }

  ctx.fillStyle = '#070b24'
  ctx.fillRect(124, 172, w - 130, 62)
  ctx.strokeRect(124, 172, w - 130, 62)
  ctx.fillStyle = '#86efac'
  ctx.font = 'bold 8px monospace'
  ctx.fillText(`BOSS HP: ${arcadeState.rpgBossHp}/9999`, 130, 185)
  ctx.fillStyle = '#f8fafc'
  drawCaption(ctx, arcadeState.rpgLastAttack, 130, 201, 12, 34)
  ctx.fillStyle = '#38bdf8'
  ctx.font = '7px monospace'
  ctx.fillText('A/D:SELECT  SPACE:BONK  C:CART', 130, 227)
}

export function renderCableBroadcastFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  broadcastTimeSec: number,
  harp: RainHarp | null,
): void {
  renderMangosteenConsoleAndArcade(ctx, w, h, broadcastTimeSec, harp)
  ctx.save()
  ctx.scale(w / 320, h / 240)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)'
  for (let y = 0; y < 240; y += 2) ctx.fillRect(0, y, 320, 1)
  ctx.restore()
}

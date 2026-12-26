/* Adapted from RambutanOS/src/os/rambutanBoot.ts
MIT License

Copyright (c) 2026 Nat Howard

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
/**
 * Reusable 1-2-3 Act Rambutan OS Cold-Boot BIOS sequence + WebAudio synthesizer.
 * Designed identically for both arcade cabinets and home TV consoles (e.g. MangosteenTV).
 */

export type RambutanTargetKind = 'arcade' | 'console'

export interface RambutanBootMeta {
  title: string
  subtitle: string
  code: string
  accent: string
  kind?: RambutanTargetKind
}

export const RAMBUTAN_BOOT_DURATION_SEC = 2.35

const ROSETTE_COLORS = [
  '#fb7185',
  '#fbbf24',
  '#4ade80',
  '#38bdf8',
  '#818cf8',
  '#e879f9',
] as const

export function playRambutanBootChime(ctx: AudioContext, schedule: (osc: OscillatorNode, start: number, end: number) => void) {
  const now = ctx.currentTime
  const master = ctx.createGain()
  master.gain.setValueAtTime(0.085, now)
  master.connect(ctx.destination)

  // Act 1 (0.00 -> 1.25s): Bb1 phosphor hum + rising quartal glass bells
  const humOsc = ctx.createOscillator()
  const humGain = ctx.createGain()
  humOsc.type = 'triangle'
  humOsc.frequency.setValueAtTime(58.27, now)
  humOsc.frequency.exponentialRampToValueAtTime(73.42, now + 1.25)
  humGain.gain.setValueAtTime(0.001, now)
  humGain.gain.linearRampToValueAtTime(0.35, now + 0.18)
  humGain.gain.exponentialRampToValueAtTime(0.001, now + 1.26)
  humOsc.connect(humGain).connect(master)
  schedule(humOsc, now, now + 1.28)

  const bells = [293.66, 392.0, 440.0, 523.25, 659.25, 783.99]
  for (let i = 0; i < bells.length; i++) {
    const t0 = now + 0.08 + i * 0.19
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(bells[i]!, t0)
    g.gain.setValueAtTime(0.001, t0)
    g.gain.linearRampToValueAtTime(0.22, t0 + 0.015)
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24)
    osc.connect(g).connect(master)
    schedule(osc, t0, t0 + 0.26)
  }

  // Act 2 (1.26 -> 1.44s): cold-air vacuum poise silence
  // Act 3 (1.44 -> 2.30s): D1 punch + shimmering Dmaj9(#11) lock ("ZOP!")
  const zop = now + 1.44
  const lockChord = [73.42, 293.66, 369.99, 440.0, 554.37, 659.25, 830.61]
  for (let i = 0; i < lockChord.length; i++) {
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = i === 0 ? 'triangle' : 'sine'
    osc.frequency.setValueAtTime(lockChord[i]!, zop)
    g.gain.setValueAtTime(0.001, zop)
    g.gain.linearRampToValueAtTime(i === 0 ? 0.42 : 0.16, zop + 0.025)
    g.gain.exponentialRampToValueAtTime(0.001, zop + 0.85)
    osc.connect(g).connect(master)
    schedule(osc, zop, zop + 0.88)
  }
}

function evalCubicBezier(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number,
  u: number,
): [number, number] {
  const m = 1 - u
  const m2 = m * m
  const u2 = u * u
  return [
    m2 * m * x0 + 3 * m2 * u * x1 + 3 * m * u2 * x2 + u2 * u * x3,
    m2 * m * y0 + 3 * m2 * u * y1 + 3 * m * u2 * y2 + u2 * u * y3,
  ]
}

function emblemSnap(x: number): number {
  const t = Math.max(0, Math.min(1, x))
  if (t <= 0 || t >= 1) return t
  return 1 - Math.pow(2, -11 * t) * Math.cos(t * Math.PI * 3.5)
}

/**
 * Renders Act 1 -> Act 2 -> Act 3 Rambutan OS BIOS screen into any 2D canvas.
 *  - Act 1 (0..56%): Twin neon comets trace 2:47 & 4:47 cusp-to-cleft lobes + POST checks.
 *  - Act 2 (56..64%): Vacuum freeze lock as comets fuse at top cleft.
 *  - Act 3 (64..100%): "ZOP!" shockwave + 6-petal rosette crown + cartridge handoff.
 */
export function renderRambutanBoot(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  elapsedSec: number,
  meta: RambutanBootMeta,
  durationSec = RAMBUTAN_BOOT_DURATION_SEC,
): void {
  const bt = Math.max(0, Math.min(durationSec, elapsedSec))
  const u = bt / Math.max(0.01, durationSec)

  ctx.fillStyle = '#050816'
  ctx.fillRect(0, 0, w, h)

  // Subtle BIOS diagnostic grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)'
  ctx.lineWidth = 1
  for (let gx = 0; gx < w; gx += 24) {
    ctx.beginPath()
    ctx.moveTo(gx, 0)
    ctx.lineTo(gx, h)
    ctx.stroke()
  }
  for (let gy = 0; gy < h; gy += 24) {
    ctx.beginPath()
    ctx.moveTo(0, gy)
    ctx.lineTo(w, gy)
    ctx.stroke()
  }

  const cx = w * 0.5
  const cy = h * 0.44
  const R = Math.min(w, h) * 0.24

  // Phosphor crest target ring
  const ringAlpha = Math.min(0.45, u * 0.9)
  ctx.strokeStyle = `rgba(148, 163, 184, ${ringAlpha.toFixed(2)})`
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.arc(cx, cy, R, 0, Math.PI * 2)
  ctx.stroke()

  // Act 1 -> Act 2 comet trajectories (0 -> 0.56 normalized progress)
  const cuspX = cx
  const cuspY = cy + R * 1.24
  const cleftX = cx
  const cleftY = cy - R * 0.72
  const uTravel = Math.max(0, Math.min(1, u / 0.56))

  let tipA: [number, number] = [cuspX, cuspY]
  let tipB: [number, number] = [cuspX, cuspY]

  ctx.lineWidth = 3
  for (let side = 0; side < 2; side++) {
    const sgn = side === 0 ? -1 : 1
    ctx.beginPath()
    const steps = 28
    for (let s = 0; s <= steps; s++) {
      const su = (s / steps) * uTravel
      const pt =
        su < 0.5
          ? evalCubicBezier(
              cuspX,
              cuspY,
              cx + sgn * R * 0.52,
              cy + R * 0.86,
              cx + sgn * R * 1.38,
              cy + R * 0.14,
              cx + sgn * R * 1.06,
              cy - R * 0.74,
              su * 2,
            )
          : evalCubicBezier(
              cx + sgn * R * 1.06,
              cy - R * 0.74,
              cx + sgn * R * 0.86,
              cy - R * 1.34,
              cx + sgn * R * 0.22,
              cy - R * 1.22,
              cleftX,
              cleftY,
              (su - 0.5) * 2,
            )
      if (s === 0) ctx.moveTo(pt[0], pt[1])
      else ctx.lineTo(pt[0], pt[1])
      if (s === steps) {
        if (side === 0) tipA = pt
        else tipB = pt
      }
    }
    ctx.strokeStyle = side === 0 ? '#38bdf8' : uTravel > 0.48 ? '#c084fc' : '#4ade80'
    ctx.stroke()
  }

  // Top BIOS POST header
  const shortKind = meta.kind === 'console' ? 'TV BIOS' : 'ARCADE'
  ctx.font = 'bold 8px monospace'
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'
  ctx.fillStyle = '#94a3b8'
  ctx.fillText(`RAMBUTAN OS // ${shortKind}`, 10, 17)
  ctx.textAlign = 'right'
  ctx.fillStyle = meta.accent
  ctx.fillText(`SLOT ${meta.code}`, w - 10, 17)

  if (u < 0.64) {
    ctx.fillStyle = '#e0f2fe'
    ctx.beginPath()
    ctx.arc(tipA[0], tipA[1], 4, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#f3e8ff'
    ctx.beginPath()
    ctx.arc(tipB[0], tipB[1], 4, 0, Math.PI * 2)
    ctx.fill()

    ctx.textAlign = 'center'
    ctx.fillStyle = u < 0.56 ? '#38bdf8' : '#fef08a'
    ctx.font = 'bold 10px monospace'
    ctx.fillText(
      u < 0.56 ? 'ACT 1 // MEM CHECK 640K OK' : 'ACT 2 // VACUUM LOCK',
      cx,
      h - 54,
    )
    ctx.fillStyle = '#cbd5e1'
    ctx.font = '9px monospace'
    ctx.fillText(meta.title, cx, h - 36)
  } else {
    // Act 3 ("ZOP!") 6-petal rosette snap + shockwave
    const act3U = (u - 0.64) / 0.36
    const snap = emblemSnap(Math.min(1, act3U * 1.45))

    if (act3U < 0.85) {
      const waveU = act3U / 0.85
      ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - waveU).toFixed(2)})`
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(cleftX, cleftY, 5 + waveU * R * 1.15, 0, Math.PI * 2)
      ctx.stroke()
    }

    ctx.save()
    ctx.translate(cleftX, cleftY)
    ctx.rotate((1 - snap) * 1.35 + act3U * 0.45)
    ctx.scale(snap, snap)
    for (let p = 0; p < 6; p++) {
      const ang = (p / 6) * Math.PI * 2
      ctx.strokeStyle = ROSETTE_COLORS[p]!
      ctx.lineWidth = 2.6
      ctx.beginPath()
      ctx.arc(Math.cos(ang) * 9, Math.sin(ang) * 9, 7.5, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()

    ctx.textAlign = 'center'
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 18px monospace'
    ctx.fillText('RAMBUTAN OS', cx, cy + 6)

    ctx.fillStyle = meta.accent
    ctx.font = 'bold 10px monospace'
    ctx.fillText(`ACT 3 // BOOTING ${meta.title}`, cx, cy + 26)

    ctx.fillStyle = '#e2e8f0'
    ctx.font = '9px monospace'
    ctx.fillText(meta.subtitle, cx, h - 54)
    ctx.fillStyle = '#64748b'
    ctx.fillText('LICENSED BY RAMBUTAN WORKS', cx, h - 34)
  }

  // Footer skip hint
  ctx.textAlign = 'center'
  ctx.fillStyle = '#64748b'
  ctx.font = '8px monospace'
  ctx.fillText('SPACE: SKIP BIOS   TV: RETURN TO CABLE', cx, h - 14)
}

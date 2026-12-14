// Zero-allocation Tiny Multi-Head Self-Attention + Fourier CPPN ("Ant-47 Micro-Transformer")
// Prompted directly by Strange Time & Fruits phrases from ../Ant2:
//   - "3:47 MANGOSTEEN EQUATOR FRACTURE // 6 CLOVES Dmaj9(#11)"
//   - "3AM RAMBUTAN HORIZON // 2200 CHARTREUSE SPINTERNS"
//   - "4:17 AM KITCHEN BALLAST // 38F HACHIYA PERSIMMON LANTERN"
//   - "4:47 CYBERNETIC ANT // KIWANO HOPF HOLONOMY LOCK"
//   - "2:47 PUNICA VORONOI // LYCHEE NACRE HYDROSTATIC SNAP"
//
// Mathematical Architecture (100% deterministic Float32 linear algebra, zero GC in useFrame):
// 1. Tokenizes each prompt into N <= 8 subword/semantic tokens -> deterministic R^16 sinusoidal +
//    FNV-1a unit-norm embeddings X in R^{N x 16}.
// 2. Projects Q = X W_Q, K = X W_K, V = X W_V across H = 4 attention heads (d_k = 4 per head):
//      Head 0: Radial Symmetry & Dihedral Fold (C_6 / D_12 / Voronoi lobes)
//      Head 1: Spintern / Pericarp Curl & Hopf Torus Frequency
//      Head 2: Chromatic Pericarp-to-Aril Phase & Bayer RGB555 Palette
//      Head 3: Temporal Ballast Beat (58.27 Hz Bb1 / 38F Vacuum Pinch / HydroSnap)
// 3. Computes true scaled dot-product attention A_h = softmax((Q_h K_h^T) / sqrt(d_k)) in R^{N x N}
//    (visualized live on the CRT HUD as a 4-head attention heatmap!) and pools the attended context
//    vector z in R^16 to modulate a 2-layer SIREN/CPPN neural field over a low-res 64x48 RGB555 buffer,
//    composited with optional Nano-Banana low-res dithered fruit broadcast plates when loaded!

export interface FruitTimePromptSpec {
  id: string
  timeTag: string
  fruitTitle: string
  prompt: string
  voiceLine: string
  /** Canonical dihedral order (6 = Mangosteen cloves, 12 = Rambutan spinterns, 8 = Kiwano star, 5 = Hachiya calyx) */
  symmetryOrder: number
  /** Atlas quadrant [col, row] in /fruits-and-times-atlas.png (0..1, 0..1) or -1 for bumper */
  atlasQuad: readonly [number, number] | null
  rindRgb: readonly [number, number, number]
  coreRgb: readonly [number, number, number]
  accentRgb: readonly [number, number, number]
}

export const STRANGE_TIME_FRUIT_PROMPTS: readonly FruitTimePromptSpec[] = [
  {
    id: 'mangosteen-347',
    timeTag: '3:47',
    fruitTitle: 'MANGOSTEEN EQUATOR FRACTURE',
    prompt: '3:47 mangosteen tannic pericarp fracture six pearlescent cloves dmaj9',
    voiceLine:
      'THREE FORTY SEVEN! THUMB PRESS EQUATORIAL SHEAR! SIX HYDROSTATIC CLOVES LOCK IN D MAJOR NINE!',
    symmetryOrder: 6,
    atlasQuad: [0, 0],
    rindRgb: [92, 14, 44],
    coreRgb: [246, 252, 255],
    accentRgb: [255, 107, 53],
  },
  {
    id: 'rambutan-3am',
    timeTag: '3AM',
    fruitTitle: '3AM RAMBUTAN SPINTERN HORIZON',
    prompt: '3AM scarlet rambutan chartreuse spintern whip opalescent nacre pearl',
    voiceLine:
      'THREE A M RAMBUTAN HORIZON! TWENTY TWO HUNDRED CHARTREUSE SPINTERNS CRACK OPEN TO PURE NACRE!',
    symmetryOrder: 12,
    atlasQuad: [1, 0],
    rindRgb: [235, 22, 74],
    coreRgb: [218, 248, 255],
    accentRgb: [200, 255, 42],
  },
  {
    id: 'hachiya-417',
    timeTag: '4:17 AM',
    fruitTitle: '4:17 AM HACHIYA & KIWANO FRIDGE',
    prompt: '4:17AM 38F fridge ballast b-flat hum hachiya persimmon lantern kiwano horn',
    voiceLine:
      'FOUR SEVENTEEN A M! THIRTY EIGHT DEGREE FRIDGE SEAL POPS! HACHIYA LANTERN MEETS B FLAT BALLAST!',
    symmetryOrder: 8,
    atlasQuad: [0, 1],
    rindRgb: [255, 115, 28],
    coreRgb: [255, 234, 138],
    accentRgb: [0, 245, 212],
  },
  {
    id: 'cyber-ant-447',
    timeTag: '4:47',
    fruitTitle: '4:47 CYBERNETIC ANT HOLONOMY',
    prompt: '4:47 cybernetic ant liquid mercury rosensweig hopf fibration bishop wire',
    voiceLine:
      'FOUR FORTY SEVEN CRACK! CYBERNETIC ANT RIDES EIGHTEEN COIL BISHOP TELEPHONE WIRE TO EIGEN LOCK!',
    symmetryOrder: 6,
    atlasQuad: [1, 1],
    rindRgb: [14, 165, 233],
    coreRgb: [240, 253, 250],
    accentRgb: [255, 42, 133],
  },
  {
    id: 'punica-247',
    timeTag: '2:47',
    fruitTitle: '2:47 PUNICA VORONOI & LYCHEE',
    prompt: '2:47 punica pomegranate voronoi ruby arils lychee nacreous slip vacuum',
    voiceLine:
      'TWO FORTY SEVEN SINE WAVE! RUBY VORONOI CELLS HOLD ONE HUNDRED FIFTY MILLISECONDS OF VACUUM!',
    symmetryOrder: 7,
    atlasQuad: null,
    rindRgb: [190, 18, 60],
    coreRgb: [255, 209, 102],
    accentRgb: [76, 201, 240],
  },
]

const D_MODEL = 16
const NUM_HEADS = 4
const D_HEAD = 4 // NUM_HEADS * D_HEAD === D_MODEL
const MAX_TOKENS = 8

// Low-res 64x48 Bayer-dithered RGB555 latent fruit buffer (zero allocations per frame)
export const FRUIT_LATENT_W = 64
export const FRUIT_LATENT_H = 48

const fruitCanvas =
  typeof document !== 'undefined' ? document.createElement('canvas') : null
if (fruitCanvas) {
  fruitCanvas.width = FRUIT_LATENT_W
  fruitCanvas.height = FRUIT_LATENT_H
}
const fruitCtx = fruitCanvas ? fruitCanvas.getContext('2d') : null
const fruitImg = fruitCtx ? fruitCtx.createImageData(FRUIT_LATENT_W, FRUIT_LATENT_H) : null

// Optional low-res quantized sprite plates loaded from /fruits-and-times-atlas.png and /ant-holonomy-bumper.png
const atlasQuadPixels: (Uint8ClampedArray | null)[] = [null, null, null, null]
let bumperPixels: Uint8ClampedArray | null = null
let platesInitialized = false

function quantizeImageRegionToLowRes(
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
): Uint8ClampedArray | null {
  if (typeof document === 'undefined') return null
  const tmp = document.createElement('canvas')
  tmp.width = FRUIT_LATENT_W
  tmp.height = FRUIT_LATENT_H
  const tctx = tmp.getContext('2d')
  if (!tctx) return null
  tctx.imageSmoothingEnabled = false
  tctx.drawImage(img, sx, sy, sw, sh, 0, 0, FRUIT_LATENT_W, FRUIT_LATENT_H)
  const raw = tctx.getImageData(0, 0, FRUIT_LATENT_W, FRUIT_LATENT_H).data
  // Crunch directly to authentic 15-bit PSX RGB555 + 4x4 Bayer ordered dither
  const out = new Uint8ClampedArray(raw.length)
  for (let y = 0; y < FRUIT_LATENT_H; y++) {
    for (let x = 0; x < FRUIT_LATENT_W; x++) {
      const i = (y * FRUIT_LATENT_W + x) * 4
      const bayer = BAYER_4X4[(y & 3) * 4 + (x & 3)] - 7.5
      const r = Math.max(0, Math.min(255, raw[i] + bayer * 1.6))
      const g = Math.max(0, Math.min(255, raw[i + 1] + bayer * 1.6))
      const b = Math.max(0, Math.min(255, raw[i + 2] + bayer * 1.6))
      out[i] = (r >> 3) << 3
      out[i + 1] = (g >> 3) << 3
      out[i + 2] = (b >> 3) << 3
      out[i + 3] = 255
    }
  }
  return out
}

function ensureLowResFruitPlatesLoaded(): void {
  if (platesInitialized || typeof Image === 'undefined') return
  platesInitialized = true

  const atlasImg = new Image()
  atlasImg.crossOrigin = 'anonymous'
  atlasImg.onload = () => {
    const hw = Math.floor(atlasImg.naturalWidth / 2)
    const hh = Math.floor(atlasImg.naturalHeight / 2)
    if (hw > 0 && hh > 0) {
      atlasQuadPixels[0] = quantizeImageRegionToLowRes(atlasImg, 0, 0, hw, hh)
      atlasQuadPixels[1] = quantizeImageRegionToLowRes(atlasImg, hw, 0, hw, hh)
      atlasQuadPixels[2] = quantizeImageRegionToLowRes(atlasImg, 0, hh, hw, hh)
      atlasQuadPixels[3] = quantizeImageRegionToLowRes(atlasImg, hw, hh, hw, hh)
    }
  }
  atlasImg.src = '/fruits-and-times-atlas.png'

  const bumpImg = new Image()
  bumpImg.crossOrigin = 'anonymous'
  bumpImg.onload = () => {
    if (bumpImg.naturalWidth > 0 && bumpImg.naturalHeight > 0) {
      bumperPixels = quantizeImageRegionToLowRes(
        bumpImg,
        0,
        0,
        bumpImg.naturalWidth,
        bumpImg.naturalHeight,
      )
    }
  }
  bumpImg.src = '/ant-holonomy-bumper.png'
}

const BAYER_4X4 = new Float32Array([
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
])

function fnv1a32(str: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

// Deterministic weight matrices W_Q, W_K, W_V in R^{16 x 16} initialized once via orthogonal-like trig basis
const W_Q = new Float32Array(D_MODEL * D_MODEL)
const W_K = new Float32Array(D_MODEL * D_MODEL)
const W_V = new Float32Array(D_MODEL * D_MODEL)

;(function initMiniTransformerWeights() {
  const scale = 1 / Math.sqrt(D_MODEL)
  for (let r = 0; r < D_MODEL; r++) {
    for (let c = 0; c < D_MODEL; c++) {
      const idx = r * D_MODEL + c
      W_Q[idx] = Math.sin((r + 1) * (c + 1.37) * 0.71) * scale * 1.6
      W_K[idx] = Math.cos((r + 1.23) * (c + 1) * 0.83) * scale * 1.6
      W_V[idx] = Math.sin((r + 0.5) * (c + 2.1) * 1.13 + 0.4) * scale * 1.4
    }
  }
})()

export interface CompiledPromptAttention {
  tokens: string[]
  tokenCount: number
  /** 4 heads x (MAX_TOKENS x MAX_TOKENS) attention weights in [0, 1] */
  attnMaps: Float32Array
  /** Pooled 16-D context latent z from multi-head self-attention */
  contextLatent: Float32Array
}

const compiledCache = new Map<string, CompiledPromptAttention>()

// Scratch buffers for zero-alloc forward pass
const X_BUF = new Float32Array(MAX_TOKENS * D_MODEL)
const Q_BUF = new Float32Array(MAX_TOKENS * D_MODEL)
const K_BUF = new Float32Array(MAX_TOKENS * D_MODEL)
const V_BUF = new Float32Array(MAX_TOKENS * D_MODEL)
const SCORES_BUF = new Float32Array(MAX_TOKENS)

export function evaluateMiniAttentionPrompt(prompt: string): CompiledPromptAttention {
  const cached = compiledCache.get(prompt)
  if (cached) return cached

  const rawWords = prompt
    .trim()
    .split(/\s+/)
    .slice(0, MAX_TOKENS)
  const n = Math.max(1, rawWords.length)

  // 1. Token + Positional Embedding X in R^{n x 16}
  X_BUF.fill(0)
  for (let t = 0; t < n; t++) {
    const word = rawWords[t].toLowerCase()
    const h = fnv1a32(word)
    let normSq = 0
    for (let d = 0; d < D_MODEL; d++) {
      const hashPhase = (((h >>> ((d * 3) & 24)) & 255) / 255) * Math.PI * 2
      const posFreq = (t + 1) / Math.pow(100, (2 * Math.floor(d / 2)) / D_MODEL)
      const pe = d % 2 === 0 ? Math.sin(posFreq) : Math.cos(posFreq)
      const val = Math.sin(hashPhase + d * 0.6180339) * 0.75 + pe * 0.35
      X_BUF[t * D_MODEL + d] = val
      normSq += val * val
    }
    const invNorm = 1 / Math.max(1e-5, Math.sqrt(normSq))
    for (let d = 0; d < D_MODEL; d++) {
      X_BUF[t * D_MODEL + d] *= invNorm
    }
  }

  // 2. Linear projections Q = X W_Q, K = X W_K, V = X W_V
  for (let t = 0; t < n; t++) {
    for (let c = 0; c < D_MODEL; c++) {
      let sq = 0
      let sk = 0
      let sv = 0
      for (let k = 0; k < D_MODEL; k++) {
        const x = X_BUF[t * D_MODEL + k]
        const wIdx = k * D_MODEL + c
        sq += x * W_Q[wIdx]
        sk += x * W_K[wIdx]
        sv += x * W_V[wIdx]
      }
      Q_BUF[t * D_MODEL + c] = sq
      K_BUF[t * D_MODEL + c] = sk
      V_BUF[t * D_MODEL + c] = sv
    }
  }

  // 3. Multi-Head Scaled Dot-Product Self-Attention (H = 4, d_k = 4)
  const attnMaps = new Float32Array(NUM_HEADS * MAX_TOKENS * MAX_TOKENS)
  const contextLatent = new Float32Array(D_MODEL)
  const invSqrtDk = 1 / Math.sqrt(D_HEAD)

  for (let h = 0; h < NUM_HEADS; h++) {
    const headOffset = h * D_HEAD
    for (let i = 0; i < n; i++) {
      let maxScore = -1e9
      for (let j = 0; j < n; j++) {
        let dot = 0
        for (let d = 0; d < D_HEAD; d++) {
          dot +=
            Q_BUF[i * D_MODEL + headOffset + d] *
            K_BUF[j * D_MODEL + headOffset + d]
        }
        // Sharpen attention contrast slightly (temperature = 0.65) so head routing is crisp on CRT
        const s = (dot * invSqrtDk) / 0.65
        SCORES_BUF[j] = s
        if (s > maxScore) maxScore = s
      }

      let sumExp = 0
      for (let j = 0; j < n; j++) {
        const e = Math.exp(SCORES_BUF[j] - maxScore)
        SCORES_BUF[j] = e
        sumExp += e
      }

      const invSum = 1 / Math.max(1e-6, sumExp)
      for (let j = 0; j < n; j++) {
        const a = SCORES_BUF[j] * invSum
        attnMaps[(h * MAX_TOKENS + i) * MAX_TOKENS + j] = a
        // Accumulate attended V_j into pooled contextLatent (mean over query positions i)
        for (let d = 0; d < D_HEAD; d++) {
          contextLatent[headOffset + d] += (a * V_BUF[j * D_MODEL + headOffset + d]) / n
        }
      }
    }
  }

  const compiled: CompiledPromptAttention = {
    tokens: rawWords,
    tokenCount: n,
    attnMaps,
    contextLatent,
  }
  compiledCache.set(prompt, compiled)
  return compiled
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v
}

function hydroSnap(x: number): number {
  const t = clamp01(x)
  if (t <= 0 || t >= 1) return t
  return 1 - Math.pow(2, -11 * t) * Math.cos(t * Math.PI * 3.5)
}

/**
 * Evaluates the Ant2 3-Act Hydrostatic Phase Envelope over a looping `cycleDur` (e.g. 6.4s):
 * - Act 1 (0.00 -> 0.58): Build / Pericarp Compression & Spintern Swirl
 * - Act 2 (0.58 -> 0.65): 150ms Convective 38F Vacuum Suction Pinch
 * - Act 3 (0.65 -> 1.00): Gongming Hydrostatic Aril / Rosette Crystal Lock
 */
export function computeFruitActEnvelope(localT: number, cycleDur: number): {
  u: number
  act1: number
  vacuum: number
  lock: number
  flash: number
  actLabel: string
} {
  const u = clamp01(localT / Math.max(0.1, cycleDur))
  if (u < 0.58) {
    return {
      u,
      act1: u / 0.58,
      vacuum: 0,
      lock: 0,
      flash: 0,
      actLabel: '1.BUILD',
    }
  }
  if (u < 0.65) {
    const v = (u - 0.58) / 0.07
    return {
      u,
      act1: 1,
      vacuum: Math.sin(v * Math.PI),
      lock: 0,
      flash: 0,
      actLabel: '2.VACUUM',
    }
  }
  const a3 = (u - 0.65) / 0.35
  return {
    u,
    act1: 1,
    vacuum: 0,
    lock: hydroSnap(Math.min(1, a3 * 2.1)),
    flash: Math.exp(-a3 * 7.5),
    actLabel: '3.LOCK',
  }
}

/**
 * Synthesizes a 64x48 Bayer-dithered RGB555 low-res fruit + holonomy frame driven by:
 * - The 4 attention heads' pooled latent vector `z` in R^16
 * - The Ant2 3-Act hydrostatic phase (`act1`, `vacuum`, `lock`, `flash`)
 * - Live blend with the low-res quantized Nano-Banana fruit atlas plate (when available)
 */
export function renderLowResFruitAttentionFrame(
  spec: FruitTimePromptSpec,
  t: number,
  localT: number,
  cycleDur: number,
): {
  canvas: HTMLCanvasElement | null
  compiled: CompiledPromptAttention
  actLabel: string
  vacuum: number
  lock: number
  flash: number
} {
  ensureLowResFruitPlatesLoaded()
  const compiled = evaluateMiniAttentionPrompt(spec.prompt)
  const env = computeFruitActEnvelope(localT, cycleDur)

  if (!fruitCtx || !fruitImg || !fruitCanvas) {
    return {
      canvas: null,
      compiled,
      actLabel: env.actLabel,
      vacuum: env.vacuum,
      lock: env.lock,
      flash: env.flash,
    }
  }

  const z = compiled.contextLatent
  const d = fruitImg.data
  const sym = spec.symmetryOrder
  const pinchScale = 1 / Math.max(0.45, 1 - 0.24 * env.vacuum + 0.08 * env.flash)

  // Pick matching quantized Nano-Banana plate if loaded
  let plate: Uint8ClampedArray | null = null
  if (spec.atlasQuad) {
    const qIdx = spec.atlasQuad[1] * 2 + spec.atlasQuad[0]
    plate = atlasQuadPixels[qIdx]
  } else {
    plate = bumperPixels
  }

  // Attention-derived neural field frequencies
  const radialFreq = 5.5 + Math.abs(z[0]) * 8.0
  const curlGain = 1.4 + z[4] * 1.8
  const hopfTwist = 2.2 + Math.abs(z[5]) * 4.5
  const ballastBeat = Math.sin(t * 14.0 + z[12] * 6.0) * 0.08 * (1 - env.lock)

  const [rR, rG, rB] = spec.rindRgb
  const [cR, cG, cB] = spec.coreRgb
  const [aR, aG, aB] = spec.accentRgb

  for (let py = 0; py < FRUIT_LATENT_H; py++) {
    const ny = ((py / (FRUIT_LATENT_H - 1)) * 2 - 1) * 0.88 * pinchScale
    for (let px = 0; px < FRUIT_LATENT_W; px++) {
      const nx = ((px / (FRUIT_LATENT_W - 1)) * 2 - 1) * 1.15 * pinchScale
      const idx = (py * FRUIT_LATENT_W + px) * 4

      const r = Math.sqrt(nx * nx + ny * ny) + ballastBeat
      const theta = Math.atan2(ny, nx)
      const spinAngle = theta + (1 - env.lock) * (t * 0.85 + r * curlGain * env.act1)

      // 2-Layer Trigonometric CPPN modulated by Multi-Head Self-Attention latent z[0..15]:
      // Layer 1: Dihedral aril rosette + equatorial pericarp shell + Fibonacci spintern rays
      const cloveWave = Math.cos(spinAngle * sym + z[1] * 2.0)
      const dominantClove = Math.cos(spinAngle - Math.PI * 0.15) * 0.14 * env.lock
      const arilRadius = 0.34 + 0.09 * cloveWave + dominantClove
      const pericarpInner = 0.44 + 0.05 * env.lock
      const pericarpOuter = 0.64 + 0.08 * Math.cos(spinAngle * sym * 2) * (1 - env.lock * 0.5)

      // Hopf / Bishop-wire outer orbital filaments
      const hopfField = Math.sin(r * radialFreq - spinAngle * 2 + t * hopfTwist * (1 - env.lock * 0.7))
      const spinternRays =
        Math.pow(Math.max(0, Math.cos(spinAngle * sym * (sym === 12 ? 1 : 2) + r * 3.2)), 3) *
        Math.exp(-Math.abs(r - 0.72) * 4.2)

      // Equatorial fracture laser line during Act 1 late build & Act 2 vacuum
      const eqSeam =
        Math.exp(-Math.abs(ny) * 16.0) *
        (env.act1 * 0.75 * (1 - env.lock) + env.vacuum * 1.35)

      let fr = 10
      let fg = 7
      let fb = 18

      if (r < arilRadius) {
        // Hydrostatic translucent pearlescent aril clove core!
        const lobeShade = 0.62 + 0.38 * Math.cos(spinAngle * sym)
        const nacre = 0.75 + 0.25 * Math.sin(r * 18 - t * 4)
        fr = cR * lobeShade * nacre
        fg = cG * lobeShade * nacre
        fb = cB * lobeShade
      } else if (r >= pericarpInner && r <= pericarpOuter) {
        // Thick tannic pericarp shell / scarlet spintern husk
        const shellRim = 0.55 + 0.45 * Math.sin(((r - pericarpInner) / 0.2) * Math.PI)
        fr = rR * shellRim + aR * 0.22 * Math.max(0, cloveWave)
        fg = rG * shellRim + aG * 0.22 * Math.max(0, cloveWave)
        fb = rB * shellRim + aB * 0.22 * Math.max(0, cloveWave)
      } else {
        // Outer Hopf / spintern crown + midnight CRT perspective grid
        const grid =
          Math.abs(ny) > 0.38
            ? ((Math.floor(nx * 6 / Math.abs(ny) + t * 1.5) ^ Math.floor(2.2 / Math.abs(ny))) & 1) * 0.16
            : 0
        const halo = Math.max(0, hopfField) * Math.exp(-r * 1.9) * 0.38
        fr = 12 + aR * (spinternRays * 1.15 + grid) + rR * halo
        fg = 8 + aG * (spinternRays * 1.15 + grid) + rG * halo
        fb = 22 + aB * (spinternRays * 1.15 + grid) + rB * halo
      }

      // Blend with Nano-Banana low-res dithered plate when loaded (attention-gated fusion:
      // Act 1 & Act 3 blend the crisp retro sprite illustration with the live neural field!)
      if (plate) {
        const pLum = (plate[idx] + plate[idx + 1] + plate[idx + 2]) / 765
        const blend = pLum > 0.07 ? 0.56 + 0.22 * env.lock - 0.25 * env.vacuum : 0.22
        fr = fr * (1 - blend) + plate[idx] * blend
        fg = fg * (1 - blend) + plate[idx + 1] * blend
        fb = fb * (1 - blend) + plate[idx + 2] * blend
      }

      // Add equatorial fracture beam + Act 3 hydrostatic lock flash
      fr += aR * eqSeam * 0.65 + 235 * env.flash
      fg += aG * eqSeam * 0.65 + 245 * env.flash
      fb += cB * eqSeam * 0.65 + 255 * env.flash

      // 4x4 Bayer ordered dither -> 15-bit PSX / Dreamcast RGB555 quantization
      const bayer = BAYER_4X4[(py & 3) * 4 + (px & 3)] - 7.5
      const qr = Math.max(0, Math.min(255, fr + bayer * 1.7))
      const qg = Math.max(0, Math.min(255, fg + bayer * 1.7))
      const qb = Math.max(0, Math.min(255, fb + bayer * 1.7))

      d[idx] = (qr >> 3) << 3
      d[idx + 1] = (qg >> 3) << 3
      d[idx + 2] = (qb >> 3) << 3
      d[idx + 3] = 255
    }
  }

  fruitCtx.putImageData(fruitImg, 0, 0)

  return {
    canvas: fruitCanvas,
    compiled,
    actLabel: env.actLabel,
    vacuum: env.vacuum,
    lock: env.lock,
    flash: env.flash,
  }
}

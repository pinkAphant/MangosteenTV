// ============================================================================
// ant-47 Browser Runtime — Real Trained Neural Network Inference (Zero-Alloc)
// "Trained on 47 Genuine Fake Fruit Breakfasts!"
//
// Loads `/ant-47.weights.json` (136,424 int8-quantized params trained via AdamW
// on 47 real 32x24 RGB breakfast plates), dequantizes once on load, and runs
// live forward passes (`x -> z in R^20 -> h in R^56 -> y in [0,1]^{32x24x3}`)
// directly in the browser with:
//   - Prompt tokenization -> live latent encoding (`encodePrompt`)
//   - Continuous spherical/linear latent-space breakfast morphing (`decodeLatent`)
//   - Live neural activation telemetry (active `z[0..19]` + loss curve history)
//   - 4x4 Bayer RGB555 CRT quantization onto a reusable offscreen 32x24 canvas
// ============================================================================

export interface Ant47BreakfastEntry {
  index: number
  key: string
  time: string
  name: string
  tags: string[]
  latent: number[]
}

export interface Ant47LossPoint {
  epoch: number
  mse: number
  psnrDb: number
}

interface QuantizedTensorJson {
  scale: number
  b64: string
}

interface Ant47WeightsJson {
  modelId: string
  tagline: string
  trainedAt: string
  architecture: string
  paramCount: number
  epochs: number
  trainMs: number
  finalMse: number
  finalPsnrDb: number
  lossHistory: Ant47LossPoint[]
  dims: {
    vocab: number
    z: number
    hidden: number
    out: number
    width: number
    height: number
  }
  vocab: string[]
  breakfasts: Ant47BreakfastEntry[]
  weights: {
    W1: QuantizedTensorJson
    b1: QuantizedTensorJson
    W2: QuantizedTensorJson
    b2: QuantizedTensorJson
    W3: QuantizedTensorJson
    b3: QuantizedTensorJson
  }
}

export interface Ant47LoadedModel {
  modelId: string
  tagline: string
  architecture: string
  paramCount: number
  epochs: number
  finalMse: number
  finalPsnrDb: number
  lossHistory: Ant47LossPoint[]
  dims: Ant47WeightsJson['dims']
  vocab: string[]
  vocabMap: Map<string, number>
  breakfasts: Ant47BreakfastEntry[]
  W1: Float32Array
  b1: Float32Array
  W2: Float32Array
  b2: Float32Array
  W3: Float32Array
  b3: Float32Array
}

export const ANT47_W = 32
export const ANT47_H = 24

const BAYER_4X4 = new Float32Array([
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
])

export function dequantizeInt8(tensor: QuantizedTensorJson): Float32Array {
  const bin = atob(tensor.b64)
  const n = bin.length
  const out = new Float32Array(n)
  const scale = tensor.scale
  for (let i = 0; i < n; i++) {
    let v = bin.charCodeAt(i)
    if (v > 127) v -= 256
    out[i] = v * scale
  }
  return out
}

class Ant47Runtime {
  private model: Ant47LoadedModel | null = null
  private loading = false
  private error: string | null = null

  // Pre-allocated zero-GC inference buffers
  private xBuf = new Float32Array(256)
  private zBuf = new Float32Array(32)
  private hBuf = new Float32Array(64)
  private canvas: HTMLCanvasElement | null = null
  private ctx: CanvasRenderingContext2D | null = null
  private imgData: ImageData | null = null

  // Interactive slot pinning on CH 41
  private pinnedBreakfastIdx: number | null = null
  private lastMorphIndexA = 0
  private lastMorphIndexB = 1
  private lastMorphAlpha = 0

  constructor() {
    if (typeof document !== 'undefined') {
      const c = document.createElement('canvas')
      c.width = ANT47_W
      c.height = ANT47_H
      this.canvas = c
      this.ctx = c.getContext('2d')
      this.imgData = this.ctx ? this.ctx.createImageData(ANT47_W, ANT47_H) : null
    }
  }

  ensureLoaded(): void {
    if (this.model || this.loading || typeof fetch === 'undefined') return
    this.loading = true
    fetch('/ant-47.weights.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json() as Promise<Ant47WeightsJson>
      })
      .then((raw) => {
        const vocabMap = new Map<string, number>()
        for (let i = 0; i < raw.vocab.length; i++) {
          vocabMap.set(raw.vocab[i], i)
        }
        this.model = {
          modelId: raw.modelId,
          tagline: raw.tagline,
          architecture: raw.architecture,
          paramCount: raw.paramCount,
          epochs: raw.epochs,
          finalMse: raw.finalMse,
          finalPsnrDb: raw.finalPsnrDb,
          lossHistory: raw.lossHistory,
          dims: raw.dims,
          vocab: raw.vocab,
          vocabMap,
          breakfasts: raw.breakfasts,
          W1: dequantizeInt8(raw.weights.W1),
          b1: dequantizeInt8(raw.weights.b1),
          W2: dequantizeInt8(raw.weights.W2),
          b2: dequantizeInt8(raw.weights.b2),
          W3: dequantizeInt8(raw.weights.W3),
          b3: dequantizeInt8(raw.weights.b3),
        }
        if (this.xBuf.length < raw.dims.vocab) {
          this.xBuf = new Float32Array(raw.dims.vocab)
        }
        if (this.zBuf.length < raw.dims.z) {
          this.zBuf = new Float32Array(raw.dims.z)
        }
        if (this.hBuf.length < raw.dims.hidden) {
          this.hBuf = new Float32Array(raw.dims.hidden)
        }
      })
      .catch((err) => {
        this.error = err instanceof Error ? err.message : String(err)
      })
      .finally(() => {
        this.loading = false
      })
  }

  getModel(): Ant47LoadedModel | null {
    this.ensureLoaded()
    return this.model
  }

  getError(): string | null {
    return this.error
  }

  // Reuse the decoder output for feedback without a GPU canvas readback.
  getPixelView(): Uint8ClampedArray | undefined {
    return this.imgData?.data
  }

  getLatentView(): Float32Array {
    return this.zBuf
  }

  selectByKey(keyChar: string): Ant47BreakfastEntry | null {
    const m = this.model
    if (!m) return null
    const lower = keyChar.toLowerCase()
    const idx = m.breakfasts.findIndex((b) => b.key === lower)
    if (idx >= 0) {
      this.pinnedBreakfastIdx = idx
      return m.breakfasts[idx]
    }
    return null
  }

  stepBreakfast(delta: number): Ant47BreakfastEntry | null {
    const m = this.model
    if (!m) return null
    const cur = this.pinnedBreakfastIdx ?? this.lastMorphIndexA
    const next = ((cur + delta) % m.breakfasts.length + m.breakfasts.length) % m.breakfasts.length
    this.pinnedBreakfastIdx = next
    return m.breakfasts[next]
  }

  clearPin(): void {
    this.pinnedBreakfastIdx = null
  }

  getActiveBreakfast(): Ant47BreakfastEntry | undefined {
    const index = this.pinnedBreakfastIdx ??
      (this.lastMorphAlpha > 0.5 ? this.lastMorphIndexB : this.lastMorphIndexA)
    return this.model?.breakfasts[index]
  }

  getMorphState(): { indexA: number; indexB: number; alpha: number; pinned: boolean } {
    return {
      indexA: this.lastMorphIndexA,
      indexB: this.lastMorphIndexB,
      alpha: this.lastMorphAlpha,
      pinned: this.pinnedBreakfastIdx !== null,
    }
  }

  /**
   * Runs the trained Encoder layer (`x -> z = tanh(x W1 + b1)`) on any arbitrary prompt!
   */
  encodePromptIntoZ(prompt: string): number {
    const m = this.model
    if (!m) return 0
    const { vocab: V, z: Z } = m.dims
    this.xBuf.fill(0, 0, V)
    const words = prompt
      .toLowerCase()
      .replace(/[^a-z0-9:]+/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean)

    let matched = 0
    for (let i = 0; i < words.length; i++) {
      const idx = m.vocabMap.get(words[i])
      if (idx !== undefined) {
        this.xBuf[idx] += 1
        matched++
      } else {
        // Give nonsense words a repeatable flavor using the same vocabulary
        // the encoder learned. Each borrows one recipe's bag of tags.
        let hash = 2166136261
        for (let j = 0; j < words[i].length; j++) {
          hash = Math.imul(hash ^ words[i].charCodeAt(j), 16777619)
        }
        const tags = m.breakfasts[(hash >>> 0) % m.breakfasts.length].tags
        const weight = 1 / Math.sqrt(tags.length)
        for (const tag of tags) {
          const token = m.vocabMap.get(tag)
          if (token !== undefined) this.xBuf[token] += weight
        }
      }
    }

    let normSq = 0
    for (let i = 0; i < V; i++) normSq += this.xBuf[i] * this.xBuf[i]
    if (normSq > 0) {
      const inv = 1 / Math.sqrt(normSq)
      for (let i = 0; i < V; i++) this.xBuf[i] *= inv
    }

    for (let j = 0; j < Z; j++) {
      let s = m.b1[j]
      for (let i = 0; i < V; i++) {
        const xv = this.xBuf[i]
        if (xv !== 0) s += xv * m.W1[i * Z + j]
      }
      this.zBuf[j] = Math.tanh(s)
    }
    return matched
  }

  /**
   * Runs the real trained Decoder (`z -> h = SiLU(z W2 + b2) -> y = sigmoid(h W3 + b3)`)
   * and writes 4x4 Bayer RGB555 pixels into our reusable 32x24 offscreen canvas!
   */
  decodeCurrentZToCanvas(dither = true): HTMLCanvasElement | null {
    const m = this.model
    if (!m || !this.ctx || !this.imgData || !this.canvas) return null

    const { z: Z, hidden: H, out: OUT } = m.dims
    const { W2, b2, W3, b3 } = m
    const zBuf = this.zBuf
    const hBuf = this.hBuf

    // Hidden layer: h = SiLU(z W2 + b2)
    for (let j = 0; j < H; j++) {
      let s = b2[j]
      for (let i = 0; i < Z; i++) {
        s += zBuf[i] * W2[i * H + j]
      }
      hBuf[j] = s / (1 + Math.exp(-s))
    }

    // Output layer: y = sigmoid(h W3 + b3) -> 32x24 RGB ImageData
    const data = this.imgData.data
    let p = 0
    for (let py = 0; py < ANT47_H; py++) {
      const rowBayer = (py & 3) * 4
      for (let px = 0; px < ANT47_W; px++) {
        const oBase = p * 3
        let sr = b3[oBase]
        let sg = b3[oBase + 1]
        let sb = b3[oBase + 2]

        for (let j = 0; j < H; j++) {
          const hj = hBuf[j]
          const wRow = j * OUT + oBase
          sr += hj * W3[wRow]
          sg += hj * W3[wRow + 1]
          sb += hj * W3[wRow + 2]
        }

        let r = (255 / (1 + Math.exp(-sr)))
        let g = (255 / (1 + Math.exp(-sg)))
        let b = (255 / (1 + Math.exp(-sb)))

        if (dither) {
          const bayer = (BAYER_4X4[rowBayer + (px & 3)] - 7.5) * 1.15
          r = Math.max(0, Math.min(255, r + bayer))
          g = Math.max(0, Math.min(255, g + bayer))
          b = Math.max(0, Math.min(255, b + bayer))
          r = (r >> 3) << 3
          g = (g >> 3) << 3
          b = (b >> 3) << 3
        }

        const di = p * 4
        data[di] = r
        data[di + 1] = g
        data[di + 2] = b
        data[di + 3] = 255
        p++
      }
    }

    this.ctx.putImageData(this.imgData, 0, 0)
    return this.canvas
  }

  renderPrompt(prompt: string, t: number): HTMLCanvasElement | null {
    const m = this.getModel()
    if (!m) return null
    this.encodePromptIntoZ(prompt)
    for (let d = 0; d < m.dims.z; d++) {
      const wobble = Math.sin(t * 2.1 + d * 0.7) * 0.03
      this.zBuf[d] = Math.max(-1, Math.min(1, this.zBuf[d] + wobble))
    }
    return this.decodeCurrentZToCanvas()
  }

  /**
   * Evaluates a live breakfast frame at broadcast time `t`:
   * - If pinned to a specific ANSI key (1..sh), decodes that exact breakfast with subtle latent breathing.
   * - Otherwise, smoothly walks through all 47 Genuine Fake Fruit Breakfasts with a real
   *   latent-space morph between consecutive dishes (`hold -> smooth latent hallucination morph -> lock`).
   */
  renderBroadcastBreakfast(
    t: number,
    holdSec = 3.4,
    morphSec = 1.2,
  ): {
    canvas: HTMLCanvasElement | null
    entryA: Ant47BreakfastEntry | null
    entryB: Ant47BreakfastEntry | null
    morphAlpha: number
    promptUsed: string
  } {
    const m = this.getModel()
    if (!m) {
      return {
        canvas: null,
        entryA: null,
        entryB: null,
        morphAlpha: 0,
        promptUsed: 'Loading ant-47.weights.json...',
      }
    }

    const Z = m.dims.z
    if (this.pinnedBreakfastIdx !== null) {
      const entry = m.breakfasts[this.pinnedBreakfastIdx]
      this.lastMorphIndexA = entry.index
      this.lastMorphIndexB = entry.index
      this.lastMorphAlpha = 0
      for (let d = 0; d < Z; d++) {
        const wobble = Math.sin(t * 2.4 + d * 0.85) * 0.025
        this.zBuf[d] = Math.max(-1, Math.min(1, entry.latent[d] + wobble))
      }
      const canvas = this.decodeCurrentZToCanvas(true)
      return {
        canvas,
        entryA: entry,
        entryB: entry,
        morphAlpha: 0,
        promptUsed: `${entry.time} ${entry.name} [${entry.tags.join(' ')}]`,
      }
    }

    const slotDur = holdSec + morphSec
    const totalSlots = m.breakfasts.length
    const slotF = t / slotDur
    const idxA = Math.floor(slotF) % totalSlots
    const idxB = (idxA + 1) % totalSlots
    const localT = t - Math.floor(slotF) * slotDur

    let alpha = 0
    if (localT > holdSec) {
      const u = Math.max(0, Math.min(1, (localT - holdSec) / morphSec))
      alpha = u * u * (3 - 2 * u) // smoothstep latent morph!
    }

    this.lastMorphIndexA = idxA
    this.lastMorphIndexB = idxB
    this.lastMorphAlpha = alpha

    const entryA = m.breakfasts[idxA]
    const entryB = m.breakfasts[idxB]
    for (let d = 0; d < Z; d++) {
      const zInterp = entryA.latent[d] * (1 - alpha) + entryB.latent[d] * alpha
      // Subtle neural thermal jitter during the transition dream
      const dreamJitter = alpha > 0.01 && alpha < 0.99 ? Math.sin(t * 9.0 + d * 1.7) * 0.06 * Math.sin(alpha * Math.PI) : 0
      this.zBuf[d] = Math.max(-1, Math.min(1, zInterp + dreamJitter))
    }

    const canvas = this.decodeCurrentZToCanvas(true)
    const active = alpha > 0.5 ? entryB : entryA
    return {
      canvas,
      entryA,
      entryB,
      morphAlpha: alpha,
      promptUsed: `${active.time} ${active.name} [${active.tags.join(' ')}]`,
    }
  }
}

export const ant47Runtime = new Ant47Runtime()

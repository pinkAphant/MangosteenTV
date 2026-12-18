/// <reference types="vite/client" />
import { logPitchShift, speechParts } from './parlandoInput.ts'
import * as ort from 'onnxruntime-web/wasm'
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'

export type ParlandoVoice = 'EN_F1' | 'EN_F2' | 'EN_M1'

// A style is a delivery name, or a weighted blend such as { angry: 0.6, sad: 0.4 }.
// Weights above 1 caricature the delivery.
export type ParlandoStyle = string | Record<string, number>

export interface ParlandoOptions {
  voice: ParlandoVoice
  style: ParlandoStyle
  speed?: number
  pitchSemitones?: number
  pitchRange?: number
}

interface ParlandoConfig {
  sample_rate: number
  voices: string[]
  symbols: string[]
  max_tokens: number
  expressive: {
    styles: Record<string, number[]>
  }
}

const CHAR_FALLBACK_IPA: Record<string, string> = {
  a: 'æ',
  b: 'b',
  c: 'k',
  d: 'd',
  e: 'ɛ',
  f: 'f',
  g: 'ɡ',
  h: 'h',
  i: 'ɪ',
  j: 'dʒ',
  k: 'k',
  l: 'l',
  m: 'm',
  n: 'n',
  o: 'ɑː',
  p: 'p',
  q: 'k',
  r: 'ɹ',
  s: 's',
  t: 't',
  u: 'ʌ',
  v: 'v',
  w: 'w',
  x: 'k s',
  y: 'j',
  z: 'z',
}

class ParlandoEngine {
  private session: ort.InferenceSession | null = null
  private config: ParlandoConfig | null = null
  private symbolToId = new Map<string, number>()
  private lexicon = new Map<string, string>()
  private initPromise: Promise<boolean> | null = null
  private ready = false
  private failed = false

  async ensureLoaded(): Promise<boolean> {
    if (this.ready) return true
    if (this.failed) return false
    if (this.initPromise) return this.initPromise

    this.initPromise = (async () => {
      try {
        ort.env.wasm.numThreads = 1
        ort.env.wasm.wasmPaths = { wasm: new URL(wasmUrl, self.location.href).href }
        const [cfgRes, lexRes, modelRes] = await Promise.all([
          fetch('/parlando/config.json'),
          fetch('/parlando/phonemizer/lexicon.tsv'),
          fetch('/parlando/model.fp16.onnx'),
        ])
        if (!cfgRes.ok || !lexRes.ok || !modelRes.ok) {
          throw new Error('Failed to fetch Parlando assets')
        }
        const cfg = (await cfgRes.json()) as ParlandoConfig
        this.config = cfg
        cfg.symbols.forEach((sym, idx) => this.symbolToId.set(sym, idx))

        const lexText = await lexRes.text()
        const lines = lexText.split('\n')
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i]
          const tab = line.indexOf('\t')
          if (tab > 0) {
            const word = line.slice(0, tab).trim().toLowerCase()
            const ipa = line.slice(tab + 1).trim()
            if (word && ipa && !this.lexicon.has(word)) {
              this.lexicon.set(word, ipa)
            }
          }
        }

        const modelBuf = await modelRes.arrayBuffer()
        this.session = await ort.InferenceSession.create(modelBuf, {
          executionProviders: ['wasm'],
        })
        this.ready = true
        return true
      } catch (err) {
        console.warn('[ParlandoTTS] Load failed:', err)
        this.failed = true
        return false
      }
    })()

    return this.initPromise
  }

  private phonemizeWord(word: string): string {
    const clean = word.toLowerCase().replace(/[^a-z']/g, '')
    if (!clean) return ''
    const hit = this.lexicon.get(clean)
    if (hit) return hit
    const stripped = clean.replace(/'/g, '')
    const hit2 = this.lexicon.get(stripped)
    if (hit2) return hit2

    const out: string[] = []
    for (let i = 0; i < stripped.length; i++) {
      const ipa = CHAR_FALLBACK_IPA[stripped[i]]
      if (ipa) out.push(ipa)
    }
    return out.join(' ')
  }

  private encodeText(text: string): { tokens: bigint[]; stress: bigint[] } {
    const bos = BigInt(this.symbolToId.get('<bos>') ?? 1)
    const eos = BigInt(this.symbolToId.get('<eos>') ?? 2)
    const sp = BigInt(this.symbolToId.get('<sp>') ?? 3)
    const unk = BigInt(this.symbolToId.get('<unk>') ?? 4)
    const maxTokens = this.config?.max_tokens ?? 256

    const tokens: bigint[] = [bos]
    const stress: bigint[] = [0n]

    const parts = speechParts(text)
    let afterWord = false
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i]
      if (/^[,.;:?!—…]$/.test(part)) {
        const id = this.symbolToId.get(part)
        afterWord = false
        if (id !== undefined && tokens.at(-1) !== BigInt(id) && tokens.length < maxTokens - 1) {
          tokens.push(BigInt(id))
          stress.push(0n)
        }
        continue
      }

      if (afterWord && tokens.length < maxTokens - 1) {
        tokens.push(sp)
        stress.push(0n)
      }

      const ipa = this.phonemizeWord(part)
      if (!ipa) continue
      afterWord = true
      const phones = ipa.split(/\s+/)
      for (let j = 0; j < phones.length; j++) {
        if (tokens.length >= maxTokens - 1) break
        let p = phones[j]
        let s = 0n
        if (p.startsWith('ˈ')) {
          s = 1n
          p = p.slice(1)
        } else if (p.startsWith('ˌ')) {
          s = 2n
          p = p.slice(1)
        }
        const id = this.symbolToId.get(p)
        tokens.push(id !== undefined ? BigInt(id) : unk)
        stress.push(s)
      }
    }

    tokens.push(eos)
    stress.push(0n)
    return { tokens, stress }
  }

  private styleVector(style: ParlandoStyle): number[] {
    const styles = this.config?.expressive?.styles ?? {}
    const neutral = styles.neutral ?? [0, 0, 0, 0, 0, 0, 0, 0]
    if (typeof style === 'string') return styles[style] ?? neutral
    const mixed = new Array<number>(neutral.length).fill(0)
    for (const [name, weight] of Object.entries(style)) {
      const vector = styles[name]
      if (!vector || !Number.isFinite(weight)) continue
      for (let i = 0; i < mixed.length; i++) mixed[i] += vector[i] * weight
    }
    return mixed
  }

  async synthesize(
    text: string,
    opts: ParlandoOptions,
  ): Promise<{ samples: Float32Array; sampleRate: number } | null> {
    if (!this.ready || !this.session || !this.config) return null

    const { tokens, stress } = this.encodeText(text)
    const T = tokens.length
    const voiceIdx = Math.max(0, this.config.voices.indexOf(opts.voice))
    const styleVec = this.styleVector(opts.style)

    // Mix each delivery with 30% neutral (the zero vector in this model).
    const style = Float32Array.from(styleVec, value => value * 0.7)
    const shift = logPitchShift(opts.pitchSemitones ?? 0)
    const feeds: Record<string, ort.Tensor> = {
      tokens: new ort.Tensor('int64', BigInt64Array.from(tokens), [1, T]),
      stress: new ort.Tensor('int64', BigInt64Array.from(stress), [1, T]),
      voice: new ort.Tensor('int64', BigInt64Array.from([BigInt(voiceIdx)]), [1]),
      speed: new ort.Tensor('float32', new Float32Array([opts.speed ?? 1.0]), [1]),
      pitch_shift: new ort.Tensor('float32', new Float32Array([shift]), [1]),
      pitch_range: new ort.Tensor('float32', new Float32Array([opts.pitchRange ?? 1.0]), [1]),
      style: new ort.Tensor('float32', style, [1, 8]),
      duration_scale: new ort.Tensor('float32', new Float32Array(T).fill(1.0), [1, T]),
      pauses: new ort.Tensor('float32', new Float32Array(T).fill(-1), [1, T]),
      word_offsets: new ort.Tensor('float32', new Float32Array(T * 2).fill(0.0), [1, T, 2]),
      word_mask: new ort.Tensor('float32', new Float32Array(T).fill(0.0), [1, T]),
      voice_quality: new ort.Tensor('float32', new Float32Array(T * 3).fill(0.0), [1, T, 3]),
      glides: new ort.Tensor('float32', new Float32Array(T * 3).fill(0.0), [1, T, 3]),
      curves: new ort.Tensor('float32', new Float32Array(T * 16).fill(0.0), [1, T, 16]),
    }

    const out = await this.session.run(feeds)
    const raw = out.audio.data as Float32Array
    // Overshot style blends can clip. Pull only the loud ones back under full scale.
    let peak = 0
    for (let i = 0; i < raw.length; i++) peak = Math.max(peak, Math.abs(raw[i]))
    const gain = peak > 0.98 ? 0.98 / peak : 1
    return {
      samples: gain === 1 ? new Float32Array(raw) : raw.map(value => value * gain),
      sampleRate: this.config.sample_rate,
    }
  }
}

export const parlandoTts = new ParlandoEngine()

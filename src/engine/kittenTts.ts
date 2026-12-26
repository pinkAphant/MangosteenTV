/// <reference types="vite/client" />
import * as ort from 'onnxruntime-web/wasm'
import { speechParts, type SpeechOptions } from './speech'

// KittenTTS Nano v0.1 ONNX (onnx-community/kitten-tts-nano-0.1-ONNX)
// 15M params, quantized INT8 (~23 MiB, fits within CF Workers 25 MiB asset limit).
export const KITTEN_VOICES = [
  'expr-voice-2-f',
  'expr-voice-2-m',
  'expr-voice-3-f',
  'expr-voice-3-m',
  'expr-voice-4-f',
  'expr-voice-4-m',
  'expr-voice-5-f',
  'expr-voice-5-m',
] as const

export type KittenVoice = (typeof KITTEN_VOICES)[number]

const VOICE_MAP: Record<string, KittenVoice> = {
  af_heart: 'expr-voice-2-f',
  af_bella: 'expr-voice-3-f',
  af_nicole: 'expr-voice-4-f',
  bf_emma: 'expr-voice-5-f',
  am_adam: 'expr-voice-2-m',
  am_fenrir: 'expr-voice-3-m',
  am_michael: 'expr-voice-4-m',
  bm_lewis: 'expr-voice-5-m',
  EN_F1: 'expr-voice-2-f',
  EN_F2: 'expr-voice-3-f',
  EN_M1: 'expr-voice-2-m',
}

const CHAR_FALLBACK_IPA: Record<string, string> = {
  a: 'æ', b: 'b', c: 'k', d: 'd', e: 'ɛ', f: 'f', g: 'ɡ', h: 'h',
  i: 'ɪ', j: 'ʤ', k: 'k', l: 'l', m: 'm', n: 'n', o: 'ɑ', p: 'p',
  q: 'k', r: 'ɹ', s: 's', t: 't', u: 'ʌ', v: 'v', w: 'w', x: 'ks',
  y: 'j', z: 'z',
}

const SAMPLE_RATE = 24000
const STYLE_DIM = 256

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v
}

export interface KittenSynthesis {
  samples: Float32Array
  sampleRate: number
  playbackRate: number
  lowGainDb: number
  highGainDb: number
}

class KittenEngine {
  private session: ort.InferenceSession | null = null
  private vocab: Record<string, number> = {}
  private lexicon = new Map<string, string>()
  private voices = new Map<KittenVoice, Float32Array>()
  private loading: Promise<boolean> | null = null
  private ready = false

  ensureLoaded(): Promise<boolean> {
    if (this.ready) return Promise.resolve(true)
    if (this.loading) return this.loading
    this.loading = this.load()
    return this.loading
  }

  private async load(): Promise<boolean> {
    try {
      const base = new URL(import.meta.env.BASE_URL || '/', self.location.href).href
      ort.env.wasm.wasmPaths = new URL('ort-kitten/', base).href
      ort.env.wasm.numThreads = 1
      ort.env.wasm.proxy = false

      const [tokRes, lexRes, modelBuf, ...voiceBufs] = await Promise.all([
        fetch(`${base}kitten/tokenizer.json`),
        fetch(`${base}kitten/lexicon.tsv`),
        fetch(`${base}kitten/model_quantized.onnx`).then((r) => {
          if (!r.ok) throw new Error(`kitten model HTTP ${r.status}`)
          return r.arrayBuffer()
        }),
        ...KITTEN_VOICES.map((v) =>
          fetch(`${base}kitten/voices/${v}.bin`).then((r) => {
            if (!r.ok) throw new Error(`kitten voice ${v} HTTP ${r.status}`)
            return r.arrayBuffer()
          }),
        ),
      ])

      if (!tokRes.ok) throw new Error(`kitten tokenizer HTTP ${tokRes.status}`)
      if (!lexRes.ok) throw new Error(`lexicon HTTP ${lexRes.status}`)

      const tok = (await tokRes.json()) as { model?: { vocab?: Record<string, number> } }
      this.vocab = tok.model?.vocab ?? {}

      const lexText = await lexRes.text()
      for (const line of lexText.split('\n')) {
        const tab = line.indexOf('\t')
        if (tab > 0) this.lexicon.set(line.slice(0, tab), line.slice(tab + 1).trim())
      }

      KITTEN_VOICES.forEach((name, i) => {
        const vec = new Float32Array(voiceBufs[i])
        if (vec.length !== STYLE_DIM || !vec.every(Number.isFinite)) throw new Error('Invalid voice: ' + name)
        this.voices.set(name, vec)
      })

      this.session = await ort.InferenceSession.create(new Uint8Array(modelBuf), {
        executionProviders: ['wasm'],
        graphOptimizationLevel: 'all',
      })
      this.ready = true
      return true
    } catch (err) {
      console.error('[KittenTTS] failed to load:', err)
      this.loading = null
      return false
    }
  }

  private phonemizeWord(word: string): string {
    const clean = word.toLowerCase().replace(/[^a-z']/g, '')
    if (!clean) return ''
    const hit = this.lexicon.get(clean) ?? this.lexicon.get(clean.replace(/'/g, ''))
    if (hit) return hit.replace(/\s+/g, '')
    return clean
      .replace(/'/g, '')
      .split('')
      .map((ch) => CHAR_FALLBACK_IPA[ch] ?? '')
      .join('')
  }

  private encodeText(text: string): BigInt64Array {
    const parts = speechParts(text)
    let ipa = ''
    let afterWord = false
    for (const part of parts) {
      if (/^[,.;:?!—…]$/.test(part)) {
        ipa += part
        afterWord = false
        continue
      }
      const w = this.phonemizeWord(part)
      if (!w) continue
      if (afterWord) ipa += ' '
      ipa += w
      afterWord = true
    }
    const ids: bigint[] = [0n]
    for (const ch of ipa) {
      if (ch in this.vocab) ids.push(BigInt(this.vocab[ch]))
    }
    ids.push(0n)
    return BigInt64Array.from(ids)
  }

  async synthesize(
    text: string,
    opts: SpeechOptions,
  ): Promise<KittenSynthesis | null> {
    if (!this.ready || !this.session) return null
    const ids = this.encodeText(text)
    if (ids.length <= 2) return null

    const voiceName = VOICE_MAP[opts.voice] ?? 'expr-voice-2-f'
    const baseVec = this.voices.get(voiceName) ?? this.voices.get('expr-voice-2-f')
    if (!baseVec) return null

    const modelSpeed = clamp(opts.speed ?? 1.0, 0.8, 1.3)
    const inputIds = new ort.Tensor('int64', ids, [1, ids.length])
    const styleTensor = new ort.Tensor('float32', baseVec.slice(), [1, STYLE_DIM])
    const speedTensor = new ort.Tensor('float32', Float32Array.from([modelSpeed]), [1])

    try {
      const out = await this.session.run({
        input_ids: inputIds,
        style: styleTensor,
        speed: speedTensor,
      })
      const audioTensor = out.waveform ?? out[this.session.outputNames[0]]
      const raw = audioTensor?.data as Float32Array | undefined
      if (!raw?.length) return null
      const samples = new Float32Array(raw.length)
      for (let i = 0; i < raw.length; i++) {
        const s = raw[i]
        samples[i] = s < -1 ? -1 : s > 1 ? 1 : s
      }
      audioTensor.dispose()
      return { samples, sampleRate: SAMPLE_RATE, playbackRate: 1, lowGainDb: 0, highGainDb: 0 }
    } finally {
      inputIds.dispose()
      styleTensor.dispose()
      speedTensor.dispose()
    }
  }
}

export const kittenTts = new KittenEngine()

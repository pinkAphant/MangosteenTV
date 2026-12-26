import type { SpeechLine } from './speech'
import { kittenTts, type KittenSynthesis } from './kittenTts'

type Request = Partial<SpeechLine> & { id?: number; warmup?: boolean; following?: SpeechLine[] }
let next: Request | undefined
let busy = false
// Keep the current line and up to two upcoming lines. Retain the originals
// in the worker so transferring a playback copy cannot detach the cache.
const cache = new Map<string, KittenSynthesis>()
async function render(line: SpeechLine) {
  const key = JSON.stringify([line.text, line.options])
  const cached = cache.get(key)
  if (cached) {
    cache.delete(key)
    cache.set(key, cached)
    return cached
  }
  const result = await kittenTts.synthesize(line.text, line.options)
  if (!result?.samples.length || !result.samples.every(Number.isFinite)) throw Error('Invalid voice samples')
  if (cache.size >= 3) cache.delete(cache.keys().next().value!)
  cache.set(key, result)
  return result
}

self.onmessage = async ({ data }: MessageEvent<Request>) => {
  if (data.warmup) {
    void kittenTts.ensureLoaded()
    return
  }
  next = data
  if (busy) return
  busy = true
  while (next) {
    const { id, text, options, following } = next
    next = undefined
    if (id === undefined || !text || !options) continue
    try {
      if (!(await kittenTts.ensureLoaded())) throw Error('KittenTTS model unavailable')
      if (next) continue
      const result = await render({ text, options })
      if (next) continue
      const samples = result.samples.slice()
      self.postMessage({ id, ...result, samples }, { transfer: [samples.buffer] })
      for (const line of following ?? []) {
        if (next) break // A seek or a new line takes priority over prefetch.
        await render(line).catch(() => undefined)
      }
    } catch (error) {
      self.postMessage({ id, error: String(error) })
    }
  }
  busy = false
}

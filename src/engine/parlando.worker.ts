import { parlandoTts, type ParlandoOptions } from './parlandoTts'

type Request = { id: number; text: string; options: ParlandoOptions }
let next: Request | undefined
let busy = false

// Only the latest cue matters when surfing while the model is warming up.
self.onmessage = async ({ data }: MessageEvent<Request>) => {
  next = data
  if (busy) return
  busy = true
  while (next) {
    const { id, text, options } = next
    next = undefined
    try {
      if (!(await parlandoTts.ensureLoaded())) throw new Error('Voice model unavailable')
      if (next) continue
      const result = await parlandoTts.synthesize(text, options)
      if (!result?.samples.length || !result.samples.every(Number.isFinite)) {
        throw new Error('Invalid voice samples')
      }
      self.postMessage({ id, ...result }, { transfer: [result.samples.buffer] })
    } catch (error) {
      self.postMessage({ id, error: String(error) })
    }
  }
  busy = false
}

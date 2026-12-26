import { env, pipeline, TextStreamer, type ProgressInfo, type TextGenerationPipeline } from '@huggingface/transformers'

// No third-party hosts. The ONNX runtime is served from /ort/ (see vite.config.ts), and the weights come from
// VITE_MODEL_BASE: same-origin /models/ in dev, your R2 bucket in production. Layout under
// the base is <org>/<model>/{config.json,tokenizer.json,...,onnx/model_q4.onnx}.
const base = new URL(import.meta.env.VITE_MODEL_BASE ?? '/models/', self.location.href).href
env.allowLocalModels = false
env.allowRemoteModels = true
env.remoteHost = base.endsWith('/') ? base : base + '/'
env.remotePathTemplate = '{model}/'
const onnx = env.backends.onnx as { wasm?: { wasmPaths?: unknown } }
if (onnx.wasm) {
  // The docs show a string prefix here. That lets the runtime choose its own file names, and
  // it defaults to the 26 MB WebGPU build, which Cloudflare cannot host. Name the CPU files.
  const ort = new URL(`${import.meta.env.BASE_URL}ort/`, self.location.href).href
  onnx.wasm.wasmPaths = { mjs: ort + 'ort-wasm-simd-threaded.mjs', wasm: ort + 'ort-wasm-simd-threaded.wasm' }
}

// Runs the writer model off the main thread so the TV never stutters while it thinks.
type Request = { id: number; model: string; prompt: string | {role: string, content: string}[]; maxTokens: number }
let generator: Promise<TextGenerationPipeline> | undefined

self.onmessage = async ({ data }: MessageEvent<Request>) => {
  const { id, model, prompt, maxTokens } = data
  try {
    const gpu = Array.isArray(prompt) && import.meta.env.DEV && 'gpu' in navigator &&
      await (navigator.gpu as {requestAdapter():Promise<unknown>}).requestAdapter().catch(() => null)
    if (Array.isArray(prompt)) env.useBrowserCache = false
    if (gpu && onnx.wasm) onnx.wasm.wasmPaths = new URL('/ort-pocket/', self.location.href).href
    generator ??= pipeline('text-generation', model, {
      dtype: 'q4',
      device: gpu ? 'webgpu' : 'wasm',
      progress_callback: (p: ProgressInfo) => {
        if (p.status === 'progress' && typeof p.progress === 'number') self.postMessage({ id, status: `DOWNLOADING WRITER ${Math.round(p.progress)}%` })
      },
    })
    const gen = await generator
    if (Array.isArray(prompt)) {
      let tokens = 0
      const streamer = new TextStreamer(gen.tokenizer, {
        skip_prompt: true,
        callback_function: () => {},
        token_callback_function: (ids) => {
          tokens += ids.length
          if (tokens % 8 === 1) self.postMessage({ id, status: `Writing · ${tokens} tokens` })
        },
      })
      const screenplay = prompt[0].content.includes('screenplay')
      const out = await gen(prompt, {
        max_new_tokens: maxTokens,
        do_sample: false,
        repetition_penalty: 1,
        no_repeat_ngram_size: screenplay ? 6 : 0,
        streamer,
      })
      const generated = out[0].generated_text
      const reply = Array.isArray(generated) ? String(generated.at(-1)?.content ?? '') : String(generated)
      self.postMessage({ id, reply, tokens, backend: gpu ? 'WebGPU' : 'WASM' })
      return
    }
    const out = await gen(prompt, { max_new_tokens: maxTokens, do_sample: true, temperature: 0.85, top_p: 0.92, repetition_penalty: 1.1, return_full_text: false })
    self.postMessage({ id, reply: String(out?.[0]?.generated_text ?? '') })
  } catch (error) {
    generator = undefined
    self.postMessage({ id, error: String(error) })
  }
}

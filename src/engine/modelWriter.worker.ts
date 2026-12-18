import { env, pipeline } from '@huggingface/transformers'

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
type Request = { id: number; model: string; prompt: string; maxTokens: number }
let generator: Promise<any> | undefined

self.onmessage = async ({ data }: MessageEvent<Request>) => {
  const { id, model, prompt, maxTokens } = data
  try {
    generator ??= pipeline('text-generation', model, {
      dtype: 'q4',
      device: 'wasm',
      progress_callback: (p: any) => {
        if (p.status === 'progress' && typeof p.progress === 'number') self.postMessage({ id, status: `DOWNLOADING WRITER ${Math.round(p.progress)}%` })
      },
    } as any)
    const gen = await generator
        // Plain completion: a tiny model continues a script far better than it follows instructions.
    const out = await gen(prompt, { max_new_tokens: maxTokens, do_sample: true, temperature: 0.85, top_p: 0.92, repetition_penalty: 1.1, return_full_text: false })
    self.postMessage({ id, reply: String(out?.[0]?.generated_text ?? '') })
  } catch (error) {
    generator = undefined
    self.postMessage({ id, error: String(error) })
  }
}

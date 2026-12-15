/// <reference types="vite/client" />
import { env, InferenceSession, Tensor } from 'onnxruntime-web/wasm'
import wasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'

env.wasm.numThreads = 1
env.wasm.wasmPaths = { wasm: new URL(wasm, self.location.href).href }
const root = new URL('/parlando/', self.location.href)
async function data(file: string) {
  const response = await fetch(new URL(file, root))
  if (!response.ok) throw new Error(file + ' HTTP ' + response.status)
  return response.json()
}
const model = Promise.all([
  InferenceSession.create(new URL('model.fp16.onnx', root).href, { executionProviders: ['wasm'] }),
  data('config.json'), data('ward.json'),
])
const int = (a: number[], shape: number[]) => new Tensor('int64', BigInt64Array.from(a, BigInt), shape)
const float = (a: number[], shape: number[]) => new Tensor('float32', Float32Array.from(a), shape)
const array = (n: number, width = 1, value = 0) =>
  new Tensor('float32', new Float32Array(n * width).fill(value), width === 1 ? [1,n] : [1,n,width])

type Job = { key: string, line: string, clod: boolean }
async function speak({key, line, clod}: Job) {
  const [session, config, table] = await model
  if (!Object.hasOwn(table, line)) throw new Error('Rebuild ward.json for ' + line)
  const [ids, stress] = table[line]
  const n = ids.length
  const styles = config.expressive.styles
  const style = clod
    ? styles.tender.map((v:number, i:number) => v * 0.75 + styles.soft[i] * 0.25)
    : styles.neutral
  const run = (speed:number) => session.run({
    tokens: int(ids, [1,n]), stress: int(stress, [1,n]),
    voice: int([config.voices.indexOf(clod ? 'EN_F1' : 'EN_F2')], [1]),
    speed: float([speed], [1]), pitch_shift: float([0], [1]),
    pitch_range: float([clod ? 1.08 : 0.92], [1]), style: float(style, [1,8]),
    duration_scale: array(n,1,1), pauses: array(n,1,-1), word_offsets: array(n,2),
    word_mask: array(n), voice_quality: array(n,3), glides: array(n,3), curves: array(n,16),
  })
  const rate = config.sample_rate
  const normalSpeed = clod ? 0.95 : 1.03
  let result = await run(normalSpeed)
  // Shorten only long deliveries in the model, preserving the actor's pitch.
  if (result.audio.size > 3.90 * rate) {
    result = await run(normalSpeed * result.audio.size / (3.65 * rate))
  }
  const pcm = (result.audio.data as Float32Array).slice()
  if (!pcm.length || !pcm.every(Number.isFinite)) throw new Error('Invalid PCM for ' + line)
  self.postMessage({ key, pcm, rate }, { transfer: [pcm.buffer] })
}

// One session, sequential jobs. There is never a render callback waiting for inference.
let queue = Promise.resolve()
self.onmessage = ({data}: MessageEvent<Job>) => {
  queue = queue.then(() => speak(data)).catch(err => self.postMessage({key: data.key, error: String(err)}))
}

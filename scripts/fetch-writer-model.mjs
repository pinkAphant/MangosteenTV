// Download the writer model into ./models (gitignored, never part of the build).
//   npm run writer:model
// Dev serves ./models at /models. For production, upload the same tree to R2 and build with
//   VITE_MODEL_BASE=https://<your-r2-public-domain>/   (see WORKSPACE.md)
import { createWriteStream, existsSync, mkdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'

const MODEL = 'HuggingFaceTB/SmolLM2-135M-Instruct'
const FILES = [
  'config.json', 'generation_config.json', 'tokenizer.json', 'tokenizer_config.json',
  'special_tokens_map.json', 'onnx/model_q4.onnx',
]
const dest = join(process.cwd(), 'models', MODEL)

for (const file of FILES) {
  const target = join(dest, file)
  const url = `https://huggingface.co/${MODEL}/resolve/main/${file}`
  const head = await fetch(url, { method: 'HEAD', redirect: 'follow' })
  if (!head.ok) throw new Error(`${file}: HTTP ${head.status}`)
  const size = Number(head.headers.get('content-length'))
  if (existsSync(target) && statSync(target).size === size) {
    console.log(`have  ${file}`)
    continue
  }
  mkdirSync(dirname(target), { recursive: true })
  const res = await fetch(url, { redirect: 'follow' })
  if (!res.ok || !res.body) throw new Error(`${file}: HTTP ${res.status}`)
  await pipeline(Readable.fromWeb(res.body), createWriteStream(target))
  console.log(`got   ${file}  ${(statSync(target).size / 1048576).toFixed(1)} MiB`)
}
console.log(`\nReady in ${dest}`)

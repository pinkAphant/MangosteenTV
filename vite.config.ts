import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { KOLMO_SINGLETON_DEDUPE } from '@pinkaphant/kolmo/vite'
import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()

// transformers.js pins its own onnxruntime-web build. Serve exactly that copy from /ort/
// (dev middleware, and emitted into dist), so the writer model never loads code from a CDN.
const ortDir = [
  'node_modules/@huggingface/transformers/node_modules/onnxruntime-web/dist',
  'node_modules/onnxruntime-web/dist',
]
  .map((p) => path.join(root, p))
  .find((p) => fs.existsSync(path.join(p, 'ort-wasm-simd-threaded.wasm')))
if (!ortDir) throw new Error('onnxruntime-web runtime not found. Run npm install.')

// Cloudflare Pages and Workers static assets reject any single file over 25 MiB.
const ASSET_LIMIT = 25 * 1024 * 1024
const MODELS = path.join(root, 'models')
const ORT_FILES = ['ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm']

function writerAssets(): Plugin {
  let outDir = 'dist'
  return {
    name: 'writer-assets',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    configureServer(server) {
      // The CPU runtime the writer uses, as plain static files. Never bundled, so Vite's
      // dependency optimizer leaves it alone.
      server.middlewares.use('/ort', (req, res) => {
        const name = decodeURIComponent((req.url ?? '').split('?')[0]).replace(/^\//, '')
        if (!ORT_FILES.includes(name)) {
          res.statusCode = 404
          res.end('Not found')
          return
        }
        res.setHeader('Content-Type', name.endsWith('.wasm') ? 'application/wasm' : 'text/javascript')
        fs.createReadStream(path.join(ortDir, name)).pipe(res)
      })
      // Dev only: serve ./models at /models, the same layout production uses on R2.
      server.middlewares.use('/models', (req, res) => {
        const file = path.join(MODELS, decodeURIComponent((req.url ?? '').split('?')[0]))
        if (!file.startsWith(MODELS + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
          res.statusCode = 404 // never fall through to index.html: a model parser would choke on it
          res.end('Not found. Run: npm run writer:model')
          return
        }
        res.setHeader('Content-Type', file.endsWith('.json') ? 'application/json' : 'application/octet-stream')
        res.setHeader('Content-Length', fs.statSync(file).size)
        res.setHeader('Access-Control-Allow-Origin', '*')
        fs.createReadStream(file).pipe(res)
      })
    },
    // transformers.js references its 26 MB WebGPU runtime build. The writer is pointed at
    // the plain CPU runtime instead, so that file is never fetched. Keep it out of dist.
    generateBundle(_, bundle) {
      for (const name of ORT_FILES) {
        this.emitFile({ type: 'asset', fileName: `ort/${name}`, source: fs.readFileSync(path.join(ortDir, name)) })
      }
      for (const name of Object.keys(bundle)) {
        if (/ort-wasm-simd-threaded\.(asyncify|jsep|jspi).*\.wasm$/.test(name)) delete bundle[name]
      }
    },
    closeBundle() {
      const big: string[] = []
      const walk = (dir: string) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const p = path.join(dir, entry.name)
          if (entry.isDirectory()) walk(p)
          else if (fs.statSync(p).size > ASSET_LIMIT) big.push(`${path.relative(outDir, p)} (${(fs.statSync(p).size / 1048576).toFixed(1)} MiB)`)
        }
      }
      if (fs.existsSync(outDir)) walk(outDir)
      if (big.length) throw new Error(`Cloudflare rejects files over 25 MiB. Move these to R2: ${big.join(', ')}`)
    },
  }
}

export default defineConfig({
  plugins: [react(), writerAssets()],
  optimizeDeps: { include: ['onnxruntime-web/wasm'] },
  resolve: {
    dedupe: [...KOLMO_SINGLETON_DEDUPE],
  },
  server: {
    port: 4448,
    strictPort: true,
  },
  preview: {
    port: 4448,
    strictPort: true,
  },
})

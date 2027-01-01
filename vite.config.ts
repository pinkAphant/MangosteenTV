import { studioApi } from './training/dual/studio-api.mjs'
import { buildIosSafeSingleThreadOrt } from './scripts/patch-ort.mjs'
import { tvManifestPlugin } from './scripts/tv-manifest.mjs'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { KOLMO_SINGLETON_DEDUPE } from '@pinkaphant/kolmo/vite'
import fs from 'node:fs'
import path from 'node:path'

import { cloudflare } from "@cloudflare/vite-plugin";

const root = process.cwd()

// transformers.js pins its own onnxruntime-web build (/ort/), while kittenTts imports top-level
// onnxruntime-web (/ort-kitten/). Serve each worker its exact ABI-matched runtime locally.
const writerOrtDir = [
  'node_modules/@huggingface/transformers/node_modules/onnxruntime-web/dist',
  'node_modules/onnxruntime-web/dist',
]
  .map((p) => path.join(root, p))
  .find((p) => fs.existsSync(path.join(p, 'ort-wasm-simd-threaded.wasm')))
const kittenOrtDir = [
  'node_modules/onnxruntime-web/dist',
  'node_modules/@huggingface/transformers/node_modules/onnxruntime-web/dist',
]
  .map((p) => path.join(root, p))
  .find((p) => fs.existsSync(path.join(p, 'ort-wasm-simd-threaded.wasm')))
if (!writerOrtDir || !kittenOrtDir) throw new Error('onnxruntime-web runtime not found. Run npm install.')

// Cloudflare Pages and Workers static assets reject any single file over 25 MiB.
const ASSET_LIMIT = 25 * 1024 * 1024
const MODELS = path.join(root, 'models')
const ORT_FILES = ['ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm']

function writerAssets(): Plugin {
  let outDir = 'dist'
  const writerOrt = buildIosSafeSingleThreadOrt(writerOrtDir!)
  const kittenOrt = buildIosSafeSingleThreadOrt(kittenOrtDir!)
  const serveOrt = (files: Record<string, Buffer>) => (req: { url?: string }, res: { statusCode: number; setHeader(k: string, v: string | number): void; end(b?: Buffer | string): void }) => {
    const name = decodeURIComponent((req.url ?? '').split('?')[0]).replace(/^\//, '')
    const payload = files[name]
    if (!ORT_FILES.includes(name) || !payload) {
      res.statusCode = 404
      res.end('Not found')
      return
    }
    res.setHeader('Content-Type', name.endsWith('.wasm') ? 'application/wasm' : 'text/javascript')
    res.setHeader('Content-Length', payload.byteLength)
    res.end(payload)
  }
  return {
    name: 'writer-assets',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    configureServer(server) {
      // The CPU runtimes for writer (/ort) and KittenTTS (/ort-kitten), served as static files.
      server.middlewares.use('/ort-kitten', serveOrt(kittenOrt))
      server.middlewares.use('/ort', serveOrt(writerOrt))
      server.middlewares.use('/ort-pocket', (req, res) => {
        const file = req.url?.slice(1) ?? ''
        if (!/^ort-wasm-simd-threaded\.asyncify\.(mjs|wasm)$/.test(file)) {
          res.statusCode = 404
          return res.end()
        }
        const asset = path.join(writerOrtDir!, file)
        res.setHeader('Content-Type', file.endsWith('.wasm') ? 'application/wasm' : 'text/javascript')
        res.setHeader('Content-Length', fs.statSync(asset).size)
        fs.createReadStream(asset).pipe(res)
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
    // Emit patched iOS-safe CPU runtimes and strip unpatched / >25 MiB WebGPU WASM copies from dist.
    generateBundle(_, bundle) {
      for (const name of Object.keys(bundle)) {
        if (/ort-wasm-simd-threaded.*\.wasm$/.test(name)) delete bundle[name]
      }
      for (const name of ORT_FILES) {
        this.emitFile({ type: 'asset', fileName: `ort/${name}`, source: writerOrt[name] })
        this.emitFile({ type: 'asset', fileName: `ort-kitten/${name}`, source: kittenOrt[name] })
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
  };
}

// Dev only: the Writers Room page (/writers-room.html) saves scripts straight into the repo.
// New files only unless the page asks to overwrite; slugs are plain kebab-case, so no path tricks.
function writersRoom(): Plugin {
  const dirs = { show: path.join(root, 'src/shows'), movie: path.join(root, 'src/movies') }
  const formats = { show: 'mangosteen-show/1', movie: 'mangosteen-movie/1' }
  return {
    name: 'writers-room',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__writers-room/save', (req, res) => {
        const reply = (status: number, body: object) => {
          res.statusCode = status
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(body))
        }
        if (req.method !== 'POST') return reply(405, { error: 'POST only' })
        let body = ''
        req.on('data', (chunk) => (body += chunk))
        req.on('end', () => {
          try {
            const { kind, slug, script, json, overwrite } = JSON.parse(body) as {
              kind: 'show' | 'movie'
              slug: string
              script?: string
              json: { format?: string }
              overwrite?: boolean
            }
            if (!(kind in dirs)) return reply(400, { error: 'kind must be show or movie' })
            if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(slug)) return reply(400, { error: 'slug must be lowercase kebab-case' })
            if (json?.format !== formats[kind]) return reply(400, { error: `format must be ${formats[kind]}` })
            const asScript = typeof script === 'string' && script.trim().length > 0
            const ext = asScript ? '.script' : '.json'
            const otherExt = asScript ? '.json' : '.script'
            const file = path.join(dirs[kind], slug + ext)
            const otherFile = path.join(dirs[kind], slug + otherExt)
            const conflict = fs.existsSync(file) ? file : fs.existsSync(otherFile) ? otherFile : null
            if (conflict && !overwrite) return reply(409, { error: `${path.relative(root, conflict)} already exists` })
            if (overwrite && fs.existsSync(otherFile)) fs.unlinkSync(otherFile)
            fs.writeFileSync(file, asScript ? script.replace(/\r\n/g, '\n').trimEnd() + '\n' : JSON.stringify(json, null, 2) + '\n')
            reply(200, { saved: path.relative(root, file) })
          } catch (error) {
            reply(400, { error: String(error) })
          }
        })
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tvManifestPlugin(root), writerAssets(), writersRoom(), studioApi(), cloudflare()],
  optimizeDeps: { include: ['onnxruntime-web/wasm', '@huggingface/transformers', '@khr3/cad', '@khr3/core', 'three/examples/jsm/controls/OrbitControls.js'] },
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
  worker: {
    format: 'es',
  },
  build: {
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (id.includes('/three/')) return 'vendor-three'
          if (id.includes('/@react-three/')) return 'vendor-r3f'
          if (id.includes('/@pinkaphant/rapier3d-simd-compat/')) return 'vendor-rapier'
          if (id.includes('/@huggingface/transformers/') || id.includes('/onnxruntime-web/')) return 'vendor-ml'
          if (id.includes('/react/') || id.includes('/react-dom/')) return 'vendor-react'
        },
      },
    },
  },
})

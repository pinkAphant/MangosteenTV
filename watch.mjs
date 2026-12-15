// Run the packaged TV without installing any npm dependencies.
import { createServer } from 'node:http'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { execFile } from 'node:child_process'
import { extname, resolve, sep } from 'node:path'

const project = fileURLToPath(new URL('.', import.meta.url))
const dist = resolve(project, 'dist')
const assets = resolve(project, 'public')
const mime = {
  '.html':'text/html; charset=utf-8', '.css':'text/css', '.js':'text/javascript',
  '.mjs':'text/javascript', '.json':'application/json', '.png':'image/png',
  '.webp':'image/webp', '.wasm':'application/wasm', '.glb':'model/gltf-binary'
}
if (!existsSync(resolve(dist, 'index.html'))) throw Error('Build first with npm ci && npm run build')
const server = createServer((req,res) => {
  try {
    const name = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname.slice(1)) || 'index.html'
    if (req.method === 'GET' || req.method === 'HEAD') {
      for (const root of [dist, assets]) {
        const path = resolve(root, name)
        if (!path.startsWith(root + sep) || !existsSync(path) || !statSync(path).isFile()) continue
        res.writeHead(200, { 'Content-Type':mime[extname(path)] || 'application/octet-stream',
          'Content-Length':statSync(path).size, 'X-Content-Type-Options':'nosniff' })
        if (req.method === 'HEAD') return res.end()
        return createReadStream(path).on('error', () => res.destroy()).pipe(res)
      }
    }
  } catch { /* malformed request */ }
  res.writeHead(404).end('Not found')
})
server.listen(0, '127.0.0.1', () => {
  const url = 'http://127.0.0.1:' + server.address().port + '/?channel=9&seed=0&voice=parlando'
  console.log(url)
  console.log('CH 09   Press M for audio. V cycles the voice. Ctrl+C stops the preview.')
  if (process.platform === 'darwin' && !process.argv.includes('--no-open')) {
    execFile('/usr/bin/open', [url], err => { if (err) console.log('Open the URL above in a browser.') })
  }
})

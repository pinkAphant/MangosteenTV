// Builds a lightweight metadata-only manifest for shows & movies so the main JS bundle
// never eagerly embeds megabytes of JSON cues. Full scripts load lazily on tune.
import fs from 'node:fs'
import path from 'node:path'
import { episodeOrder } from '../src/engine/episodeOrder.ts'
import { parseScript } from '../src/engine/screenplay.ts'
import { runtimeOf, stations, validateMovie } from '../src/engine/showScript.ts'

const isScriptFile = (f) => f.endsWith('.json') || f.endsWith('.script')
const slugOf = (f) => f.replace(/\.(json|script)$/, '')
const readScriptJson = (filePath) => {
  const raw = fs.readFileSync(filePath, 'utf8')
  return filePath.endsWith('.script') ? parseScript(raw).show : JSON.parse(raw)
}

export function readTvManifest(root = process.cwd()) {
  const showsDir = path.join(root, 'src/shows')
  const moviesDir = path.join(root, 'src/movies')

  const shows = fs.readdirSync(showsDir)
    .filter(isScriptFile)
    .map((f) => {
      const slug = slugOf(f)
      const json = readScriptJson(path.join(showsDir, f))
      return {
        slug,
        json: {
          title: String(json.title ?? 'UNTITLED'),
          ...(typeof json.episode === 'string' && json.episode ? { episode: json.episode } : {}),
        },
        channel: typeof json.channel === 'number' ? json.channel : stations[String(json.title ?? '').toUpperCase()],
      }
    })
    .sort(episodeOrder)
    .map(({ slug, json, channel }) => ({
      slug,
      title: json.title,
      ...(json.episode ? { episode: json.episode } : {}),
      ...(typeof channel === 'number' ? { channel } : {}),
    }))

  const movies = fs.readdirSync(moviesDir)
    .filter(isScriptFile)
    .flatMap((f) => {
      const slug = slugOf(f)
      try {
        const json = readScriptJson(path.join(moviesDir, f))
        const show = validateMovie(json)
        const title = slug === 'christmas-cats-short' ? 'CHRISTMAS CATS - SHORT' : show.title
        return [{ slug, title, minutes: Math.max(1, Math.round(runtimeOf(show.cues) / 60)) }]
      } catch (error) {
        console.warn(`[tv-manifest] skipping invalid movie ${slug}:`, error)
        return []
      }
    })
    .sort((a, b) => a.slug.localeCompare(b.slug))

  return { shows, movies }
}

const VIRTUAL_ID = 'virtual:tv-manifest'
const RESOLVED_ID = '\0' + VIRTUAL_ID

export function tvManifestPlugin(root = process.cwd()) {
  const showsDir = path.join(root, 'src/shows')
  const moviesDir = path.join(root, 'src/movies')
  return {
    name: 'tv-manifest',
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_ID
    },
    load(id) {
      if (id !== RESOLVED_ID) return
      const manifest = readTvManifest(root)
      return `export const shows = ${JSON.stringify(manifest.shows)};\nexport const movies = ${JSON.stringify(manifest.movies)};\n`
    },
    configureServer(server) {
      const invalidate = (file) => {
        if (!isScriptFile(file)) return
        if (!file.startsWith(showsDir + path.sep) && !file.startsWith(moviesDir + path.sep)) return
        const mod = server.moduleGraph.getModuleById(RESOLVED_ID)
        if (mod) {
          server.moduleGraph.invalidateModule(mod)
          server.ws.send({ type: 'full-reload' })
        }
      }
      server.watcher.on('add', invalidate)
      server.watcher.on('change', invalidate)
      server.watcher.on('unlink', invalidate)
    },
  }
}

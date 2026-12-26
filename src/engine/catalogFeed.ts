// One atomic snapshot per viewing session. Never swap a script under a playing cue.
export const CATALOG_URL = 'https://raw.githubusercontent.com/pinkAphant/MangosteenTV/tv-catalog/catalog.json'
const CACHE = 'mangosteen-catalog-v1'
interface Script {
  title: string
  episode?: string
  format: string
  cast: Record<string, unknown>
  cues: { do: string }[]
}
interface Program {
  cast: Record<string, unknown>
  cues: { do: string; end: number; who?: string }[]
}
export interface CatalogFeed {
  version: 1
  revision: string
  catalog: { slug: string; title: string; episode: string; channel: number; set: string; duration: number; leads: unknown[] }[]
  programs: Record<string, Program>
  scripts: Record<string, Script>
}

export function isCatalog(value: unknown): value is CatalogFeed {
  const f = value as CatalogFeed
  if (f?.version !== 1 || !f.revision || typeof f.revision !== 'string' ||
      !Array.isArray(f.catalog) || !f.catalog.length || !f.programs || !f.scripts) return false
  const seen = new Set<string>()
  for (const e of f.catalog) {
    if (!e || typeof e.slug !== 'string' || !/^[a-z0-9][a-z0-9_-]*$/.test(e.slug) ||
        seen.has(e.slug) || !Number.isSafeInteger(e.channel) || e.channel <= 0 ||
        typeof e.title !== 'string' || !e.title || typeof e.episode !== 'string' ||
        typeof e.set !== 'string' || !Array.isArray(e.leads) || !(e.duration > 0)) return false
    const program = f.programs[e.slug]
    const script = f.scripts[e.slug]
    if (!program?.cast || !Array.isArray(program.cues) || !program.cues.length ||
        !Array.isArray(script?.cues) || !script.cast || script.cues.length !== program.cues.length ||
        script.format !== (e.channel === 35 ? 'mangosteen-movie/1' : 'mangosteen-show/1') ||
        (e.channel !== 35 && script.title !== e.title)) return false
    let prev = 0
    for (const [i, cue] of program.cues.entries()) {
      if (!cue || !Number.isFinite(cue.end) || cue.end < prev || script.cues[i]?.do !== cue.do ||
          (cue.who && !Object.hasOwn(program.cast, cue.who))) return false
      prev = cue.end
    }
    if (e.duration !== prev) return false
    seen.add(e.slug)
  }
  return seen.size === Object.keys(f.scripts).length && seen.size === Object.keys(f.programs).length
}

type Snapshot = { feed: CatalogFeed; source: 'live' | 'cached' }
async function read(response?: Response): Promise<CatalogFeed | undefined> {
  if (!response?.ok) return
  const data: unknown = await response.json()
  if (isCatalog(data)) return data
}

export async function loadCatalog(timeout = 4500): Promise<Snapshot | undefined> {
  const request = new AbortController()
  const timer = setTimeout(() => request.abort(), timeout)
  try {
    const response = await fetch(CATALOG_URL, {
      signal: request.signal, credentials: 'omit', cache: 'no-cache', referrerPolicy: 'no-referrer',
    })
    const feed = await read(response)
    if (feed) {
      // Storage may be unavailable in an embedded or private browsing context.
      if (typeof caches !== 'undefined') {
        void caches.open(CACHE).then(cache => cache.put(CATALOG_URL, Response.json(feed))).catch(() => {})
      }
      return { feed, source: 'live' }
    }
  } catch { /* Offline, timed out or invalid JSON. */ }
  finally { clearTimeout(timer) }
  try {
    const cache = await caches.open(CACHE)
    const feed = await read(await cache.match(CATALOG_URL))
    if (feed) return { feed, source: 'cached' }
  } catch { /* Both players ship a local snapshot as their final fallback. */ }
}

// Only the production entry point calls this before importing the studio.
// Local Writers Room drafts should always come from the working tree.
export let published: CatalogFeed | undefined
export async function tuneCatalog() {
  const snapshot = await loadCatalog()
  published = snapshot?.feed
  document.documentElement.dataset.catalogSource = snapshot?.source ?? 'bundled'
  document.documentElement.dataset.catalogRevision = published?.revision ?? ''
}

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { buildCatalog } from './build-catalog.mjs'
import { parseScript } from '../src/engine/screenplay.ts'
import { isCatalog, loadCatalog, CATALOG_URL } from '../src/engine/catalogFeed.ts'

const read = path => {
  const scriptUrl = new URL('../src/' + path + '.script', import.meta.url)
  if (existsSync(scriptUrl)) return parseScript(readFileSync(scriptUrl, 'utf8')).show
  return JSON.parse(readFileSync(new URL('../src/' + path + '.json', import.meta.url), 'utf8'))
}
const feed = buildCatalog([
  { slug: 'bone-election', json: read('shows/bone-election') },
  { slug: 'a-quiet-march', movie: true, json: read('movies/a-quiet-march') },
])

test('both views require a complete, consistent release', () => {
  assert.equal(isCatalog(feed), true)
  for (const change of [
    f => { f.version++ },
    f => { f.catalog.push(f.catalog[0]) },
    f => { delete f.scripts['bone-election'] },
    f => { delete f.programs['a-quiet-march'] },
    f => { f.programs['a-quiet-march'].cues[2].end = -1 },
    f => { f.catalog[0].duration += 1 },
  ]) {
    const next = structuredClone(feed)
    change(next)
    assert.equal(isCatalog(next), false)
  }
})

test('invalid, offline and slow releases retain the last valid guide', async t => {
  let saved
  const originalFetch = globalThis.fetch
  const oldCache = globalThis.caches
  t.after(() => { globalThis.fetch = originalFetch; globalThis.caches = oldCache })
  globalThis.caches = { open: async () => ({
    put: (key, value) => { assert.equal(key, CATALOG_URL); saved = value },
    match: async () => saved?.clone(),
  }) }
  globalThis.fetch = async () => new Response(null, { status: 503 })
  assert.equal(await loadCatalog(), undefined)
  globalThis.fetch = async (url, options) => {
    assert.equal(url, CATALOG_URL)
    assert.equal(options.credentials, 'omit')
    return Response.json(feed)
  }
  assert.equal((await loadCatalog()).source, 'live')
  await new Promise(resolve => setImmediate(resolve))
  for (const get of [
    async () => Response.json({ ...feed, programs: {} }),
    async () => { throw new Error('offline') },
    async (_, init) => new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(new Error('timeout')))),
  ]) {
    globalThis.fetch = get
    const snapshot = await loadCatalog(30)
    assert.equal(snapshot.source, 'cached')
    assert.equal(snapshot.feed.revision, feed.revision)
  }
})

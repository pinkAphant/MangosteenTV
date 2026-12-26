import { shows as manifestShows } from 'virtual:tv-manifest'
import { published } from './catalogFeed'
import { episodeOrder } from './episodeOrder'
import { loadRepoShow } from './repoScripts'
import { stations } from './showScript'

export interface LibraryEntry {
  slug: string
  json: { title: string; episode?: string }
}

const localLibrary: LibraryEntry[] = manifestShows
  .map(({ slug, title, episode }) => ({ slug, json: { title, episode } }))
  .sort(episodeOrder)

export const library: readonly LibraryEntry[] = published
  ? published.catalog
      .filter((e) => e.channel !== 35)
      .map(({ slug }) => ({ slug, json: published!.scripts[slug] }))
  : localLibrary

const numbers = new Map(published?.catalog.filter((e) => e.channel !== 35).map((e) => [e.title, e.channel]))
export const series = [...new Set(library.map((e) => e.json.title))]
  .sort()
  .map((title, i) => ({
    title,
    id: numbers.get(title) ?? stations[title] ?? 200 + i,
  }))
  .sort((a, b) => a.id - b.id)

const showCache = new Map<string, unknown>()

export function peekShowScript(slug: string): unknown | undefined {
  if (published && Object.hasOwn(published.scripts, slug)) return published.scripts[slug]
  return showCache.get(slug)
}

export async function loadShowScript(slug: string): Promise<unknown> {
  const cached = peekShowScript(slug)
  if (cached !== undefined) return cached
  const json = await loadRepoShow(slug)
  showCache.set(slug, json)
  return json
}

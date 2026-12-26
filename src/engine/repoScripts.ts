// Single shared lazy registry of checked-in show and movie scripts (.json and flat .script).
// Reused by the TV player, Writers Room, and Critter Studio so Vite never duplicates glob tables.
import { parseScript } from './screenplay'

const jsonShowLoaders = import.meta.glob('../shows/*.json', { import: 'default' }) as Record<
  string,
  () => Promise<unknown>
>
const rawShowScripts = import.meta.glob('../shows/*.script', { query: '?raw', import: 'default' }) as Record<
  string,
  () => Promise<string>
>
const jsonMovieLoaders = import.meta.glob('../movies/*.json', { import: 'default' }) as Record<
  string,
  () => Promise<unknown>
>
const rawMovieScripts = import.meta.glob('../movies/*.script', { query: '?raw', import: 'default' }) as Record<
  string,
  () => Promise<string>
>

const wrapRaw = (table: Record<string, () => Promise<string>>): Record<string, () => Promise<unknown>> =>
  Object.fromEntries(
    Object.entries(table).map(([path, load]) => [path, async () => parseScript(await load()).show]),
  )

export const rawScriptLoaders: Record<string, () => Promise<string>> = {
  ...rawShowScripts,
  ...rawMovieScripts,
}

export const showLoaders: Record<string, () => Promise<unknown>> = {
  ...jsonShowLoaders,
  ...wrapRaw(rawShowScripts),
}
export const movieLoaders: Record<string, () => Promise<unknown>> = {
  ...jsonMovieLoaders,
  ...wrapRaw(rawMovieScripts),
}

export const scriptSlugOf = (path: string) => path.split('/').pop()!.replace(/\.(json|script)$/, '')

function indexBySlug(table: Record<string, () => Promise<unknown>>) {
  const map = new Map<string, () => Promise<unknown>>()
  for (const [path, load] of Object.entries(table)) {
    const slug = scriptSlugOf(path)
    if (map.has(slug)) throw new Error(`Duplicate script slug "${slug}" across .json and .script`)
    map.set(slug, load)
  }
  return map
}

const showBySlug = indexBySlug(showLoaders)
const movieBySlug = indexBySlug(movieLoaders)

export function loadRepoShow(slug: string): Promise<unknown> {
  const loader = showBySlug.get(slug)
  if (!loader) return Promise.reject(new Error(`Unknown show script: ${slug}`))
  return loader()
}

export function loadRepoMovie(slug: string): Promise<unknown> {
  const loader = movieBySlug.get(slug)
  if (!loader) return Promise.reject(new Error(`Unknown movie script: ${slug}`))
  return loader()
}

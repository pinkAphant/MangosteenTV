import { movies as manifestMovies } from 'virtual:tv-manifest'
import { published } from './catalogFeed'
import { loadRepoMovie } from './repoScripts'
import { runtimeOf, validateMovie, type Show } from './showScript'

export interface Film {
  slug: string
  title: string
  minutes: number
}

function normalizeFilm(slug: string, json: unknown): Show {
  const show = validateMovie(json)
  if (slug === 'christmas-cats-short') show.title = 'CHRISTMAS CATS - SHORT'
  return show
}

const filmCache = new Map<string, Show>()

// Every movie dropped into src/movies/ lands on this shelf and airs on CH 35.
// Full script JSON only loads when a viewer tunes to that film.
export const FILMS: readonly Film[] = (
  published
    ? published.catalog
        .filter((e) => e.channel === 35)
        .flatMap(({ slug }) => {
          try {
            const show = normalizeFilm(slug, published!.scripts[slug])
            filmCache.set(slug, show)
            return [{ slug, title: show.title, minutes: Math.max(1, Math.round(runtimeOf(show.cues) / 60)) }]
          } catch (error) {
            console.warn(`[films] ${slug} is not ready to air`, error)
            return []
          }
        })
    : manifestMovies.map(({ slug, title, minutes }) => ({ slug, title, minutes }))
).sort((a, b) => a.slug.localeCompare(b.slug))

export function peekFilm(slug: string): Show | undefined {
  return filmCache.get(slug)
}

export async function loadFilm(slug: string): Promise<Show | null> {
  const cached = filmCache.get(slug)
  if (cached) return cached
  try {
    const raw = await loadRepoMovie(slug)
    const show = normalizeFilm(slug, raw)
    filmCache.set(slug, show)
    return show
  } catch (error) {
    console.warn(`[films] ${slug} is not ready to air`, error)
    return null
  }
}

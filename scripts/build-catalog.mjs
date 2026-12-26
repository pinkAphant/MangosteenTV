// Node 24. Run from the repo with: node scripts/build-catalog.mjs <output.json> [revision]
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { episodeOrder } from '../src/engine/episodeOrder.ts'
import { parseScript } from '../src/engine/screenplay.ts'
import { stations, validateMovie, validateShow } from '../src/engine/showScript.ts'
import { timeline } from '../src/engine/timeline.ts'

// The pixel player needs the same clock as the studio, including measured dialogue,
// zero-length camera cuts, and default holds injected by the validators.
export function pixelProgram(show, source) {
  const starts = timeline(show)
  const cues = show.cues.map(({ hold, seconds, ...cue }, i) => ({
    ...cue, end: Math.round(starts[i + 1] * 1000) / 1000,
  }))
  const cast = Object.create(null)
  for (const [id, { voice, ...actor }] of Object.entries(show.cast)) {
    // Retain mixed-case names on pixel caption cards. The 3D HUD uppercases them.
    const name = source.cast[id].name
    if (typeof name === 'string' && name.trim()) actor.name = name.trim().slice(0, 32)
    cast[id] = actor
  }
  return { cast, cues }
}

// Records come from both directories. Reject an invalid update as a whole so the
// last published catalog stays playable and a bad file cannot hide other shows.
export function buildCatalog(records, revision) {
  if (!records.length) throw new Error('No shows or movies found')
  const programs = Object.create(null)
  const scripts = Object.create(null)
  const catalog = []
  const titles = [...new Set(records.filter(r => !r.movie).map(r => r.json?.title))].sort()
  const channels = new Map(titles.map((title, i) => [title, stations[title] ?? 200 + i]))
  for (const { slug, json, movie } of records) {
    const path = `src/${movie ? 'movies' : 'shows'}/${slug}.json`
    try {
      if (!/^[a-z0-9][a-z0-9_-]*$/.test(slug)) throw new Error('Invalid slug')
      if (Object.hasOwn(scripts, slug)) throw new Error('Duplicate slug across programs')
      if (typeof json?.title !== 'string' || !json.title.trim()) throw new Error('Missing title')
      const show = movie ? validateMovie(json) : validateShow(json)
      if (show.cues.length !== json.cues.length) throw new Error('Some cues were dropped by the validator')
      const { cast, cues } = pixelProgram(show, json)
      const title = movie ? (slug === 'christmas-cats-short' ? 'CHRISTMAS CATS (SHORT)' : show.title) : json.title
      const episode = show.episode || cues.find(c => c.do === 'title')?.sub || title
      const channel = movie ? 35 : channels.get(title)
      if (!Number.isSafeInteger(channel) || (!movie && channel === 35)) throw new Error('Invalid channel')
      scripts[slug] = json
      programs[slug] = { cast, cues }
      catalog.push({
        title, slug, episode, channel, set: show.set,
        duration: cues.at(-1).end, leads: Object.values(cast).slice(0, 3),
      })
    } catch (error) {
      throw new Error(`${path}: ${error.message}`, { cause: error })
    }
  }
  catalog.sort((a, b) => a.channel - b.channel || (a.channel === 35
    ? a.slug.localeCompare(b.slug)
    : episodeOrder({ slug: a.slug, json: scripts[a.slug] }, { slug: b.slug, json: scripts[b.slug] })))
  const version = 1
  revision ||= createHash('sha256').update(JSON.stringify({ version, catalog, programs, scripts })).digest('hex')
  return { version, revision, catalog, programs, scripts }
}

export function readScripts(root = resolve(import.meta.dirname, '../src')) {
  return ['shows', 'movies'].flatMap(dir => {
    const folder = join(root, dir)
    return readdirSync(folder).filter(name => name.endsWith('.json') || name.endsWith('.script')).sort().map(name => {
      const path = join(folder, name)
      const isScript = name.endsWith('.script')
      try {
        const text = readFileSync(path, 'utf8')
        let json
        if (isScript) {
          const parsed = parseScript(text)
          if (parsed.problems.length) {
            const p = parsed.problems[0]
            throw new Error(`${p.line ? `line ${p.line}: ` : ''}${p.message}`)
          }
          json = parsed.show
        } else {
          json = JSON.parse(text)
        }
        return { slug: name.replace(/\.(json|script)$/, ''), movie: dir === 'movies', json }
      } catch (error) {
        throw new Error(`${path}: ${error.message}`, { cause: error })
      }
    })
  })
}

if (import.meta.main) {
  const [, , output, revision] = process.argv
  if (!output) throw new Error('Usage: node scripts/build-catalog.mjs <output.json> [revision]')
  const feed = buildCatalog(readScripts(), revision)
  mkdirSync(dirname(output), { recursive: true })
  const tmp = `${output}.${process.pid}.tmp`
  try {
    writeFileSync(tmp, JSON.stringify(feed) + '\n')
    renameSync(tmp, output)
  } finally {
    rmSync(tmp, { force: true })
  }
  console.log(`Published catalog file ${output} (${feed.catalog.length} programs, ${feed.revision})`)
}

import assert from 'node:assert/strict'
import test from 'node:test'
import { buildCatalog, pixelProgram, readScripts } from './build-catalog.mjs'
import { gateMovie } from './movie-gate.mjs'
import { readTvManifest } from './tv-manifest.mjs'
import { parseScript, toScript } from '../src/engine/screenplay.ts'
import { stations, validateMovie, validateShow } from '../src/engine/showScript.ts'
import { timeline } from '../src/engine/timeline.ts'

function episode(slug, label, title = 'DOGS AND BUGS') {
  return {
    slug, movie: false,
    json: {
      format: 'mangosteen-show/1', title, episode: label, set: 'yard',
      cast: { pip: { name: 'Pip', look: 'bug', color: '#cc3300', voice: { pitch: 2 } } },
      cues: [
        { do: 'title', text: title, hold: 1 },
        { do: 'cam', shot: 'pip' },
        { do: 'say', who: 'pip', text: 'Hi!' },
        { do: 'act', who: 'pip', anim: 'hop' },
      ],
    },
  }
}

test('one new script updates both editions, preserving episode order and IDs', () => {
  const ten = episode('ep-ten', 'S1E10 Ten')
  const two = episode('ep-two', 'S1E2 Two')
  const alt = episode('ep-two-b', 'S1E2 Alternate')
  const before = buildCatalog([ten, alt])
  const after = buildCatalog([ten, alt, two])
  assert.notEqual(before.revision, after.revision)
  assert.deepEqual(after.catalog.map(e => e.slug), ['ep-two', 'ep-two-b', 'ep-ten'])
  assert.equal(after.catalog[0].channel, 45)
  assert.equal(after.catalog[0].leads[0].name, 'Pip')
  assert.equal(after.scripts['ep-two'].cast.pip.voice.pitch, 2)
  assert.equal(Object.hasOwn(after.programs['ep-two'].cast.pip, 'voice'), false)
  assert.deepEqual(after.programs['ep-two'].cues.map(c => c.end), [1, 1, 1.714, 2.514])
  assert.equal(after.catalog[0].duration, 2.514)
})

test('film scenes keep measured speech, scene membership, and title-card subtitle', () => {
  const { json } = episode('film', undefined)
  json.format = 'mangosteen-movie/1'
  json.cues[0].sub = 'A short'
  json.cues[1] = { do: 'set', name: 'beach' }
  json.cues[2].seconds = 2.345
  const feed = buildCatalog([{ slug: 'film', movie: true, json }], 'rev1')
  assert.equal(feed.revision, 'rev1')
  assert.equal(feed.catalog[0].channel, 35)
  assert.equal(feed.catalog[0].episode, 'A short')
  assert.equal(feed.catalog[0].set, 'beach')
  assert.deepEqual(feed.programs.film.cues[1].cast, ['pip'])
  assert.equal(feed.programs.film.cues[2].end, 3.345)
})

test('a bad script or duplicate URL cannot silently replace a valid catalog', () => {
  const item = episode('sample', 'S1E1')
  assert.throws(() => buildCatalog([]), /No shows/)
  assert.throws(() => buildCatalog([item, { ...item, movie: true }]), /movies\/sample.json: Duplicate slug/)
  assert.throws(() => buildCatalog([{ ...item, slug: '../bad' }]), /Invalid slug/)
  item.json.cues[2].who = 'nobody'
  assert.throws(() => buildCatalog([item]), /shows\/sample.json: .*not in the cast/)
  item.json.cues[2].who = 'pip'
  item.json.cues.push(...Array(117).fill({ do: 'fx' }))
  assert.throws(() => buildCatalog([item]), /cues were dropped/)
})

test('all checked-in episodes and movies survive a JSON round trip on the studio clock', () => {
  const records = readScripts()
  const feed = JSON.parse(JSON.stringify(buildCatalog(records)))
  assert.equal(feed.version, 1)
  assert.equal(feed.catalog.length, records.length)
  const entries = new Map(feed.catalog.map(e => [e.slug, e]))
  for (const { slug, movie, json } of records) {
    assert.deepEqual(feed.scripts[slug], json)
    const show = movie ? validateMovie(json) : validateShow(json)
    const { cues, cast } = feed.programs[slug]
    const starts = timeline(show)
    assert.equal(cues.length, show.cues.length, slug)
    assert.equal(cues.at(-1).end, entries.get(slug).duration, slug)
    for (const [i, cue] of cues.entries()) {
      assert.equal(cue.do, show.cues[i].do, slug)
      assert.equal(cue.text, show.cues[i].text, slug)
      assert.ok(Math.abs(cue.end - starts[i + 1]) < 0.000501, slug)
      if (cue.who) assert.ok(Object.hasOwn(cast, cue.who), slug)
    }
  }
})

test('checked-in shows have matching station numbers, episode labels, and unique S#E# codes', () => {
  const seen = new Map()
  for (const { slug, movie, json } of readScripts()) {
    if (movie) continue
    assert.equal(json.channel, stations[json.title], `${slug}: channel ${json.channel} !== stations[${JSON.stringify(json.title)}] (${stations[json.title]})`)
    assert.ok(typeof json.episode === 'string' && json.episode.trim(), `${slug}: missing episode label`)
    const code = /^S(\d+)E(\d+)\b/i.exec(json.episode.trim())
    if (code) {
      const key = `${json.title}::S${Number(code[1])}E${Number(code[2])}`
      assert.equal(seen.has(key), false, `${slug}: duplicate episode ${key} (already in ${seen.get(key)})`)
      seen.set(key, slug)
    }
  }
})

test('flat .script episodes load natively and custom title cards round-trip losslessly', () => {
  const records = readScripts()
  const bob = records.find((r) => r.slug === 'boring-bob-e1')
  assert.ok(bob, 'expected boring-bob-e1.script in readScripts()')
  assert.equal(bob.movie, false)
  assert.equal(bob.json.channel, 76)
  assert.equal(bob.json.cues.at(-1).text, 'ZERO BRACES')
  assert.equal(bob.json.cues.at(-1).sub, 'Four lines. Still standing.')

  const manifest = readTvManifest()
  assert.ok(manifest.shows.some((s) => s.slug === 'boring-bob-e1' && s.channel === 76))

  for (const slug of ['bobby-orders-a-bagel', 'bobby-and-the-beige-bugatti', 'bobby-and-the-brochure-apple', 'christmas-cats']) {
    const movie = records.find((r) => r.slug === slug)
    assert.ok(movie, slug)
    const script = toScript(movie.json)
    assert.equal(script.includes('{') || script.includes('}'), false, `${slug}: emitted braces`)
    const parsed = parseScript(script)
    assert.deepEqual(parsed.problems, [], `${slug}: parse problems`)
    const vBefore = validateMovie(movie.json)
    const vAfter = validateMovie(parsed.show)
    assert.deepEqual(vAfter, vBefore, `${slug}: validated Show differed on toScript -> parseScript`)
    assert.deepEqual(
      pixelProgram(vAfter, parsed.show),
      pixelProgram(vBefore, movie.json),
      `${slug}: pixelProgram differed on toScript -> parseScript`,
    )
  }
})

test('every checked-in program round-trips losslessly through flat zero-brace .script', () => {
  for (const { slug, movie, json } of readScripts()) {
    const script = toScript(json)
    assert.equal(script.includes('{') || script.includes('}'), false, `${slug}: emitted braces`)
    const parsed = parseScript(script)
    assert.deepEqual(parsed.problems, [], `${slug}: ${JSON.stringify(parsed.problems)}`)
    assert.equal(parsed.movie, movie, slug)
    const vBefore = movie ? validateMovie(json) : validateShow(json)
    const vAfter = movie ? validateMovie(parsed.show) : validateShow(parsed.show)
    assert.deepEqual(vAfter, vBefore, `${slug}: validated Show differed`)
    assert.deepEqual(pixelProgram(vAfter, parsed.show), pixelProgram(vBefore, json), `${slug}: pixelProgram differed`)
  }
})

test('all checked-in movies and validateMovie exports pass the production movie gate', () => {
  for (const { slug, movie, json } of readScripts()) {
    if (!movie) continue
    assert.deepEqual(gateMovie(json).gateErrors, [], `${slug}: checked-in movie failed gateMovie`)
    assert.deepEqual(gateMovie(validateMovie(json)).gateErrors, [], `${slug}: validateMovie stripped sets or broke gateMovie`)
  }
  const draft = parseScript('TITLE: TEST FILM\nRATING: PG\nSEED: 2\nCAST: a=fox, b=owl\n\n[set radio]\na (smug): Hello.\n[set bridge]\nb (giddy): Bye.\n')
  assert.deepEqual(draft.problems, [])
  const exported = validateMovie(draft.show)
  assert.equal(exported.rating, 'PG')
  assert.deepEqual(exported.sets, ['radio', 'bridge'])
  assert.deepEqual(gateMovie(exported).gateErrors, [])
  assert.deepEqual(gateMovie(exported).warnings, [])
})

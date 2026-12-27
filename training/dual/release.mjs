import fs from 'node:fs'
import assert from 'node:assert/strict'
import { tests } from './prompts.mjs'
import { direct } from './direct.mjs'
import { parseScript, toScript } from '../../src/engine/screenplay.ts'
const dir = '.training/dual/'
const report = JSON.parse(fs.readFileSync(dir + 'report.json'))
assert.equal(report.tuned.results.length, 12)
const stages = [
  ['moon-over-margherita', [0, 5, 7], 'pizza', 10],
  ['the-last-ticket', [0, 5, 14], 'sushi', 15],
  ['the-hole-truth', [0, 6, 11], 'donut', 8],
  ['the-cooling-fee', null, 'fries', 1],
  ['the-skyline-audit', null, null, -1],
  ['the-apple-that-was-sold-twice', null, 'apple', 3],
]
const folder = dir + 'air/'
fs.mkdirSync(folder, { recursive: true })
for (const [i, [slug, cuts, food, drop]] of stages.entries()) {
  const t = tests[i]
  const raw = fs.readFileSync(dir + 'tuned/' + t.id + '.txt', 'utf8')
  const { show, script } = direct(raw, { ...t, cuts, drop })
  const dialogue = (show) => show.cues.filter((c) => c.do === 'say').map((c) => [c.who, c.text])
  assert.deepEqual(dialogue(show), dialogue(parseScript(raw).show))
  if (food) show.food = [food]
  const movie = t.task === 'movie'
  if (!movie) {
    show.channel = 72 + (i - 3)
    delete show.episode
  }
  show.cues[0].sub = t.sets.join(' - ')
  const json = JSON.stringify(show, null, 2) + '\n'
  const flat = toScript(show)
  const scriptPath = 'src/' + (movie ? 'movies' : 'shows') + '/glm-' + slug + '.script'
  const jsonPath = 'src/' + (movie ? 'movies' : 'shows') + '/glm-' + slug + '.json'
  if (fs.existsSync(scriptPath)) assert.equal(fs.readFileSync(scriptPath, 'utf8'), flat, 'A local edit exists at ' + scriptPath)
  else if (fs.existsSync(jsonPath)) assert.equal(fs.readFileSync(jsonPath, 'utf8'), json, 'A local edit exists at ' + jsonPath)
  else fs.writeFileSync(scriptPath, flat, { flag: 'wx' })
  fs.writeFileSync(folder + slug + '.json', json)
  fs.writeFileSync(folder + slug + '.txt', script + '\n')
  console.log(show.title, dialogue(show).length)
}
// Two additional live Studio requests use explicit scene syntax. These are
// separate from the paired evaluation. Preserve the model's scene tags.
for (const [task, slug, food] of [
  ['movie', 'the-case-of-the-melted-alibi', 'sundae'],
  ['episode', 'night-shift-at-the-boba-cafe', 'boba'],
]) {
  const file = dir + 'live-' + task + '.json'
  if (!fs.existsSync(file)) continue
  const row = JSON.parse(fs.readFileSync(file, 'utf8'))
  assert.equal(row.content, row.source)
  const { show, problems, movie } = parseScript(row.content)
  assert.deepEqual(problems, [])
  assert.equal(movie, task === 'movie')
  for (const member of Object.values(show.cast)) member.name = member.look
  show.food = [food]
  if (!movie) show.channel = 75
  const { validateMovie, validateShow } = await import('../../src/engine/showScript.ts')
  const ready = (movie ? validateMovie : validateShow)(show)
  const json = JSON.stringify(ready, null, 2) + '\n'
  const flat = toScript(ready)
  const scriptPath = 'src/' + (movie ? 'movies' : 'shows') + '/glm-' + slug + '.script'
  const jsonPath = 'src/' + (movie ? 'movies' : 'shows') + '/glm-' + slug + '.json'
  if (fs.existsSync(scriptPath)) assert.equal(fs.readFileSync(scriptPath, 'utf8'), flat)
  else if (fs.existsSync(jsonPath)) assert.equal(fs.readFileSync(jsonPath, 'utf8'), json)
  else fs.writeFileSync(scriptPath, flat, { flag: 'wx' })
  fs.writeFileSync(folder + slug + '.json', json)
  fs.writeFileSync(folder + slug + '.txt', row.content + '\n')
  console.log(ready.title, ready.cues.filter((c) => c.do === 'say').length)
}
const rates = []
for (const label of ['base', 'tuned']) {
  for (const [task, row] of Object.entries(report[label].counts)) {
    rates.push({ label, task, clean: row.runnable, exact: row.spec, n: row.n, usd: row.meanUsdAtBaseRates })
  }
}
fs.writeFileSync('src/engine/adapterTrials.json', JSON.stringify(rates, null, 2) + '\n')

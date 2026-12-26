// One independent script per brief. Keep the first run, test split and teacher responses intact.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { messages } from './brief.mjs'
import { parseScript } from '../../src/engine/screenplay.ts'
import { validateMovie, validateShow } from '../../src/engine/showScript.ts'
import { cases } from './cases.mjs'
const dir = '.training/pocket/'
const dest = dir + 'second/'
fs.mkdirSync(dest, { recursive: true })
const samples = fs
  .readFileSync(dir + 'train.jsonl', 'utf8')
  .trim()
  .split('\n')
  .map(JSON.parse)
const manifest = JSON.parse(fs.readFileSync(dir + 'manifest.json')).filter((row) => row.split === 'train')
const rows = []
const briefs = new Set(cases.map((t) => t.brief))
const seen = new Map()
const hash = (text) => createHash('sha256').update(text).digest('hex')
function add(task, brief, content, source) {
  assert(!briefs.has(brief), brief)
  briefs.add(brief)
  rows.push({
    task,
    source,
    hash: hash(brief),
    messages: [...messages(task, brief), { role: 'assistant', content }],
  })
}
for (const [i, row] of samples.entries()) {
  const { family, task } = manifest[i]
  const count = seen.get(family) ?? 0
  seen.set(family, count + 1)
  const text = row.messages.at(-1).content
  let brief = row.messages[1].content
  if (task === 'cad') {
    if (count >= 5) continue
    // Alternate between absolute height, width and the full bounding box.
    if (count % 3 !== 2)
      brief = brief.replace(/XYZ (\d+) x (\d+) x (\d+) mm/, (_, x, y) =>
        count % 3 ? 'Height ' + y + ' mm' : 'Width ' + x + ' mm',
      )
  } else if (count) continue
  add(task, brief, text, family)
}
const reason = {}
let usd = 0
const dialogue = new Set()
for (let i = 0; i < 112; i++) {
  const { t, content, finish, usd: cost } = JSON.parse(fs.readFileSync(dir + 'teacher/' + i + '.json'))
  usd += cost
  const reject = (why) => {
    reason[i] = why
  }
  const [title, ...lines] = content
    .trim()
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)
  if (finish !== 'stop' || !/^TITLE: .{1,32}$/.test(title)) {
    reject('title or finish')
    continue
  }
  if (
    lines.length < 10 ||
    lines.length > 16 ||
    lines.length % 2 ||
    lines.some((s, i) => !s.startsWith(i % 2 ? 'b: ' : 'a: '))
  ) {
    reject('speaker sequence')
    continue
  }
  if (!lines.join(' ').toLowerCase().includes(t.food) || lines.some((s) => /[()\[\]]/.test(s))) {
    reject('prop or inline stage direction')
    continue
  }
  if (new Set(lines).size !== lines.length || lines.some((s) => s.length > 40 && dialogue.has(s))) {
    reject('repeated dialogue')
    continue
  }
  const body = [title, 'CAST: ' + t.cast]
  const movie = t.task === 'movie'
  if (!movie) body.push('SET: ' + t.sets[0])
  body.push('[cam auto]')
  for (const [j, line] of lines.entries()) {
    if (movie && j % 4 === 0 && j <= 8) body.push('[set ' + t.sets[j / 4] + ']')
    if (j === 8) body.push('[fx 2]')
    body.push(line)
  }
  const text = body.join('\n')
  const parsed = parseScript(text)
  if (parsed.problems.length) {
    reject(parsed.problems[0].message)
    continue
  }
  const show = (movie ? validateMovie : validateShow)(parsed.show)
  const playable = show.cues.filter((c) => c.do === 'say').map((c) => c.who + ': ' + c.text)
  if (JSON.stringify(playable) !== JSON.stringify(lines)) {
    reject('changed by player')
    continue
  }
  for (const line of lines) dialogue.add(line)
  add(t.task, t.brief, text, 'teacher/' + i)
}
rows.sort((a, b) => a.hash.localeCompare(b.hash))
const data = rows.map(({ messages }) => JSON.stringify({ messages })).join('\n') + '\n'
if (fs.existsSync(dest + 'train.jsonl')) assert.equal(hash(data), hash(fs.readFileSync(dest + 'train.jsonl')))
else fs.writeFileSync(dest + 'train.jsonl', data, { flag: 'wx' })
fs.copyFileSync(dir + 'valid.jsonl', dest + 'valid.jsonl')
const counts = Object.fromEntries(
  ['episode', 'movie', 'cad'].map((task) => [task, rows.filter((r) => r.task === task).length]),
)
fs.writeFileSync(
  dest + 'manifest.json',
  JSON.stringify({ usd, counts, reason, rows: rows.map(({ messages, ...row }) => row) }, null, 2),
)
console.log(counts, rows.length, usd, hash(data), Object.keys(reason).length, 'rejected')

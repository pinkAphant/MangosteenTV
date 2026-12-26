#!/usr/bin/env node
// CLI for the flat screenplay format. The parser lives in src/engine/screenplay.ts,
// shared with the Writers Room page (/writers-room.html on the dev server).
//
//   node --experimental-strip-types scripts/show-script.mjs cheatsheet
//   node --experimental-strip-types scripts/show-script.mjs prompt [--movie]
//   node --experimental-strip-types scripts/show-script.mjs to-script <show-or-movie.json>
//   node --experimental-strip-types scripts/show-script.mjs to-json <script.txt> [--cast-from <show.json>] [--strict] [--out <out.json>]
//   node --experimental-strip-types scripts/show-script.mjs export-jsonl [--dir src/shows] [--out shows.jsonl]

import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { cheatsheet, parseScript, toScript, writerPrompt } from '../src/engine/screenplay.ts'

const flag = (args, name) => {
  const i = args.indexOf(name)
  return i >= 0 && i + 1 < args.length ? args[i + 1] : null
}

const [, , cmd, ...args] = process.argv
const target = args[0]

if (cmd === 'cheatsheet') {
  console.log(cheatsheet())
} else if (cmd === 'prompt') {
  process.stdout.write(writerPrompt(args.includes('--movie')))
} else if (cmd === 'to-script' && target) {
  const raw = readFileSync(target, 'utf8')
  process.stdout.write(target.endsWith('.script') ? raw : toScript(JSON.parse(raw)))
} else if (cmd === 'to-json' && target) {
  const castFrom = flag(args, '--cast-from')
  const base = castFrom ? JSON.parse(readFileSync(castFrom, 'utf8')) : null
  const { show, problems } = parseScript(readFileSync(target, 'utf8'), base)
  for (const p of problems) console.error(`warn: ${p.line ? `line ${p.line}: ` : ''}${p.message}`)
  if (args.includes('--strict') && problems.length) {
    console.error(`FAIL: ${problems.length} problem(s) in --strict mode`)
    process.exit(1)
  }
  const json = JSON.stringify(show, null, 2) + '\n'
  const out = flag(args, '--out')
  if (out) {
    writeFileSync(out, json)
    console.error(`Wrote ${out} (${show.format})`)
  } else process.stdout.write(json)
} else if (cmd === 'export-jsonl') {
  const dir = flag(args, '--dir') ?? 'src/shows'
  const out = flag(args, '--out') ?? 'shows.jsonl'
  const rows = readdirSync(dir).filter((f) => f.endsWith('.json') || f.endsWith('.script')).sort().map((file) => {
    const raw = readFileSync(join(dir, file), 'utf8')
    const script = (file.endsWith('.script') ? toScript(parseScript(raw).show) : toScript(JSON.parse(raw))).trimEnd()
    const cut = script.indexOf('\n\n')
    return JSON.stringify({ file, prompt: script.slice(0, cut), completion: script.slice(cut + 2) })
  })
  writeFileSync(out, rows.join('\n') + '\n')
  console.log(`Exported ${rows.length} scripts to ${out}`)
} else {
  console.error('Usage:')
  console.error('  node --experimental-strip-types scripts/show-script.mjs cheatsheet')
  console.error('  node --experimental-strip-types scripts/show-script.mjs prompt [--movie]')
  console.error('  node --experimental-strip-types scripts/show-script.mjs to-script <show-or-movie.json>')
  console.error('  node --experimental-strip-types scripts/show-script.mjs to-json <script.txt> [--cast-from <show.json>] [--strict] [--out <out.json>]')
  console.error('  node --experimental-strip-types scripts/show-script.mjs export-jsonl [--dir src/shows] [--out shows.jsonl]')
  process.exit(1)
}

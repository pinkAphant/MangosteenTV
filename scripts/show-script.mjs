#!/usr/bin/env node
// CLI for the flat screenplay format. The parser lives in src/engine/screenplay.ts,
// shared with the Writers Room page (/writers-room.html on the dev server).
//
//   node --experimental-strip-types scripts/show-script.mjs cheatsheet
//   node --experimental-strip-types scripts/show-script.mjs prompt [--movie]
//   node --experimental-strip-types scripts/show-script.mjs to-script <file-or-dir> [--out <out.script>] [--in-place]
//   node --experimental-strip-types scripts/show-script.mjs to-json <file-or-dir> [--cast-from <show.json>] [--strict] [--out <out.json>]
//   node --experimental-strip-types scripts/show-script.mjs verify-roundtrip [--dir src]
//   node --experimental-strip-types scripts/show-script.mjs export-jsonl [--dir src/shows] [--out shows.jsonl]

import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { cheatsheet, parseScript, toScript, writerPrompt } from '../src/engine/screenplay.ts'
import { validateMovie, validateShow } from '../src/engine/showScript.ts'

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
} else if (cmd === 'to-script' && target && !target.startsWith('--')) {
  const out = flag(args, '--out')
  const inPlace = args.includes('--in-place')
  if (statSync(target).isDirectory()) {
    const outDir = out ?? target
    mkdirSync(outDir, { recursive: true })
    let count = 0
    for (const file of readdirSync(target).filter((f) => f.endsWith('.json') || f.endsWith('.script')).sort()) {
      const srcPath = join(target, file)
      const raw = readFileSync(srcPath, 'utf8')
      const show = file.endsWith('.script') ? parseScript(raw).show : JSON.parse(raw)
      const script = toScript(show)
      const check = parseScript(script)
      if (check.problems.length) throw new Error(`${srcPath}: ${check.problems[0].message}`)
      const slug = basename(file).replace(/\.(json|script)$/, '')
      const destPath = join(outDir, `${slug}.script`)
      writeFileSync(destPath, script)
      if (inPlace && file.endsWith('.json') && destPath !== srcPath) unlinkSync(srcPath)
      count++
    }
    console.error(`Converted ${count} file(s) to .script in ${outDir}`)
  } else {
    const raw = readFileSync(target, 'utf8')
    const show = target.endsWith('.script') ? parseScript(raw).show : JSON.parse(raw)
    const script = toScript(show)
    const check = parseScript(script)
    if (check.problems.length) throw new Error(`${target}: ${check.problems[0].message}`)
    const destPath = out ?? (inPlace ? target.replace(/\.json$/, '.script') : null)
    if (destPath) {
      mkdirSync(dirname(destPath), { recursive: true })
      writeFileSync(destPath, script)
      if (inPlace && target.endsWith('.json') && destPath !== target) unlinkSync(target)
      console.error(`Wrote ${destPath}`)
    } else {
      process.stdout.write(script)
    }
  }
} else if (cmd === 'to-json' && target && !target.startsWith('--')) {
  const castFrom = flag(args, '--cast-from')
  const base = castFrom ? JSON.parse(readFileSync(castFrom, 'utf8')) : null
  const out = flag(args, '--out')
  const strict = args.includes('--strict')
  if (statSync(target).isDirectory()) {
    if (!out) {
      console.error('FAIL: to-json on a directory requires --out <dir>')
      process.exit(1)
    }
    mkdirSync(out, { recursive: true })
    let count = 0
    for (const file of readdirSync(target).filter((f) => f.endsWith('.script') || f.endsWith('.json')).sort()) {
      const srcPath = join(target, file)
      const raw = readFileSync(srcPath, 'utf8')
      let show
      if (file.endsWith('.json')) {
        show = JSON.parse(raw)
      } else {
        const parsed = parseScript(raw, base)
        for (const p of parsed.problems) console.error(`warn: ${file}:${p.line || 0}: ${p.message}`)
        if (strict && parsed.problems.length) process.exit(1)
        show = parsed.show
      }
      const slug = basename(file).replace(/\.(json|script)$/, '')
      writeFileSync(join(out, `${slug}.json`), JSON.stringify(show, null, 2) + '\n')
      count++
    }
    console.error(`Converted ${count} file(s) to .json in ${out}`)
  } else {
    const raw = readFileSync(target, 'utf8')
    let show
    if (target.endsWith('.json')) {
      show = JSON.parse(raw)
    } else {
      const parsed = parseScript(raw, base)
      for (const p of parsed.problems) console.error(`warn: ${p.line ? `line ${p.line}: ` : ''}${p.message}`)
      if (strict && parsed.problems.length) {
        console.error(`FAIL: ${parsed.problems.length} problem(s) in --strict mode`)
        process.exit(1)
      }
      show = parsed.show
    }
    const json = JSON.stringify(show, null, 2) + '\n'
    if (out) {
      mkdirSync(dirname(out), { recursive: true })
      writeFileSync(out, json)
      console.error(`Wrote ${out} (${show.format})`)
    } else process.stdout.write(json)
  }
} else if (cmd === 'verify-roundtrip') {
  const rootDir = flag(args, '--dir') ?? 'src'
  let total = 0
  for (const sub of ['shows', 'movies']) {
    const dir = existsSync(join(rootDir, sub)) ? join(rootDir, sub) : null
    if (!dir) continue
    for (const file of readdirSync(dir).filter((f) => f.endsWith('.script') || f.endsWith('.json')).sort()) {
      const full = join(dir, file)
      const raw = readFileSync(full, 'utf8')
      const show1 = file.endsWith('.json') ? JSON.parse(raw) : parseScript(raw).show
      const script1 = toScript(show1)
      const parsed2 = parseScript(script1)
      if (parsed2.problems.length) throw new Error(`${full}: ${parsed2.problems[0].message}`)
      const v1 = sub === 'movies' ? validateMovie(show1) : validateShow(show1)
      const v2 = sub === 'movies' ? validateMovie(parsed2.show) : validateShow(parsed2.show)
      if (JSON.stringify(v1) !== JSON.stringify(v2)) throw new Error(`${full}: AST mismatch on round-trip`)
      if (toScript(parsed2.show) !== script1) throw new Error(`${full}: .script text mismatch on round-trip`)
      total++
    }
  }
  console.log(`Verified lossless .script <-> .json round-trip across ${total} programs`)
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
  console.error('  node --experimental-strip-types scripts/show-script.mjs to-script <file-or-dir> [--out <out.script>] [--in-place]')
  console.error('  node --experimental-strip-types scripts/show-script.mjs to-json <file-or-dir> [--cast-from <show.json>] [--strict] [--out <out.json>]')
  console.error('  node --experimental-strip-types scripts/show-script.mjs verify-roundtrip [--dir src]')
  console.error('  node --experimental-strip-types scripts/show-script.mjs export-jsonl [--dir src/shows] [--out shows.jsonl]')
  process.exit(1)
}

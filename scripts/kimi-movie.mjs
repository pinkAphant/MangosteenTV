// Ask Fireworks Kimi K3.1 Pro to write one feature movie in the flat screenplay format,
// then convert it to mangosteen-movie/1 JSON with parseScript and validate it.
//   node --experimental-strip-types scripts/kimi-movie.mjs <slug> "<creative brief>"
// Needs FIREWORKS_API_KEY. Writes scripts/.kimi-<slug>.txt and src/movies/<slug>.json.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { parseScript, toScript, writerPrompt } from '../src/engine/screenplay.ts'
import { validateMovie } from '../src/engine/showScript.ts'
import { gateMovie } from './movie-gate.mjs'

const [slug, brief] = process.argv.slice(2)
const MODEL = process.env.KIMI_MODEL || 'accounts/fireworks/models/kimi-k3p1-pro'
const KEY = process.env.FIREWORKS_API_KEY
if (!KEY || !slug || !brief) { console.error('usage: kimi-movie.mjs <slug> "<brief>"'); process.exit(2) }

const handoff = readFileSync('MOVIE-HANDOFF.md', 'utf8')
const crit = readFileSync('CRITTERS.md', 'utf8')
const scenes = readFileSync('SCENES.md', 'utf8')
const loadScriptRef = (slug) => {
  const s = `src/movies/${slug}.script`
  return existsSync(s) ? readFileSync(s, 'utf8') : toScript(JSON.parse(readFileSync(`src/movies/${slug}.json`, 'utf8')))
}
const bob = loadScriptRef('bobby-orders-a-bagel')
const ensemble = loadScriptRef('the-moon-in-the-mixing-bowl').split('\n').slice(0, 90).join('\n')

const SYSTEM = `You write feature-length puppet movies for MangosteenTV, a Y2K lo-fi puppet channel: chunky Dreamcast-era toon puppets on 480p tactile miniature sets.

# Shared movie rules (written for JSON; you will write the FLAT format below instead, same content rules)
${handoff}

# CRITTERS.md
${crit}

# SCENES.md
${scenes}

# The flat screenplay format you must output
${writerPrompt(true)}
Movie override: this is a FULL movie. 6 to 9 scenes, 180 to 240 spoken lines, max 4 characters on stage per scene. Use [face id emote 1.5] reaction shots and [hold 2] beats generously, [fx 2] only in scenes whose fx column is filled, and one [cam auto] before the first scene, which runs the camera for the whole movie.

# Style reference A: deadpan "Bobby" comedy (complete short)
${bob}

# Style reference B: warm critter ensemble (opening excerpt)
${ensemble}

Output ONLY the script, starting with TITLE:. No markdown fences, no commentary.`

// Streams, because a long movie takes longer than undici's 5 minute headers timeout.
async function ask(messages) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch('https://api.fireworks.ai/inference/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${KEY}`, Accept: 'text/event-stream' },
        body: JSON.stringify({ model: MODEL, max_tokens: 60000, temperature: 0.85, stream: true, messages }),
      })
      if (!r.ok || !r.body) { console.error('API error', r.status, (await r.text()).slice(0, 300)); continue }
      const decoder = new TextDecoder()
      let buf = ''
      let out = ''
      let chars = 0
      for await (const chunk of r.body) {
        buf += decoder.decode(chunk, { stream: true })
        let nl
        while ((nl = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, nl).trim()
          buf = buf.slice(nl + 1)
          if (!line.startsWith('data:') || line === 'data: [DONE]') continue
          const d = JSON.parse(line.slice(5)).choices?.[0]?.delta
          if (d?.content) out += d.content
          chars += (d?.content?.length ?? 0) + (d?.reasoning_content?.length ?? 0)
        }
        if (chars > 0 && chars % 4000 < 40) process.stdout.write('.')
      }
      process.stdout.write('\n')
      const t = out.replace(/<think>[\s\S]*?<\/think>/g, '').replace(/^```\w*$/gm, '').trim()
      if (t) return t
      console.error('empty response')
    } catch (e) { console.error('request failed', e instanceof Error ? e.message : e) }
  }
  throw new Error('no response')
}

const messages = [{ role: 'system', content: SYSTEM }, { role: 'user', content: brief }]
for (let attempt = 1; attempt <= 3; attempt++) {
  console.log(`${slug}: attempt ${attempt}`)
  const text = await ask(messages)
  const script = text.slice(Math.max(0, text.indexOf('TITLE:')))
  writeFileSync(`scripts/.kimi-${slug}.txt`, script + '\n')
  const { show, problems } = parseScript(script)
  const issues = problems.map((p) => `line ${p.line}: ${p.message}`)
  let report
  try {
    validateMovie(show)
    report = gateMovie(show)
    issues.push(...report.gateErrors)
  } catch (e) { issues.push(e instanceof Error ? e.message : String(e)) }
  if (report) console.log(`  ${report.says} lines, about ${report.seconds}s, cast ${report.cast}`)
  const short = report && report.says < 160
  if (!issues.length && !short) {
    writeFileSync(`src/movies/${slug}.script`, toScript(show))
    console.log(`wrote src/movies/${slug}.script`)
    for (const w of report.warnings) console.log('  warn: ' + w)
    process.exit(0)
  }
  console.log('  problems:\n   ' + [...issues, ...(short ? [`only ${report.says} lines; need 180+`] : [])].slice(0, 25).join('\n   '))
  messages.push({ role: 'assistant', content: script }, {
    role: 'user',
    content: `That draft has problems:\n${[...issues, ...(short ? [`Only ${report.says} spoken lines. A feature needs 180 to 240.`] : [])].slice(0, 40).join('\n')}\nRewrite the COMPLETE script with every problem fixed. Output only the script.`,
  })
}
console.error(`${slug}: failed after 3 attempts; last draft in scripts/.kimi-${slug}.txt`)
process.exit(1)

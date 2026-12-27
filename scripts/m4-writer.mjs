// Ask Fireworks MiniMax M4 to create a new show (bible) and its episodes in mangosteen-show/1 format.
//   node --experimental-strip-types scripts/m4-writer.mjs "<premise>" <slug> <episodes>
// Needs FIREWORKS_API_KEY. Writes src/shows/<slug>-e<N>.json, validated, with retries.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { parseScript, toScript } from '../src/engine/screenplay.ts'
import { validateShow } from '../src/engine/showScript.ts'

const [premise, slug, nStr = '4'] = process.argv.slice(2)
const N = Number(nStr)
const MODEL = process.env.MODEL || 'accounts/fireworks/models/minimax-m4'
const KEY = process.env.FIREWORKS_API_KEY
if (!KEY || !premise || !slug) { console.error('usage: m4-writer.mjs "<premise>" <slug> [episodes]'); process.exit(2) }

const lines = readFileSync('EPISODE-HANDOFF.md', 'utf8').split('\n')
const spec = [...lines.slice(0, 12), ...lines.slice(124, 353)].join('\n')
const crit = readFileSync('CRITTERS.md', 'utf8')
const scenes = readFileSync('SCENES.md', 'utf8')
const example = existsSync('src/shows/technically-bears.json')
  ? readFileSync('src/shows/technically-bears.json', 'utf8')
  : JSON.stringify(parseScript(readFileSync('src/shows/technically-bears.script', 'utf8')).show, null, 2)
const SYSTEM = `${spec}\n\n# CRITTERS.md\n${crit}\n\n# SCENES.md\n${scenes}\n\n# Complete example episode\n${example}\n\nIGNORE section 0/9/10 style tasks about 72 episodes. Your task is given by the user. Output ONLY one raw JSON object, no markdown fences, no commentary.`

async function ask(user, tries = 3) {
  for (let i = 0; i < tries; i++) {
    const r = await fetch('https://api.fireworks.ai/inference/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${KEY}` },
      body: JSON.stringify({ model: MODEL, max_tokens: 40000, temperature: 0.9, reasoning_effort: 'low', messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: user }] }),
    })
    const j = await r.json()
    const t = j.choices?.[0]?.message?.content
    if (t) return t.replace(/<think>[\s\S]*?<\/think>/g, '').replace(/^```(?:json)?|```$/gm, '').trim()
    console.error('API error', JSON.stringify(j).slice(0, 300))
  }
  throw new Error('no response')
}
const parse = (t) => JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1))

console.log('Stage 1: show bible')
const bibleFile = `scripts/.bible-${slug}.json`
const bible = existsSync(bibleFile) ? JSON.parse(readFileSync(bibleFile, 'utf8')) : parse(await ask(`Create a brand-new original MangosteenTV show. Premise: ${premise}
Return JSON: {"title":"UPPERCASE ENGLISH TITLE","channel":<45-54>,"set":"<valid set>","cast":{ ...full cast objects exactly per the spec, 3-4 characters, distinct voices... },"episodes":[ exactly ${N} items {"episode":"S1E<n> <Title Case Name>","logline":"two sentences, a running thread across episodes"} ]}`))
writeFileSync(`scripts/.bible-${slug}.json`, JSON.stringify(bible, null, 2))
console.log(bible.title, '| ch', bible.channel, '|', bible.set, '|', Object.keys(bible.cast).join(','))

const EXTEND = Number(process.env.EXTEND || 0)
if (EXTEND) {
  const have = bible.episodes.length
  const more = parse(await ask(`Show: ${bible.title}. Cast: ${JSON.stringify(Object.values(bible.cast).map((c) => c.name + ':' + c.look))}. Existing episodes:\n${bible.episodes.map((e) => e.episode + ': ' + e.logline).join('\n')}\nPlan ${EXTEND} NEW distinct episodes, numbered S1E${have + 1} to S1E${have + EXTEND}, with fresh premises that escalate running gags and callbacks. Return JSON {"episodes":[{"episode":"S1E<n> <Title Case Name>","logline":"two sentences"}]}`)).episodes
  bible.episodes.push(...more.slice(0, EXTEND))
  writeFileSync(bibleFile, JSON.stringify(bible, null, 2))
}
let ok = 0
for (let i = 0; i < bible.episodes.length; i++) {
  const ep = bible.episodes[i]
  const file = `src/shows/${slug}-e${i + 1}.script`
  if (existsSync(file) || existsSync(`src/shows/${slug}-e${i + 1}.json`)) { console.log('skip', file); continue }
  const prev = bible.episodes.slice(Math.max(0, i - 6), i).map((e) => `${e.episode}: ${e.logline}`).join('\n')
  let feedback = ''
  for (let attempt = 0; attempt < 3; attempt++) {
    const t = await ask(`Write one COMPLETE episode as a mangosteen-show/1 JSON file.
title: ${bible.title}\nepisode: ${ep.episode}\nchannel: ${bible.channel}\nset: ${bible.set}
Cast (copy verbatim, including voices): ${JSON.stringify(bible.cast)}
Logline: ${ep.logline}\nPrevious episodes (callbacks welcome):\n${prev || '(none, this is the pilot)'}
About 24 say lines, 60-120 seconds, G/PG, funny, with title cue first, cam cuts, acts, a clear ending button.${feedback}`)
    try {
      const raw = parse(t)
      validateShow(raw)
      writeFileSync(file, toScript(raw))
      console.log('wrote', file); ok++; break
    } catch (e) { feedback = `\n\nYour previous attempt failed validation: ${e.message}. Fix it.`; console.log('retry', file, e.message.slice(0, 120)) }
  }
}
console.log(`done ${ok}/${bible.episodes.length}`)

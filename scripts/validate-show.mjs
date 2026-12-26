// Check episode scripts (.json or flat .script) without opening a browser.
//   node --experimental-strip-types scripts/validate-show.mjs src/shows/my-episode.script
// Exits 1 if any script is invalid. Prints warnings for things that are valid but weak.
import { readFileSync } from 'node:fs'
import { parseScript } from '../src/engine/screenplay.ts'
import { ANIMS, EMOTE_NAMES, SETS, validateShow } from '../src/engine/showScript.ts'

const files = process.argv.slice(2)
if (!files.length) {
  console.error('usage: validate-show.mjs <show.script|show.json> [...]')
  process.exit(2)
}

let failed = false
for (const file of files) {
  try {
    const text = readFileSync(file, 'utf8')
    const parsed = file.endsWith('.script') ? parseScript(text) : null
    if (parsed?.problems.length) {
      failed = true
      console.error(`${file}: FAIL`)
      for (const p of parsed.problems) console.error(`  error: ${p.line ? `line ${p.line}: ` : ''}${p.message}`)
      continue
    }
    const raw = parsed ? parsed.show : JSON.parse(text)
    const show = validateShow(raw)
    const says = show.cues.filter((c) => c.do === 'say')
    const acts = show.cues.filter((c) => c.do === 'act').length
    const cams = show.cues.filter((c) => c.do === 'cam').length
    // ~14 characters a second at Parlando's pace, plus beats between lines
    const seconds = Math.round(
      show.cues.reduce((t, c) => t + (c.do === 'say' ? c.text.length / 14 + 0.5 : c.do === 'title' || c.do === 'act' || c.do === 'face' || c.do === 'fx' ? c.hold ?? 0 : 0), 0),
    )
    console.log(`${file}: OK  "${show.title}"${show.episode ? ' / ' + show.episode : ''}`)
    console.log(`  cast ${Object.keys(show.cast).length} (${Object.values(show.cast).map((c) => c.name + ':' + c.look).join(', ')})`)
    console.log(`  ${says.length} lines, ${acts} acts, ${cams} camera cuts, about ${seconds}s`)

    const warn = []
    // validateShow() silently repairs things. Compare against the raw input so the writer hears about it.
    const rawSays = (raw.cues ?? []).filter((c) => c.do === 'say')
    if (rawSays.length !== says.length) warn.push(`${rawSays.length - says.length} say cue(s) were empty after cleaning and got dropped`)
    for (const c of raw.cues ?? []) if (c.do === 'face' && !EMOTE_NAMES.includes(c.emote)) warn.push(`unknown face "${c.emote}", using neutral`)
    for (const c of rawSays) {
      if (typeof c.text === 'string' && c.text.trim().length > 96) warn.push(`line is ${c.text.trim().length} chars and will be cut at 96: "${c.text.slice(0, 40)}..."`)
      if (typeof c.text === 'string' && /[^a-zA-Z0-9 ,.!?'’"—…:;-]/.test(c.text)) warn.push(`line has characters the voice can't say and they will be stripped: "${c.text.slice(0, 40)}..."`)
      if (c.emote && !EMOTE_NAMES.includes(c.emote)) warn.push(`unknown emote "${c.emote}"`)
    }
    if (raw.set && raw.set !== show.set) warn.push(`unknown set "${raw.set}", using "${show.set}"`)
    if (raw.channel && raw.channel !== show.channel) warn.push(`series airs on CH ${show.channel} (legacy channel ${raw.channel})`)
    for (const c of raw.cues ?? []) if (c.do === 'act' && !ANIMS.includes(c.anim)) warn.push(`unknown anim "${c.anim}"`)
    for (const [id, m] of Object.entries(raw.cast)) for (const w of m.wear ?? []) if (!show.cast[id].wear?.includes(w)) warn.push(`${id} cannot wear "${w}"`)
    // Solo and club acts are allowed to monologue.
    if (show.set !== 'club' && Object.keys(show.cast).length > 1) for (let i = 2; i < says.length; i++) {
      if (says[i].who === says[i - 1].who && says[i].who === says[i - 2].who) warn.push(`${says[i].who} speaks 3 times in a row at line ${i + 1}`)
    }
    for (const [id, m] of Object.entries(show.cast)) {
      if (!says.some((c) => c.who === id)) warn.push(`${m.name} never speaks`)
      const sp = m.voice.speed ?? 1
      if (sp < 0.95 || sp > 1.06) warn.push(`${m.name} speed ${sp}: keep cast speed between 0.95 and 1.06 (the engine clamps the final pace to 0.94-1.09)`)
    }
    if (says.length < 8) warn.push('fewer than 8 lines; probably too short for an episode')
    if (!acts) warn.push('no act cues; the puppets will only talk')
    if (!show.cues.some((c) => c.do === 'cam')) warn.push('no camera cuts; every shot will be the wide')
    if (typeof raw.set === 'string' && raw.set !== show.set) warn.push(`set "${raw.set}" is not in ${SETS.join(', ')} and was replaced with "${show.set}"`)
    for (const [i, c] of (raw.cues ?? []).entries()) {
      if (c?.do === 'act' && typeof c.anim === 'string' && !ANIMS.includes(c.anim)) warn.push(`cues[${i}] anim "${c.anim}" is not in ${ANIMS.join(', ')} and was replaced with hop`)
    }
    for (const w of warn) console.log('  warn: ' + w)
  } catch (error) {
    failed = true
    console.error(`${file}: ${error instanceof Error ? error.message : error}`)
  }
}
process.exit(failed ? 1 : 0)

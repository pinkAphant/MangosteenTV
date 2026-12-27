import { parseScript } from '../../src/engine/screenplay.ts'
import { validateMovie, validateShow } from '../../src/engine/showScript.ts'

// Editorial pass only. The raw comparisons never import this module.
// Use the brief's actual actors and locations. Never invent or drop dialogue.
export function direct(text, { cast, sets, cuts, drop }) {
  const movie = sets.length > 1
  const header = /^TITLE:\s*(.+)$/im.exec(text)?.[1]?.trim()
  if (!header) throw Error('Missing film title')
  const body = text
    .trim()
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter((x) => x && !/^(?:TITLE|RATING|SET|EP|CAST|SEED|CHANNEL|FOOD|CAMERA|ACTOR\s+[\w-]+):|^\[(?:title|set|cam|fx)\b/i.test(x))
  const speech = /^[\w-]+(?:\s*\([^)]+\))?:\s*.+/
  const lines = body.filter((line) => speech.test(line)).length
  if (lines < sets.length) throw Error('Each set needs a spoken line')
  const marks = cuts ?? sets.map((_, i) => Math.floor((i * lines) / sets.length))
  const result = ['TITLE: ' + header, 'CAST: ' + cast]
  if (!movie) result.push('SET: ' + sets[0])
  result.push('[cam auto]')
  let i = 0
  for (const line of body) {
    if (speech.test(line)) {
      if (movie && marks.includes(i)) result.push('[set ' + sets[marks.indexOf(i)] + ']', '[hold 0.6]')
      if (i === drop) result.push('[fx 2]')
      i++
    }
    result.push(line)
  }
  const script = result.join('\n')
  const parsed = parseScript(script)
  if (parsed.problems.length) throw Error(parsed.problems.map((p) => p.message).join(', '))
  const show = (movie ? validateMovie : validateShow)(parsed.show)
  if (show.cues.filter((c) => c.do === 'say').length !== lines) throw Error('Dialogue count changed')
  return { show, script }
}

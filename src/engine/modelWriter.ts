import { SHOW_FORMAT, EMOTES, mulberry32, validateShow, type Cue, type Show } from './showScript'

// A tiny instruction model that runs in the browser (transformers.js + ONNX) and
// writes the dialogue. It is opt-in (?writer=model) because it downloads ~100 MB.
// A small model is allowed to be stupid; validateShow() is what keeps it safe.
export const WRITER_MODEL = 'HuggingFaceTB/SmolLM2-135M-Instruct'

let worker: Worker | undefined
let nextId = 0

function generate(prompt: string, onStatus: (s: string) => void, maxTokens = 32): Promise<string> {
  worker ??= new Worker(new URL('./modelWriter.worker.ts', import.meta.url), { type: 'module' })
  const w = worker
  const id = ++nextId
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      w.removeEventListener('message', done)
      w.removeEventListener('error', fail)
    }
    const done = (e: MessageEvent) => {
      if (e.data.id !== id) return
      if (e.data.status) return onStatus(e.data.status)
      cleanup()
      if (e.data.error) reject(new Error(e.data.error))
      else resolve(e.data.reply)
    }
    // A worker that cannot even load (bad import, blocked file) never answers. Say so.
    const fail = (e: ErrorEvent) => {
      cleanup()
      w.terminate()
      if (worker === w) worker = undefined
      reject(new Error('Writer worker failed to start' + (e.message ? ': ' + e.message : '')))
    }
    w.addEventListener('message', done)
    w.addEventListener('error', fail)
    w.postMessage({ id, model: WRITER_MODEL, prompt, maxTokens })
  })
}

// Keep whole sentences that fit a caption. Longer replies are cut at the last full stop.
function oneSentence(raw: string): string {
  const text = raw.replace(/\*+/g, '').replace(/\s+/g, ' ').replace(/\.{2,}/g, '.').trim()
  if (text.length <= 90) return text.length >= 6 ? text : ''
  const cut = text.slice(0, 90)
  const stop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '))
  if (stop > 20) return cut.slice(0, stop + 1)
  const space = cut.lastIndexOf(' ')
  return cut.slice(0, space > 20 ? space : 90).replace(/[,;:-]$/, '') + '.'
}

export async function writeWithModel(
  template: Show,
  premise: string,
  seed: number,
  onStatus: (s: string) => void = () => {},
): Promise<Show> {
  const names = Object.values(template.cast).map((c) => c.name)
  // Few-shot script: real lines from the template episode teach the format and the tone.
  const examples = template.cues
    .filter((c): c is Extract<Cue, { do: 'say' }> => c.do === 'say')
    .slice(0, 6)
    .map((c) => `${template.cast[c.who].name}: ${c.text}`)
  const rnd = mulberry32(seed)
  const emotes = Object.keys(EMOTES)
  const castIds = Object.keys(template.cast)
  const cues: Cue[] = [{ do: 'title', text: template.title, sub: 'WRITTEN BY A SMALL ROBOT', hold: 2.5 }, { do: 'cam', shot: 'wide' }]

  // One line at a time. Code picks the speaker and keeps the format; the model only
  // finishes a sentence. A 135M model drifts into prose if it is allowed to ramble.
  let script =
    `Funny cartoon script. Cast: ${names.join(', ')}.\n` +
    `Every line is one short silly sentence.\n\n${examples.join('\n')}\n\nNew episode: ${premise}\n`
  const TARGET = 6
  let lines = 0
  let prev = ''
  let rotate = Math.floor(rnd() * castIds.length)
  for (let i = 0; i < TARGET + 4 && lines < TARGET; i++) {
    let who = castIds[rotate++ % castIds.length]
    if (who === prev && castIds.length > 1) who = castIds[rotate++ % castIds.length]
    const name = template.cast[who].name
    const out = (await generate(script + name + ':', onStatus)).split('\n')[0]
    const text = oneSentence(out)
    if (!text) continue // a dud line; ask the next speaker instead
    prev = who
    script += `${name}: ${text}\n`
    onStatus(`WRITER ${++lines}/${TARGET}`)
    cues.push({ do: 'cam', shot: rnd() < 0.5 ? who : 'wide' })
    cues.push({ do: 'say', who, text, emote: emotes[Math.floor(rnd() * emotes.length)] })
    if (rnd() < 0.3) cues.push({ do: 'act', who, anim: (['hop', 'wiggle', 'bonk', 'spin', 'shrug', 'nod'] as const)[Math.floor(rnd() * 6)], hold: 0.8 })
  }
  if (lines < 3) throw new Error(`Writer produced ${lines} usable lines. Script so far: ${JSON.stringify(script.slice(-300))}`)
  return validateShow({ ...template, format: SHOW_FORMAT, episode: premise.slice(0, 40), seed, cues })
}

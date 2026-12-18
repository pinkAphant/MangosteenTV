// One local inference produces two speech cues and, for a new order, three
// tokens the 32x24 image encoder understands. No cloud or scripted fallback.
export const writerModel = 'qwen3:1.7b'

export type Scene = {
  lines: [string, string]
  ingredients: string[]
}

interface Brief {
  prompt: string
  act: 'solo' | 'twins' | 'feedback'
  vocabulary?: string[]
  previous?: Scene
  prop: string
}

const direction = {
  solo: 'You are the object. Confess a problem and your bizarre solution.',
  twins: 'Two twins argue. One asks an awkward question. The other answers.',
  feedback: 'You are eating yourself. Describe how you taste. Then say what new thing grows back.',
}

function spoken(value: unknown): string {
  if (typeof value !== 'string') return ''
  const text = value.replace(/[^a-zA-Z0-9 ,.!?'’“”"—…-]/gu, ' ').replace(/\s+/g, ' ').trim().replace(/^["“]|["”]$/g, '')
  if (!/[a-z]/i.test(text) || text.length > 64 || /\S{26}|https?:|\d{3}|[:*{}<>]/i.test(value)) return ''
  return text[0].toUpperCase() + text.slice(1)
}

function normalized(line: string) {
  return line.toLowerCase().replace(/[^a-z0-9]/g, '')
}

export async function writeScene(brief: Brief, signal: AbortSignal): Promise<Scene> {
  const { prompt, act, previous, vocabulary } = brief
  const properties = {
    first: { type: 'string' },
    second: { type: 'string' },
    ...(vocabulary && { ingredients: {
      type: 'array', minItems: 3, maxItems: 3,
      items: { type: 'string', enum: vocabulary },
    } }),
  }
  const system = [
    'Write absurd, very short, deadpan dialogue for late night TV. Two complete spoken sentences. Each has just FIVE words.',
    'Stay in character. Simple English, first person, with punctuation. Be specific and strange. No labels, narration, numbers or brands.',
    'Output JSON. First is a setup, second is a punchline.',
  ].join(' ')
  const instruction = [
    direction[act],
    'Two short lines of dialogue about ' + prompt + '.',
    previous ? 'Last event: ' + previous.lines[1] + ' Now something new goes wrong involving ' + brief.prop + '. What do you say next?' : '',
  ].join(' ')
  const seen = new Set([prompt, ...previous?.lines ?? []].map(normalized))

  // Sample again when a tiny model repeats itself or writes past the screen.
  for (let attempt = 0; attempt < 3; attempt++) {
    const response = await fetch('http://127.0.0.1:11434/api/chat', {
      method: 'POST', signal, credentials: 'omit', referrerPolicy: 'no-referrer',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: writerModel, stream: false, think: false, keep_alive: '2m',
        options: { num_ctx: 1536, num_predict: 144, temperature: 0.94, top_p: 0.96, repeat_penalty: 1.12, seed: Math.floor(Math.random() * 2147483647) },
        format: { type: 'object', properties, required: Object.keys(properties), additionalProperties: false },
        messages: [{ role: 'system', content: system }, { role: 'user', content: attempt ? instruction + " Include a detail about " + brief.prop + "." : instruction }],
      }),
    })
    if (!response.ok) throw new Error('Ollama HTTP ' + response.status)
    const result = await response.json()
    if (result.done_reason === 'length') continue
    const data = JSON.parse(result.message.content)
    const first = spoken(data.first)
    const second = spoken(data.second)
    if (!first || !second || normalized(first) === normalized(second)) continue
    if (seen.has(normalized(first)) || seen.has(normalized(second)) || seen.has(normalized(first + second))) continue
    const ingredients: string[] = data.ingredients ?? []
    if (vocabulary && (!Array.isArray(ingredients) || ingredients.length !== 3 ||
      !ingredients.every(word => vocabulary.includes(word)))) continue
    return { lines: [first, second], ingredients }
  }
  throw new Error('No usable take')
}

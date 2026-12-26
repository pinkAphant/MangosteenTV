// Paid, explicit Node-only benchmark. Reads no user prompts or session history.
import { mkdir, writeFile } from 'node:fs/promises'
import { scriptFromBrief, validateShow, runtimeOf } from '../src/engine/showScript.ts'
import { plots, emojiKeys } from '../src/engine/emojiStory.ts'
import { rates, price } from '../src/engine/episodeCost.ts'
const key = process.env.FIREWORKS_API_KEY
if (!key) throw Error('Set FIREWORKS_API_KEY')
const samples = ['🦝🐸🍕🚀🌕', '🐉🐧🎂🎉🏰', '🐱🦉🍩🔎📚', '🦀🐙🍣💃🌊', '🐻🐰🥞💤⛺']
const fields = ['title', 'a1', 'b1', 'a2', 'b2', 'a3', 'b3', 'a4', 'b4']
const guided = process.argv.includes('--guided')
const schema = {
  type: 'object',
  properties: Object.fromEntries(fields.map((f) => [f, { type: 'string', ...(guided ? { minLength: 1 } : {}) }])),
  required: fields,
  additionalProperties: false,
}
await mkdir('.zwork', { recursive: true })
const results = []
const models = Object.keys(rates).filter((m) => !process.argv[2] || m === process.argv[2])
if (!models.length) throw Error('Unknown model')
for (const [i, emoji] of samples.entries()) {
  for (const model of i % 2 ? [...models].reverse() : models) {
    const base = scriptFromBrief(emoji)
    const prompt = `Write a funny English puppet episode for a four-year-old. Prompt ${emoji}. A is a ${base.cast.a.look}, B is a ${base.cast.b.look}. Location: ${base.set}. Story: ${emojiKeys(
      emoji,
    )
      .map((k) => plots[k])
      .find(
        Boolean,
      )}. Food: ${base.food[0]}. Give a title (max 20 characters) and exactly eight alternating spoken lines (a1,b1,a2,b2,a3,b3,a4,b4), each 1-10 words, no labels or stage directions. After b2 the food drops from above and bounces on a stand. Set up a small problem, make the location matter, react to the bounce and end on a surprising joke. Use the food name. Only these two characters speak. Fill every field. No empty strings. b4 must contain the punchline. Never prefix the dialogue with A: or B:.`
    const start = performance.now()
    const response = await fetch('https://api.fireworks.ai/inference/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'accounts/fireworks/models/' + model,
        temperature: 0.65,
        reasoning_effort: model.startsWith('nemotron') ? 'none' : model.startsWith('glm') ? 'low' : undefined,
        max_tokens: 1500,
        messages: [
          {
            role: 'user',
            content:
              prompt +
              (guided
                ? ' Example format for a different story: ' +
                  JSON.stringify({
                    title: 'A very tall lunch',
                    a1: 'I packed a sandwich for our hike.',
                    b1: 'Where is it?',
                    a2: 'Up there. On the mountain.',
                    b2: 'That mountain is getting closer!',
                    a3: 'My sandwich!',
                    b3: 'It bounced! How many layers did you pack?',
                    a4: 'Just two. Bread and a mountain.',
                    b4: 'I think I chipped a tooth on the view!',
                  }) +
                  ' Use your own words. Start the bounce reaction at a3.'
                : ''),
          },
        ],
        response_format: { type: 'json_schema', json_schema: { name: 'episode', schema } },
      }),
      signal: AbortSignal.timeout(45000),
    })
    if (!response.ok) {
      console.log(model, response.status, (await response.text()).slice(0, 220))
      throw Error('Request failed')
    }
    const data = await response.json()
    const ms = Math.round(performance.now() - start)
    const { prompt_tokens: input, completion_tokens: output, prompt_tokens_details } = data.usage
    const cached = prompt_tokens_details?.cached_tokens ?? 0
    const row = { emoji, model, input, output, cached, ms }
    console.log(model, emoji, ms, price(row), data.choices[0].finish_reason, JSON.stringify(data.usage))
    try {
      const lines = JSON.parse(data.choices[0].message.content)
      if (
        data.choices[0].finish_reason !== 'stop' ||
        !fields.every((f) => typeof lines[f] === 'string' && lines[f].trim())
      )
        throw Error('Incomplete script')
      const cues = [{ do: 'title', text: lines.title, hold: 1.6 }]
      for (const f of fields.slice(1)) {
        cues.push({ do: 'say', who: f[0], text: lines[f] })
        if (f === 'b2') cues.push({ do: 'fx', hold: 1.7 })
      }
      const show = validateShow({ ...base, title: lines.title, cues })
      row.seconds = +runtimeOf(show.cues).toFixed(1)
      row.lines = fields.map((f) => lines[f])
      console.log(row.lines.join(' / '))
    } catch (e) {
      console.log('Invalid', e.message, data.choices[0].message.content)
    }
    results.push(row)
    await writeFile(
      '.zwork/emoji-' + ((process.argv[2] ?? 'results') + (guided ? '-guided' : '')) + '.json',
      JSON.stringify(results, null, 2) + '\n',
    )
  }
}

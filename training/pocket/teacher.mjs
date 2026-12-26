// Explicit opt-in for paid inference. Send only new, synthetic creative briefs.
import fs from 'node:fs'
import { animals, places, plots, snacks } from '../../src/engine/emojiStory.ts'
import { price } from '../../src/engine/episodeCost.ts'
import { screenplay } from './brief.mjs'
import { cases } from './cases.mjs'
const root = '.training/pocket/teacher/'
const themes = [
  'two estranged stunt doubles fighting over a single screen credit',
  'an election decided by a ballot nobody can bring themselves to count',
  'a municipal clerk trying to erase an entire street before sunrise',
  'an understudy due to impersonate their own missing boss',
  'a diamond thief selling the insurance policy back to the victim',
  'a retired weather forecaster who can hear tomorrow through a drain',
  'an elevator inspector caught living between floors',
  'a couple dividing up their favourite lies in a divorce settlement',
  'a union negotiator bargaining for workers who have been dead for decades',
  'a night porter hiding the only guest from a hotel buyer',
  'a witness about to testify against the person who hired them',
  'two exes meeting to sell the same stolen car',
  'a restaurant critic trying to buy back a handwritten review',
  'an accountant who sold the extra day in a leap year',
  'two rival radio hosts who discover they share one listener',
  'a court stenographer paid to change one word',
]
const pick = (map, i) => Object.keys(map)[i % Object.keys(map).length]
const plan = themes.flatMap((theme, i) =>
  Object.values(plots).map((plot, j) => {
    const k = i * 7 + j,
      task = k % 2 ? 'movie' : 'episode'
    const emoji =
      pick(animals, k * 11 + 9) +
      pick(animals, k * 11 + 15) +
      pick(snacks, k * 7 + 4) +
      pick(plots, j) +
      pick(places, k * 13)
    const info = screenplay(task, emoji)
    return { id: k, emoji, task, theme, plot, ...info }
  }),
)
const model = 'glm-5p3-flash'
const queue = plan.filter((t) => !cases.some((c) => c.brief === t.brief))
const limit = Number(process.argv[2] ?? 0)
if (!Number.isInteger(limit) || limit < 1 || limit > plan.length)
  throw Error('Provide a count from 1 to ' + plan.length)
fs.mkdirSync(root, { recursive: true })
const pending = queue.slice(0, limit)
let cost = 0
async function worker() {
  while (pending.length) {
    const t = pending.shift()
    const file = root + t.id + '.json'
    if (fs.existsSync(file)) continue
    const prompt = `Write one original twelve-line scene for adult TV, dry comedy with a hard turn. ${t.theme}. The action is a ${t.plot}. Cast ${t.cast}. Locations in order: ${t.sets.join(', ')}. ${t.sets.length === 3 ? 'Four lines per location, change the situation on each cut.' : 'Stay in one place.'} Their interests conflict. The ${t.food} physically drops into frame after line eight. Make that specific object force a revelation. Use the word ${t.food} in dialogue. Pay off a concrete detail from the first exchange in the last. Avoid explaining the joke.
Output only TITLE: followed by a short original title, then exactly twelve alternating dialogue lines starting a: and b: (six each). No stage directions or scene headings. Each line under 85 characters. Use English, ASCII letters, spaces, numbers and simple speech punctuation.`
    const response = await fetch('https://api.fireworks.ai/inference/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + process.env.FIREWORKS_API_KEY,
      },
      body: JSON.stringify({
        model: 'accounts/fireworks/models/' + model,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.88,
        max_tokens: 850,
        reasoning_effort: 'low',
      }),
      signal: AbortSignal.timeout(90000),
    })
    if (!response.ok) throw Error('Fireworks HTTP ' + response.status)
    const result = await response.json()
    const { prompt_tokens: input, completion_tokens: output, prompt_tokens_details } = result.usage
    const usd = price({ model, input, output, cached: prompt_tokens_details?.cached_tokens ?? 0 })
    const { finish_reason: finish, message } = result.choices[0]
    fs.writeFileSync(
      file,
      JSON.stringify(
        { t, prompt, model: result.model, finish, content: message.content, usage: result.usage, usd },
        null,
        2,
      ),
      { flag: 'wx' },
    )
    cost += usd
    console.log(t.id, finish, output, cost.toFixed(6))
  }
}
await Promise.all(Array.from({ length: 4 }, worker))

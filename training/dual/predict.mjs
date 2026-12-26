import fs from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const label = process.argv[2]
assert(['base', 'tuned'].includes(label))
const dir = '.training/dual'
const key = process.env.FIREWORKS_API_KEY
assert(key)
const model =
  label === 'base' ? 'accounts/fireworks/models/glm-5p3-flash' : fs.readFileSync(dir + '/resource', 'utf8').trim()
const data = fs.readFileSync('.training/dual/test.prompts.jsonl', 'utf8')
const hash = createHash('sha256').update(data).digest('hex')
assert(fs.readFileSync('training/dual/test.sha256', 'utf8').includes(hash + '  test.prompts.jsonl'))
const settings = { temperature: 0.2, reasoning_effort: 'low', max_tokens: 4096, stop: ['<|assistant|>'] }
const file = dir + '/' + label + '.jsonl'
const cases = data.trim().split('\n').map(JSON.parse)
assert.equal(cases.length, 12)
const done = new Set()
if (fs.existsSync(file))
  for (const row of fs.readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse)) {
    assert.deepEqual(row.settings, settings)
    assert.equal(row.hash, hash)
    assert.equal(row.model, model.split('/').at(-1))
    assert(!done.has(row.i))
    done.add(row.i)
  }
const queue = cases.map((_, i) => i).filter((i) => !done.has(i))
async function worker() {
  while (queue.length) {
    const i = queue.shift(),
      { id, task, messages } = cases[i]
    for (let n = 0; n < 4; n++) {
      const start = Date.now()
      const r = await fetch('https://api.fireworks.ai/inference/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
        body: JSON.stringify({ model, messages, ...settings }),
        signal: AbortSignal.timeout(300000),
      })
      if (!r.ok) {
        if ((r.status === 429 || r.status >= 500) && n < 3) {
          await new Promise((resolve) => setTimeout(resolve, 5000 * (n + 1)))
          continue
        }
        throw Error(r.status + ' ' + (await r.text()).replaceAll(model, label).slice(0, 240))
      }
      const result = await r.json()
      if (result.model !== model) throw Error('Model identity mismatch')
      const c = result.choices[0]
      const row = {
        i,
        id,
        task,
        model: model.split('/').at(-1),
        hash,
        settings,
        ms: Date.now() - start,
        usage: result.usage,
        finish: c.finish_reason,
        content: c.message.content ?? '',
      }
      fs.appendFileSync(file, JSON.stringify(row) + '\n')
      console.log(label, i, id, row.finish, row.ms, row.usage.completion_tokens)
      break
    }
  }
}
await Promise.all(Array.from({ length: 8 }, worker))

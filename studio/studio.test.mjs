import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import worker from './worker.mjs'
import { approved } from './export.mjs'
import { views } from '../parts-lab/views.mjs'
import { labelBrief } from '../parts-lab/schema.mjs'
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')
const shot = (names, data = 'QQ==') => ({
  images: Object.fromEntries(names.map((v) => [v, 'data:image/jpeg;base64,' + data])),
  report: { warnings: [] },
})
function open() {
  const sql = new DatabaseSync(':memory:')
  sql.exec(read('./schema.sql'))
  const DB = {
    prepare(statement) {
      const s = sql.prepare(statement)
      let args = []
      return {
        bind(...a) {
          args = a
          return this
        },
        run: () => ({ meta: s.run(...args) }),
        all: () => ({ results: s.all(...args) }),
        first: () => s.get(...args),
      }
    },
    batch: (list) => list.map((s) => s.run()),
  }
  const env = { DB }
  const call = async (path, body) => {
    const req = new Request('https://example.org/api/' + path, {
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': String(JSON.stringify(body)?.length ?? 0),
      },
      method: body ? 'POST' : 'GET',
      body: JSON.stringify(body),
    })
    const r = await worker.fetch(req, env)
    return { status: r.status, ...(await r.json()) }
  }
  return { sql, env, call }
}

test('generation, saved cameras, revisions, review changes, and training filter', async (t) => {
  const { sql, env, call } = open()
  assert.equal((await call('library')).status, 200)
  assert.equal((await call('generate', { prompt: 'moon' })).status, 503)
  env.FIREWORKS_API_KEY = 'testing'
  let calls = 0
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    const input = JSON.parse(opts.body)
    const items = input.messages[0].content
    calls++
    assert.ok(items[0].text.includes(labelBrief))
    if (calls === 2) assert.equal(items.filter((i) => i.type === 'image_url').length, 6)
    const sample = JSON.parse(read('../parts-lab/runs/midnight/v' + calls + '.json'))
    return Response.json({
      choices: [
        {
          finish_reason: 'stop',
          message: {
            content: JSON.stringify(calls === 1 ? sample.recipe : sample),
            reasoning_content: 'thinking ' + calls,
          },
        },
      ],
    })
  })
  const prompt = 'mOoon!! :D'
  const first = await call('generate', { prompt })
  assert.ok(first.id)
  assert.equal((await call('review', { id: first.id, decision: 'approved' })).status, 400)
  const frames = shot(views)
  assert.ok((await call('frames', { id: first.id, ...frames })).saved)
  assert.equal((await call('frames', { id: first.id, ...frames })).status, 400)
  const next = await call('generate', { id: first.id, direction: 'larger eyes' })
  assert.ok(next.id)
  await call('frames', { id: next.id, ...frames })
  await call('review', { id: first.id, decision: 'rejected', note: 'floating' })
  await call('review', { id: next.id, decision: 'approved', note: 'keep' })
  const data = approved((await call('library')).rows)
  assert.equal(data.length, 1)
  assert.equal(data[0].messages[0].content, prompt + '\n\nRevision request:\nlarger eyes')
  const saved = (await call('library')).rows.find((r) => r.id === first.id)
  assert.equal(saved.result.reasoning, 'thinking 1')
  await call('review', { id: next.id, decision: 'rejected' })
  assert.equal(approved((await call('library')).rows).length, 0)
  const archive = await call('archive?id=' + next.id)
  assert.equal(archive.reviews.length, 2)
  assert.equal(archive.frames.length, 6)
  assert.equal(calls, 2)
  sql.close()
})

test('training excludes approved drafts with warnings or missing checks', () => {
  const row = { id: 'a', prompt: 'moon', decision: 'approved', result: { recipe: {} } }
  for (const report of [null, {}, { warnings: ['floating'] }]) {
    assert.deepEqual(approved([{ ...row, report }]), [])
  }
})

test('an old three-view draft gains the missing cameras and keeps its original pictures', async () => {
  const { sql, env, call } = open()
  env.FIREWORKS_API_KEY = 'testing'
  sql
    .prepare('INSERT INTO designs(id,created,prompt,direction,request,model,result,report) VALUES(?,?,?,?,?,?,?,?)')
    .run('old', '2026-12-23', 'toast', '', '', '', '{"recipe":{}}', '{"warnings":[]}')
  for (const view of ['front', 'angle', 'prop'])
    sql.prepare('INSERT INTO frames VALUES(?,?,?)').run('old', view, 'original')
  assert.deepEqual((await call('library')).rows[0].views.sort(), ['angle', 'front', 'prop'])
  assert.equal((await call('generate', { id: 'old' })).status, 400)
  assert.ok((await call('frames', { id: 'old', ...shot(views) })).saved)
  const { frames } = await call('archive?id=old')
  assert.equal(frames.length, 6)
  assert.deepEqual(
    frames
      .filter((f) => f.image === 'original')
      .map((f) => f.view)
      .sort(),
    ['angle', 'front', 'prop'],
  )
  sql.close()
})

test('training examples keep the thinking for text briefs and leave out thinking about pictures', () => {
  const row = { prompt: 'moon', decision: 'approved', report: { warnings: [] } }
  const rows = [
    { ...row, id: 'new', result: { recipe: {}, reasoning: 'toast fits the slot' } },
    { ...row, id: 'old', result: { recipe: {} } },
    { ...row, id: 'fix', parent: 'new', direction: 'thinner', result: { recipe: {}, reasoning: 'image 6 shows' } },
  ]
  assert.deepEqual(
    approved(rows).map((r) => r.messages[1].reasoning_content),
    ['toast fits the slot', undefined, undefined],
  )
})

test('paginated library summaries omit heavy blobs and /api/design returns the full record', async () => {
  const { sql, call } = open()
  const recipe = JSON.stringify({ recipe: { set: { sign: 'MOON CAFE' } }, reasoning: 'long thought' })
  sql
    .prepare('INSERT INTO designs(id,created,prompt,direction,request,model,result,report,decision) VALUES(?,?,?,?,?,?,?,?,?)')
    .run('d1', '2026-12-23T01:00:00Z', 'first', '', 'req1', 'm', recipe, '{"warnings":[]}', 'pending')
  sql
    .prepare('INSERT INTO designs(id,created,prompt,direction,request,model,result,report,decision) VALUES(?,?,?,?,?,?,?,?,?)')
    .run('d2', '2026-12-23T02:00:00Z', 'second', '', 'req2', 'm', recipe, '{"warnings":[]}', 'approved')
  sql.prepare('INSERT INTO frames VALUES(?,?,?)').run('d2', 'front', 'data:image/jpeg;base64,QQ==')
  const page1 = await call('library?summary=1&limit=1&offset=0')
  assert.equal(page1.status, 200)
  assert.equal(page1.total, 2)
  assert.equal(page1.nextOffset, 1)
  assert.equal(page1.rows.length, 1)
  assert.equal(page1.rows[0].id, 'd2')
  assert.equal(page1.rows[0].sign, 'MOON CAFE')
  assert.equal(page1.rows[0].hasReasoning, true)
  assert.equal(page1.rows[0].hasResult, true)
  assert.equal(page1.rows[0].result, undefined)
  assert.equal(page1.rows[0].request, undefined)
  assert.deepEqual(page1.rows[0].views, ['front'])
  const detail = await call('design?id=d2')
  assert.equal(detail.status, 200)
  assert.equal(detail.result.recipe.set.sign, 'MOON CAFE')
  assert.deepEqual(detail.views, ['front'])
  assert.equal((await call('design?id=missing')).status, 404)
  sql.close()
})

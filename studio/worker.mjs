import { generation, improvement, labelBrief, puppetBrief } from '../parts-lab/schema.mjs'
import { viewBrief, views } from '../parts-lab/views.mjs'
import { model, brief } from './brief.mjs'

const json = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' },
  })
const error = (message, status = 400) => json({ error: message }, status)
const now = () => new Date().toISOString()
const text = (value) => typeof value === 'string' && value.length <= 4000
const parse = (row) => ({
  ...row,
  ...Object.fromEntries(['result', 'report', 'usage'].map((k) => [k, JSON.parse(row[k])])),
})
async function handle(req, env) {
  const url = new URL(req.url)
  if (req.headers.has('Origin') && req.headers.get('Origin') !== url.origin)
    return error('Origin denied', 403)
  const db = env.DB
  const query = (sql, ...args) => (args.length ? db.prepare(sql).bind(...args) : db.prepare(sql))
  const all = async (...args) => (await query(...args).all()).results
  const path = url.pathname
  if (req.method === 'GET' && path === '/api/library') {
    const saved = await all('SELECT id,view FROM frames')
    const viewsById = new Map()
    for (const f of saved) {
      let list = viewsById.get(f.id)
      if (!list) viewsById.set(f.id, (list = []))
      list.push(f.view)
    }
    if (url.searchParams.get('summary') === '1') {
      const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get('limit')) || 50))
      const offset = Math.max(0, Number(url.searchParams.get('offset')) || 0)
      const totalRow = await query('SELECT count(*) AS n FROM designs').first()
      const total = Number(totalRow?.n ?? 0)
      const rows = await all(
        "SELECT id,created,parent,prompt,direction,model,issue,report,decision,json_extract(result,'$.recipe.set.sign') AS sign,json_extract(result,'$.reasoning') IS NOT NULL AS hasReasoning,result IS NOT NULL AS hasResult FROM designs ORDER BY created DESC LIMIT ? OFFSET ?",
        pageSize,
        offset,
      )
      return json({
        ready: Boolean(env.FIREWORKS_API_KEY),
        total,
        nextOffset: offset + rows.length < total ? offset + rows.length : null,
        rows: rows.map((row) => ({
          ...row,
          report: JSON.parse(row.report),
          hasReasoning: Boolean(row.hasReasoning),
          hasResult: Boolean(row.hasResult),
          views: viewsById.get(row.id) ?? [],
        })),
      })
    }
    const rows = await all('SELECT * FROM designs ORDER BY created DESC')
    return json({
      ready: Boolean(env.FIREWORKS_API_KEY),
      rows: rows.map((row) => ({
        ...parse(row),
        views: viewsById.get(row.id) ?? [],
      })),
    })
  }
  if (req.method === 'GET' && path === '/api/design') {
    const id = url.searchParams.get('id')
    if (!id) return error('Missing id')
    const row = await query('SELECT * FROM designs WHERE id=?', id).first()
    if (!row) return error('Unknown design', 404)
    const viewsList = (await all('SELECT view FROM frames WHERE id=?', id)).map((f) => f.view)
    return json({ ...parse(row), views: viewsList })
  }
  if (req.method === 'GET' && path === '/api/archive') {
    const id = url.searchParams.get('id')
    if (!id) return error('Missing id')
    const frames = url.searchParams.has('reviewsOnly')
      ? []
      : await all('SELECT view,image FROM frames WHERE id=?', id)
    const reviews = await all('SELECT * FROM reviews WHERE id=? ORDER BY at', id)
    return json({ frames, reviews })
  }
  if (req.method !== 'POST' || !req.headers.get('Content-Type')?.includes('application/json'))
    return error('Unknown route', 404)
  if (Number(req.headers.get('content-length') ?? Infinity) > 3000000) return error('Payload too large', 413)
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') return error('JSON required')
  const { id, direction = '', decision, note = '', images, report } = body
  const prior =
    id && typeof id === 'string' ? await query('SELECT * FROM designs WHERE id=?', id).first() : null
  if (id && !prior?.result) return error('Unknown design')
  if (path === '/api/frames' && prior) {
    // Drafts saved before a camera existed gain only the pictures they lack.
    const saved = (await all('SELECT view FROM frames WHERE id=?', id)).map((f) => f.view)
    const missing = views.filter((v) => !saved.includes(v))
    if (
      !missing.length ||
      !report ||
      !Array.isArray(report.warnings) ||
      JSON.stringify(report).length > 5000 ||
      !missing.every(
        (v) =>
          typeof images?.[v] === 'string' &&
          images[v].length < 950000 &&
          images[v].startsWith('data:image/jpeg;base64,'),
      )
    )
      return error('Invalid or duplicate captures')
    await db.batch([
      ...missing.map((v) => query('INSERT INTO frames VALUES(?,?,?)', id, v, images[v])),
      query('UPDATE designs SET report=COALESCE(report,?) WHERE id=?', JSON.stringify(report), id),
    ])
    return json({ saved: true })
  }
  if (path === '/api/review' && prior) {
    if (!['approved', 'rejected', 'pending'].includes(decision) || !text(note)) return error('Invalid review')
    if (decision === 'approved' && !prior.report) return error('Save the camera views first')
    await db.batch([
      query('INSERT INTO reviews VALUES(?,?,?,?)', id, now(), decision, note),
      query('UPDATE designs SET decision=? WHERE id=?', decision, id),
    ])
    return json({ decision })
  }
  if (path !== '/api/generate') return error('Unknown route', 404)
  if (!env.FIREWORKS_API_KEY) return error('Production Fireworks key is not configured', 503)
  const prompt = prior?.prompt ?? body.prompt
  if (!text(prompt) || !prompt.trim() || !text(direction))
    return error('Enter a brief of up to 4000 characters')
  const frames = prior ? await all('SELECT view,image FROM frames WHERE id=?', id) : []
  if (prior && !views.every((v) => frames.some((f) => f.view === v)))
    return error('Open this version to save its missing views before improving')
  const request =
    brief +
    '\n' +
    labelBrief +
    '\n' +
    puppetBrief +
    '\nCreator brief:\n' +
    prompt +
    (prior
      ? '\n' +
        viewBrief +
        ' Study all of them. Critique visible mistakes, repair them and return the complete revised recipe. Preserve character identity unless asked to change it.\nPrevious recipe: ' +
        JSON.stringify(JSON.parse(prior.result).recipe) +
        '\nGeometry: ' +
        prior.report +
        '\nDirection: ' +
        direction
      : '')
  const content = [{ type: 'text', text: request }]
  if (prior)
    for (const view of views)
      content.push({ type: 'image_url', image_url: { url: frames.find((f) => f.view === view).image } })
  const uid = crypto.randomUUID()
  await query(
    'INSERT INTO designs(id,created,parent,prompt,direction,request,model,issue) VALUES(?,?,?,?,?,?,?,?)',
    uid,
    now(),
    prior?.id ?? null,
    prompt,
    direction,
    request,
    model,
    'Incomplete',
  ).run()
  let usage = null
  try {
    const res = await fetch('https://api.fireworks.ai/inference/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env.FIREWORKS_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content }],
        temperature: prior ? 0.35 : 0.8,
        max_tokens: 24000,
        reasoning_effort: 'low',
        response_format: {
          type: 'json_schema',
          json_schema: { name: 'tableau', schema: prior ? improvement : generation },
        },
      }),
    })
    if (!res.ok) throw Error('Fireworks HTTP ' + res.status)
    const data = await res.json()
    usage = JSON.stringify(data.usage ?? null)
    const choice = data.choices[0]
    if (choice.finish_reason !== 'stop') throw Error('Incomplete generation')
    const parsed = JSON.parse(choice.message.content)
    const result = {
      ...(prior ? parsed : { recipe: parsed }),
      reasoning: choice.message.reasoning_content,
    }
    if (!result?.recipe?.prop?.parts) throw Error('Incomplete generation')
    await query(
      'UPDATE designs SET issue=NULL,result=?,usage=? WHERE id=?',
      JSON.stringify(result),
      usage,
      uid,
    ).run()
    return json({ id: uid })
  } catch (e) {
    const issue = /^Fireworks HTTP \d+$/.test(e.message) ? e.message : 'Incomplete generation'
    await query('UPDATE designs SET issue=?,usage=? WHERE id=?', issue, usage, uid).run()
    return error(issue, 502)
  }
}
export default {
  async fetch(req, env) {
    try {
      return await handle(req, env)
    } catch {
      return error('Studio request failed', 500)
    }
  },
}

import { entries, load, capture } from '../parts-lab/viewer.mjs'
import { approved } from './export.mjs'
import { recipe, revision } from '../parts-lab/schema.mjs'
import { views } from '../parts-lab/views.mjs'
const $ = (id) => document.getElementById(id)
const status = (s) => ($('status').textContent = s)
const library = $('library')
const samples = library.length
let renderFailed = false
let rows = [],
  ready = false,
  busy = false
const selected = () => rows.find((r) => r.id === library.value)
async function api(path, data) {
  const response = await fetch('/api/' + path, {
    method: data ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json' },
    body: data ? JSON.stringify(data) : undefined,
    redirect: 'error',
  })
  const result = await response.json()
  if (!response.ok) throw Error(result.error)
  return result
}
function controls() {
  const row = selected()
  $('review').hidden = !row
  $('sample-note').hidden = Boolean(row)
  for (const el of document.querySelectorAll('button,select,textarea')) el.disabled = busy
  $('new').disabled = busy || !ready
  $('revise').disabled = $('new').disabled || !row?.report
  $('approve').disabled = busy || !row?.report || renderFailed
  for (const [btn, dec] of [['approve', 'approved'], ['reject', 'rejected'], ['reset', 'pending']]) {
    $(btn).dataset.active = String(row?.decision === dec)
  }
  const examples = approved(rows)
  const eligible = examples.length
  const totalApproved = rows.filter((r) => r.decision === 'approved').length
  $('train').disabled = busy || !eligible
  $('archive').disabled = busy || !rows.length
  $('hint').textContent = !ready
    ? 'Generation needs the production Fireworks secret.'
    : row
      ? 'Write a new brief or tell GLM how to improve this version. An empty improvement request asks for a visual review.'
      : 'Enter a brief to start a new design. Samples are read-only.'
  $('counts').textContent =
    totalApproved +
    ' approved (' +
    eligible +
    ' clean for training, ' +
    examples.filter((r) => r.messages[1].reasoning_content).length +
    ' with thinking) · ' +
    rows.filter((r) => r.decision === 'rejected').length +
    ' rejected · ' +
    rows.length +
    ' attempts'
}
async function task(fn) {
  if (busy) return
  busy = true
  controls()
  try {
    await fn()
  } catch (e) {
    status(e.message)
  } finally {
    busy = false
    controls()
  }
}
async function show() {
  const row = selected()
  $('note').value = ''
  if (!row) {
    status('Sample preview')
    return
  }
  $('original').textContent = [
    row.id.startsWith('midnight-') ? 'Original Moon Juice prototype' : row.prompt,
    row.direction,
  ]
    .filter(Boolean)
    .join('\n→ ')
  const badge = row.decision === 'approved' ? '✓ APPROVED' : row.decision === 'rejected' ? '✕ REJECTED' : '• PENDING REVIEW'
  const warnNote = row.decision === 'approved' && row.report?.warnings?.length
    ? ' (has geometry warnings — included in Full archive, excluded from clean training JSONL)'
    : ''
  $('decision').textContent = badge + warnNote
  $('history').textContent = ''
  try {
    renderFailed = true
    load(row.id)
    renderFailed = false
    if (!row.report || views.some((v) => !row.views.includes(v))) {
      const frames = capture()
      await api('frames', { id: row.id, ...frames })
      row.report ??= frames.report
      row.views = views
    }
    status('Saved · ' + views.length + ' camera views · ' + new Date(row.created).toLocaleString())
  } catch (e) {
    if (renderFailed) {
      document.querySelector('canvas').style.visibility = 'hidden'
      document.querySelector('h1').textContent = 'Render failed'
      $('cast').textContent = $('stats').textContent = $('byline').textContent = ''
      $('notes').replaceChildren()
      document.querySelector('pre').textContent = JSON.stringify(row.result.recipe, null, 2)
    }
    $('error').textContent = e.message
    status('Capture failed. Select this version again to retry, or reject it.')
  }
  const { reviews } = await api('archive?id=' + row.id + '&reviewsOnly=1')
  $('history').textContent =
    reviews.map((r) => new Date(r.at).toLocaleString() + ' · ' + r.decision + ' ' + r.note).join('\n') ||
    'No reviews yet.'
}
async function refresh(id) {
  const result = await api('library')
  rows = result.rows
  ready = result.ready
  while (library.length > samples) library.remove(samples)
  for (const opt of library.options)
    opt.hidden = opt.value.startsWith('midnight/') && rows.some((r) => r.id === opt.value.replace('/v', '-'))
  for (const row of [...rows].reverse()) {
    if (!row.result) continue
    entries.set(row.id, { ...row.result, direction: row.direction, model: row.model })
    library.add(
      new Option(
        '#' + (rows.length - rows.indexOf(row)) + ' · ' + row.decision + ' · ' + row.result.recipe.set.sign,
        row.id,
      ),
    )
  }
  const target = id ?? rows.find((r) => r.result)?.id
  if (target) {
    library.value = target
    await show()
  } else
    status(
      ready
        ? 'Studio ready. Start with a new brief.'
        : 'Studio ready. Waiting for the production Fireworks secret.',
    )
}
library.onchange = () =>
  task(async () => {
    if (selected()) return show()
    load(library.value)
    status('Sample preview')
  })
function generate(improve) {
  task(async () => {
    const prompt = $('prompt').value
    if (!improve && !prompt.trim()) throw Error('Enter a brief first.')
    status(improve ? 'GLM is reviewing ' + views.length + ' renders…' : 'GLM is designing the puppet, set and prop…')
    let result
    try {
      result = await api('generate', improve ? { id: selected().id, direction: prompt } : { prompt })
    } catch (e) {
      await refresh(selected()?.id)
      throw e
    }
    $('prompt').value = ''
    await refresh(result.id)
  })
}
$('new').onclick = () => generate(false)
$('revise').onclick = () => generate(true)
for (const [button, decision] of [
  ['approve', 'approved'],
  ['reject', 'rejected'],
  ['reset', 'pending'],
]) {
  $(button).onclick = () =>
    task(async () => {
      const id = selected().id
      await api('review', { id, decision, note: $('note').value })
      await refresh(id)
      status('Review saved · ' + decision)
    })
}
function download(name, parts) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(parts, { type: 'application/x-ndjson' }))
  a.download = name + '.jsonl'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
$('train').onclick = () =>
  task(async () => {
    const current = await api('library')
    const data = approved(current.rows)
    if (!data.length) throw Error('Approve a version without geometry warnings first.')
    download(
      'mangosteen-approved',
      data.map((r) => JSON.stringify(r) + '\n'),
    )
  })
$('archive').onclick = () =>
  task(async () => {
    const current = await api('library')
    const parts = [JSON.stringify({ format: 'mangosteen-studio-v1', recipe, revision }) + '\n']
    for (const row of current.rows) {
      status('Exporting ' + parts.length + ' of ' + current.rows.length)
      parts.push(new Blob([JSON.stringify({ ...row, ...(await api('archive?id=' + row.id)) }) + '\n']))
    }
    download('mangosteen-archive', parts)
    status('Private archive exported')
  })
controls()
task(refresh)

import { WebGLRenderer } from 'three'
import { tableau } from './stage.mjs'
import moss from './moss.json'
import { views } from './views.mjs'

const files = import.meta.glob('./runs/*/v*.json', { eager: true, import: 'default' })
export const entries = new Map([['moss', { recipe: moss }]])
for (const path of Object.keys(files).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))) {
  if (/\/v\d+\.json$/.test(path)) entries.set(path.slice(7, -5), files[path])
}
const $ = (selector) => document.querySelector(selector)
const buttons = [...document.querySelectorAll('[data-view]')]
const renderer = new WebGLRenderer({ canvas: $('canvas'), antialias: true, preserveDrawingBuffer: true })
renderer.setSize(960, 720, false)
const params = new URLSearchParams(location.search)
const select = $('select')
for (const [key, entry] of entries)
  select.add(
    new Option(
      key === 'moss'
        ? 'Moss FM · original'
        : key.split('/')[0] + ' · ' + key.split('/')[1] + ' · ' + entry.recipe.set.sign,
      key,
    ),
  )
let stage,
  playing = false,
  view = 'front'
function draw(next) {
  view = next
  for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.view === view))
  stage.draw(renderer, view)
}
export function load(id) {
  const entry = entries.get(id)
  if (!entry) throw Error('Unknown design ' + id)
  const next = tableau(entry.recipe)
  stage?.dispose()
  stage = next
  $('canvas').style.visibility = 'visible'
  select.value = id
  const { host, set, prop } = entry.recipe
  $('h1').textContent = set.sign
  $('#byline').textContent =
    entry.model === 'accounts/fireworks/models/glm-5p3-flash'
      ? 'GLM-5.3-Flash · Fireworks AI'
      : (entry.model ?? 'HAND AUTHORED')
  $('#cast').textContent = host.name + '  /  ' + (prop?.name ?? 'FM Radio')
  $('#notes').replaceChildren()
  if (entry.changes) {
    const heading = document.createElement('h2')
    heading.textContent = 'What GLM changed'
    const changes = document.createElement('p')
    changes.textContent = entry.changes
    $('#notes').append(heading, changes)
  }
  for (const [title, text] of [
    ['Input prompt', entry.prompt],
    ['GLM’s review of the previous render', entry.critique],
    ['Art direction', entry.direction],
  ]) {
    if (!text) continue
    const details = document.createElement('details')
    const summary = document.createElement('summary')
    summary.textContent = title
    const body = document.createElement('p')
    body.textContent = text
    details.append(summary, body)
    $('#notes').append(details)
  }
  $('pre').textContent = JSON.stringify(entry.recipe, null, 2)
  const { parts, triangles, warnings } = stage.report
  $('#stats').textContent = parts + ' CAD solids  ·  ' + triangles + ' prop triangles'
  $('#error').textContent = warnings.join(' • ')
  draw(view)
  return stage.report
}
select.onchange = () => {
  if (!select.value) return
  load(select.value)
  history.replaceState(null, '', '?design=' + encodeURIComponent(select.value))
}
for (const button of buttons) button.onclick = () => draw(button.dataset.view)
$('#motion').onclick = () => {
  playing = !playing
  $('#motion').textContent = playing ? 'Pause' : 'Play'
  renderer.setAnimationLoop(playing ? (ms) => stage.draw(renderer, view, ms / 1000) : null)
  if (!playing) draw(view)
}
try {
  const requested = params.get('design')
  load(entries.has(requested) ? requested : Array.from(entries.keys()).at(-1))
  window.partsLab = { draw, load }
} catch (e) {
  $('#error').textContent = String(e)
  throw e
}

export function capture() {
  const before = view
  const images = {}
  try {
    for (const angle of views) {
      draw(angle)
      images[angle] = renderer.domElement.toDataURL('image/jpeg', 0.93)
    }
    return { images, report: stage.report }
  } finally {
    draw(before)
  }
}

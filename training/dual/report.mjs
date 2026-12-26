// Standalone results. No network access is needed to read the responses.
import fs from 'node:fs'
import { tests } from './prompts.mjs'
const dir = '.training/dual/'
const data = JSON.parse(fs.readFileSync(dir + 'report.json', 'utf8'))
const arms = ['base', 'tuned'].filter((k) => data[k])
function esc(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}
const titles = { base: 'Base', tuned: 'Tuned', episode: 'Episodes', movie: 'Movies', cad: 'CAD' }
const dollars = (x) => '$' + x.toFixed(7)
const meter = (a, b) => '<span class="meter"><b style="width:' + (a / b) * 100 + '%"></b></span> ' + a + ' / ' + b
const sections = ['movie', 'episode', 'cad']
  .map((task) => {
    const rows = arms
      .map((arm) => {
        const score = data[arm].counts[task]
        return (
          '<tr><td>' +
          titles[arm] +
          '</td><td>' +
          meter(score.runnable, score.n) +
          '</td><td>' +
          meter(score.spec, score.n) +
          '</td><td>' +
          dollars(score.meanUsdAtBaseRates) +
          '</td></tr>'
        )
      })
      .join('')
    return (
      '<section><h2>' +
      titles[task] +
      '</h2><table><thead><tr><th>Model</th><th>Clean</th><th>Exact</th><th>Mean USD</th></tr></thead>' +
      rows +
      '</table></section>'
    )
  })
  .join('')
function card(arm, test, i) {
  const r = data[arm].results[i]
  const text = fs.readFileSync(dir + arm + '/' + test.id + '.txt', 'utf8')
  const metrics = r.error
    ? [r.error]
    : test.task === 'cad'
      ? [
          r.size.join(' × ') + ' mm. Error on requested dimension ' + r.errorMm + ' mm.',
          (r.exactParts ? 'Exact' : 'Different') +
            ' part names. ' +
            r.components.length +
            ' connected group(s). ' +
            (r.onFloor ? 'On floor.' : 'Off floor.'),
        ]
      : [
          r.title + ' · ' + r.lines + ' spoken lines · ' + r.drops + ' prop cues',
          r.sets.join(' → '),
          r.cast.join(', '),
          ...r.issues.map((p) => 'Line ' + p.line + '  ' + p.message),
        ]
  const link = 'http://localhost:4448/take-room?arm=' + arm + '&amp;take=' + test.id
  return (
    '<article><header><strong>' +
    titles[arm] +
    '</strong><em class="' +
    (r.spec ? 'good' : r.runnable ? 'ok' : 'bad') +
    '">' +
    (r.spec ? 'Exact' : r.runnable ? 'Clean' : 'Issues') +
    '</em></header><small>' +
    dollars(r.usdAtBaseRates) +
    ' · ' +
    (r.ms / 1000).toFixed(2) +
    's · ' +
    esc(r.finish) +
    '</small><p>' +
    metrics.map(esc).join('<br>') +
    '</p><a href="' +
    link +
    '">Inspect in Studio ↗</a>' +
    (test.task === 'cad' && r.runnable ? ' &nbsp; <a href="' + arm + '/' + test.id + '.glb">GLB</a>' : '') +
    '<pre>' +
    esc(text) +
    '</pre></article>'
  )
}
const pairs = tests
  .map(
    (test, i) =>
      '<details><summary>' +
      String(i + 1).padStart(2, '0') +
      ' &nbsp; ' +
      esc(test.emoji ?? test.id) +
      ' <small>' +
      esc(test.task) +
      '</small></summary><p>' +
      esc(test.messages[1].content) +
      '</p><div class="pair">' +
      arms.map((a) => card(a, test, i)).join('') +
      '</div></details>',
  )
  .join('')
fs.writeFileSync(
  dir + 'comparison.html',
  `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mangosteen TV · GLM held-out comparison</title>
<style>
:root{color-scheme:dark;font:15px/1.5 system-ui;color:#f8f6ff;background:#13101f}
main{max-width:1200px;padding:28px 3%;margin:auto}h1{font-size:clamp(24px,4vw,42px);margin:0 0 12px}h2{font-size:20px;margin:0 0 10px}h3{color:#ffda68;letter-spacing:2px;font-size:12px}p{color:#d1cce5;max-width:93ch}small{color:#b8abca}header{display:flex;justify-content:space-between}em{font-style:normal;font-weight:700}.good,a{color:#8af5d2}.ok{color:#ffda68}.bad{color:#ff958b}
.grid,.pair{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr))}section,article{min-width:0;background:#231c38;border-radius:12px;padding:15px}table{font-size:13px;width:100%;font-variant-numeric:tabular-nums;text-align:left}td,th{padding:4px 1px}th{color:#b8abca;font-weight:500}.meter{display:inline-block;background:#514664;width:38%;height:6px;border-radius:5px}.meter b{display:block;background:#8af5d2;height:100%;border-radius:5px}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#141020;padding:14px;border-radius:10px;font:13px/1.64 Menlo,monospace}details{border-top:1px solid #48405b;overflow-wrap:anywhere}summary{cursor:pointer;padding:14px 0;font-weight:650}summary small{float:right}article p{font-size:13px}footer{font:12px/1.6 Menlo,monospace;overflow-wrap:anywhere;color:#c9c2dc;padding:20px 0}
</style></head><body><main>
<h3>MANGOSTEEN TV &nbsp; / &nbsp; GLM 5.3 FLASH</h3>
<h1>One adapter, two output formats</h1>
<p>12 held-out prompts. One original response per model per prompt. Temperature 0.2, low reasoning effort and up to 4,096 tokens. Training used 27 episodes, five movie examples of up to three scenes and 16 original CAD designs at three scales.</p>
<div class="grid">${sections}</div>
<p><b>Clean</b> requires the requested screenplay format with zero parser warnings and a successful TV validation, or a KHR export and reload with one collider per part. <b>Exact</b> also requires the requested cast speaking, location sequence and 18 spoken lines, plus one prop cue for the pizza delivery. CAD must have the specified part names and overall dimension, touch the floor and form one connected assembly.</p>
<p>The tests measure structure. Read the dialogue and inspect the geometry separately. These small samples do not establish how often a model will succeed on new prompts.</p>
<p>${arms.map((k) => titles[k] + ' ' + dollars(data[k].totalUsdAtBaseRates)).join(' · ')} total estimated inference cost. Estimates apply <a href="https://fireworks.ai/models/fireworks/glm-5p3-flash">published base rates</a> to reported token counts, including cache hits. They are not account charges.</p>
<h2>Unedited responses</h2>
${pairs}<footer>SHA-256 &nbsp; ${data.promptHash}<br>${arms.map((k) => esc(data[k].model)).join(' &nbsp; / &nbsp; ')}</footer></main></body></html>`,
)

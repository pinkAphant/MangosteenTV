// Local and offline. Load every kept KHR file, verify it, and render two views.
import { js } from './preview.mjs'
import { chromium } from 'playwright-core'
import { validateKhrGlb } from '@khr3/core/glb'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'

const out = resolve('.training/sand-data')
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const rows = (file) =>
  readFileSync(out + '/' + file + '.jsonl', 'utf8')
    .trim()
    .split('\n')
    .map(JSON.parse)
const artifacts = [],
  used = new Map()
const glbs = out + '/assets'
mkdirSync(glbs, { recursive: true })
for (const split of ['train', 'dev', 'test']) {
  const receipts = rows(split + '.manifest'),
    data = rows(split)
  assert.equal(data.length, receipts.length)
  for (const [i, m] of receipts.entries()) {
    const [system, user, answer] = data[i].messages
    assert.equal(hash(answer.content.slice(10, -4)), m.code_hash)
    assert(user.content.includes(m.id) && system.role === 'system')
    for (const value of [m.category, m.id, m.structure, m.prior_shape, m.code_hash, m.before].filter(Boolean)) {
      assert(!used.has(value) || used.get(value) === split, value)
      used.set(value, split)
    }
    if (m.task === 'repair') {
      assert(m.issues.length && m.before !== m.code_hash)
      assert.equal(hash(user.content.split('```python\n').at(-1).slice(0, -4)), m.before)
      continue
    }
    const bytes = readFileSync(out + '/cache/' + m.artifact + '.glb')
    const result = validateKhrGlb(bytes)
    assert(result.valid, result.issues.join(', '))
    assert(result.gltf.extensionsUsed.includes('KHR_physics_rigid_bodies'))
    writeFileSync(glbs + '/' + m.id + '.glb', bytes)
    artifacts.push({ ...m, prompt: user.content.split('\n').slice(1).join(' '), sha: hash(bytes) })
  }
}
console.log('Verified', artifacts.length, 'GLBs and separated splits')
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await browser.newPage()
  await p.addScriptTag({ content: js.outputFiles[0].text })
  for (const item of artifacts) {
    const { url, size } = await p.evaluate(
      (b) => window.preview(b),
      readFileSync(glbs + '/' + item.id + '.glb').toString('base64'),
    )
    assert(
      size.every((v, i) => Math.abs(v - item.geometry.dims_mm[i]) < 2),
      item.id + ' reload ' + size + ' vs ' + item.geometry.dims_mm,
    )
    item.url = url
  }
} finally {
  await browser.close()
}
const page = `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Sand3D • Prop review</title>
<style>body{margin:24px;background:#16152a;color:#f6f4ff;font:15px/1.45 system-ui}header{position:sticky;top:0;background:#16152a;padding:10px 0}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,440px),1fr));gap:20px}article{border-radius:14px;background:#282642;padding:15px}img{width:100%;border-radius:8px}input,select{font:inherit;padding:9px;border-radius:8px}b{color:#84f6cc}h3{overflow-wrap:anywhere;margin:7px 0}small{color:#dfdbea}</style>
<h1>Sand3D prop review</h1><header><input id="query" placeholder="Filter by prop or category"> <select id="split"><option value="">All splits</option><option>train</option><option>dev</option><option>test</option></select> <b id="count"></b></header><main></main><script>
const items=${JSON.stringify(artifacts).replaceAll('<', '\\u003c')};
function render(){
 const main=document.querySelector('main');main.replaceChildren()
 for(const a of items){
 if(split.value&&a.split!==split.value||!(a.id+' '+a.category+' '+a.prompt).toLowerCase().includes(query.value.toLowerCase()))continue
 const card=document.createElement('article');main.append(card)
 const add=(tag,t)=>{const e=document.createElement(tag);e.textContent=t;card.append(e);return e}
 add('img','').src=a.url;add('b',a.category+'  /  '+a.split);add('h3',a.id.replaceAll('_',' '))
 add('small',a.geometry.part_count+' parts  ·  '+a.geometry.tri_count+' triangles  ·  '+a.geometry.dims_mm.join(' × ')+' mm')
 add('p',a.prompt)
 }
 count.textContent=main.childElementCount+' props'
}
query.oninput=split.onchange=render;render()
</script>`
writeFileSync(out + '/review.html', page)
console.log('Wrote review.html')

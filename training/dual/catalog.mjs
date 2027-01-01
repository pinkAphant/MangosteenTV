import { Box3, Vector3 } from 'three'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { buildCatalog, readScripts } from '../../scripts/build-catalog.mjs'
import { toScript, parseScript } from '../../src/engine/screenplay.ts'
import { episodeSystem } from './prompts.mjs'
import { propSystem, importCard, measurements } from '../../src/engine/propDocument.ts'
import { assembly, compileCAD } from '../../src/engine/cadAssembly.ts'
import { validateKhrGlb } from '@khr3/core/glb'
import { loadKhrGlb, disposeKhrBundle, disposeSceneResources } from '@khr3/core/bundle'
import { cards } from './local-prop.mjs'

const digest = s => createHash('sha256').update(s).digest('hex')
const records = readScripts()
buildCatalog(records)
const dir = '.training/screenwriter'
const rows = {train: [], valid: []}
const manifest = []
const targets = new Set()
function add(group, task, system, brief, text) {
  const key = digest(text.trim().replace(/\s+/g, ' '))
  if (targets.has(key)) return
  targets.add(key)
  const split = parseInt(digest(group).slice(0,8),16) % 10 === 0 ? 'valid' : 'train'
  const messages = [{role:'system',content:system},{role:'user',content:brief},{role:'assistant',content:text}]
  manifest.push({group,task,split,index:rows[split].length,sha256:key})
  rows[split].push({messages})
}

for (const {slug,json,movie} of records) {
  const source = toScript(json)
  const parsed = parseScript(source)
  assert.deepEqual(parsed.problems, [], slug)
  assert.equal(parsed.show.cues.length, json.cues.length, slug)
  const group = 'tv/' + slug.replace(/-short$/, '')
  const header = source.split('\n').filter(l=>/^(TITLE|EP|CAST|SET|RATING|FOOD):/.test(l)).join('\n')
  const route = json.cues.filter(c=>c.do==='set').map(c=>c.name)
  const task = movie ? 'movie' : 'episode'
  if (source.length <= 5200) {
    add(group,task,episodeSystem,[task,header,route.join(' → ')].join('\n'),source)
    continue
  }
  // Continue at cue boundaries. Never cut a dialogue line or ask for a new title mid-scene.
  const lines = source.split('\n')
  let start = 0, scene = json.set
  while (start < lines.length) {
    let end = start, size = 0
    while (end < lines.length && size + lines[end].length < 4200) {
      if (size >= 2100 && lines[end].startsWith('[set ')) break
      size += lines[end++].length + 1
    }
    assert(end > start, 'Oversized screenplay line in '+slug)
    const text = lines.slice(start,end).join('\n').trim()
    const context = lines.slice(Math.max(0,start-6),start).join('\n')
    const brief = [header, 'Current location '+(scene || 'opening'),
      start ? 'Continue after these cues. Do not repeat them.\n'+context : 'Write the opening including the headers.',
      end === lines.length ? 'Finish the story.' : 'Stop at a natural beat.'].join('\n')
    if (text) add(group,task+'-passage','Write a MangosteenTV screenplay passage. Use flat .script lines, [cam], [set], [act] and speaker (emotion) dialogue. Return only the requested passage.',brief,text)
    for (const match of text.matchAll(/^\[set (\w+)/gm)) scene=match[1]
    start=end
  }
}

for (const [brief, card] of cards) {
  const original = JSON.parse(importCard(card))
  const group = 'cad/' + digest(JSON.stringify(original)).slice(0,16)
  for (const scale of [1,2,3]) {
    const scaled = card.trim().split(/\r?\n/).map(line=>line.trim().split(/\s+/)
      .map((s,i)=>i<3?s:String(Number(s)*scale)).join(' ')).join('\n')
    const text = importCard(scaled)
    assert.equal(measurements(text), scaled)
    const {root,size,names} = assembly(text)
    disposeSceneResources(root)
    const bytes = await compileCAD(text)
    const check = validateKhrGlb(bytes)
    assert(check.valid,check.issues.join(', '))
    const asset = await loadKhrGlb(bytes)
    try {
      const xyz = new Box3().setFromObject(asset.scene,true).getSize(new Vector3())
      assert.deepEqual(xyz.toArray().map(n=>Math.round(n*1000)),size)
      assert.deepEqual(asset.json.scenes[0].extras.khrCad.document,JSON.parse(text))
      assert.equal(asset.bodies.length,1)
      assert.equal(asset.bodies[0].colliders.length,names.length)
    } finally { disposeKhrBundle(asset) }
    add(group,'cad',propSystem,brief+'\nFinal overall XYZ dimensions in mm: '+size.join(' × ')+'. Parts: '+names.join(' '),text)
    // Preserve literal dimensions in production briefs.
    if (/\d+\s*(mm|cm|meters?)\b/i.test(brief)) break
  }
}
mkdirSync(dir,{recursive:true})
writeFileSync(dir+'/README.md', [
  '---','language: en','task_categories:','- text-generation','configs:',
  '- config_name: default','  data_files:', '  - split: train','    path: train.jsonl',
  '  - split: validation','    path: valid.jsonl','---','# MangosteenTV writer and prop data','',
  'Chat messages target complete shorts, screenplay passages and single-body KHR3 CAD JSON in meters.',
  'The manifest maps zero-based row indices to source groups, tasks and normalized target hashes.',
  'Keep passages of each title and scale variants of each design together. Geometry checks cover',
  'GLB validation, embedded documents, millimeter bounds and collider counts.',
  'For private experimentation. Review rights before redistribution.', ''
].join('\n'))
for(const [split,list] of Object.entries(rows)){
  const counts = {}
  for(const r of manifest.filter(r=>r.split===split)) counts[r.task]=(counts[r.task]||0)+1
  assert(counts.cad && counts.episode && counts['movie-passage'])
  writeFileSync(dir+'/'+split+'.jsonl',list.map(r=>JSON.stringify(r)).join('\n')+'\n')
  console.log(split,list.length,counts)
}
writeFileSync(dir+'/manifest.json',JSON.stringify(manifest,null,2)+'\n')
console.log(records.length,'programs,',cards.length,'prop designs')

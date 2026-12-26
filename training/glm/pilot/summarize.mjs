import fs from 'node:fs'
import assert from 'node:assert/strict'
import {grade} from './geometry.mjs'
const read=name=>fs.readFileSync(name,'utf8').trim().split('\n').map(JSON.parse)
const cases=JSON.parse(fs.readFileSync('holdout.json'))
const stats=rows=>{
 const total=key=>rows.reduce((n,r)=>n+r.usage[key],0)
 const scores=Object.fromEntries(['valid','preserved','legal','exact'].map(k=>[k,rows.filter(r=>r.score[k]).length]))
 return {n:rows.length,...scores,firstExact:rows.filter(r=>r.first.exact).length,firstLegal:rows.filter(r=>r.first.legal).length,duplicate:rows.filter(r=>r.duplicate).length,truncated:rows.filter(r=>r.finish==='length').length,
   medianMs:rows.map(r=>r.ms).sort((a,b)=>a-b)[Math.floor(rows.length/2)],
   input:total('prompt_tokens'),output:total('completion_tokens')}
}
const results={}
for(const label of ['base','tuned','base-clear','tuned-clear']){
 if(!fs.existsSync(label+'.jsonl'))continue
 const rows=read(label+'.jsonl')
 assert.equal(new Set(rows.map(r=>r.trial)).size,rows.length)
 for(const row of rows){
  assert.deepEqual(row.settings,{temperature:0.6,reasoning_effort:'low',max_tokens:8192})
  assert.deepEqual(grade(cases[row.index].scene,row.answer),row.first)
  if(!row.duplicate) assert.deepEqual(row.first,row.score)
  assert.equal(row.index,row.trial%16)
  assert.equal(row.model,label.startsWith('base')?'glm-5p3-flash':'kolmo-repair-64-4eb42faa')
 }
 const byKind=Object.fromEntries([...new Set(rows.map(r=>r.kind))].map(kind=>[kind,stats(rows.filter(r=>r.kind===kind))]))
 const exactByScene=cases.map((_,i)=>rows.filter(r=>r.index===i&&r.score.exact).length)
 results[label]={...stats(rows),byKind,exactByScene}
}
if(results.tuned?.n===64&&results.base.n===64){
 const delta=results.tuned.exactByScene.map((v,i)=>v-results.base.exactByScene[i])
 results.scenes={better:delta.filter(x=>x>0).length,tied:delta.filter(x=>!x).length,worse:delta.filter(x=>x<0).length}
 fs.writeFileSync('results.json',JSON.stringify(results,null,2)+'\n')
}
for(const [key,{byKind,exactByScene,...rest}] of Object.entries(results))console.log(key,JSON.stringify(rest))

import fs from 'node:fs'
import assert from 'node:assert/strict'
import Ajv from 'ajv'
const read=id=>JSON.parse(fs.readFileSync(id+'.json'))
let input=0,output=0,calls=0
const ajv=new Ajv()
for(const file of fs.readdirSync('.').filter(f=>f.endsWith('.json')&&!f.endsWith('-checks.json'))){
 const r=JSON.parse(fs.readFileSync(file))
 assert.equal(r.returnedModel,'accounts/fireworks/models/glm-5p3-flash')
 assert.ok(ajv.validate(r.schema,r.answer))
 input+=r.usage.prompt_tokens
 output+=r.usage.completion_tokens
 calls++
 if(r.answer.body){
  const words=r.answer.body.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu).length
  console.log(file,words,'words',r.answer.body.split(/\n\s*\n/).length,'paragraphs',words>=160&&words<=200?'length OK':'length miss')
 }
 if(r.answer.anchors){
  const a=r.answer
  assert.ok(a.heightM>=1.4&&a.heightM<=2&&a.anchors.length===3&&a.colors.length===3&&a.colors.every(c=>/^#[\da-f]{6}$/i.test(c)))
 }
}
console.log({calls,input,output})
for(const id of ['harbor','market','market-fixed']){
 const {records,issues}=read(id+'-checks')
 assert.ok(records.length>=4&&records.length<=6)
 const required=id==='harbor'?['bay-cottage','cash-register']:['hex-lodge','diner-loft','arcade-cabinet','led-marquee']
 for(const name of required)assert.ok(records.some(r=>r.asset===name))
 if(id==='harbor')assert.ok(new Set(records.filter(r=>r.domain==='marine').map(r=>r.asset)).size>=2)
 assert.deepEqual(issues,id==='market'?['path 4']:[])
 console.log(id,records.reduce((s,r)=>s+r.triangles,0),'triangles',issues)
}
const before=read('market-scene').answer.placements
before[4].x=-3.5
assert.deepEqual(before,read('market-fixed-scene').answer.placements)

import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {parse} from './parse.mjs'
const label=process.argv[2]
if(!['base','tuned'].includes(label))throw Error('base or tuned')
const resource='../../../.training/fw/kolmo-repair-64-4eb42faa/resource'
const model=label==='base'?'accounts/fireworks/models/glm-5p3-flash':fs.readFileSync(resource,'utf8').trim()
const bytes=fs.readFileSync('holdout.json')
if(!fs.readFileSync('frozen.sha256','utf8').includes(createHash('sha256').update(bytes).digest('hex')+' holdout.json'))throw Error('holdout changed')
const cases=JSON.parse(bytes)
const clear=process.argv.includes('--clear')
const path=label+(clear?'-clear':'')+'.jsonl'
const done=new Set(fs.existsSync(path)?fs.readFileSync(path,'utf8').trim().split('\n').map(l=>JSON.parse(l).trial):[])
// Reserve a conservative $0.01 per attempted tuned request before sending,
// including retries and timeouts. Persistent across both conditions and restarts.
// Standard SMI at $0.15/$0.50 per million input/output tokens. Even 2x
// these rates with 2048 input and 8192 output stays below the reservation.
const ledger='../../../.training/fw/tuned-attempts.jsonl'
function reserve(trial,attempt){
 if(label!=='tuned')return
 const count=fs.existsSync(ledger)?fs.readFileSync(ledger,'utf8').split('\n').filter(Boolean).length:0
 if(count>=500)throw Error('Inference spending limit reached')
 fs.appendFileSync(ledger,JSON.stringify({trial,clear,attempt,at:new Date().toISOString()})+'\n')
}
const queue=Array.from({length:clear?16:64},(_,i)=>i).filter(i=>!done.has(i))
async function worker(){
 while(queue.length){
  const trial=queue.shift(),index=trial%16,item=cases[index]
  const settings={temperature:0.6,reasoning_effort:'low',max_tokens:8192}
  for(let attempt=1;attempt<=4;attempt++){
   reserve(trial,attempt)
   const start=Date.now()
   const r=await fetch('https://api.fireworks.ai/inference/v1/chat/completions',{
    method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+process.env.FIREWORKS_API_KEY},
    body:JSON.stringify({...settings,model,messages:[clear?{role:'user',content:item.messages[0].content.replace('All units meters.', 'All units meters. Site centered on (0,0). Aisle axis means the coordinate constrained, not the direction of travel. For X, the forbidden strip is center minus half width to center plus half width on X, spanning all Z. For Z, swap axes.')}:item.messages[0]]}),signal:AbortSignal.timeout(240000)})
   if(!r.ok){
    if((r.status===429||r.status>=500)&&attempt<4){
     console.warn(trial,r.status,'retrying')
     await new Promise(ok=>setTimeout(ok,attempt*5000));continue
    }
    throw Error(r.status+' '+(await r.text()).replaceAll(model,label).slice(0,200))
   }
   const result=await r.json(),choice=result.choices[0]
   if(result.model!==model)throw Error('Returned model identity mismatch: '+result.model.split('/').at(-1))
   const content=choice.message.content
   const parsed=parse(item.scene,content)
   const row={trial,index,kind:item.kind,model:model.split('/').at(-1),settings,finish:choice.finish_reason,...parsed,usage:result.usage,ms:Date.now()-start}
   fs.appendFileSync(path,JSON.stringify(row)+'\n')
   console.log(label,trial,parsed.score.exact??false,row.ms)
   break
  }
 }
}
await Promise.all(Array.from({length:8},worker))

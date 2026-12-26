import fs from 'node:fs'
import {CRITTERS} from '../../../src/engine/critters.ts'
import {model} from '../../../studio/brief.mjs'
const themes=['pirate call-in shows with a practical effect gone horribly right','luxury shopping channel for embarrassingly specific curses','daytime courtroom for natural phenomena','municipal services inside a giant sleeping animal','disastrous competitive cooking on a tiny alien moon','wildlife documentaries filmed by the prey','after-hours repair shops for impossible musical instruments','low budget dating shows where the furniture gets a vote']
const keys=['title','host','premise','machine','coldOpen','reveal']
const schema={type:'object',properties:{shows:{type:'array',minItems:8,maxItems:8,items:{type:'object',properties:Object.fromEntries(keys.map(k=>[k,{type:'string'}])),required:keys,additionalProperties:false}}},required:['shows'],additionalProperties:false}
const pool=CRITTERS
if(!pool.every(s=>typeof s==='string')||pool.length<50)throw Error('Species')
let queue=themes.map((_,i)=>i)
async function work(){
 while(queue.length){
 const i=queue.shift(),path='cast-'+i+'.json'
 if(fs.existsSync(path))continue
 const cast=Array.from({length:8},(_,j)=>pool[(i*8+j+4)%pool.length])
 const prompt='Pitch eight different original MangosteenTV puppet shows on this theme: '+themes[i]+'. One per species in order: '+cast.join(', ')+'. title is the TV sign (ASCII letters and spaces only, max 16 characters). host is a short name. Write a one sentence premise with real stakes, a machine description (a surprising physical tabletop prop with silhouette, parts, colors, buildable out of boxes and cylinders), coldOpen (one brutally funny spoken line in character), reveal (a silent visual punchline that changes what we just saw). Make it deranged, oddly specific, tactile, affectionate. No existing IP, no puns as substitutes for jokes. Each field under 28 words.'
 const request={model,messages:[{role:'user',content:prompt}],temperature:0.94,max_tokens:6000,reasoning_effort:'low',response_format:{type:'json_schema',json_schema:{name:'pitches',schema}}}
 const r=await fetch('https://api.fireworks.ai/inference/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+process.env.FIREWORKS_API_KEY,'Content-Type':'application/json'},body:JSON.stringify(request),signal:AbortSignal.timeout(180000)})
 if(!r.ok){console.log(i,r.status);return}
 const response=await r.json()
 for(const choice of response.choices)delete choice.message.reasoning_content
 fs.writeFileSync(path,JSON.stringify({theme:themes[i],cast,request,response},null,2),{flag:'wx'})
 console.log(i,response.choices[0].finish_reason,response.usage.total_tokens)
 }}
await Promise.all([work(),work(),work()])

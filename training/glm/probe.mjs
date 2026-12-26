import fs from 'node:fs'
import Ajv from 'ajv'
const model='accounts/fireworks/models/glm-5p3-flash'
export const str={type:'string'}, num={type:'number'}
export const obj=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false})
export async function probe(id,prompt,schema){
  const path=id+'.json'
  if(fs.existsSync(path))return JSON.parse(fs.readFileSync(path)).answer
  const key=process.env.FIREWORKS_API_KEY
  if(!key)throw Error('Missing Fireworks key')
  const settings={model,temperature:0.65,reasoning_effort:'low',max_tokens:3500}
  const start=Date.now()
  const res=await fetch('https://api.fireworks.ai/inference/v1/chat/completions',{
    method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
    body:JSON.stringify({...settings,messages:[{role:'user',content:prompt}],response_format:{type:'json_schema',json_schema:{name:'experiment',schema}}}),signal:AbortSignal.timeout(150000)})
  if(!res.ok)throw Error(res.status+' '+(await res.text()).slice(0,250))
  const data=await res.json(),choice=data.choices[0]
  if(choice.finish_reason!=='stop')throw Error(choice.finish_reason)
  const answer=JSON.parse(choice.message.content)
  const validate=new Ajv().compile(schema)
  if(!validate(answer))throw Error(JSON.stringify(validate.errors))
  fs.writeFileSync(path,JSON.stringify({settings,prompt,schema,returnedModel:data.model,ms:Date.now()-start,usage:data.usage,answer},null,2)+'\n',{flag:'wx'})
  console.log(id,data.usage.total_tokens)
  return answer
}

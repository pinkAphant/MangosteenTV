import fs from 'node:fs'
export const dir='.zwork/cats/'
export const read=name=>JSON.parse(fs.readFileSync(dir+name+'.json'))
export const obj=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false})
export const str={type:'string'}
export const arr=(items,n)=>({type:'array',items,...(n?{minItems:n,maxItems:n}:{})})
export async function ask(name,prompt,schema,max_tokens=8000,model='glm-5p3-flash',temperature=.85){
 if(fs.existsSync(dir+name+'.json'))return read(name)
 const request={model:'accounts/fireworks/models/'+model,temperature,reasoning_effort:'low',max_tokens,messages:[{role:'user',content:prompt}],response_format:{type:'json_schema',json_schema:{name:'screen',schema}}}
 const res=await fetch('https://api.fireworks.ai/inference/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+process.env.FIREWORKS_API_KEY,'Content-Type':'application/json'},body:JSON.stringify(request),signal:AbortSignal.timeout(480000)})
 if(!res.ok)throw Error(res.status+' '+(await res.text()).slice(0,240))
 const {id,usage,choices,model:actual}=await res.json()
 const {finish_reason,message}=choices[0]
 fs.writeFileSync(dir+name+'-'+Date.now()+'.log',JSON.stringify({id,request,actual,usage,finish_reason,content:message.content}),{flag:'wx'})
 if(actual!==request.model||finish_reason!=='stop')throw Error(name+' '+actual+' '+finish_reason)
 const value=JSON.parse(message.content)
 fs.writeFileSync(dir+name+'.json',JSON.stringify(value,null,2),{flag:'wx'})
 console.log(name,usage.total_tokens)
 return value
}

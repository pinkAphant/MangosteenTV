// Separate, paid base-model smoke test. No screenplay is used for CAD training.
import fs from 'node:fs'
import {parseScript} from '../../src/engine/screenplay.ts'
import {scriptFromBrief, validateShow, runtimeOf} from '../../src/engine/showScript.ts'
import {price} from '../../src/engine/episodeCost.ts'
const dir='.training/sand-run/flat'
fs.mkdirSync(dir,{recursive:true})
const samples=[['🦝🐸🍕🚀🌕','delivery'],['🐉🐧🎂🎉🏰','party'],['🐱🦉🍩🔎📚','mystery'],['🦀🐙🍣💃🌊','dance'],['🐻🐰🥞💤⛺','bedtime']]
for (const [i,[emoji,theme]] of samples.entries()){
 const base=scriptFromBrief(emoji)
 const actors=Object.values(base.cast).map(c=>c.look)
 const [a,b]=actors
 const prompt=`Write an original funny G-rated puppet episode for age four. Theme: ${theme}. The ${base.food[0]} drops and bounces at [fx 1.7]. Use that event to change the story. Make the setting matter, give each speaker a distinct goal, end with a surprising callback. Exactly 24 spoken lines, about 8 words each, under 90 characters each. No emoji in the output. Output only plain text in this exact format, no Markdown:
TITLE: <your title>
EP: S1E1 <your episode name>
SET: ${base.set}
CAST: ${a}=${a}, ${b}=${b}
[cam auto]
${a} (excited): <dialogue>
${b}: <dialogue>
[act ${a} hop 0.8]
Continue with more dialogue. Include [fx 1.7] once midway. Emotes optional: excited, gloomy, whisper, smug, panicked, shout, sleepy, giddy. Optional actions: hop, spin, shrug, clap, dance. No narration.`
 const file=dir+'/'+i
 if(!fs.existsSync(file+'.txt')){
 const res=await fetch('https://api.fireworks.ai/inference/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+process.env.FIREWORKS_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({model:'accounts/fireworks/models/glm-5p3-flash',temperature:0.65,reasoning_effort:'low',max_tokens:4096,stop:['<|assistant|>'],messages:[{role:'user',content:prompt}]}),signal:AbortSignal.timeout(150000)})
 if(!res.ok)throw Error(String(res.status))
 const data=await res.json()
 fs.writeFileSync(file+'.usage',JSON.stringify(data.usage))
 fs.writeFileSync(file+'.txt',data.choices[0].message.content??'')
 }
 const {prompt_tokens:input,completion_tokens:output,prompt_tokens_details}=JSON.parse(fs.readFileSync(file+'.usage'))
 const cost=price({model:'glm-5p3-flash',input,output,cached:prompt_tokens_details?.cached_tokens??0})
 const raw=fs.readFileSync(file+'.txt','utf8')
 const {show,movie,problems}=parseScript(raw)
 const lines=show.cues.filter(c=>c.do==='say')
 const fx=show.cues.filter(c=>c.do==='fx').length
 console.log(i,cost,lines.length,fx,Math.round(runtimeOf(show.cues)),problems)
 if(!movie&&!problems.length&&fx===1&&base.set===show.set&&actors.every(k=>show.cast[k]?.look===k)){
 const result=validateShow({...show,food:base.food})
 fs.writeFileSync(file+'.show.json',JSON.stringify(result,null,2))
 }
}

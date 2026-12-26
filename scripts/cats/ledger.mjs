import fs from 'node:fs'
import {dir,read} from './fire.mjs'
import {bible} from './canon.mjs'
const prices={'glm-5p3-flash':[.15,.03,.50],'inkling-2-small':[.30,.03,1],'minimax-m4':[.80,.05,3.1],'kimi-k3p1-pro':[2,.20,10]}
const out='production/christmas-cats/'
const save=(name,x)=>fs.writeFileSync(out+name+'.json',JSON.stringify(x,null,2)+'\n')
const ledger=[],auditions=[]
function row(name,source,attempt){
 const {actual,id,usage,finish_reason}=attempt
 const model=actual.split('/').pop(),[input,hit,output]=prices[model]
 const {prompt_tokens:prompt,completion_tokens:completion}=usage,cached=usage.prompt_tokens_details?.cached_tokens??0
 const usd=((prompt-cached)*input+cached*hit+completion*output)/1e6
 ledger.push({name,source,id,model,prompt,cached,completion,reasoning:usage.completion_tokens_details?.reasoning_tokens,finish_reason,usd})
}
for(const file of fs.readdirSync(dir).filter(x=>x.endsWith('.log'))){
 const attempt=JSON.parse(fs.readFileSync(dir+file))
 const name=file.replace(/-\d+\.log$/,'')
 const audition=/^(extended|test)-/.test(name)
 row(name,audition?'audition':'film',attempt)
 if(audition)auditions.push({name,prompt:attempt.request.messages[0].content,cap:attempt.request.max_tokens,response:attempt.content,finish:attempt.finish_reason})
}
const pitches=[]
if(fs.existsSync('training/glm/afterhours'))for(const file of fs.readdirSync('training/glm/afterhours').filter(f=>/^(cast-)?\d.json$/.test(f))){
 const {theme,cast,response:r}=JSON.parse(fs.readFileSync('training/glm/afterhours/'+file))
 row(file,'pitches',{...r,actual:r.model,finish_reason:r.choices[0].finish_reason})
 JSON.parse(r.choices[0].message.content).shows.forEach((show,i)=>pitches.push({theme,species:file.startsWith('cast-')?cast[i]:null,...show}))
}
save('auditions',auditions)
save('ledger',ledger)
save('bible',bible)
save('continuity',[read('audit1'),read('audit13'),read('notes25')])
if(pitches.length)fs.writeFileSync('training/glm/afterhours/pitches.md','# Mangosteen after hours\n\n'+pitches.sort((a,b)=>Number(!a.species)-Number(!b.species)).map(s=>'## '+s.title+' · '+s.host+' ('+(s.species??'open casting')+')\n\n'+s.premise+'\n\n> '+s.coldOpen+'\n\n'+s.machine+' '+s.reveal).join('\n\n')+'\n')
for(const source of ['film','audition','pitches',...Object.keys(prices)]){
 const rows=ledger.filter(x=>x.source===source||x.model===source&&x.source==='audition')
 console.log(source,rows.length,...['prompt','cached','completion','usd'].map(k=>rows.reduce((s,r)=>s+r[k],0)),rows.filter(x=>x.finish_reason!=='stop').length)
}

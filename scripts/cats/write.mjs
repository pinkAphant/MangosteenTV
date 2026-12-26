import {ask,obj,str,arr,read,dir} from './fire.mjs'
import {EMOTE_NAMES,ANIMS} from '../../src/engine/showScript.ts'
import fs from 'node:fs'
import {bible} from './canon.mjs'
const stages=fs.readFileSync('SCENES.md','utf8').split('\n')
const one=values=>({type:'string',enum:values})
const chunks=Array.from({length:6},(_,i)=>i*6)
async function write(start){
 let tail=[]
 for(let i=start;i<start+6;i++){
 const s=bible.scenes[i], cast=[...new Set(s.players)]
 const stage=stages.find(x=>x.split('`')[1]===s.set)
 if(!stage||cast.length<2)throw Error('bad plan '+i)
 const prompt=`You are lead screenwriter of CHRISTMAS CATS. Write scene ${i+1} of 36 in full. Production bible with scenes in order:\n${JSON.stringify(bible)}
Prior dialogue for continuity only (never repeat): ${JSON.stringify(tail)}
Your scene ONLY: ${JSON.stringify(s)}. Stage: ${stage}. Speakers limited to ${cast}. No third party voice or narration. Honor where each character and object is, the previous handoff, and keep future discoveries secret. No inventing plot facts that later scenes will need. End at the next scene's starting point.
Target 380-410 spoken words in 40-44 turns. Vary register and length within 90 characters per line. Include some 12-16 word lines with compound thoughts and some sharp short beats. Write a specific tussle between people who want different things. Let them mishear each other, use words sideways, make things worse by trying to help. Give each a different rhythm and physical business. Use plain, speakable contractions. No self-help aphorisms, repetitive exchanges, exposition dumps, or constant name-calling. No stage directions or quotes in dialogue. Spell out numbers. Each character speaks. Preserve meaningful silence through a handful of expressive actions. Stage with a varied mix of wide and character close ups. The optional gesture happens BEFORE the line on the speaker. Use a gesture about once every six turns, otherwise none. A reaction shot can frame a listener. Keep camera same for several lines where natural. Finish the scene decisively.`
 const schema=obj({turns:{...arr(obj({who:one(cast),emote:one(EMOTE_NAMES),gesture:one(['none',...ANIMS,'face']),text:str})),minItems:40,maxItems:44}})
 const result=await ask('scene'+(i+1),prompt,schema,8500)
 tail=result.turns.slice(-6).map(t=>t.who+' '+t.text)
 }
}
const results=await Promise.allSettled(chunks.map(write))
for(const r of results)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1}

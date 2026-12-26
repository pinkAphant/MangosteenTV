import {ask,obj,str,arr,dir} from './fire.mjs'
import {bible} from './canon.mjs'
import fs from 'node:fs'
let script=fs.readFileSync(dir+'lines.txt','utf8')
for(const n of [1,13]){
 const prompt=`You are the script supervisor on CHRISTMAS CATS. Read the complete second draft of your film. Audit scenes ${n} through ${n+11} within the whole. Flag concrete continuity, speaker attribution, accidental narration, impossible staging, timing errors, missing payoffs, repetition, dropped actions that make things confusing by ear. Watch who knows what, location of the bulb, motive for switching to new lights, deadline, locked door and the cat's rescue. Report only actual defects with line keys and concise proposed edits. No generic feedback. Below is the plan then current dialogue, numbered scene.line from zero.\n${JSON.stringify(bible)}\n${script}`
 try{await ask('audit'+n,prompt,obj({issues:arr(obj({location:str,problem:str,fix:str}))}),14500,'glm-5p3-flash',.3)}catch(e){console.log(e.message)}
}

import {read,dir} from './fire.mjs'
import {bible} from './canon.mjs'
import fs from 'node:fs'
import {EMOTE_NAMES} from '../../src/engine/showScript.ts'
let lines=[],words=0,seen=new Map()
for(let i=1;i<=36;i++){
 if(!fs.existsSync(dir+'polish'+i+'.json'))continue
 const a=read('polish'+i).lines
 const s=bible.scenes[i-1]
 for(let j=0;j<a.length;j++){
 const [id,emote,t,...rest]=a[j].split('|')
 const loc=i+'.'+j
 if(rest.length||!s.players.includes(id)||!EMOTE_NAMES.includes(emote)||!t||/[[\]()*]|[^\x00-\x7F’“”‘—…–]|\b(wide|cut to|close up|voice over|narrator|smoke|pickles|tinsel|dolly|gus|slip):/i.test(t))console.log(loc,a[j].slice(0,115))
 if(seen.has(t)&&t?.length>14)console.log('dup',seen.get(t),loc,t)
 seen.set(t,loc)
 lines.push(loc+' '+id+' '+t)
 words+=t?.split(/\s+/).length??0
 }
 if(s.players.some(x=>!a.some(l=>l.startsWith(x+'|'))))console.log('missing',i)
}
console.log(lines.length,words)
fs.writeFileSync(dir+'lines.txt',lines.join('\n'))

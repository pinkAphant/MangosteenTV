import {castCats} from './voices.mjs'
import {direct} from "./direct.mjs"
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {read,dir} from './fire.mjs'
import {records,key} from './measure.mjs'
import {delivery,validateMovie,cueSeconds} from '../../src/engine/showScript.ts'
import {parseScript} from '../../src/engine/screenplay.ts'
import {gateMovie} from '../movie-gate.mjs'
const shortPath=fs.existsSync('src/movies/christmas-cats-short.script')?'src/movies/christmas-cats-short.script':'src/movies/christmas-cats-short.json'
const original=shortPath.endsWith('.script')?parseScript(fs.readFileSync(shortPath,'utf8')).show:JSON.parse(fs.readFileSync(shortPath,'utf8'))
const bible=read('bible')
const {cast}=original
castCats(cast)
const cues=[{do:'title',text:'CHRISTMAS CATS',sub:'The Long Line of Little Wick',hold:3}]
const clean=x=>x.replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[–—]/g,' — ').replace(/\s+/g,' ').trim()
function split(x){
 if(x.length<=90)return [x]
 const choices=[...x.matchAll(/ /g)].map(m=>m.index).filter(i=>i<=90&&i>=28)
 const quality=i=>(/[.!?]/.test(x[i-1])?36:/[,;:]/.test(x[i-1])?22:0)-Math.abs(i-Math.min(80,x.length/2))
 const i=choices.sort((a,b)=>quality(b)-quality(a))[0]
 assert(i,x)
 return [x.slice(0,i),...split(x.slice(i+1))]
}
const scenes=[]
for(let n=1;n<=36;n++){
 const s=bible.scenes[n-1]
 if(!fs.existsSync(dir+"polish"+n+'.json'))continue
 const turns=direct(n)
 scenes.push({n,start:cues.length,set:s.set})
 const garland=n===30?'spark':[31,32,35,36].includes(n)?'lit':[1,3,9,15,17,19,21,28,29].includes(n)?'dark':undefined
 cues.push({do:'set',name:s.set,garland})
 let camera='wide'
 for(const [j,t] of turns.entries()){
 assert(s.players.includes(t.who),n)
 assert(t.shot==='wide'||t.shot===t.who)
 if(t.shot!==camera)cues.push({do:'cam',shot:camera=t.shot})
 if(n===30 && j===18)cues.push({do:'fx',hold:1.35})
 if(t.gesture==='face')cues.push({do:'face',who:t.who,emote:t.emote,hold:0.85})
 else if(t.gesture!=='none')cues.push({do:'act',who:t.who,anim:t.gesture,hold:.7})
 for(const text of split(clean(t.text)))cues.push({do:'say',who:t.who,text,emote:t.emote})
 }
 if([35,36].includes(n))cues.push({do:'fx',hold:1.4})
}
const m={format:original.format,title:'CHRISTMAS CATS',rating:'G',seed:122524,sets:[...new Set(scenes.map(s=>s.set))],cast,cues}
const show=validateMovie(m),cache=records()
const gate=gateMovie(m)
console.log('Gate',gate.errors.slice(0,4),gate.warnings.slice(0,5),gate.missingLooks,gate.missingSets)
let speech=0,blocking=0,measured=0,words=0,lines=0
for(const [i,c] of cues.entries()){
 if(c.do!=='say'){blocking+=cueSeconds(c);continue}
 words+=c.text.split(/\s+/).filter(x=>/[a-z]/i.test(x)).length
 lines++
 const sample=cache.get(key(c.text,delivery(show,c)))
 if(sample){measured++;speech+=c.seconds=sample.samples/sample.sampleRate/sample.rate}
}
console.log({scenes:scenes.length,lines,words,measured,speech,blocking})
fs.writeFileSync(dir+'cut.json',JSON.stringify(m,null,2))
fs.writeFileSync(dir+'index.json',JSON.stringify(scenes,null,2))

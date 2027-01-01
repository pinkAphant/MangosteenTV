// Rebuild separately from the frozen pilot. No model calls or imported corpora.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {counter} from '../../scripts/counter-recipes.mjs'
import {designs} from './examples.mjs'
import {prompt,tests} from './prompts.mjs'
import {assembly,compileCAD} from '../../src/engine/cadAssembly.ts'
import {connectivity} from './connectivity.mjs'
import { loadKhrGlb, disposeKhrBundle } from '@khr3/core/bundle'
import { validateKhrGlb } from '@khr3/core/glb'
import {scriptFromBrief,validateMovie,validateShow} from '../../src/engine/showScript.ts'
import {parseScript,toScript} from '../../src/engine/screenplay.ts'
import {animals,plots} from '../../src/engine/emojiStory.ts'
const out='.training/expanded/'
fs.mkdirSync(out,{recursive:true})
const rows=[],seen=new Set()
function add(task,family,brief,content){
 assert(!seen.has(content))
 seen.add(content)
 assert(!tests.some(t=>t.messages[1].content===brief))
 rows.push({task,family,messages:[...prompt(task,brief),{role:'assistant',content}]})
}
const actors=Object.keys(animals)
const foods=Object.keys(counter)
const icons=['🍨','🧋','🥤','🍮','🍡','☕','🥧','🧇']
for(const [p,plot] of Object.keys(plots).entries()){
 for(let v=0;v<icons.length;v++){
 const j=p*icons.length+v
 const emoji=actors[j]+actors[(j+23)%actors.length]+icons[v]+plot
 for(const prefix of ['','🎬']){
 const s=scriptFromBrief(prefix+emoji)
 const text=toScript(s).replace(/^(SEED|CHANNEL): .*\n/gm,'').trim()
 const parsed=parseScript(text)
 assert.deepEqual(parsed.problems,[])
 assert.equal(parsed.movie,!!prefix)
 const checked=(prefix?validateMovie:validateShow)(parsed.show)
 const dialogue=x=>x.cues.filter(c=>c.do==='say').map(c=>[c.who,c.text])
 assert.deepEqual(dialogue(checked),dialogue(s))
 const scenes=checked.cues.filter(c=>c.do==='set')
 assert.equal(scenes.length,prefix?3:0)
 assert.equal(checked.cues.filter(c=>c.do==='fx').length,1)
 const task=prefix?'movie':'episode'
 const route=prefix?scenes.map(c=>'[set '+c.name+']').join(' then '):'SET: '+s.set
 add(task,plots[plot],task+' '+emoji+' | '+text.match(/^CAST: .+$/m)[0]+' | '+route+' | '+s.title+' with '+foods[v]+'. '+dialogue(s).length+' spoken lines. One prop drop.',text)
 }
 }
}
const families=[...designs,...Object.values(counter)]
for(const [i,[description,source]] of families.entries()){
 for(const scale of [1,2,3]){
 const text=source.split('\n').map(l=>l.split(' ').map((x,k)=>k<3?x:Number(x)*scale).join(' ')).join('\n')
 const {size,bounds,names}=assembly(text)
 assert(Math.abs(bounds.min.y)<1e-5,description)
 assert.equal(connectivity(text).length,1)
 const bytes=await compileCAD(text)
 assert(validateKhrGlb(bytes).valid)
 const bundle=await loadKhrGlb(bytes)
 assert.equal(bundle.bodies.length,1)
 assert.equal(bundle.bodies[0].colliders.length,names.length)
 disposeKhrBundle(bundle)
 add('cad','assembly-'+i,description+'. XYZ '+size.join(' x ')+' mm. Parts: '+names.join(' '),text)
 }
}
const hash=r=>createHash('sha256').update(r.messages[1].content).digest('hex')
rows.sort((a,b)=>hash(a).localeCompare(hash(b)))
const manifest=rows.map(({task,family})=>({task,family}))
fs.writeFileSync(out+'manifest.json',JSON.stringify(manifest,null,2))
fs.writeFileSync(out+'candidates.jsonl',rows.map(({messages})=>JSON.stringify({messages})).join('\n')+'\n')
for(const task of ['episode','movie','cad']){
 const matches=rows.filter(r=>r.task===task)
 console.log(task,matches.length,'examples',new Set(matches.map(r=>r.family)).size,'families')
}

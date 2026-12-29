import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {gateMovie} from '../movie-gate.mjs'
import {parseScript} from '../../src/engine/screenplay.ts'
import {validateMovie,delivery,EMOTE_NAMES,ANIMS} from '../../src/engine/showScript.ts'
import {timeline} from '../../src/engine/timeline.ts'
import {key,records} from './measure.mjs'
import {dir} from './fire.mjs'
const release=process.argv.includes('--release')
const evidence='production/christmas-cats/'
const releasePath=fs.existsSync('src/movies/christmas-cats.script')?'src/movies/christmas-cats.script':'src/movies/christmas-cats.json'
const data=fs.readFileSync(release?releasePath:dir+'cut.json')
const bible=JSON.parse(fs.readFileSync((release?evidence:dir)+'bible.json'))
const manifest=release?JSON.parse(fs.readFileSync(evidence+'timing.json')):null
const raw=release&&releasePath.endsWith('.script')?parseScript(data.toString('utf8')).show:JSON.parse(data)
const cast=Object.values(raw.cast)
assert.equal(new Set(cast.map(member=>member.voice.voice)).size,cast.length,'Each performer needs a distinct voice')
const report=gateMovie(raw)
for(const field of ['warnings','errors','missingLooks','missingSets'])assert.deepEqual(report[field],[])
const movie=validateMovie(raw),samples=release?new Map(manifest.audio.map(({i,...s})=>[s.key,s])):records(),starts=timeline(movie)
assert.equal(movie.cues.length,raw.cues.length)
let scene,lines=0,words=0,speech=0,action=0,shots=0
const scenes=[],audio=[],seen=new Set()
let shot='wide'
const closeUps=new Set()
function checkCoverage(){
 if(!scene)return
 for(const id of scene.cast)assert(closeUps.has(id),`Scene ${scene.number} never cuts to ${id}`)
}
for(const [i,c] of movie.cues.entries()){
 const r=raw.cues[i]
 assert.equal(c.do,r.do)
 if(c.do==='set'){
  checkCoverage()
  closeUps.clear()
  shot='wide'
  if(scene)scene.end=starts[i]
  scene={number:scenes.length+1,set:c.name,cast:c.cast,start:starts[i],dialogue:0,lines:0}
  assert.ok(c.cast.length>=2&&c.cast.length<=4)
  assert.deepEqual([...c.cast].sort(),bible.scenes[scenes.length].players.sort())
  scenes.push(scene)
 }
 if(c.do==='cam'){
  assert.equal(c.shot,r.shot)
  assert.notEqual(c.shot,shot,`Redundant cut at cue ${i}`)
  assert(c.shot==='wide'||scene.cast.includes(c.shot))
  shot=c.shot
  shots++
 }
 if('who' in c){
  assert(scene.cast.includes(c.who))
  assert(shot==='wide'||shot===c.who,`Scene ${scene.number} cue ${i} shows ${shot} during ${c.who}'s ${c.do}`)
  if(c.do==='say'&&shot===c.who)closeUps.add(shot)
 }
 if(c.do==='act'){action++;assert(ANIMS.includes(r.anim))}
 if(c.do==='fx'){
  assert.equal(shot,'wide','The lights must be in frame')
  assert(['rink','northpole','aurora'].includes(scene.set))
 }
 if(c.do!=='say')continue
 assert.equal(c.text,r.text)
 assert(EMOTE_NAMES.includes(r.emote))
 assert(!/^(?:pickles|tinsel|smoke|dolly|slip|gus|wide|camera|narrator):|[()[\]|*]/i.test(c.text),i+' '+c.text)
 if(c.text.length>24)assert(!seen.has(c.text),c.text)
 seen.add(c.text)
 const options=delivery(movie,c)
 assert.equal(options.nativeVoice,true,`Mixed voice for ${c.who} at cue ${i}`)
 const id=key(c.text,options),sample=samples.get(id)
 assert(sample&&sample.rms>.001&&sample.sampleRate===24000,'Missing audio '+i+' '+c.text)
 assert.equal(sample.rate,1,`Pitch shift for ${c.who} at cue ${i}`)
 assert.equal(c.seconds,sample.samples/sample.sampleRate/sample.rate)
 audio.push({i,...sample})
 words+=c.text.split(/\s+/).filter(x=>/[a-z]/i.test(x)).length
 lines++;scene.lines++;speech+=c.seconds;scene.dialogue+=c.seconds
}
checkCoverage()
scene.end=starts.at(-1)
assert.equal(scenes.length,36)
assert(speech>=4500)
const stats={sha256:createHash('sha256').update(data).digest('hex'),sets:raw.sets.length,actors:Object.keys(raw.cast).length,cues:movie.cues.length,lines,words,shots,action,speech,blocking:starts.at(-1)-speech,seconds:starts.at(-1)}
console.log(stats)
if(release)assert.deepEqual({stats,scenes,audio},manifest)
else fs.writeFileSync('production/christmas-cats/timing.json',JSON.stringify({stats,scenes,audio},null,2))

import {chromium} from 'playwright-core'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {validateMovie} from '../src/engine/showScript.ts'
import {parseScript} from '../src/engine/screenplay.ts'
import {shotsOf} from '../src/engine/camera.ts'
import {timeline,locate} from '../src/engine/timeline.ts'
const slug=process.env.FEATURE??'christmas-cats'
const rawFile=fs.existsSync('src/movies/'+slug+'.json')?'src/movies/'+slug+'.json':'src/movies/'+slug+'.script'
const m=validateMovie(rawFile.endsWith('.script')?parseScript(fs.readFileSync(rawFile,'utf8')).show:JSON.parse(fs.readFileSync(rawFile,'utf8')))
const t=timeline(m)
const origin=process.env.TV_URL??'http://localhost:4448'
const path='.zwork/cats/frames/'
fs.mkdirSync(path,{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await b.newPage({viewport:{width:880,height:660},hasTouch:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')console.log('browser',e.text().slice(0,115))})
 await page.addInitScript(()=>{
  window.buffers=[]
  const start=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...args){
   if(this.buffer?.sampleRate===24000&&this.buffer.duration>.15){
    const samples=this.buffer.getChannelData(0)
    const {line,shot,speaker}=window.__puppetState
    window.buffers.push({
     offset:args[1]??0,seconds:this.buffer.duration/this.playbackRate.value,rate:this.playbackRate.value,
     signal:samples.some(v=>Math.abs(v)>.01),end:samples.at(-1),line,shot,speaker,
    })
   }
   return start.apply(this,args)
  }
 })
 await page.goto(origin+'/?view=picture&show='+slug)
 await page.waitForFunction(()=>window.__puppetState?.show==='CHRISTMAS CATS')
 await page.touchscreen.tap(440,330)
 const by=name=>page.getByRole('button',{name,exact:true})
 const range=page.getByRole('slider',{name:'Seek movie'})
 await range.waitFor()
 const seek=async time=>range.evaluate((el,time)=>{
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,time)
  el.dispatchEvent(new Event('input',{bubbles:true}))
 },time)
 assert.ok(Math.abs(+await range.getAttribute('max')-t.at(-1))<.001)
 await by('Pause').click()
 assert.equal(new URL(page.url()).searchParams.get('channel'),'35')
 const directed=shotsOf(m.cues),follow=shotsOf(m.cues,true)
 const change=m.cues.findIndex((cue,i)=>cue.do==='say'&&directed[i]!==follow[i])
 assert.ok(change>=0)
 await seek(t[change]+.1)
 await page.waitForFunction(i=>window.__puppetState.cue===i,change)
 const before=await range.inputValue()
 for(const track of [follow,directed]){
  await by('Follow speaker').click()
  await page.waitForFunction(shot=>window.__puppetState.shot===shot,track[change])
  assert.equal(await range.inputValue(),before)
  assert.equal(await page.evaluate(()=>window.__puppetState.cue),change)
 }
 console.log('Switch camera on a paused frame without seeking')
 const scene=m.cues.flatMap((c,i)=>c.do==='set'?[i]:[])
 const proof=[]
 for(const [n,index] of scene.entries()){
  const i=m.cues.findIndex((c,j)=>j>index&&c.do==='say')
  const target=t[i]+.1
  await seek(target)
  await page.waitForFunction(i=>window.__puppetState.cue===i,i,{timeout:6000})
  const state=await page.evaluate(()=>window.__puppetState)
  const expected=locate(m,t,target)
  assert.equal(state.set,expected.set)
  assert.deepEqual(state.cast,expected.cast)
  assert.equal(state.shot,expected.shot)
  assert.equal(state.line,m.cues[i].text)
  const png=await page.screenshot({path:path+(n+1)+'.png'})
  assert.ok(png.length>15000)
  proof.push({scene:n+1,at:target,set:state.set,shot:state.shot,cast:state.cast,bytes:png.length})
 }
 console.log('All scenes',proof.length)
 // Cross consecutive speaker changes without seeking between them.
 const opening=m.cues.flatMap((c,i)=>c.do==='say'?[i]:[]).slice(0,4)
 await seek(t[opening[0]+1]-.45)
 await page.waitForFunction(i=>window.__puppetState.cue===i,opening[0])
 await page.evaluate(()=>window.buffers=[])
 await by('Resume').click()
 await page.waitForFunction(()=>window.buffers.length>=4)
 const exchange=await page.evaluate(()=>window.buffers.slice(0,4))
 assert.deepEqual(exchange.map(b=>b.shot),['wide','tinsel','pickles','tinsel'])
 for(const [j,i] of opening.entries()){
  assert.equal(exchange[j].speaker,m.cues[i].who)
  assert.equal(exchange[j].line,m.cues[i].text)
 }
 console.log('Continuous opening',exchange.map(b=>b.shot).join(' > '))
 await page.evaluate(()=>document.activeElement?.blur())
 await page.keyboard.press('k')
 await by('Resume').waitFor()
 const samples=[
  opening[0],
  locate(m,t,t.at(-1)/2).i,
  m.cues.findIndex(c=>c.do==='say'&&c.text.startsWith('It seated')),
  m.cues.findLastIndex(c=>c.do==='say'),
  m.cues.findIndex(c=>c.do==='say'&&c.text.startsWith('Every December')),
  m.cues.findIndex((c,j)=>j>scene[10]&&c.do==='say'),
  m.cues.findIndex((c,j)=>j>scene[31]&&c.do==='say'),
 ]
 for(const who of Object.keys(m.cast)){
  if(!samples.some(i=>m.cues[i]?.do==='say'&&m.cues[i].who===who))samples.push(m.cues.findIndex(c=>c.do==='say'&&c.who===who))
 }
 for(const i of samples){
  assert.ok(i>=0)
  let j=i
  while(m.cues[j].do!=='say')j++
  await seek(t[j]+.25*(t[j+1]-t[j]))
  await page.waitForFunction(j=>window.__puppetState.cue===j,j)
  await page.evaluate(()=>window.buffers=[])
  await by('Resume').click()
  await page.waitForFunction(()=>window.buffers.length)
  const buffer=await page.evaluate(()=>window.buffers.at(0))
  assert.ok(buffer.signal&&buffer.offset>0)
  assert.equal(buffer.line,m.cues[j].text)
  if(m.cues[j].seconds)assert.ok(Math.abs(buffer.seconds-m.cues[j].seconds)<.012,JSON.stringify([buffer,m.cues[j].seconds]))
  assert.equal(buffer.speaker,m.cues[j].who)
  assert.equal(buffer.shot,locate(m,t,t[j]+.01).shot)
  assert.equal(buffer.rate,1)
  assert.equal(Math.abs(buffer.end),0)
  if(buffer.line.startsWith('Every December'))assert.ok(buffer.seconds<6)
  console.log('voice',buffer.speaker,j,buffer.seconds,buffer.offset)
  await by('Pause').click()
 }
 // Let the real player cross a set boundary and change cameras while speaking.
 const boundary=scene[18]
 let last=boundary-1
 while(m.cues[last].do!=='say')last--
 await seek(t[last+1]-.38)
 await page.waitForFunction(i=>window.__puppetState.cue===i,last)
 await page.evaluate(()=>window.buffers=[])
 await by('Resume').click()
 await page.waitForFunction(({boundary,set})=>window.__puppetState.cue>boundary&&window.__puppetState.set===set&&window.buffers.length>=2,{boundary,set:m.cues[boundary].name},{timeout:25000})
 console.log('Continuous transition',m.cues[boundary].name)
 // The controls hide while a movie plays. Wake them the way a viewer would.
 if(!await by('Pause').isVisible())await page.touchscreen.tap(440,330)
 await by('Pause').click()
 const act=m.cues.findIndex(c=>c.do==='act')
 await seek(t[act]+.31)
 await page.waitForFunction(i=>window.__puppetState.cue===i,act)
 assert.equal(await page.evaluate(()=>window.__puppetState.action),m.cues[act].anim)
 const spark=m.cues.findIndex(c=>c.do==='fx')
 await seek(t[spark]+1.25)
 await page.waitForFunction(i=>window.__puppetState.cue===i,spark)
 await page.mouse.click(440,330)
 await page.waitForTimeout(2200)
 await page.screenshot({path:path+'spark.png'})
 assert.deepEqual(errors,[])
 fs.writeFileSync(path+'scenes.json',JSON.stringify(proof,null,2))
}finally{await b.close()}

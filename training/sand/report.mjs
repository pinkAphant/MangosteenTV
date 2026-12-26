import { js } from './preview.mjs'
import { chromium } from 'playwright-core'
import { existsSync,readFileSync,writeFileSync } from 'node:fs'
const root='.training/sand-run/'
const read=file=>readFileSync(root+file,'utf8')
const rows=file=>read(file).trim().split('\n').map(JSON.parse)
const summary=JSON.parse(read('summary.json'))
const inputs=readFileSync('.training/sand-data/test.prompts.jsonl','utf8').trim().split('\n').map(JSON.parse)
const labels=['base','tuned'].filter(k=>summary[k])
const records=inputs.map(c=>({id:c.id,task:c.task,brief:c.messages[1].content.split('Repair this failed draft')[0]}))
for(const label of labels){
 const metrics=JSON.parse(read(label+'.metrics.json'))
 const scores=rows(label+'.scores')
 const calls=rows(label+'.jsonl')
 for(const [i,r] of records.entries()){
 const m=metrics.find(m=>m.i===i)
 r[label]={...scores[i],detail:m.error||m.problems?.join(' · '),code:calls.find(m=>m.i===i).content}
 }
}
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage()
 await page.addScriptTag({content:js.outputFiles[0].text})
 for(const r of records){
 r.target={}
 for(const label of ['target',...labels]){
 const path=(label==='target'?'.training/sand-data/assets/':root+label+'/'+r.task+'/')+r.id+'.glb'
 if(existsSync(path)){
 const preview=await page.evaluate(b=>window.preview(b),readFileSync(path).toString('base64'))
 r[label].url=preview.url
 }
 }
 }
}finally{await browser.close()}
const encode=o=>JSON.stringify(o).replaceAll('<','\\u003c')
const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sand3D · GLM 5.3 Flash trial</title>
<style>
body{background:#11191c;color:#e5efee;font:15px/1.5 system-ui;margin:3% auto;width:94%;max-width:1460px}h1{font-size:clamp(28px,4vw,56px);letter-spacing:-.05em;margin:8px 0}h2{margin:4px 0 12px;font-size:20px}h3{margin:0 0 8px;font-size:15px}small,b,summary{color:#80eac9}p{max-width:90ch;color:#bccfce}section,article{background:#1d292e;border-radius:14px;padding:18px;margin:12px 0;overflow:auto}table{border-collapse:collapse;text-align:right;width:100%;font-variant-numeric:tabular-nums}th,td{padding:10px;border-bottom:1px solid #34484e}th:first-child,td:first-child{text-align:left}nav{position:sticky;top:0;padding:12px 0;background:#11191c;display:flex;align-items:center;flex-wrap:wrap;gap:9px}input,select{max-width:100%;box-sizing:border-box;border:1px solid #496269;background:#1d292e;color:white;font:inherit;padding:9px;border-radius:8px}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}img,.empty{width:100%;aspect-ratio:16/7;border-radius:7px;background:#142023;display:grid;place-items:center}pre{font-size:12px;white-space:pre-wrap;overflow-wrap:anywhere;color:#e5efee}summary{cursor:pointer}details{margin:8px 0}aside{overflow-wrap:anywhere;font-size:13px;color:#efcb97}@media(max-width:780px){.grid{grid-template-columns:1fr}section,article{padding:12px}nav{position:static}}
</style>
<b>MANGOSTEEN TV &nbsp; / &nbsp; SAND3D</b><h1>GLM 5.3 Flash on 44 CAD tasks</h1>
<p>One attempt per prompt, across 32 objects. The 12 repairs include a failed draft. Both models receive identical prompts and decoding settings. Surface overlap ranges from 0 to 1. Failed exports and files outside the size, floor or triangle limits score zero.</p>
<section><table><thead><tr><th>Model</th><th>Builds passed</th><th>Repairs passed</th><th>Mean overlap</th><th>Median latency</th><th>Inference estimate</th></tr></thead><tbody></tbody></table></section>
<p id="delta"></p>
<nav><input id="find" placeholder="Search objects"><select id="task"><option value="">All tasks</option><option>build</option><option>repair</option></select><select id="change"><option value="">All outcomes</option><option>Improved</option><option>Declined</option><option>Tied</option></select><b id="count"></b></nav><main></main>
<script>
const data=${encode(records)},summary=${encode(summary)},labels=${encode(labels)}
const $=s=>document.querySelector(s)
const add=(el,t,text)=>{const node=document.createElement(t);node.textContent=text;el.append(node);return node}
const names={target:'Reference',base:'Base GLM',tuned:'Sand3D adapter'}
for(const label of labels){
const s=summary[label],r=add($('tbody'),'tr','')
for(const v of [names[label],s.build.passed+'/32',s.repair.passed+'/12',s.all.mean.toFixed(3),(s.all.median_ms/1000).toFixed(1)+'s','$'+s.all.estimated_usd.toFixed(4)])add(r,'td',v)
}
if(summary.paired){
const p=summary.paired.all
$('#delta').textContent=p.higher+' improved, '+p.lower+' declined, '+p.tied+' tied. Estimated 95% interval for the mean change, resampling whole objects, is '+p.cluster_interval.map(n=>n.toFixed(3)).join(' to ')+'. This score measures shape and scale. Check color, articulation and appearance separately.'
}
function render(){
const main=$('main');main.replaceChildren()
for(const r of data){
const title=r.id.replaceAll('_',' ')
const d=(r.tuned?.score??0)-r.base.score
const outcome=d>0?'Improved':d<0?'Declined':'Tied'
if($('#task').value&&$('#task').value!==r.task||$('#change').value&&$('#change').value!==outcome||!title.includes($('#find').value.toLowerCase()))continue
const card=add(main,'article','')
add(card,'b',r.task.toUpperCase()+' · '+outcome)
add(card,'h2',title)
const grid=add(card,'div','');grid.className='grid'
for(const key of ['target',...labels]){
const c=add(grid,'div',''),a=r[key]
add(c,'h3',names[key]+(a.score===undefined?'':' · '+a.score.toFixed(3)))
if(a.url)add(c,'img','').src=a.url
else add(c,'div','No export').className='empty'
if(a.error&&a.error!=='missing')add(c,'aside',a.error)
if(a.detail)add(c,'aside',a.detail)
if(a.code){const f=add(c,'details','');add(f,'summary','View code');add(f,'pre',a.code)}
}
add(card,'p',r.brief)
}
$('#count').textContent=main.childElementCount+' tasks'
}
for(const e of document.querySelectorAll('input,select'))e.oninput=render
render()
</script></html>`
writeFileSync(root+'comparison.html',html)

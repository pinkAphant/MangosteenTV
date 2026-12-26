const {results,cases}=window.pilot
const get=id=>document.getElementById(id)
const labels={base:'Base GLM',tuned:'Kolmo LoRA'}
for(const [key,title] of Object.entries(labels)){
 const s=results[key]
 document.querySelector('header').innerHTML+='<article><h2>'+title+'</h2><strong>'+s.exact+'/64</strong> exact<br>'+s.legal+' legal · '+s.truncated+' truncated</article>'
}
cases.forEach(({scene,kind},i)=>get('scene').add(new Option((i+1)+' · '+scene.move+' / '+kind,i)))
function refresh(){
 const i=Number(get('scene').value),trial=i+16*(Number(get('draw').value)-1)
 const {scene:s,messages}=cases[i],a=s.aisle,j=s.axis==='X'?1:2
 const idx=s.rows.findIndex(r=>r[0]===s.move),target=JSON.parse(messages[1].content).rows[idx],origin=s.rows[idx]
 get('brief').textContent='Move '+s.move+' along '+s.axis+' only. Start '+origin[j]+' m. Correct position '+target[j]+' m.'
 const section=document.querySelector('section')
 section.replaceChildren()
 const rect=([,x,z,w,d],fill,style='')=>'<rect x="'+(x-w/2)+'" y="'+(z-d/2)+'" width="'+w+'" height="'+d+'" fill="'+fill+'" '+style+'/>'
 for(const [key,title] of Object.entries(labels)){
  const r=window.pilot[key][trial],card=document.createElement('article')
  const move=r.first.preserved?r.answer.rows[idx]:null
  const status=r.finish==='length'?'Truncated':r.duplicate?'Extra text after plan':!move?'Missing or changed fields':r.score.exact?'Exact':r.score.legal?'Legal but not nearest':'Invalid position'
  const band=a.axis==='X'?['',a.center,0,a.width,s.depth]:['',0,a.center,s.width,a.width]
  const art=[rect(['',0,0,s.width,s.depth],'#f4f2ea'),rect(band,'#bcdfee'),
   ...s.rows.filter((_,k)=>k!==idx).map(r=>rect(r,'#94a3aa')),
   move?rect(move,r.score.exact?'#35b69a':'#f58955','stroke="#543c29" stroke-width=".1"'):'',
   rect(target,'none','stroke="#133b36" stroke-width=".22"'),
   rect(origin,'none','stroke="#432962" stroke-width=".25" stroke-dasharray=".36 .25"')].join('')
  card.innerHTML='<h2>'+title+'</h2><svg viewBox="-31 -28 62 56">'+art+'</svg><b class="'+(r.score.exact?'':'miss')+'">'+status+'</b>'+(move?' · '+move[j]+' m':'')+' · '+r.usage.completion_tokens+' output tokens'
  section.append(card)
 }
}
get('scene').onchange=get('draw').onchange=refresh
refresh()

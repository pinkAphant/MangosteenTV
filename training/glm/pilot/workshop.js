import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
const {assets,sets,answers}=window.kolmo
const by=id=>document.getElementById(id)
const site=by('site'),set=by('set'),view=by('view'),draw=by('draw'),main=document.querySelector('main')
const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,1,.05,400)
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setPixelRatio(Math.min(2,devicePixelRatio))
main.append(renderer.domElement)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
scene.background=new T.Color('#d9e7e2')
const light=new T.DirectionalLight(0xfff2df,2.2)
light.position.set(-22,43,13)
light.castShadow=true
Object.assign(light.shadow.camera,{left:-42,right:42,top:42,bottom:-42,far:120})
light.shadow.mapSize.set(2048,2048)
light.shadow.bias=-.00035
scene.add(light,new T.HemisphereLight(0xfff8f6,0xc0d1dd,1.85))
const controls=new OrbitControls(camera,renderer.domElement)
controls.maxPolarAngle=1.52
const render=()=>renderer.render(scene,camera)
controls.addEventListener('change',render)
const loader=new GLTFLoader(),cache=new Map()
async function mesh(id){
 if(!cache.has(id))cache.set(id,(async()=>{
  const zipped=Uint8Array.from(atob(assets[id]),c=>c.charCodeAt(0))
  const stream=new Blob([zipped]).stream().pipeThrough(new DecompressionStream('gzip'))
  const {scene:root}=await loader.parseAsync(await new Response(stream).arrayBuffer(),'')
  root.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
  return root
 })())
 return (await cache.get(id)).clone()
}
let current,focus,revision=0
const stage=new T.Group()
scene.add(stage)
function box(x,y,z,w,h,d,color){
 const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}))
 m.position.set(x,y,z)
 m.receiveShadow=true
 m.userData.temp=true
 stage.add(m)
}
function outline([,x,z,w,d],color,y,pad){
 for(const sign of [-1,1]){
  box(x,y,z+sign*(d/2+pad),w+2*pad+.1,.07,.11,color)
  box(x+sign*(w/2+pad),y,z,.11,.07,d+2*pad,color)
 }
}
function position(mode){
 const near=mode==='near'&&focus
 const target=near?new T.Vector3(focus[1],1,focus[2]):new T.Vector3()
 const dist=near?Math.max(6,Math.max(focus[3],focus[4])*2):Math.max(1,1.32/camera.aspect)*78
 controls.target.copy(target)
 camera.position.copy(target).addScaledVector((mode==='top'?new T.Vector3(0,1,.001):new T.Vector3(.22,.9,.76)).normalize(),dist)
 controls.update()
 render()
}
function resize(){
 renderer.setSize(main.clientWidth,main.clientHeight)
 camera.aspect=main.clientWidth/main.clientHeight
 camera.updateProjectionMatrix()
 position()
}
async function show(reset=false){
 const ticket=++revision
 const index=Number(site.value),entry=sets[set.value][index],s=entry.scene
 const target=JSON.parse(entry.messages[1].content).rows
 const i=s.rows.findIndex(r=>r[0]===s.move),j=s.axis==='X'?1:2
 const multi=['base','tuned'].includes(view.value)
 by('drawlabel').hidden=!multi
 by('drawlabel').style.display=multi?'block':'none'
 const trial=answers[view.value]?.[index+(multi?(draw.value-1)*16:0)]
 let rows=view.value==='target'?target:s.rows
 let status=view.value==='target'?'Solver target':'Starting layout'
 if(trial){
  if(trial.first.preserved)rows=trial.answer.rows
  status=trial.score.exact?'Exact repair':trial.duplicate?'Extra text. Showing the first plan.':!trial.first.preserved?'No intact plan. Showing the input.':trial.score.legal?'Legal but not nearest':'Invalid position'
 }
 const roots=await Promise.all(rows.map(([name])=>mesh(name+entry.specs[name].variant)))
 if(ticket!==revision)return
 for(const c of stage.children)if(c.userData.temp){c.geometry.dispose();c.material.dispose()}
 stage.clear()
 box(0,-.25,0,s.width,.5,s.depth,'#dddcc7')
 const a=s.aisle
 if(a.axis==='X')box(a.center,.006,0,a.width,.01,s.depth,'#70b9ce')
 else box(0,.006,a.center,s.width,.01,a.width,'#70b9ce')
 roots.forEach((root,k)=>{
  const [name,x,z]=rows[k],group=new T.Group()
  group.add(root)
  group.rotation.y=T.MathUtils.degToRad(entry.specs[name].yaw)
  const bounds=new T.Box3().setFromObject(group,true),center=bounds.getCenter(new T.Vector3())
  group.position.set(x-center.x,-bounds.min.y,z-center.z)
  stage.add(group)
 })
 focus=rows[i]
 outline(target[i],0x006345,.06,.12)
 outline(focus,0xf27a09,.14,.32)
 by('note').textContent=status+' · '+s.move+' on '+s.axis+'. Start '+s.rows[i][j]+' m, shown '+focus[j]+' m, target '+target[i][j]+' m.'
 by('metric').textContent=s.width+' × '+s.depth+' m · '+a.width+' m aisle'
 if(reset)position()
 render()
 document.body.dataset.ready=String(ticket)
}
function populate(){
 site.replaceChildren()
 sets[set.value].forEach((item,k)=>site.add(new Option((k+1)+' · '+item.scene.move+' / '+item.kind,k)))
 view.replaceChildren(new Option('Starting layout','start'),new Option('Nearest legal edit','target'))
 if(set.value==='holdout')for(const [key,label] of Object.entries({base:'Base GLM',tuned:'Kolmo LoRA','base-clear':'Base · explicit aisle','tuned-clear':'LoRA · explicit aisle'}))
  if(answers[key])view.add(new Option(label,key))
 show(true)
}
by('prev').onclick=()=>{site.selectedIndex=(site.selectedIndex+site.length-1)%site.length;show(true)}
by('next').onclick=()=>{site.selectedIndex=(site.selectedIndex+1)%site.length;show(true)}
by('home').onclick=()=>position()
by('top').onclick=()=>position('top')
by('focus').onclick=()=>position('near')
view.onchange=draw.onchange=()=>show()
site.onchange=()=>show(true)
set.onchange=populate
window.onresize=resize
resize()
populate()

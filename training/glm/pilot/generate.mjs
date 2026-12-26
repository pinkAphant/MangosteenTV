import {Box3,Vector3} from 'three'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {rules,solve,violations,grade} from './geometry.mjs'
const dist=process.env.KOLMO_DIST||'../../../../Kolmo/dist'
const {WORKSTATIONS,newWorkshop,buildWorkshop,workshopJsonSchema}=await import(pathToFileURL(dist+'/index.js'))
const {disposeRigBundle,exportKhrBundleToGlb,loadKhrGlb}=await import(pathToFileURL(dist+'/cars.js'))
const {disposeKhrBundle}=await import(pathToFileURL(dist+'/../node_modules/@khr3/core/dist/index.js'))
const catalog={}
for(const [domain,names] of Object.entries({
 architecture:['hex-lodge','bay-cottage','diner-loft','starter-pad'],
 marine:['canoe','sailboat','kayak','surfboard','fishing'],
 screens:['led-marquee','cash-register','arcade-cabinet','jumbotron','fuel-totem','flat-monitor']
})){
 const station=WORKSTATIONS[domain]
 for(const name of names){
  const key=station.archetypes.find(k=>k.endsWith('/'+name))
  const [field,range]=Object.entries(workshopJsonSchema(station,key).properties.parameters.properties)[0]
  catalog[name]=[]
  for(const factor of [.87,1,1.12]){
   const doc=newWorkshop(station,key,{[field]:+(range.default*factor).toFixed(3)})
   const {bundle}=buildWorkshop(doc)
   const loaded=await loadKhrGlb(await exportKhrBundleToGlb(bundle))
   assert.deepEqual(loaded.scene.userData.kolmoWorkshop,doc)
   assert.equal(loaded.bodies.length,bundle.bodies.length)
   const size=new Box3().setFromObject(loaded.scene,true).getSize(new Vector3()).toArray()
   assert(size.every(v=>Number.isFinite(v)&&v>0))
   catalog[name].push({doc,size})
   disposeKhrBundle(loaded);disposeRigBundle(bundle)
  }
 }
}
fs.writeFileSync('catalog.json',JSON.stringify(catalog,null,2))
const unseen=['starter-pad','fishing','fuel-totem','flat-monitor']
const pool=Object.keys(catalog).filter(n=>!unseen.includes(n))
let seed=378128
const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
const pick=a=>a[random(a.length)]
const seen=new Set()
function create(k,test){
 const kind=['aisle','clearance','boundary','unchanged','aisle','clearance','boundary','clearance'][k%8]
 const axis=['X','Z'][Math.floor(k/8)%2],j=axis==='X'?1:2
 for(let trial=0;trial<5000;trial++){
  const names=[test?unseen[(k+Math.floor(k/4))%4]:pick(pool)]
  while(names.length<(test?5:4)+k%2){
   const name=pick(pool)
   if(!names.includes(name))names.push(name)
  }
  const signature=[...names].sort().join('/')
  if(seen.has(signature))continue
  const s={width:36+random(8)*2,depth:32+random(8)*2,aisle:{axis,center:random(9)-4,width:2+random(6)/2},move:names[0],axis,rows:[]}
  const specs={}
  for(const name of names){
   const variant=random(3),yaw=90*random(4)
   specs[name]={variant,yaw}
   const [w,,d]=catalog[name][variant].size.map(v=>Math.ceil(v*100)/100)
   const row=[name,0,0,...(yaw%180?[d,w]:[w,d])]
   for(let t=0;t<100;t++){
    row[1]=(random(s.width*2)-s.width)/2
    row[2]=(random(s.depth*2)-s.depth)/2
    if(!violations(s,[...s.rows,row]).length){s.rows.push(row);break}
   }
  }
  if(s.rows.length!==names.length)continue
  const mover=s.rows.shift(),neighbor=pick(s.rows)
  if(kind==='aisle')mover[j]=s.aisle.center+random(3)-1
  if(kind==='boundary')mover[j]=(random(2)?1:-1)*((j===1?s.width:s.depth)/2+random(4)/2)
  if(kind==='clearance'){mover[j]=neighbor[j]+(random(3)-1)/2;mover[3-j]=neighbor[3-j]}
  s.rows.splice(random(names.length),0,mover)
  const errors=violations(s,s.rows)
  if(kind==='unchanged'?errors.length:errors.length!==1||errors[0]!==kind)continue
  const answer=solve(s)
  if(!answer)continue
  assert(grade(s,answer).exact)
  seen.add(signature)
  return {kind,specs,scene:s,messages:[{role:'user',content:rules+'\n'+JSON.stringify(s)},{role:'assistant',content:JSON.stringify(answer)}]}
 }
 throw Error('No case '+k)
}
for(const [name,n] of [['train',64],['holdout',16]]){
 const cases=Array.from({length:n},(_,i)=>create(i,name==='holdout'))
 fs.writeFileSync(name+'.json',JSON.stringify(cases,null,2))
 if(name==='train')fs.writeFileSync('train.jsonl',cases.map(({messages})=>JSON.stringify({messages})).join('\n')+'\n')
 console.log(name,cases.length)
}

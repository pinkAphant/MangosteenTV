import {probe,obj,str,num} from './probe.mjs'
import {Box3,Vector3} from 'three'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const dist=process.env.KOLMO_DIST || '../../../Kolmo/dist'
const {disposeKhrBundle}=await import(pathToFileURL(dist+"/../node_modules/@khr3/core/dist/index.js"))
const {WORKSTATIONS,newWorkshop,buildWorkshop,workshopJsonSchema}=await import(pathToFileURL(dist+'/index.js'))
const {disposeRigBundle,exportKhrBundleToGlb,loadKhrGlb}=await import(pathToFileURL(dist+'/cars.js'))
const catalog={}
for(const [domain,keys] of Object.entries({architecture:['bay-cottage','diner-loft','hex-lodge'],marine:['tug','canoe','sailboat'],screens:['led-marquee','arcade-cabinet','cash-register','jumbotron']})){
 const station=WORKSTATIONS[domain]
 for(const name of keys){
  const key=station.archetypes.find(k=>k.endsWith('/'+name))
  const doc=newWorkshop(station,key),{bundle}=buildWorkshop(doc)
  const size=new Box3().setFromObject(bundle.scene,true).getSize(new Vector3()).toArray().map(x=>+x.toFixed(3))
  const [field,spec]=Object.entries(workshopJsonSchema(station,key).properties.parameters.properties)[0]
  catalog[name]={domain,key,size,field,min:spec.minimum,max:spec.maximum,stock:spec.default}
  disposeRigBundle(bundle)
 }
}
if(process.argv.includes('--catalog')){console.log(catalog);process.exit()}
const schema=obj({title:str,concept:str,sky:str,ground:str,placements:{type:'array',items:obj({asset:{type:'string',enum:Object.keys(catalog)},x:num,z:num,yaw:{type:'integer',enum:[0,90,180,270]},value:num,purpose:str})}})
for(const [id,goal] of [['harbor','A maritime open-air museum on dry land. Include a cottage, two different vessels and a ticket register. Leave a two-meter visitor aisle between the vessels.'],['market','A mountaintop night festival. Include a lodge, a diner, an arcade cabinet and an illuminated marquee at the entrance. Preserve a straight central path at x=0 of width 3 meters.']]){
 const prompt=`${goal} Design a visually coherent original 3D environment, 4 to 6 placements. Catalog: ${JSON.stringify(catalog)}. SI meters. size is stock full XYZ dimensions. You control one construction field per asset via value, in min..max, use stock unless changing intentionally. Customize at least one asset. Center each footprint at (x,z) within a 46 x 36 m site centered at origin. yaw degrees about Y swaps X and Z extents at 90 or 270. No overlapping footprints; leave 0.6m extra clearance even after resizing. Camera from +Z above, put smaller items toward front. Sky and ground are #RRGGBB. Give each asset a specific role. No code.`
 const repair=process.argv.includes('--repair')
 if(repair&&id!=='market') continue
 const run=repair?'market-fixed':id
 const draft=await probe(id+'-scene',prompt,schema)
 const answer=repair?await probe(run+'-scene',prompt+'\nDraft: '+JSON.stringify(draft)+'\nMeasured marquee width 2.613 m. At x=-2.5 it obstructs the central path. Fix only its x position. Keep everything else identical.',schema):draft
 const records=[],issues=[]
 assert.ok(answer.placements.length<=12)
 for(const [i,p] of answer.placements.entries()){
  const {domain,key,field,min,max}=catalog[p.asset]
  assert.ok(p.value>=min&&p.value<=max)
  const doc=newWorkshop({...WORKSTATIONS[domain],extras:{source:{id,index:i}}},key,{[field]:p.value})
  const {bundle}=buildWorkshop(doc)
  const bytes=await exportKhrBundleToGlb(bundle)
  const loaded=await loadKhrGlb(bytes)
  assert.deepEqual(loaded.scene.userData.kolmoWorkshop,doc)
  assert.equal(loaded.bodies.length,bundle.bodies.length)
  let triangles=0
  loaded.scene.traverse(o=>{if(o.isMesh){
   assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
   triangles+=(o.geometry.index??o.geometry.attributes.position).count/3
  }})
  assert.ok(triangles>0)
  const size=new Box3().setFromObject(loaded.scene,true).getSize(new Vector3())
  const [w,d]=p.yaw%180?[size.z,size.x]:[size.x,size.z]
  if(Math.abs(p.x)+w/2>23||Math.abs(p.z)+d/2>18)issues.push('site '+i)
  if(id==='market'&&Math.abs(p.x)-w/2<1.5)issues.push('path '+i)
  for(const [j,q] of records.entries()){
   const dx=Math.abs(p.x-q.x)-(w+q.w)/2,dz=Math.abs(p.z-q.z)-(d+q.d)/2
   const gap=Math.hypot(Math.max(0,dx),Math.max(0,dz))
   const target=domain==='marine'&&q.domain===domain?2:0.6
   if(gap<target)issues.push({i,j,gap,target,overlap:dx<0&&dz<0})
  }
  const file=run+'-'+i+'.glb'
  fs.mkdirSync('build',{recursive:true})
  fs.writeFileSync('build/'+file,new Uint8Array(bytes))
  records.push({...p,domain,file,w,d,triangles,bodies:loaded.bodies.length})
  disposeRigBundle(bundle)
  disposeKhrBundle(loaded)
 }
 console.log(id,issues,records.map(r=>r.asset))
 fs.writeFileSync(run+'-checks.json',JSON.stringify({records,issues},null,2)+'\n')
}
